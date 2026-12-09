// DUET Robotics Lab 360 – puts DUET's live-link program (the "DUET live firmware") on a real board, once per board
// (Build 22, "Send to my real board"). The board then waits for the lab's commands over the USB cable (rblink.js).
// ORIGIN: copied from DUET Jugnu (duetblox-platform, branch python-blocks-2 4725cb0): src/programming/browser-flasher.js
// (BrowserFlasher), src/programming/firmware.js (validateHex, validateFirmware), src/programming/serial-transport.js
// (BufferedSerialTransport), src/programming/safe-esp-transport.js (safeESPTransport, within) and md5() from
// src/junior/media.js. Same checks, same order: the port chooser is asked for before any await (the browser needs the
// click), the firmware's SHA-256 is checked before a byte is written, the AVR HEX may not reach the bootloader, the
// ESP32 must really be a classic ESP32, the Arduino programmer reads every page back, the ESP32 image is checked by MD5
// after writing, and the port is always closed – also when the student cancels.
// What changed for the lab: board ids are the lab's (uno, nano, esp32; the Mega is not offered here); errors carry a
// `code` for the lab's own three-language words; the ESP32's 4 MB image is kept gzip-compressed in fw/esp32.json (the
// browser unpacks it and checks the original SHA-256 from the compiler); the programmers come from lib/rbtools.js
// (webserial-flasher 1.0.1 and esptool-js 0.7.0, bundled unchanged – lib/LICENSE-rbtools.txt).
import { LinkError } from './rblink.js';

export const FW_URL = { uno: 'fw/uno.json', nano: 'fw/nano.json', esp32: 'fw/esp32.json' };
const FW_ID = { uno: 'arduino-uno', nano: 'arduino-nano', esp32: 'esp32' };   // the firmware bundle's own board id (DUET Jugnu's)
const AVR_KEYS = { uno: 'arduino-uno', nano: 'arduino-nano' };
const AVR_LIMITS = { uno: 32256, nano: 30720 };   // application memory below the bootloader (Optiboot on the Uno; the Nano's 2 KB boot section)
export const MAX_FIRMWARE_BYTES = 4 * 1024 * 1024;

export function md5(bytes) {
  const length = bytes.length, padded = new Uint8Array(((length + 8 >>> 6) + 1) * 64); padded.set(bytes); padded[length] = 128;
  const view = new DataView(padded.buffer); view.setUint32(padded.length - 8, (length * 8) >>> 0, true); view.setUint32(padded.length - 4, Math.floor(length / 0x20000000), true);
  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476;
  const shifts = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  for (let offset = 0; offset < padded.length; offset += 64) {
    let a = h0, b = h1, c = h2, d = h3;
    for (let i = 0; i < 64; i++) {
      let f, g; if (i < 16) { f = (b & c) | (~b & d); g = i; } else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; } else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; } else { f = c ^ (b | ~d); g = 7 * i % 16; }
      const sum = (a + f + (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0) + view.getUint32(offset + g * 4, true)) | 0; const shift = shifts[(i >>> 4) * 4 + i % 4];
      const next = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0; a = d; d = c; c = b; b = next;
    }
    h0 = h0 + a | 0; h1 = h1 + b | 0; h2 = h2 + c | 0; h3 = h3 + d | 0;
  }
  const out = new Uint8Array(16), data = new DataView(out.buffer); [h0, h1, h2, h3].forEach((h, i) => data.setInt32(i * 4, h, true));
  return Array.from(out, (v) => v.toString(16).padStart(2, '0')).join('');
}

// ------------------------------------------------------------ the firmware file (fw/<board>.json)
export function validateHex(text, maxAddress) {
  if (typeof text !== 'string' || text.length > 1500000) throw new LinkError('fw_bad');
  let upper = 0, end = 0, eof = false, count = 0; const occupied = new Set();
  for (const [index, line] of text.trim().split(/\r?\n/).entries()) {
    if (eof) throw new LinkError('fw_bad', { line: index + 1 });
    if (!/^:[0-9a-fA-F]+$/.test(line) || line.length % 2 !== 1) throw new LinkError('fw_bad', { line: index + 1 });
    const bytes = Uint8Array.from(line.slice(1).match(/../g).map((s) => parseInt(s, 16)));
    if (bytes.length < 5 || bytes.length !== bytes[0] + 5 || bytes.reduce((a, b) => (a + b) & 255, 0) !== 0) throw new LinkError('fw_bad', { line: index + 1 });
    const length = bytes[0], address = bytes[1] * 256 + bytes[2], type = bytes[3];
    if (type === 0) { const start = upper + address; if (!length || start + length > maxAddress) throw new LinkError('fw_too_big'); for (let a = start; a < start + length; a++) { if (occupied.has(a)) throw new LinkError('fw_bad'); occupied.add(a); } end = Math.max(end, start + length); count += length; }
    else if (type === 1) { if (length !== 0 || address !== 0) throw new LinkError('fw_bad'); eof = true; }
    else if (type === 2 || type === 4) { if (length !== 2 || address !== 0) throw new LinkError('fw_bad'); upper = (bytes[4] * 256 + bytes[5]) * (type === 2 ? 16 : 65536); if (upper >= maxAddress) throw new LinkError('fw_too_big'); }
    else if (type === 3 || type === 5) { if (length !== 4 || address !== 0) throw new LinkError('fw_bad'); }
    else throw new LinkError('fw_bad');
  }
  if (!eof || !count) throw new LinkError('fw_bad');
  return { bytes: count, endAddress: end };
}
function decodeBase64(value) {
  if (typeof value !== 'string' || !value.length || value.length > MAX_FIRMWARE_BYTES * 1.4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) throw new LinkError('fw_bad');
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
/** gzip → bytes with the browser's own DecompressionStream (every browser that has Web Serial has it); at most `max` bytes */
export async function gunzip(bytes, max) {
  if (typeof DecompressionStream !== 'function') throw new LinkError('fw_bad');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')), reader = stream.getReader(), parts = []; let n = 0;
  try {
    for (;;) { const { value, done } = await reader.read(); if (done) break; n += value.length; if (n > max) { try { await reader.cancel(); } catch (e) { /* */ } throw new LinkError('fw_too_big'); } parts.push(value); }
  } catch (e) { if (e instanceof LinkError) throw e; throw new LinkError('fw_bad'); }   // a damaged gzip
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
export async function validateFirmware(bundle, boardId) {
  if (!bundle || bundle.kind !== 'duetblox-firmware' || bundle.version !== 1 || bundle.boardId !== FW_ID[boardId]) throw new LinkError('fw_board');
  const isAVR = Object.prototype.hasOwnProperty.call(AVR_LIMITS, boardId); if (!isAVR && boardId !== 'esp32') throw new LinkError('board');
  if (bundle.format !== (isAVR ? 'ihex' : 'esp32') || !Array.isArray(bundle.files) || !bundle.files.length || bundle.files.length > 4) throw new LinkError('fw_bad');
  let total = 0; const files = [];
  for (const file of bundle.files) {
    let data;
    if (typeof file.gz === 'string') { data = await gunzip(decodeBase64(file.gz), MAX_FIRMWARE_BYTES); if (data.length !== file.size) throw new LinkError('fw_checksum'); }
    else data = decodeBase64(file.data);
    total += data.length; if (total > MAX_FIRMWARE_BYTES) throw new LinkError('fw_too_big');
    if (!/^[a-f0-9]{64}$/i.test(file.sha256 || '')) throw new LinkError('fw_checksum');
    const hash = hex(await crypto.subtle.digest('SHA-256', data));
    if (hash !== String(file.sha256).toLowerCase()) throw new LinkError('fw_checksum');
    if (!Number.isInteger(file.address) || file.address < 0) throw new LinkError('fw_bad');
    files.push({ ...file, bytes: data });
  }
  if (isAVR) { if (files.length !== 1 || files[0].address !== 0) throw new LinkError('fw_bad'); files[0].text = new TextDecoder().decode(files[0].bytes); validateHex(files[0].text, AVR_LIMITS[boardId]); }
  else {
    const addresses = files.map((f) => f.address).sort((a, b) => a - b);
    if (!(addresses.length === 1 && addresses[0] === 0) && addresses.join(',') !== '4096,32768,57344,65536') throw new LinkError('fw_bad');
    const sorted = files.slice().sort((a, b) => a.address - b.address);
    for (const [i, file] of sorted.entries()) { if (file.address + file.bytes.length > MAX_FIRMWARE_BYTES) throw new LinkError('fw_too_big'); if (i && sorted[i - 1].address + sorted[i - 1].bytes.length > file.address) throw new LinkError('fw_bad'); }
  }
  return { ...bundle, files };
}

// ------------------------------------------------------------ the serial line under the Arduino programmer
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export function within(promise, timeoutMs, code = 'cleanup') {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new LinkError(code)), timeoutMs); })]).finally(() => clearTimeout(timer));
}
/** Buffered Web Serial transport for the STK500 programmer (its API names DTR / RTS differently from the browser's). */
export class BufferedSerialTransport {
  constructor(port) { this.port = port; this.listeners = new Set(); this.queue = []; this.queuedBytes = 0; this.closed = true; this.failure = null; }
  async open(baudRate) { await this.port.open({ baudRate, bufferSize: 4096 }); this.reader = this.port.readable.getReader(); this.writer = this.port.writable.getWriter(); this.closed = false; this.readTask = this.readLoop(); }
  async readLoop() {
    try {
      while (!this.closed) {
        const { value, done } = await this.reader.read(); if (done) break;
        if (value && value.length) { if (this.listeners.size) { for (const fn of [...this.listeners]) fn(value); } else { this.queue.push(value); this.queuedBytes += value.length; if (this.queuedBytes > 8192) throw new LinkError('overflow'); } }
      }
    } catch (error) { if (!this.closed) this.failure = error; } finally { if (!this.closed && !this.failure) this.failure = new LinkError('removed'); }
  }
  on(event, handler) { this.listeners.add(handler); queueMicrotask(() => { while (this.queue.length && this.listeners.has(handler)) { const bytes = this.queue.shift(); this.queuedBytes -= bytes.length; handler(bytes); } }); }
  off(event, handler) { this.listeners.delete(handler); }
  async write(data) { if (this.failure) throw this.failure; if (this.closed) throw new LinkError('closed'); await this.writer.write(data); }
  async setSignals(signals) { const mapped = {}; if ('dtr' in signals) mapped.dataTerminalReady = signals.dtr; if ('rts' in signals) mapped.requestToSend = signals.rts; await this.port.setSignals(mapped); }
  async close() {
    this.closed = true; this.listeners.clear(); this.queue = [];
    try { if (this.reader) await this.reader.cancel(); await this.readTask; } catch (e) { /* */ }
    try { if (this.reader) this.reader.releaseLock(); } catch (e) { /* */ }
    try { if (this.writer) await this.writer.close(); } catch (e) { /* */ }
    try { if (this.writer) this.writer.releaseLock(); } catch (e) { /* */ }
    try { await this.port.close(); } catch (e) { /* */ }
  }
}
// esptool-js 0.7.0 does not release a writer when write() rejects, and its disconnect waits for ever for locks: keep its
// protocol and SLIP code, but own the stream clean-up and the cancelling for this one upload (unchanged from DUET Jugnu)
export function safeESPTransport(Base, { checkCancelled = () => {}, cleanupTimeoutMs = 2000 } = {}) {
  return class SafeESPTransport extends Base {
    constructor(...args) { super(...args); this.uploadOpened = false; this.opening = null; this.closing = null; this.disposal = null; this.disposed = false; this.activeWriter = null; this.stopped = new Promise((_, reject) => { this.rejectStopped = reject; }); this.stopped.catch(() => {}); }
    checkActive() { checkCancelled(); if (this.disposed) throw new LinkError('cancelled'); }
    async connect(...args) {
      this.checkActive(); if (this.closing) await this.closing; this.checkActive();
      if (this.opening) throw new LinkError('busy');
      const opening = (async () => { await super.connect(...args); this.uploadOpened = true; this.checkActive(); })();
      this.opening = opening; const clear = () => { if (this.opening === opening) this.opening = null; }; opening.then(clear, clear);
      await Promise.race([opening, this.stopped]);   // a cancel frees the caller at once; the open is still tracked until it settles
    }
    async write(data) {
      this.checkActive(); if (!this.device.writable) throw new LinkError('closed');
      const writer = this.device.writable.getWriter(); this.activeWriter = writer;
      try { await Promise.race([writer.write(this.slipWriter(data)), this.stopped]); this.checkActive(); } finally { writer.releaseLock(); if (this.activeWriter === writer) this.activeWriter = null; }
    }
    async read(...args) { this.checkActive(); return Promise.race([super.read(...args), this.stopped]); }
    async closeOwnedPort() {
      if (this.opening) await this.opening.catch(() => {});   // Web Serial cannot cancel a pending open: wait for it, then close it
      if (!this.uploadOpened) return;
      const deadline = Date.now() + cleanupTimeoutMs;
      if (this.reader) this.reader.cancel().catch(() => {});
      if (this.activeWriter) this.activeWriter.abort(new LinkError('cancelled')).catch(() => {});
      while ((this.device.readable && this.device.readable.locked) || (this.device.writable && this.device.writable.locked)) { if (Date.now() >= deadline) throw new LinkError('cleanup'); await delay(10); }
      await within(this.device.close(), Math.max(1, deadline - Date.now()));
      this.uploadOpened = false; this.reader = undefined;
    }
    async disconnect() { if (this.closing) return this.closing; const closing = this.closeOwnedPort(); this.closing = closing; try { await closing; } finally { if (this.closing === closing) this.closing = null; } }
    dispose() { if (!this.disposal) { this.disposed = true; this.rejectStopped(new LinkError('cancelled')); this.disposal = within(this.disconnect(), cleanupTimeoutMs); } return this.disposal; }
  };
}

// ------------------------------------------------------------ the installer
/** Puts the DUET live firmware on the board the student picks. onProgress({stage, pct}), onLog(text). */
export class BoardInstaller {
  constructor({ serial = globalThis.navigator && globalThis.navigator.serial, onProgress = () => {}, onLog = () => {}, loadTools = () => import('../lib/rbtools.js'), fetchBundle } = {}) {
    Object.assign(this, { serial, onProgress, onLog, loadTools }); this.busy = false; this.transport = null; this.operation = null;
    this.fetchBundle = fetchBundle || (async (boardId) => { const r = await fetch(new URL('../' + FW_URL[boardId], import.meta.url), { cache: 'no-cache' }); if (!r.ok) throw new LinkError('fw_fetch'); return r.json(); });
  }
  async cancel() { if (this.operation) { this.operation.cancelled = true; await this.cleanup(this.operation); } }
  checkCancelled(op = this.operation) { if (op && op.cancelled) throw new LinkError('cancelled'); }
  cleanup(op) {
    if (!op.transport) return Promise.resolve();
    if (!op.cleanup) { const transport = op.transport; op.cleanup = transport.dispose ? transport.dispose() : within((async () => { await (op.opening && op.opening.catch(() => {})); await transport.close(); })(), 2000); }
    return op.cleanup;
  }
  /** boardId: uno | nano | esp32; variant: 'old' for a classic Nano with the old bootloader (57600 baud) */
  async install(boardId, { variant = '', bundle = null } = {}) {
    if (this.busy) throw new LinkError('busy'); if (!this.serial) throw new LinkError('no_serial');
    if (!FW_URL[boardId]) throw new LinkError('board');
    this.busy = true; const op = { cancelled: false, transport: null, opening: null, cleanup: null }; this.operation = op; let failure;
    try {
      const chooser = this.serial.requestPort(); chooser.catch(() => {});   // asked for before any await: the click still counts
      const fw = bundle || await this.fetchBundle(boardId);
      this.onProgress({ stage: 'check', pct: 0 });
      const verified = await validateFirmware(fw, boardId);
      const port = await chooser; this.checkCancelled(op);
      if (AVR_KEYS[boardId]) {
        const { STK500, BOARDS } = await this.loadTools(); this.checkCancelled(op);
        const key = boardId === 'nano' && variant === 'old' ? 'arduino-nano-old' : AVR_KEYS[boardId];
        const profile = { ...BOARDS[key], timeout: 2000 };
        this.transport = op.transport = new BufferedSerialTransport(port); op.opening = this.transport.open(profile.baudRate); await op.opening; this.checkCancelled(op);
        const programmer = new STK500(this.transport, profile, { logger: (level, text) => this.onLog(text), retry: { syncAttempts: 4, retryDelayMs: 200 } });
        await programmer.bootload(verified.files[0].text, (message, progress) => { this.checkCancelled(op); this.onProgress({ stage: 'write', pct: Math.round(progress || 0), message }); });
      } else {
        const { ESPLoader, Transport } = await this.loadTools(); this.checkCancelled(op);
        const SafeTransport = safeESPTransport(Transport, { checkCancelled: () => this.checkCancelled(op) });
        this.transport = op.transport = new SafeTransport(port, false);
        const loader = new ESPLoader({ transport: this.transport, baudrate: 115200, terminal: { clean() {}, write: this.onLog, writeLine: this.onLog } });
        this.onProgress({ stage: 'connect', pct: 0 }); await loader.main(); this.checkCancelled(op);
        if (!loader.chip || loader.chip.CHIP_NAME !== 'ESP32') throw new LinkError('esp_chip', { chip: (loader.chip && loader.chip.CHIP_NAME) || '?' });
        await loader.writeFlash({ fileArray: verified.files.map((f) => ({ data: f.bytes, address: f.address })), flashMode: 'dio', flashFreq: '40m', flashSize: '4MB', eraseAll: false, compress: true,
          calculateMD5Hash: (data) => md5(data), reportProgress: (index, written, total) => this.onProgress({ stage: 'write', pct: Math.round((index + written / total) / verified.files.length * 100) }) });
        this.checkCancelled(op); await loader.after('hard_reset');
      }
      this.checkCancelled(op); this.onProgress({ stage: 'done', pct: 100 });
      return { installed: true, boardId };
    } catch (error) {
      failure = error;
      if (error && (error.name === 'NotFoundError' || error.name === 'AbortError')) throw new LinkError('cancelled');
      if (error instanceof LinkError) throw error;
      const m = String((error && error.message) || error);
      // the programmers' own words, sorted into the lab's codes (the original text stays in the log)
      this.onLog(m);
      if (/signature/i.test(m)) throw new LinkError('sig', {}, m);
      if (/sync|not in sync|timeout|timed out|no response/i.test(m)) throw new LinkError(AVR_KEYS[boardId] ? 'avr_sync' : 'esp_sync', {}, m);
      if (/verif/i.test(m)) throw new LinkError('verify', {}, m);
      if (/failed to connect|wrong boot mode|serial data stream stopped|invalid head of packet/i.test(m)) throw new LinkError('esp_sync', {}, m);
      if (/already open|in use|failed to open/i.test(m) || (error && error.name === 'InvalidStateError')) throw new LinkError('port_busy', {}, m);
      throw new LinkError('install_failed', {}, m);
    } finally {
      try { await this.cleanup(op); } catch (error) { if (!failure) throw error; this.onLog('cleanup: ' + String(error.message || error)); }
      finally { if (this.operation === op) { this.transport = null; this.operation = null; this.busy = false; } }
    }
  }
}
