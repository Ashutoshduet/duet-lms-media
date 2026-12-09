// Robotics Lab 360 (Build 22) test helper: a fake serial port with a fake board behind it that answers like DUET's live
// firmware (protocol 1: HELLO / PING / STOP / MODE / WRITE / PWM / READ / ANALOG / SERVO / DETACH / TONE / NOTONE, the same
// pin lists, the same ERR words, the 4-second watchdog on request). No node APIs: the browser test injects this source.
//   const port = new FakeBoardPort({fw: 'UNO'}); const serial = new FakeSerial(port);
//   options: silent (never answers), split (answers in two pieces), slow (ms before each answer), noise (boot text first),
//            wrongReply (answers HELLO with another protocol), failOpen (open() rejects), dropAfter (n commands, then removed)
export const FW_PINS = {
  UNO: { digital: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], out: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], pwm: [3, 5, 6, 9, 10, 11], analog: [0, 1, 2, 3, 4, 5], max: 1023 },
  NANO: { digital: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], out: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], pwm: [3, 5, 6, 9, 10, 11], analog: [0, 1, 2, 3, 4, 5, 6, 7], max: 1023 },
  ESP32: { digital: [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39], out: [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33], pwm: [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33], analog: [32, 33, 34, 35, 36, 39], max: 4095 },
};
export class FakeBoardPort {
  constructor({ fw = 'UNO', silent = false, split = false, slow = 0, noise = false, wrongReply = false, failOpen = null, dropAfter = 0 } = {}) {
    Object.assign(this, { fw, silent, split, slow, noise, wrongReply, failOpen, dropAfter });
    this.commands = []; this.closed = false; this.opened = 0; this.session = false; this.analog = {}; this.inputs = {};
    this.pins = {}; this.history = []; this.listeners = {};
  }
  get lists() { return FW_PINS[this.fw] || FW_PINS.UNO; }
  safe() { for (const p of Object.keys(this.pins)) this.pins[p] = { mode: 'INPUT', v: 0, pwm: -1, servo: -1, tone: 0 }; this.history.push(['SAFE']); }
  pin(p) { return this.pins[p] || (this.pins[p] = { mode: 'INPUT', v: 0, pwm: -1, servo: -1, tone: 0 }); }
  async open(opt) {
    if (this.failOpen) throw this.failOpen;
    this.opened++; this.closed = false; this.baud = opt && opt.baudRate; this.session = false;
    this.readable = new ReadableStream({ start: (c) => { this.controller = c; } });
    this.writable = new WritableStream({ write: (bytes) => this.onBytes(bytes) });
    if (this.noise) this.send('ets Jun  8 2016 00:22:57\r\nrst:0x1 (POWERON_RESET),boot:0x13\r\n\u0001ÿ garbage\n');
  }
  async close() { this.closed = true; this.readable = null; this.writable = null; }
  send(text) {   // one byte stream, in order: a slow or split answer never overtakes or interleaves with the one before
    if (!this.controller || this.closed) return;
    const b = new TextEncoder().encode(text), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const put = (x) => { try { if (!this.closed) this.controller.enqueue(x); } catch (e) { /* closed */ } };
    this.out = (this.out || Promise.resolve()).then(async () => {
      if (this.slow) await wait(this.slow);
      if (this.split && b.length > 3) { const k = Math.floor(b.length / 2); put(b.slice(0, k)); await wait(1); put(b.slice(k)); } else put(b);
    });
  }
  remove() { try { this.controller.error(new DOMException('The device has been lost.', 'NetworkError')); } catch (e) { /* */ } this.removed = true; }
  watchdog() { this.safe(); this.session = false; this.send('0 EVENT SAFE\n'); }
  onBytes(bytes) {
    const text = new TextDecoder().decode(bytes);
    for (const line of text.split('\n')) { const l = line.replace(/\r/g, '').trim(); if (l) this.line(l); }
  }
  line(l) {
    this.commands.push(l);
    if (this.dropAfter && this.commands.length >= this.dropAfter) { this.remove(); return; }
    if (this.silent) return;
    const tk = l.split(' '), id = tk[0], cmd = tk[1], L = this.lists;
    const ok = (payload) => this.send(`${id} OK${payload !== undefined ? ' ' + payload : ''}\n`), err = (w) => this.send(`${id} ERR ${w}\n`);
    if (cmd === 'HELLO') { this.safe(); this.session = true; if (this.wrongReply) return ok('FIRMATA 2'); return ok(`DUETBLOX 1 ${this.fw}`); }
    if (!this.session) return err('HANDSHAKE_REQUIRED');
    if (cmd === 'PING') return ok();
    if (cmd === 'STOP') { this.safe(); return ok(); }
    if (cmd === 'ANALOG') { const ch = +tk[2]; if (!L.analog.includes(ch)) return err('ANALOG_PIN'); return ok(String(this.analog[ch] !== undefined ? this.analog[ch] : Math.round(L.max / 3))); }
    const p = +tk[2]; if (!L.digital.includes(p)) return err('PIN');
    const P = this.pin(p);
    if (cmd === 'MODE') { if (!['INPUT', 'INPUT_PULLUP', 'OUTPUT'].includes(tk[3])) return err('MODE'); if (tk[3] === 'OUTPUT' && !L.out.includes(p)) return err('PIN_VALUE_OR_TIMER_RESOURCE'); P.mode = tk[3]; this.history.push(['MODE', p, tk[3]]); return ok(); }
    if (cmd === 'WRITE') { if (!L.out.includes(p) || !/^[01]$/.test(tk[3])) return err('PIN_VALUE_OR_TIMER_RESOURCE'); P.mode = 'OUTPUT'; P.v = +tk[3]; P.pwm = -1; this.history.push(['WRITE', p, +tk[3]]); return ok(); }
    if (cmd === 'PWM') { if (!L.pwm.includes(p)) return err('PIN_VALUE_OR_TIMER_RESOURCE'); P.mode = 'OUTPUT'; P.pwm = +tk[3]; this.history.push(['PWM', p, +tk[3]]); return ok(); }
    if (cmd === 'SERVO') { if (!L.out.includes(p)) return err('PIN_VALUE_OR_TIMER_RESOURCE'); P.servo = +tk[3]; this.history.push(['SERVO', p, +tk[3]]); return ok(); }
    if (cmd === 'DETACH') { P.servo = -1; this.history.push(['DETACH', p]); return ok(); }
    if (cmd === 'TONE') { if (!L.out.includes(p)) return err('PIN_VALUE_OR_TIMER_RESOURCE'); P.tone = +tk[3]; this.history.push(['TONE', p, +tk[3]]); return ok(); }
    if (cmd === 'NOTONE') { P.tone = 0; this.history.push(['NOTONE', p]); return ok(); }
    if (cmd === 'READ') return ok(String(this.inputs[p] !== undefined ? this.inputs[p] : P.mode === 'INPUT_PULLUP' ? 1 : P.v));
    return err('COMMAND');
  }
}
/** a fake Arduino bootloader (STK500v1, Optiboot-like) on a fake port: what the installer writes lands in memory */
export class FakeStkPort {
  constructor({ wrongSignature = false, corruptRead = false } = {}) { this.memory = new Uint8Array(32768).fill(255); this.signals = []; this.writes = []; this.opened = null; this.closed = false; this.wrongSignature = wrongSignature; this.corruptRead = corruptRead; }
  async open(o) {
    this.opened = o; this.closed = false; let address = 0, controller; const self = this;
    this.readable = new ReadableStream({ start(c) { controller = c; } });
    this.writable = new WritableStream({ write(bytes) {
      self.writes.push(bytes); let reply = [0x14, 0x10];
      switch (bytes[0]) { case 0x75: reply = [0x14, 0x1e, 0x95, self.wrongSignature ? 0 : 0x0f, 0x10]; break; case 0x55: address = (bytes[1] + bytes[2] * 256) * 2; break; case 0x64: self.memory.set(bytes.subarray(4, 4 + bytes[1] * 256 + bytes[2]), address); break; case 0x74: { const data = self.memory.slice(address, address + bytes[1] * 256 + bytes[2]); if (self.corruptRead) data[0] ^= 1; reply = [0x14, ...data, 0x10]; break; } }
      controller.enqueue(Uint8Array.from(reply)); } });
  }
  async close() { this.closed = true; }
  async setSignals(s) { this.signals.push(s); }
}
export class FakeSerial extends EventTarget {
  constructor(port) { super(); this.port = port; this.allowed = true; this.asked = 0; this.queue = []; }
  async requestPort() { this.asked++; if (this.cancel) { const e = new Error('No port selected by the user.'); e.name = 'NotFoundError'; throw e; } return this.queue.shift() || this.port; }
  async getPorts() { return this.allowed ? [this.port] : []; }
  unplug() { this.port.remove(); const e = new Event('disconnect'); e.port = this.port; this.dispatchEvent(e); }
}
