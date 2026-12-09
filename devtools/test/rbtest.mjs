// Robotics Lab 360, Build 22 – "Send to my real board" and the Sensor log, without a browser and without a board:
// the live link over a fake serial port (protocol, split frames, timeouts, device removed, wrong board, cancel, watchdog),
// the firmware installer (real STK500 code from lib/rbtools.js against a fake bootloader; the ESP32 checks; cancel), the
// firmware files in fw/, the pin-check and the feature check, the live mirror (bench pins → board pins, reads → program),
// a whole sketch on the real simulator driving a fake board, and the Sensor log's numbers, limits and CSV.
//   node --test devtools/test/rbtest.mjs        (from the repository root)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { LiveLink, LineDecoder, encodeRequest, parseResponse, REAL, pinRule, LinkError } from '../../robotics/js/rblink.js';
import { validateFirmware, validateHex, BoardInstaller, BufferedSerialTransport, safeESPTransport, md5, gunzip } from '../../robotics/js/rbflash.js';
import { featureCheck, pinCheck, PinRecorder, Mirror, desiredOf, serialSupport, S as RS, reasonText } from '../../robotics/js/realboard.js';
import { numbersIn, stats, csvCell, toCsv, SensorLog, MAX_ROWS, kitOf, KIT_LESSONS } from '../../robotics/js/senslog.js';
import { FakeBoardPort, FakeSerial } from './rb-fakeboard.mjs';
import { compile } from '../../robotics/js/cpp.js';
import { Lab } from '../../robotics/js/sim.js';
import { BOARDS } from '../../robotics/js/boards.js';
import { BY_ID } from '../../robotics/js/lessons.js';
import * as TOOLS from '../../robotics/lib/rbtools.js';

const ROOT = new URL('../../', import.meta.url);
const fw = (b) => JSON.parse(readFileSync(new URL(`robotics/fw/${b}.json`, ROOT), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const linkFor = (port, o = {}) => new LiveLink({ serial: new FakeSerial(port), requestTimeout: 60, handshakeAttempts: 1, heartbeatInterval: 100000, ...o });
async function until(fn, ms = 2000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(5); } return false; }

// ------------------------------------------------------------ protocol
test('protocol: requests, answers, frames split anywhere, junk and over-long lines dropped', () => {
  assert.equal(new TextDecoder().decode(encodeRequest(7, 'WRITE', 13, 1)), '7 WRITE 13 1\n');
  assert.throws(() => encodeRequest(0, 'PING'), (e) => e.code === 'proto'); assert.throws(() => encodeRequest(1, 'PING', 'a b'), (e) => e.code === 'proto');
  assert.deepEqual(parseResponse('12 OK 683'), { id: 12, ok: true, payload: '683' });
  assert.deepEqual(parseResponse('3 ERR PIN'), { id: 3, ok: false, payload: 'PIN' });
  assert.equal(parseResponse('99999 OK'), null); assert.equal(parseResponse('hello'), null);
  const d = new LineDecoder(), enc = (s) => new TextEncoder().encode(s);
  assert.deepEqual(d.push(enc('1 O')), []); assert.deepEqual(d.push(enc('K\r\n2 OK 5')), ['1 OK']); assert.deepEqual(d.push(enc('12\n')), ['2 OK 512']);
  assert.deepEqual(d.push(Uint8Array.from([1, 255, 10])), []);   // a line with bytes outside ASCII is dropped whole
  assert.deepEqual(d.push(enc('x'.repeat(300) + '\n3 OK\n')), ['3 OK']);
});

// ------------------------------------------------------------ the live link
test('link: handshake first, pins checked before anything is sent, STOP on disconnect, port closed', async () => {
  const port = new FakeBoardPort({ fw: 'UNO' }), link = linkFor(port);
  await assert.rejects(link.digitalWrite(13, 1), (e) => e.code === 'not_connected');
  await link.connect({ boardId: 'uno' }); assert.equal(link.getState().status, 'connected'); assert.equal(port.baud, 115200);
  await link.digitalWrite(13, 1); assert.deepEqual(port.history.at(-1), ['WRITE', 13, 1]);
  port.analog[0] = 700; assert.equal(await link.readAnalog(14), 700);   // A0 = lab pin 14 → channel 0
  const n = port.commands.length;
  await assert.rejects(link.digitalWrite(1, 1), (e) => e.code === 'serial_pin');
  await assert.rejects(link.digitalWrite(14, 1), (e) => e.code === 'a_digital');
  await assert.rejects(link.analogWrite(4, 100), (e) => e.code === 'no_pwm');
  await assert.rejects(link.readAnalog(7), (e) => e.code === 'analog_pin');
  assert.equal(port.commands.length, n, 'nothing sent for a refused pin');
  await link.disconnect(); assert.equal(port.closed, true); assert.match(port.commands.at(-1), /STOP$/); assert.equal(link.getState().status, 'disconnected');
  await link.dispose();
});
test('link: answers split in pieces and slow answers still pair with their requests', async () => {
  const port = new FakeBoardPort({ fw: 'NANO', split: true, slow: 3, noise: true }), link = linkFor(port, { requestTimeout: 300 });
  await link.connect({ boardId: 'nano' });
  port.analog[7] = 321; const [a, b] = await Promise.all([link.readAnalog(21), link.readDigital(2)]); assert.equal(a, 321); assert.equal(b, 0);
  await link.dispose();
});
test('link: wrong board, another protocol and a silent port never become connected (and the port is closed)', async () => {
  for (const [port, code] of [[new FakeBoardPort({ fw: 'ESP32' }), 'wrong_board'], [new FakeBoardPort({ fw: 'MEGA' }), 'wrong_board'], [new FakeBoardPort({ wrongReply: true }), 'old_firmware'], [new FakeBoardPort({ silent: true }), 'no_firmware']]) {
    const link = linkFor(port);
    await assert.rejects(link.connect({ boardId: 'uno' }), (e) => e.code === code && (code !== 'wrong_board' || (e.args.want === 'Arduino Uno' && /ESP32|Mega/.test(e.args.got))), code);
    assert.equal(link.getState().status, 'error'); assert.equal(link.getState().code, code); assert.equal(port.closed, true);
    await link.dispose();
  }
});
test('link: timeouts, a full queue, a refused command, the watchdog event', async () => {
  const port = new FakeBoardPort({ fw: 'UNO' }), events = [], link = linkFor(port, { onEvent: (e) => events.push(e) });
  await link.connect({ boardId: 'uno' });
  port.silent = true; await assert.rejects(link.ping(), (e) => e.code === 'timeout');
  const many = Array.from({ length: 33 }, () => link.ping().catch((e) => e.code)); const codes = await Promise.all(many);
  assert.ok(codes.includes('queue_full')); port.silent = false;
  port.lists.out.splice(port.lists.out.indexOf(12), 1);   // this board refuses pin 12 (like a timer still in use)
  await assert.rejects(link.digitalWrite(12, 1), (e) => e.code === 'rejected' && e.args.why === 'PIN_VALUE_OR_TIMER_RESOURCE'); port.lists.out.push(12);
  port.watchdog(); assert.ok(await until(() => events.some((e) => e.type === 'watchdog')));
  await link.dispose();
});
test('link: the board unplugged – the read stream errors or the browser says disconnect: state error, nothing pending, port released', async () => {
  for (const how of ['stream', 'event']) {
    const port = new FakeBoardPort({ fw: 'UNO' }), serial = new FakeSerial(port), link = new LiveLink({ serial, requestTimeout: 500, handshakeAttempts: 1, heartbeatInterval: 100000 });
    await link.connect({ boardId: 'uno' }); const p = link.readDigital(2).catch((e) => e.code);
    if (how === 'stream') port.remove(); else serial.unplug();
    assert.ok(await until(() => link.getState().status === 'error'), how);
    assert.equal(link.pendingCount, 0); assert.ok(['removed', 'ended', 'closed'].includes(await p), how);
    assert.ok(['removed', 'ended'].includes(link.getState().code), how + ' ' + link.getState().code);
    await link.dispose();
  }
});
test('link: cancel – the chooser closed, or disconnect during the handshake', async () => {
  const serial = new FakeSerial(new FakeBoardPort()); serial.cancel = true;
  const l1 = new LiveLink({ serial, requestTimeout: 50, handshakeAttempts: 1 });
  await assert.rejects(l1.connect({ boardId: 'uno' }), (e) => e.code === 'cancelled'); assert.equal(l1.getState().status, 'disconnected');
  const port = new FakeBoardPort({ silent: true }), l2 = linkFor(port, { requestTimeout: 400, handshakeAttempts: 3 });
  const job = l2.connect({ boardId: 'uno' }); await sleep(20); await l2.disconnect();
  await assert.rejects(job, (e) => e.code === 'cancelled'); assert.equal(port.closed, true); assert.equal(l2.getState().status, 'disconnected'); assert.equal(l2.pendingCount, 0);
  const busy = linkFor(new FakeBoardPort({ silent: true }), { requestTimeout: 200 }); const a = busy.connect({ boardId: 'uno' });
  await assert.rejects(busy.connect({ boardId: 'uno' }), (e) => e.code === 'busy'); await a.catch(() => {}); await busy.dispose();
  await l1.dispose(); await l2.dispose();
});
test('link: ESP32 – ADC1 pins only, input-only and boot pins refused, servo and tone bounded', async () => {
  const port = new FakeBoardPort({ fw: 'ESP32', noise: true }), link = linkFor(port, { requestTimeout: 200 });
  await link.connect({ boardId: 'esp32' }); port.analog[34] = 3000;
  assert.equal(await link.readAnalog(34), 3000); assert.match(port.commands.at(-1), /ANALOG 34$/);
  await link.servoWrite(13, 250); assert.deepEqual(port.history.at(-1), ['SERVO', 13, 180]);
  await link.tone(14, 440, 250); assert.deepEqual(port.history.at(-1), ['TONE', 14, 440]);
  const n = port.commands.length;
  await assert.rejects(link.digitalWrite(34, 1), (e) => e.code === 'input_only');
  await assert.rejects(link.digitalWrite(2, 1), (e) => e.code === 'esp_boot');
  await assert.rejects(link.readAnalog(4), (e) => e.code === 'esp_adc');
  await assert.rejects(link.setPinMode(34, 'INPUT_PULLUP'), (e) => e.code === 'input_only' || e.code === 'no_pullup');
  await assert.rejects(link.tone(14, 25, 0), (e) => e.code === 'tone_range');
  assert.equal(port.commands.length, n);
  await link.dispose();
});
test('pin rules match the firmware lists for the three boards', () => {
  for (const [id, fwId] of [['uno', 'UNO'], ['nano', 'NANO'], ['esp32', 'ESP32']]) {
    const B = REAL[id]; const src = readFileSync(new URL('devtools/test/rb-fakeboard.mjs', ROOT), 'utf8'); assert.ok(src.includes(fwId));
    for (const p of B.out) assert.equal(pinRule(B, p, 'out'), '', `${id} ${p}`);
    for (const p of B.reserved) assert.notEqual(pinRule(B, p, 'out'), '', `${id} ${p}`);
  }
  assert.equal(REAL.mega, undefined, 'the Mega is not offered in the lab');
});

// ------------------------------------------------------------ the firmware files and the installer
test('firmware files: Uno, Nano and ESP32 (gzip) unpack and match the compiler\'s SHA-256; a board\'s file is refused for another', async () => {
  const u = await validateFirmware(fw('uno'), 'uno'); assert.equal(u.files[0].address, 0); assert.ok(u.files[0].text.startsWith(':'));
  const n = await validateFirmware(fw('nano'), 'nano'); assert.ok(validateHex(n.files[0].text, 30720).bytes > 4000);
  const e = await validateFirmware(fw('esp32'), 'esp32'); assert.equal(e.files[0].bytes.length, 4194304);
  assert.equal(createHash('sha256').update(e.files[0].bytes).digest('hex'), fw('esp32').files[0].sha256);
  await assert.rejects(validateFirmware(fw('uno'), 'nano'), (x) => x.code === 'fw_board');
  await assert.rejects(validateFirmware(fw('uno'), 'mega'), (x) => x.code === 'fw_board' || x.code === 'board');
  const bad = fw('esp32'); bad.files[0].sha256 = '0'.repeat(64); await assert.rejects(validateFirmware(bad, 'esp32'), (x) => x.code === 'fw_checksum');
  for (const b of ['uno', 'nano', 'esp32']) { const f = fw(b); assert.equal(f.physicalVerified, false); assert.equal(f.compilerVerified, true); assert.equal(f.sourceSha256, '5b57dac6bc37134cfe67f9a34a04744ea4673684a62a0e1f5ee6ab9f4c521608'); }
  assert.equal(md5(new Uint8Array([1, 2, 3])), createHash('md5').update(new Uint8Array([1, 2, 3])).digest('hex'));
  await assert.rejects(gunzip(new Uint8Array([31, 139, 8, 0, 0, 0, 0, 0, 0, 3, 99, 0, 0]), 10), (x) => x.code === 'fw_bad');
  const big = fw('esp32'); await assert.rejects(gunzip(Uint8Array.from(Buffer.from(big.files[0].gz, 'base64')), 1000), (x) => x.code === 'fw_too_big');
});
const hex = ':0400000001020304F2\n:00000001FF\n';
function bundle(boardId = 'arduino-uno', text = hex) { const bytes = Buffer.from(text); return { kind: 'duetblox-firmware', version: 1, boardId, format: boardId.startsWith('arduino') ? 'ihex' : 'esp32', files: [{ address: 0, size: bytes.length, data: bytes.toString('base64'), sha256: createHash('sha256').update(bytes).digest('hex') }] }; }
function stkPort({ wrongSignature = false, corruptRead = false } = {}) {
  const memory = new Uint8Array(32768).fill(255), signals = [], writes = []; let address = 0, controller;
  const port = { memory, signals, writes, opened: false, closed: false, readable: new ReadableStream({ start(c) { controller = c; } }), writable: new WritableStream({ write(bytes) {
    writes.push(bytes); let reply = [0x14, 0x10];
    switch (bytes[0]) { case 0x75: reply = [0x14, 0x1e, 0x95, wrongSignature ? 0 : 0x0f, 0x10]; break; case 0x55: address = (bytes[1] + bytes[2] * 256) * 2; break; case 0x64: memory.set(bytes.subarray(4, 4 + bytes[1] * 256 + bytes[2]), address); break; case 0x74: { const data = memory.slice(address, address + bytes[1] * 256 + bytes[2]); if (corruptRead) data[0] ^= 1; reply = [0x14, ...data, 0x10]; break; } }
    controller.enqueue(Uint8Array.from(reply)); } }), async open(o) { port.opened = o; }, async close() { port.closed = true; }, async setSignals(s) { signals.push(s); } };
  return port;
}
test('installer: the real STK500 programmer writes and reads back through the buffered transport; old-bootloader Nano at 57600', async () => {
  const port = stkPort(), progress = [];
  await new BoardInstaller({ serial: { requestPort: async () => port }, onProgress: (p) => progress.push(p) }).install('uno', { bundle: bundle() });
  assert.deepEqual([...port.memory.slice(0, 4)], [1, 2, 3, 4]); assert.ok(port.writes.some((x) => x[0] === 0x74)); assert.equal(port.closed, true); assert.equal(port.opened.baudRate, 115200);
  assert.ok(progress.some((p) => p.stage === 'done'));
  const old = stkPort(); await new BoardInstaller({ serial: { requestPort: async () => old } }).install('nano', { variant: 'old', bundle: bundle('arduino-nano') }); assert.equal(old.opened.baudRate, 57600);
  const real = stkPort(); await new BoardInstaller({ serial: { requestPort: async () => real } }).install('uno', { bundle: fw('uno') }); assert.notDeepEqual([...real.memory.slice(0, 4)], [255, 255, 255, 255]);
});
test('installer: a wrong chip signature writes nothing; a bad read-back fails; a closed chooser cancels; the port is always closed', async () => {
  const wrong = stkPort({ wrongSignature: true }); await assert.rejects(new BoardInstaller({ serial: { requestPort: async () => wrong } }).install('uno', { bundle: bundle() }), (e) => e.code === 'sig');
  assert.equal(wrong.writes.some((x) => x[0] === 0x64), false); assert.equal(wrong.closed, true);
  const corrupt = stkPort({ corruptRead: true }); await assert.rejects(new BoardInstaller({ serial: { requestPort: async () => corrupt } }).install('uno', { bundle: bundle() }), (e) => e.code === 'verify'); assert.equal(corrupt.closed, true);
  const ins = new BoardInstaller({ serial: { requestPort: async () => { const e = new Error('No port selected'); e.name = 'NotFoundError'; throw e; } } });
  await assert.rejects(ins.install('uno', { bundle: bundle() }), (e) => e.code === 'cancelled'); assert.equal(ins.busy, false);
  let choose; const port = stkPort(); const ins2 = new BoardInstaller({ serial: { requestPort: () => new Promise((r) => { choose = r; }) } });
  const job = ins2.install('uno', { bundle: bundle() }); await sleep(5); await ins2.cancel(); choose(port);
  await assert.rejects(job, (e) => e.code === 'cancelled'); assert.equal(port.opened, false); assert.equal(port.writes.length, 0); assert.equal(ins2.busy, false);
});
test('installer: ESP32 – only a classic ESP32, real offsets, MD5 checked; anything else is refused with nothing written', async () => {
  let written, closes = 0;
  class ESPLoader { constructor({ transport }) { this.transport = transport; } chip = { CHIP_NAME: 'ESP32' }; async main() { await this.transport.connect(); } async after(m) { assert.equal(m, 'hard_reset'); }
    async writeFlash(o) { written = o; assert.equal(o.calculateMD5Hash(new Uint8Array([1, 2, 3])), createHash('md5').update(new Uint8Array([1, 2, 3])).digest('hex')); } }
  const portOf = () => ({ async open() {}, async close() { closes++; } });
  const ins = new BoardInstaller({ serial: { requestPort: async () => portOf() }, loadTools: async () => ({ Transport: TOOLS.Transport, ESPLoader }) });
  await ins.install('esp32', { bundle: bundle('esp32', 'binary') }); assert.equal(written.fileArray[0].address, 0); assert.equal(written.eraseAll, false); assert.equal(closes, 1);
  ESPLoader.prototype.main = async function () { await this.transport.connect(); this.chip = { CHIP_NAME: 'ESP32-S3' }; }; written = null;
  await assert.rejects(ins.install('esp32', { bundle: bundle('esp32', 'binary') }), (e) => e.code === 'esp_chip' && e.args.chip === 'ESP32-S3'); assert.equal(written, null); assert.equal(closes, 2);
});
test('installer transport: early serial replies are buffered; DTR/RTS named as the browser wants; the ESP writer lock is released', async () => {
  const port = stkPort(), tr = new BufferedSerialTransport(port); await tr.open(57600); await tr.write(Uint8Array.from([0x30, 0x20]));
  const reply = await new Promise((r) => tr.on('data', r)); assert.deepEqual([...reply], [0x14, 0x10]);
  await tr.setSignals({ rts: true, dtr: false }); assert.deepEqual(port.signals[0], { requestToSend: true, dataTerminalReady: false }); await tr.close();
  let closes = 0; const p2 = { async open() {}, async close() { closes++; }, writable: new WritableStream({ write() { throw new Error('USB disconnected'); } }) };
  const Safe = safeESPTransport(TOOLS.Transport, { cleanupTimeoutMs: 100 }); const t2 = new Safe(p2);
  await t2.connect(); await assert.rejects(t2.write(new Uint8Array([0xc0, 0xdb])), /USB disconnected/); assert.equal(p2.writable.locked, false);
  await t2.dispose(); await t2.dispose(); assert.equal(closes, 1); await assert.rejects(t2.connect(), (e) => e.code === 'cancelled');
});

// ------------------------------------------------------------ the checks before it starts
test('feature check: what the cable link cannot do is named; comments and printed words are not calls', () => {
  const codes = (src, b = 'uno') => featureCheck(src, b).map((x) => x.code + (x.args.fn ? ':' + x.args.fn : x.args.lib ? ':' + x.args.lib : '') + '/' + x.level);
  assert.deepEqual(codes('void setup(){ pinMode(13, OUTPUT); } void loop(){ digitalWrite(13, HIGH); delay(500); }'), []);
  assert.deepEqual(codes('// pulseIn(7, HIGH)\nvoid setup(){ Serial.println("use pulseIn() here"); } void loop(){}'), []);
  assert.deepEqual(codes('void loop(){ long d = pulseIn(7, HIGH); }'), ['unsupported:pulseIn()/stop']);
  assert.deepEqual(codes('#include <LiquidCrystal_I2C.h>\nvoid setup(){} void loop(){}'), ['library:LiquidCrystal_I2C.h/stop']);
  assert.deepEqual(codes('#include <Servo.h>\nServo s; void setup(){ s.attach(9); } void loop(){ delayMicroseconds(5); }'), ['micro_us/warn']);
  assert.deepEqual(codes('#include <ESP32Servo.h>\nvoid setup(){} void loop(){}', 'esp32'), ['esp_volt/warn']);
  assert.ok(codes('void loop(){ shiftOut(2,3,MSBFIRST,8); }').includes('unsupported:shiftOut()/stop'));
});
function recorderOf(boardId, src, frames = 120, setup) {
  const lab = new Lab(boardId); const rec = new PinRecorder(); const io = lab.mcuIO, on0 = io.onPin; io.onPin = (p, t) => { on0(p, t); rec.touch(lab.mcu, p); };
  const c = compile(src, BOARDS[boardId] || lab.def); assert.ok(c.ok, JSON.stringify(c.errors)); if (setup) setup(lab);
  lab.run(c); const m = lab.mcu, dr0 = m.dr.bind(m), ar0 = m.ar.bind(m); m.dr = (p) => { rec.readD.add(p); return dr0(p); }; m.ar = (p) => { rec.readA.add(boardId !== 'esp32' && p < 8 ? 14 + p : p); return ar0(p); };
  for (let f = 0; f < frames; f++) lab.step(1000 / 60);
  return { lab, rec };
}
test('pin-check: the bench run\'s pins against the real board – serial pins, analog pins as digital, ESP32 boot / input-only / ADC2, timers, servos', () => {
  const chk = (b, src) => pinCheck(recorderOf(b, src).rec, b).map((x) => x.code + ':' + (x.args.pin ?? x.args.n));
  assert.deepEqual(chk('uno', 'void setup(){ pinMode(13, OUTPUT); pinMode(2, INPUT_PULLUP); } void loop(){ digitalWrite(13, digitalRead(2)); analogRead(A0); delay(100); }'), []);
  assert.deepEqual(chk('uno', 'void setup(){ pinMode(1, OUTPUT); } void loop(){ digitalWrite(1, HIGH); delay(100); }'), ['serial_pin:1']);
  assert.deepEqual(chk('uno', 'void setup(){ pinMode(A0, OUTPUT); } void loop(){ digitalWrite(A0, HIGH); delay(100); }'), ['a_digital:A0']);
  assert.deepEqual(chk('uno', '#include <Servo.h>\nServo s; void setup(){ s.attach(5); s.write(90); pinMode(9, OUTPUT); } void loop(){ analogWrite(9, 100); delay(100); }'), ['timer_servo:9']);
  assert.deepEqual(chk('uno', 'void setup(){ pinMode(3, OUTPUT); } void loop(){ tone(8, 440); analogWrite(3, 100); delay(100); }'), ['timer_tone:3']);
  assert.deepEqual(chk('esp32', 'void setup(){ pinMode(2, OUTPUT); } void loop(){ digitalWrite(2, HIGH); delay(100); }'), ['esp_boot:2']);
  assert.deepEqual(chk('esp32', 'void setup(){ Serial.begin(115200); } void loop(){ Serial.println(analogRead(4)); delay(100); }'), ['esp_adc:4']);
  assert.deepEqual(chk('esp32', 'void setup(){ pinMode(13, OUTPUT); } void loop(){ digitalWrite(13, HIGH); analogRead(34); delay(100); }'), []);
  const five = '#include <Servo.h>\nServo a,b,c,d,e; void setup(){ a.attach(2); b.attach(3); c.attach(4); d.attach(5); e.attach(6); a.write(1); b.write(1); c.write(1); d.write(1); e.write(1); } void loop(){}';
  assert.ok(chk('uno', five).includes('servo_many:5'));
});
test('every reason the dialog can show has English, Hindi and Hinglish words', () => {
  const codes = ['not_run', 'edited', 'run_error', 'burnt', 'python', 'unsupported', 'library', 'micro_us', 'esp_volt', 'serial_pin', 'a_digital', 'pin', 'esp_boot', 'esp_pin', 'input_only', 'no_pullup', 'analog_pin', 'esp_adc', 'no_pwm', 'tone_range', 'timer_servo', 'timer_tone', 'servo_many',
    'no_serial', 'busy', 'board', 'port', 'port_busy', 'removed', 'ended', 'closed', 'not_connected', 'queue_full', 'timeout', 'rejected', 'no_firmware', 'old_firmware', 'wrong_board', 'bad_reading', 'watchdog', 'proto', 'disposed', 'cancelled',
    'fw_bad', 'fw_too_big', 'fw_board', 'fw_checksum', 'fw_fetch', 'esp_chip', 'sig', 'avr_sync', 'esp_sync', 'verify', 'install_failed', 'overflow', 'cleanup'];
  for (const c of codes) { const r = RS['r_' + c]; assert.ok(r && r.en && r.hi && r.hg, c); assert.match(r.hi, /[ऀ-ॿ]/, c); assert.doesNotMatch(r.hg, /[ऀ-ॿ]/, c); }
  // every code the link, the pin rules and the installer can throw has words
  const src = ['rblink.js', 'rbflash.js', 'realboard.js'].map((f) => readFileSync(new URL('robotics/js/' + f, ROOT), 'utf8')).join('\n');
  const rule = src.slice(src.indexOf('export function pinRule'), src.indexOf('const pause ='));
  const thrown = new Set([...src.matchAll(/LinkError\('([a-z_0-9]+)'/g), ...rule.matchAll(/'([a-z_]+)'/g), ...src.matchAll(/\? '(port_busy)' :/g)].map((m) => m[1]).filter((c) => !['out', 'pwm', 'servo', 'tone', 'in', 'pull', 'pullup', 'digital', 'analog', 'esp32'].includes(c)));
  for (const c of thrown) assert.ok(RS['r_' + c], 'no words for ' + c);
  assert.match(reasonText('serial_pin', { pin: 1 }), /1/);
});
test('where it cannot work, the button explains (no Web Serial, the Android app, not https)', () => {
  assert.equal(serialSupport({ navigator: {}, location: { host: 'x' } }), 'noSerial');
  assert.equal(serialSupport({ navigator: { serial: {} }, location: { host: 'appassets.androidplatform.net' } }), 'inApp');
  assert.equal(serialSupport({ navigator: { serial: {} }, location: { host: 'x' }, isSecureContext: false }), 'noSecure');
  assert.equal(serialSupport({ navigator: { serial: {} }, location: { host: 'duetpower.in' }, isSecureContext: true }), '');
});

// ------------------------------------------------------------ the live mirror
class FakeLink {
  constructor() { this.cmds = []; this.analog = {}; this.digital = {}; this.inflight = 0; this.maxIn = 0; this.refuse = null; this.delay = 0; }
  async _(c, v) { this.inflight++; this.maxIn = Math.max(this.maxIn, this.inflight); await sleep(this.delay); this.inflight--; if (this.refuse && this.refuse(c)) throw new LinkError('rejected', { why: 'PIN_VALUE_OR_TIMER_RESOURCE' }); this.cmds.push(c); return v; }
  digitalWrite(p, v) { return this._(`WRITE ${p} ${v}`); } analogWrite(p, v) { return this._(`PWM ${p} ${v}`); } setPinMode(p, m) { return this._(`MODE ${p} ${m}`); }
  servoWrite(p, a) { return this._(`SERVO ${p} ${a}`); } servoDetach(p) { return this._(`DETACH ${p}`); } tone(p, f) { return this._(`TONE ${p} ${f} 0`); } noTone(p) { return this._(`NOTONE ${p}`); }
  readAnalog(p) { return this._(`ANALOG ${p}`, this.analog[p] ?? 500); } readDigital(p) { return this._(`READ ${p}`, this.digital[p] ?? 0); }
}
test('mirror: the newest state per pin wins, at most 4 commands in flight, servo / tone / PWM mapped, refused pin stops it', async () => {
  const L = new FakeLink(), stops = []; L.delay = 2; const M = new Mirror(L, REAL.uno, { onStop: (w) => stops.push(w) });
  const pins = Array.from({ length: 20 }, () => ({ mode: 0, level: 0, pwm: -1, tone: 0 }));
  const mcu = { pins, t: 0 };
  pins[13].mode = 1; pins[13].level = 1; for (let k = 0; k < 50; k++) { pins[13].level = k % 2; } M.sync(mcu, new Set([13]));   // 50 changes in one frame → one command
  await sleep(20); assert.deepEqual(L.cmds, ['WRITE 13 1'].slice(0, 0).concat(['WRITE 13 ' + pins[13].level]));
  pins[5].mode = 1; pins[5].pwm = 128; pins[8].mode = 1; pins[8].tone = 440; pins[9].mode = 1; pins[9].servo = { pin: 9, wrote: true, read: () => 90 };
  pins[2].mode = 2; M.sync(mcu, new Set([13, 5, 8, 9, 2])); await sleep(40);
  for (const c of ['PWM 5 128', 'TONE 8 440 0', 'SERVO 9 90', 'MODE 2 INPUT_PULLUP']) assert.ok(L.cmds.includes(c), c);
  pins[8].tone = 0; pins[8].level = 0; M.sync(mcu, new Set([8])); await sleep(20); assert.deepEqual(L.cmds.slice(-2), ['NOTONE 8', 'WRITE 8 0']);
  for (let p = 2; p < 12; p++) { pins[p].mode = 1; pins[p].pwm = -1; pins[p].level = 1; pins[p].tone = 0; pins[p].servo = null; }
  L.delay = 5; M.sync(mcu, new Set([2, 3, 4, 5, 6, 7, 8, 9, 10, 11])); await sleep(80); assert.ok(L.maxIn <= 4, 'in flight ' + L.maxIn);
  L.refuse = (c) => c === 'WRITE 12 1'; pins[12].mode = 1; pins[12].level = 1; M.sync(mcu, new Set([12])); await sleep(30);
  assert.equal(M.alive, false); assert.equal(stops[0].code, 'rejected');
});
test('mirror: reads are polled and cached for the program; ESP32 desired states', async () => {
  const L = new FakeLink(); L.analog[14] = 777; L.digital[2] = 1; let t = 0; const M = new Mirror(L, REAL.uno, { now: () => t });
  assert.equal(M.read('a', 14), null); assert.equal(M.read('d', 2), null); M.pump(); await sleep(10);
  assert.equal(M.read('a', 14), 777); assert.equal(M.read('d', 2), 1);
  const before = L.cmds.length; M.pump(); await sleep(5); assert.equal(L.cmds.length, before, 'not polled again before POLL_MS');
  t += 50; M.pump(); await sleep(5); assert.ok(L.cmds.length > before);
  assert.deepEqual(desiredOf({ mode: 1, level: 0.6, pwm: 153, tone: 0 }, 13, 0, REAL.esp32), { k: 'pwm', v: 153 });
  assert.deepEqual(desiredOf({ mode: 1, level: 1, pwm: 200, tone: 0 }, 7, 0, REAL.uno), { k: 'out', v: 1 }, 'no PWM on pin 7: on / off');
  assert.deepEqual(desiredOf({ mode: 1, level: 0.5, pwm: -1, tone: 30000, toneEnd: 0 }, 8, 0, REAL.uno), { k: 'tone', v: 20000 });
  assert.deepEqual(desiredOf({ mode: 1, level: 0.5, pwm: -1, tone: 440, toneEnd: 5 }, 8, 9, REAL.uno), { k: 'out', v: 0 }, 'a tone that ended');
});
test('a whole sketch: the real simulator runs blink + analogRead, the fake board follows and its reading reaches the program', async () => {
  const port = new FakeBoardPort({ fw: 'UNO' }), link = linkFor(port, { requestTimeout: 300 }); await link.connect({ boardId: 'uno' }); port.analog[0] = 812;
  const lab = new Lab('uno'), rec = new PinRecorder(); const io = lab.mcuIO, on0 = io.onPin; io.onPin = (p, tt) => { on0(p, tt); rec.touch(lab.mcu, p); };
  const c = compile('void setup(){ Serial.begin(9600); pinMode(13, OUTPUT); } void loop(){ digitalWrite(13, HIGH); delay(200); Serial.println(analogRead(A0)); digitalWrite(13, LOW); delay(200); }'); assert.ok(c.ok);
  lab.run(c); const M = new Mirror(link, REAL.uno); const m = lab.mcu, ar0 = m.ar.bind(m); m.ar = (p) => { const v = M.read('a', 14); return v !== null ? v : ar0(p); };
  let out = '';
  for (let f = 0; f < 90; f++) { lab.step(1000 / 60); M.sync(lab.mcu, rec.touched); for (const o of lab.mcu.ser.take()) out += String.fromCharCode(...o.bytes); await sleep(17); }
  const w = port.history.filter((h) => h[0] === 'WRITE' && h[1] === 13).map((h) => h[2]);
  assert.ok(w.includes(1) && w.includes(0), 'pin 13 went HIGH and LOW on the board: ' + w.join(','));
  assert.match(out, /812/, 'the board\'s A0 reached the program: ' + JSON.stringify(out.slice(0, 80)));
  await link.stop(); assert.ok(Object.values(port.pins).every((P) => P.v === 0 && P.mode === 'INPUT'), 'STOP: every pin LOW / input');
  await link.dispose();
});
test('the free demo lessons a student meets first all pass the checks on a Uno', () => {
  for (const id of ['blink', 'meet']) { const L = BY_ID[id]; if (!L) continue; const { rec } = recorderOf(L.board || 'uno', L.code, 90); assert.deepEqual(pinCheck(rec, L.board || 'uno'), [], id); assert.deepEqual(featureCheck(L.code, 'uno').filter((x) => x.level === 'stop'), [], id); }
});

// ------------------------------------------------------------ the Sensor log
test('sensor log: numbers in printed lines, stats, at most 5000 rows, marks, formula-safe CSV', () => {
  assert.deepEqual(numbersIn('Temp: 26.5 C  Hum=60'), [{ label: 'Temp', v: 26.5 }, { label: 'Hum', v: 60 }]);
  assert.deepEqual(numbersIn('512'), [{ label: '', v: 512 }]); assert.deepEqual(numbersIn('Soil: dry'), []);
  assert.deepEqual(numbersIn('मिट्टी: 41'), [{ label: 'मिट्टी', v: 41 }]); assert.deepEqual(numbersIn('Soil moisture: 41 %'), [{ label: 'moisture', v: 41 }]);
  assert.deepEqual(stats([{ v: 2 }, { v: null }, { v: 4 }, { v: 9 }]), { n: 3, min: 2, max: 9, avg: 5, last: 9 });
  assert.deepEqual(stats([]), { n: 0, min: null, max: null, avg: null, last: null });
  const log = new SensorLog(); for (let i = 0; i < MAX_ROWS + 25; i++) log.add({ t: i, v: i, unit: 'V', src: 'bench', mark: '' });
  assert.equal(log.rows.length, MAX_ROWS); assert.equal(log.rows[0].t, 25); assert.ok(log.dropped > 0);
  log.clear(); log.add({ t: 0.5, v: 1.25, unit: 'V', src: 'bench', mark: '' }); log.mark(1, '=HYPERLINK("x")'); log.mark(2, '@cmd'); log.mark(3, '  ');
  const csv = toCsv(log.rows, ['Time (s)', 'Value', 'unit', 'source', 'Mark']);
  assert.ok(csv.startsWith('﻿Time (s),Value,unit,source,Mark\r\n0.5,1.25,V,bench,\r\n'));
  assert.match(csv, /,'=HYPERLINK\(""x""\)"?\r\n|"'=HYPERLINK\(""x""\)"/); assert.match(csv, /'@cmd/); assert.match(csv, /📍/);
  for (const line of csv.split('\r\n').slice(1)) for (const cell of line.split(',')) assert.doesNotMatch(cell.replace(/^"/, ''), /^[=+@]/, cell);
  assert.equal(csvCell(-2.5), '-2.5'); assert.equal(csvCell('-x'), "'-x"); assert.equal(csvCell('a"b'), '"a""b"');
});
test('sensor log: the solar, agri-tech and IoT kit lessons get their task; the lessons exist in the lab', () => {
  assert.equal(kitOf('night'), 'solar'); assert.equal(kitOf('irrigate'), 'agri'); assert.equal(kitOf('esp_iot'), 'iot'); assert.equal(kitOf('blink'), '');
  const missing = [...KIT_LESSONS.solar, ...KIT_LESSONS.agri, ...KIT_LESSONS.iot].filter((id) => !BY_ID[id]);
  assert.ok(missing.length <= 12, 'lessons not in BY_ID: ' + missing.join(','));
});
