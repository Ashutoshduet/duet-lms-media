// DUET Robotics Lab 360 – the live link to a real board (Build 22, "Send to my real board").
// ORIGIN: copied from DUET Jugnu (duetblox-platform, branch python-blocks-2 4725cb0): src/hardware/protocol.js (whole file),
// src/hardware/serial-service.js (ArduinoSerialService → LiveLink) and the Uno / classic Nano / ESP32-WROOM rows of
// src/hardware/boards.js. The wire protocol, the handshake, the heartbeat, the bounded queue and the clean-up order are the
// same code; what changed for the lab: errors carry a `code` (the lab shows its own English / हिन्दी / Hinglish words for
// it), the board profiles use the lab's board ids and pin numbers, the ESP32 gets two more handshake tries (it boots
// slower than an Uno after the port opens), and `sendNow()` puts a STOP on the wire without waiting (page close).
// Same firmware, same protocol version 1: a board set up from DUET Jugnu also works here, and the other way round.
// Nothing here opens a port by itself: connect() must run from the student's click (the browser's port chooser).

export const PROTOCOL_VERSION = 1;
export const MAX_LINE_BYTES = 128;

export function encodeRequest(id, command, ...args) {
  if (!Number.isInteger(id) || id < 1 || id > 65535) throw new LinkError('proto');
  if (!/^[A-Z]+$/.test(command)) throw new LinkError('proto');
  const tokens = args.map((value) => String(value));
  if (tokens.some((token) => !/^[A-Z0-9_]+$/.test(token))) throw new LinkError('proto');
  const line = `${id} ${command}${tokens.length ? ` ${tokens.join(' ')}` : ''}\n`;
  if (line.length > MAX_LINE_BYTES) throw new LinkError('proto');
  return new TextEncoder().encode(line);
}

export function parseResponse(line) {
  const match = /^(\d{1,5}) (OK|ERR)(?: ([A-Za-z0-9_ .-]+))?$/.exec(line.trim());
  if (!match || line.length > MAX_LINE_BYTES) return null;
  const id = Number(match[1]);
  if (id > 65535 || id < 1) return null;
  return { id, ok: match[2] === 'OK', payload: match[3] || '' };
}

export class LineDecoder {
  constructor() { this.buffer = ''; this.discarding = false; }
  push(chunk) {
    const lines = [];
    // the protocol is ASCII: never keep unbounded data from an unexpected device (an ESP32's boot messages, a wrong sketch)
    for (const byte of chunk) {
      if (byte === 10) {
        if (!this.discarding && this.buffer) lines.push(this.buffer);
        this.buffer = ''; this.discarding = false;
      } else if (byte !== 13) {
        if (byte < 32 || byte > 126 || this.buffer.length >= MAX_LINE_BYTES) { this.discarding = true; this.buffer = ''; }
        else if (!this.discarding) this.buffer += String.fromCharCode(byte);
      }
    }
    return lines;
  }
}

/** An error the lab can name in three languages: code = one of LINK_CODES in realboard.js, args fill its words. */
export class LinkError extends Error {
  constructor(code, args = {}, detail = '') { super(detail || code); this.code = code; this.args = args; this.name = code === 'cancelled' ? 'AbortError' : 'LinkError'; }
}

// ------------------------------------------------------------ the three boards we built the link for
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const ESP_OUT = [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33];
/** The real boards: the lab board id → what the DUET live firmware on that board allows (the same lists as the firmware).
    Pin numbers are the lab's: on an Uno / Nano A0 = 14 … A5 = 19 (Nano A6, A7 = 20, 21); on the ESP32 the GPIO number. */
export const REAL = Object.freeze({
  uno: Object.freeze({ id: 'uno', fw: 'UNO', flash: 'arduino-uno', name: 'Arduino Uno R3 (ATmega328P)', vcc: 5, analogMax: 1023,
    digital: range(2, 13), out: range(2, 13), pullup: range(2, 13), pwm: [3, 5, 6, 9, 10, 11], reserved: [0, 1],
    analog: range(14, 19), chan: (p) => (p >= 14 && p <= 19 ? p - 14 : p >= 0 && p <= 5 ? p : -1), servoTimer: [9, 10], toneTimer: [3, 11], servos: 4 }),
  nano: Object.freeze({ id: 'nano', fw: 'NANO', flash: 'arduino-nano', name: 'Arduino Nano (classic, ATmega328P)', vcc: 5, analogMax: 1023,
    digital: range(2, 13), out: range(2, 13), pullup: range(2, 13), pwm: [3, 5, 6, 9, 10, 11], reserved: [0, 1],
    analog: range(14, 21), chan: (p) => (p >= 14 && p <= 21 ? p - 14 : p >= 0 && p <= 7 ? p : -1), servoTimer: [9, 10], toneTimer: [3, 11], servos: 4 }),
  esp32: Object.freeze({ id: 'esp32', fw: 'ESP32', flash: 'esp32', name: 'ESP32-WROOM DevKit (classic ESP32)', vcc: 3.3, analogMax: 4095,
    digital: [...ESP_OUT, 34, 35, 36, 39], out: ESP_OUT, pullup: ESP_OUT, pwm: ESP_OUT, reserved: [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 15],
    analog: [32, 33, 34, 35, 36, 39], chan: (p) => ([32, 33, 34, 35, 36, 39].includes(p) ? p : -1), inputOnly: [34, 35, 36, 39], servoTimer: [], toneTimer: [], servos: 4 }),
});
export const realBoard = (labId) => REAL[labId] || null;
/** what a board's live firmware says it is (HELLO), as people call the board */
export const FW_NAMES = Object.freeze({ UNO: 'Arduino Uno', NANO: 'Arduino Nano', MEGA: 'Arduino Mega 2560', ESP32: 'ESP32', ESP32CAM: 'ESP32-CAM' });

/** May this pin do this on the real board? Returns '' when yes, else the code of the reason (realboard.js has the words). */
export function pinRule(board, pin, use) {
  if (!board) return 'board';
  if (use === 'analog') return board.chan(pin) >= 0 ? '' : board.inputOnly ? 'esp_adc' : 'analog_pin';
  if (board.reserved.includes(pin)) return board.id === 'esp32' ? 'esp_boot' : 'serial_pin';
  if (!board.digital.includes(pin)) return board.id === 'esp32' ? 'esp_pin' : (pin >= 14 ? 'a_digital' : 'pin');
  if ((use === 'out' || use === 'pwm' || use === 'servo' || use === 'tone') && !board.out.includes(pin)) return 'input_only';
  if (use === 'pullup' && !board.pullup.includes(pin)) return 'no_pullup';
  return '';
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cancelled = () => new LinkError('cancelled');

/** A Web Serial client for the DUET live firmware (protocol 1). Same behaviour as DUET Jugnu's ArduinoSerialService. */
export class LiveLink {
  constructor({ serial = globalThis.navigator && globalThis.navigator.serial, boardId = 'uno', onState, onEvent,
    requestTimeout = 1500, heartbeatInterval = 1000, handshakeAttempts } = {}) {
    this.serial = serial; this.boardId = boardId; this.onEvent = onEvent;
    this.requestTimeout = requestTimeout; this.heartbeatInterval = heartbeatInterval; this.handshakeAttempts = handshakeAttempts;
    this.listeners = new Set(onState ? [onState] : []);
    this.state = { status: 'disconnected', boardId, error: null, code: '', firmwareVersion: null, supported: Boolean(serial) };
    this.pending = new Map(); this.sequence = 0; this.writeQueue = Promise.resolve();
    this.port = null; this.lastPort = null; this.closing = false; this.generation = 0; this.disposed = false; this.opening = null;
    this._onDisconnect = (event) => { if (event.target === this.port || event.port === this.port) this._fail(new LinkError('removed')); };
    if (serial && serial.addEventListener) serial.addEventListener('disconnect', this._onDisconnect);
  }
  getState() { return { ...this.state }; }
  subscribe(listener) { this.listeners.add(listener); listener(this.getState()); return () => this.listeners.delete(listener); }
  _state(patch) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) { try { listener(this.getState()); } catch (e) { /* the page's errors never stop the clean-up */ } }
  }
  _event(data) { try { if (this.onEvent) this.onEvent(data); } catch (e) { /* the page's callback */ } }
  _assertGeneration(generation) { if (this.disposed || generation !== this.generation) throw cancelled(); }
  get pendingCount() { return this.pending.size; }

  async connect({ boardId = this.boardId, port } = {}) {
    if (this.disposed) throw new LinkError('disposed');
    if (!this.serial) throw new LinkError('no_serial');
    if (['connecting', 'connected', 'disconnecting'].includes(this.state.status) || this.closing) throw new LinkError('busy');
    const board = realBoard(boardId); if (!board) throw new LinkError('board');
    const generation = ++this.generation;
    this.boardId = boardId; this.board = board;
    this._state({ status: 'connecting', boardId, error: null, code: '', firmwareVersion: null });   // before the first await: two clicks never open two ports
    try {
      await this.cleanup;
      this._assertGeneration(generation);
      const selectedPort = port || await this.serial.requestPort();   // the chooser cannot be closed by the page: a cancelled try ignores its late pick
      this._assertGeneration(generation);
      this.port = selectedPort;
      this.opening = selectedPort.open({ baudRate: 115200, bufferSize: 1024 });
      await this.opening;
      this._assertGeneration(generation);
      this.opening = null; this.lastPort = selectedPort;
      if (!selectedPort.readable || !selectedPort.writable) throw new LinkError('port');
      this.writer = selectedPort.writable.getWriter();
      this.reader = selectedPort.readable.getReader();
      this.writeQueue = Promise.resolve();
      this.readTask = this._readLoop(this.reader);
      // an Uno / Nano restarts when its port opens (about 1–2 s in its bootloader); an ESP32 prints its boot text first
      const tries = this.handshakeAttempts || (board.id === 'esp32' ? 6 : 4);
      let hello, lastError;
      for (let attempt = 0; attempt < tries; attempt++) {
        this._assertGeneration(generation);
        try { hello = await this._request('HELLO'); break; } catch (error) {
          this._assertGeneration(generation); lastError = error;
          if (this.closing || this.state.status === 'error') throw error;
          if (error && error.code === 'rejected') break;   // something answered with the protocol but refused HELLO
          if (attempt + 1 < tries) await pause(150);
        }
      }
      this._assertGeneration(generation);
      if (!hello) throw new LinkError('no_firmware', { board: board.name }, lastError && lastError.message);
      const match = /^DUETBLOX 1 (UNO|MEGA|NANO|ESP32|ESP32CAM)$/.exec(hello);
      if (!match) throw new LinkError('old_firmware');
      if (match[1] !== board.fw) throw new LinkError('wrong_board', { want: FW_NAMES[board.fw], got: FW_NAMES[match[1]] });
      this._state({ status: 'connected', firmwareVersion: 1, error: null, code: '' });
      this.heartbeat = setInterval(async () => {
        if (this.pinging || this.closing || generation !== this.generation) return;
        if (Date.now() - (this.lastSent || 0) < this.heartbeatInterval * 0.8) return;   // other commands keep the board's watchdog fed too
        this.pinging = true;
        try { await this._request('PING'); } catch (error) { if (generation === this.generation) this._fail(error); } finally { this.pinging = false; }
      }, this.heartbeatInterval);
      return this.getState();
    } catch (error) {
      if (generation !== this.generation || this.disposed) { await this.cleanup; throw cancelled(); }
      const cancel = error && (error.name === 'NotFoundError' || error.name === 'AbortError');
      // (a DOMException has a numeric .code of its own: only our LinkError's code is one of ours)
      const code = cancel ? '' : error instanceof LinkError ? error.code : error && (error.name === 'NetworkError' || error.name === 'InvalidStateError') ? 'port_busy' : 'port';
      this._state({ status: cancel ? 'disconnected' : 'error', error: cancel ? null : String((error && error.message) || error), code });
      await this._close(true);
      if (cancel) throw cancelled();
      throw error instanceof LinkError ? error : new LinkError(code, {}, String((error && error.message) || error));
    }
  }

  async disconnect() {
    const wasConnected = this.state.status === 'connected';
    const generation = ++this.generation;
    if (this.closing) {
      await this.cleanup;
      if (generation === this.generation) this._state({ status: 'disconnected', error: null, code: '', firmwareVersion: null });
      return this.getState();
    }
    this._state({ status: 'disconnecting', error: null, code: '', firmwareVersion: null });
    if (wasConnected) { try { await this._request('STOP'); } catch (e) { /* the firmware's 4-second watchdog resets the pins too */ } }
    if (generation === this.generation) await this._close(false); else await this.cleanup;
    return this.getState();
  }
  async dispose() { this.disposed = true; await this.disconnect(); if (this.serial && this.serial.removeEventListener) this.serial.removeEventListener('disconnect', this._onDisconnect); this.listeners.clear(); }

  /** Put a command on the wire now, without waiting for the answer (used when the page closes: STOP, all pins LOW). */
  sendNow(command) {
    try { if (this.writer && !this.closing && this.state.status === 'connected') { const id = this.sequence = this.sequence % 65535 + 1; this.writer.write(encodeRequest(id, command)).catch(() => {}); return true; } } catch (e) { /* closing */ }
    return false;
  }

  _fail(error) {
    if (this.closing || this.state.status === 'disconnected') return;
    ++this.generation;
    this._state({ status: 'error', error: String((error && error.message) || error), code: error instanceof LinkError ? error.code : 'port', firmwareVersion: null });
    this._close(true);
  }
  _close(preserveState) {
    if (this.closing) return this.cleanup;
    this.closing = true;
    const generation = this.generation;
    clearInterval(this.heartbeat);
    for (const { reject, timer } of this.pending.values()) { clearTimeout(timer); reject(new LinkError('closed')); }
    this.pending.clear();
    const reader = this.reader, writer = this.writer, port = this.port;
    const readTask = this.readTask, writeQueue = this.writeQueue, opening = this.opening;
    this.reader = null; this.writer = null; this.port = null; this.opening = null;
    this.cleanup = (async () => {
      // close() can fail while a native open() is still pending: wait for it, then close – no handshake or command follows
      try { await opening; } catch (e) { /* an open that failed still gets a best-effort close */ }
      try { if (reader) await reader.cancel(); } catch (e) { /* the device may be gone */ }
      try { await readTask; } catch (e) { /* reported by the read loop */ }
      try { if (writer) await writer.abort(); } catch (e) { /* cancels writes still queued before the lock is released */ }
      try { await writeQueue; } catch (e) { /* rejected above */ }
      try { if (writer) writer.releaseLock(); } catch (e) { /* already released */ }
      try { if (port) await port.close(); } catch (e) { /* a removed port may fail to close */ }
      this.closing = false; this.pinging = false;
      if (!preserveState && generation === this.generation) this._state({ status: 'disconnected', error: null, code: '', firmwareVersion: null });
    })();
    return this.cleanup;
  }
  async _readLoop(reader) {
    const decoder = new LineDecoder();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) { if (!this.closing && reader === this.reader) this._fail(new LinkError('ended')); break; }
        if (reader !== this.reader) break;
        for (const line of decoder.push(value)) {
          if (line === '0 EVENT SAFE') { this._event({ type: 'watchdog' }); continue; }
          const response = parseResponse(line);
          const pending = response && this.pending.get(response.id);
          if (!pending) continue;
          clearTimeout(pending.timer); this.pending.delete(response.id);
          if (response.ok) pending.resolve(response.payload);
          else pending.reject(new LinkError('rejected', { why: response.payload }, response.payload));
        }
      }
    } catch (error) { if (!this.closing && reader === this.reader) this._fail(error instanceof LinkError ? error : new LinkError('removed', {}, String((error && error.message) || error))); }
    finally { try { reader.releaseLock(); } catch (e) { /* cancelled */ } }
  }
  _request(command, ...args) {
    if (!this.writer || this.closing) return Promise.reject(new LinkError('not_connected'));
    if (this.pending.size >= 32) return Promise.reject(new LinkError('queue_full'));
    let id;
    do { id = this.sequence = this.sequence % 65535 + 1; } while (this.pending.has(id));
    const packet = encodeRequest(id, command, ...args);
    const writer = this.writer, generation = this.generation;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new LinkError('timeout', { cmd: command })); }, this.requestTimeout);
      this.pending.set(id, { resolve, reject, timer });
      this.writeQueue = this.writeQueue.catch(() => {}).then(async () => {
        if (!this.pending.has(id) || this.closing) return;
        try { await writer.write(packet); this.lastSent = Date.now(); } catch (error) { clearTimeout(timer); this.pending.delete(id); reject(new LinkError('removed')); if (generation === this.generation) this._fail(new LinkError('removed')); }
      });
    });
  }
  _connected() { if (this.state.status !== 'connected') throw new LinkError('not_connected'); }
  _pin(pin, use) { const why = pinRule(this.board, pin, use); if (why) throw new LinkError(why, { pin }); return pin; }
  // ---- the commands (each checks the pin against the real board before anything is sent; the firmware checks again)
  async setPinMode(pin, mode) {
    this._connected(); if (!['INPUT', 'INPUT_PULLUP', 'OUTPUT'].includes(mode)) throw new LinkError('proto');
    this._pin(pin, mode === 'OUTPUT' ? 'out' : mode === 'INPUT_PULLUP' ? 'pullup' : 'digital');
    await this._request('MODE', pin, mode); return true;
  }
  async digitalWrite(pin, value) { this._connected(); this._pin(pin, 'out'); const v = value ? 1 : 0; await this._request('WRITE', pin, v); return v; }
  async analogWrite(pin, value) {
    this._connected(); this._pin(pin, 'pwm'); if (!this.board.pwm.includes(pin)) throw new LinkError('no_pwm', { pin });
    const v = Math.max(0, Math.min(255, Math.round(Number(value) || 0))); await this._request('PWM', pin, v); return v;
  }
  async readDigital(pin) {
    this._connected(); this._pin(pin, 'digital');
    const value = Number(await this._request('READ', pin)); if (value !== 0 && value !== 1) throw new LinkError('bad_reading'); return value;
  }
  async readAnalog(pin) {
    this._connected(); const ch = this.board.chan(pin); if (ch < 0) throw new LinkError(pinRule(this.board, pin, 'analog') || 'analog_pin', { pin });
    const value = Number(await this._request('ANALOG', ch));
    if (!Number.isInteger(value) || value < 0 || value > this.board.analogMax) throw new LinkError('bad_reading'); return value;
  }
  async servoWrite(pin, angle) { this._connected(); this._pin(pin, 'servo'); const a = Math.max(0, Math.min(180, Math.round(Number(angle) || 0))); await this._request('SERVO', pin, a); return a; }
  async servoDetach(pin) { this._connected(); this._pin(pin, 'out'); await this._request('DETACH', pin); return true; }
  async tone(pin, hz, ms = 0) {
    this._connected(); this._pin(pin, 'tone'); const f = Math.round(Number(hz));
    if (!(f >= 31 && f <= 20000)) throw new LinkError('tone_range', { pin }); const d = Math.max(0, Math.min(3600000, Math.round(Number(ms) || 0)));
    await this._request('TONE', pin, f, d); return true;
  }
  async noTone(pin) { this._connected(); this._pin(pin, 'out'); await this._request('NOTONE', pin); return true; }
  async stop() { this._connected(); await this._request('STOP'); return true; }
  async ping() { this._connected(); await this._request('PING'); return true; }
}
