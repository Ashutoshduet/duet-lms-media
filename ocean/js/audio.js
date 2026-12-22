// DUET Ocean Lab 360 · the sound of being under water. The sea itself is made in code: the low rush of the water, little
// bubbles, the crackle of snapping shrimp on reefs, and in the submersible the hum of its motors and the ping of its sonar.
// The animals are real recordings (sounds/*.mp3, all public domain, CC0 or CC BY; see credits.html): humpback song, orca and
// dolphin calls, beluga "sea canary" calls, bearded seals singing under the Arctic ice, a fin whale, sperm whale clicks.

// which real calls can be heard at each dive site, and how loud (0..1); a call comes every `gap` seconds or so
const CALLS = {
  blue: { gap: [14, 26], list: [['humpback_song', 0.5], ['dolphins', 0.35], ['orca', 0.35], ['finwhale', 0.3]] },
  polar: { gap: [16, 30], list: [['humpback_song', 0.4], ['orca', 0.3]] }, // the humpback song was recorded on an Antarctic feeding ground
  arctic: { gap: [12, 22], list: [['beardedseal', 0.5], ['beluga', 0.45], ['humpback_moo', 0.25]] },
  odisha: { gap: [16, 30], list: [['dolphins', 0.35]] },
  kelp: { gap: [30, 50], list: [['humpback_moo', 0.2]] },
  reef: { gap: [40, 70], list: [['dolphins', 0.15]] },
};
// snapping shrimp: the crackle that fills every real coral reef (loudest on reefs, quiet in the open sea)
const CRACKLE = { real360: 0.12, reef: 0.16, wreck: 0.1, city: 0.08, grass: 0.06, kelp: 0.05, mangrove: 0.05, tidepool: 0.07, odisha: 0.03 };

export class Sound {
  constructor() { this.on = (() => { try { return localStorage.getItem('duet.ocean.sound') !== '0'; } catch (e) { return true; } })(); this.ctx = null; this.place = 'reef'; this.t = 0; this.nextBub = 1; this.nextCall = 6; this.nextPing = 4; this.nextSperm = 3; this.buf = {}; this.loading = {}; }
  unlock() {
    if (this.ctx || !this.on) { if (this.on && this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; } // sound off stays off: a click never wakes it
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    // the sea: brown noise through a low-pass filter, gently swelling
    const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const n = c.createBufferSource(); n.buffer = buf; n.loop = true; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 520;
    this.sea = c.createGain(); this.sea.gain.value = 0.35; n.connect(this.lp).connect(this.sea).connect(this.master); n.start();
    this.lfo = c.createOscillator(); this.lfoG = c.createGain(); this.lfo.frequency.value = 0.09; this.lfoG.gain.value = 0.1; this.lfo.connect(this.lfoG).connect(this.sea.gain); this.lfo.start();
    // snapping shrimp: thousands of tiny snaps, each a 1-3 ms burst, scattered at random, high-passed so it sits above the sea
    const cb = c.createBuffer(2, c.sampleRate * 3, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const e = cb.getChannelData(ch); for (let k = 0; k < 240; k++) { const at = Math.floor(Math.random() * (e.length - 200)), a = (0.2 + Math.random() * 0.8) * (Math.random() < 0.1 ? 1 : 0.45), L = 40 + Math.random() * 100; for (let i = 0; i < L; i++) e[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / (L * 0.25)); } }
    const cs = c.createBufferSource(); cs.buffer = cb; cs.loop = true; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200;
    this.crk = c.createGain(); this.crk.gain.value = 0; cs.connect(hp).connect(this.crk).connect(this.master); cs.start();
    // the submersible's motors (only in the deep)
    this.hum = c.createOscillator(); this.hum.type = 'sawtooth'; this.hum.frequency.value = 48; const hl = c.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 140; this.humG = c.createGain(); this.humG.gain.value = 0;
    this.hum.connect(hl).connect(this.humG).connect(this.master); this.hum.start();
    // white noise for the diver's breathing through the regulator
    this.wn = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); { const w = this.wn.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1; }
    this.mode(this.place);
  }
  toggle() { this.on = !this.on; try { localStorage.setItem('duet.ocean.sound', this.on ? '1' : '0'); } catch (e) {} if (!this.on && this.ctx) { this.ctx.suspend(); } else if (this.on) { if (this.ctx) this.ctx.resume(); else this.unlock(); } }
  mode(p) {
    this.place = p; if (!this.ctx) return; const t = this.ctx.currentTime;
    this.lp.frequency.setTargetAtTime(p === 'deep' ? 200 : p === 'blue' ? 420 : p === 'surface' ? 1500 : 560, t, 0.5); this.sea.gain.setTargetAtTime(p === 'ar' ? 0.12 : 0.35, t, 0.5);
    // on the rocky shore the waves above make the sea swell faster and harder
    this.lfo.frequency.setTargetAtTime(p === 'tidepool' ? 0.14 : p === 'surface' ? 0.12 : 0.09, t, 1); this.lfoG.gain.setTargetAtTime(p === 'tidepool' ? 0.2 : 0.1, t, 1);
    this.crk.gain.setTargetAtTime(CRACKLE[p] || 0, t, 0.8);
    for (const [f] of (CALLS[p] || { list: [] }).list) this.load(f); if (p === 'deep') this.load('spermwhale');
    this.nextCall = this.t + 4 + Math.random() * 5;
  }
  load(f) { // fetch and decode one recording, once
    if (this.buf[f] || this.loading[f] || !this.ctx) return; this.loading[f] = true;
    fetch('sounds/' + f + '.mp3').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((a) => new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no))).then((b) => { this.buf[f] = b; }).catch(() => {}).finally(() => { this.loading[f] = false; });
  }
  call(f, vol, far) { // play part of a recording from somewhere around you, a little muffled when far
    const c = this.ctx, b = this.buf[f]; if (!c || !b || !this.on) return false; const t = c.currentTime;
    const len = Math.min(b.duration, 10 + Math.random() * 12), off = Math.max(0, Math.random() * (b.duration - len));
    const s = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
    s.buffer = b; lp.type = 'lowpass'; lp.frequency.value = far ? 1800 + Math.random() * 1500 : 9000;
    const fd = Math.min(1.2, len * 0.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + fd); g.gain.setValueAtTime(vol, t + len - fd); g.gain.linearRampToValueAtTime(0, t + len);
    let node = s.connect(lp).connect(g); if (pan) { pan.pan.value = Math.random() * 1.4 - 0.7; node = node.connect(pan); } node.connect(this.master);
    s.start(t, off, len); return true;
  }
  blip(f0, f1, dur, vol, type = 'sine', at = 0) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  click() { this.blip(1800, 900, 0.06, 0.08, 'triangle'); }
  // the diver breathing: in through the regulator (a rising hiss), out as a rumble of bubbles
  breathIn() {
    const c = this.ctx; if (!c || c.state !== 'running' || !this.on || !this.wn) return; const t = c.currentTime, s = c.createBufferSource(), bp = c.createBiquadFilter(), hp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.wn; bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(800, t); bp.frequency.linearRampToValueAtTime(1500, t + 1.5); hp.type = 'highpass'; hp.frequency.value = 500;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.35); g.gain.setValueAtTime(0.11, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 1.7);
    s.connect(bp).connect(hp).connect(g).connect(this.master); s.start(t, Math.random() * 1.2, 1.8);
  }
  breathOut() {
    const c = this.ctx; if (!c || c.state !== 'running' || !this.on || !this.wn) return; const t = c.currentTime, s = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(), am = c.createGain(), o = c.createOscillator(), og = c.createGain();
    s.buffer = this.wn; lp.type = 'lowpass'; lp.frequency.setValueAtTime(650, t); lp.frequency.linearRampToValueAtTime(380, t + 2);
    o.type = 'square'; o.frequency.setValueAtTime(19, t); o.frequency.linearRampToValueAtTime(13, t + 2); og.gain.value = 0.5; am.gain.value = 0.5; o.connect(og).connect(am.gain); // the gurgle of the bubbles
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.25); g.gain.setValueAtTime(0.16, t + 1.4); g.gain.linearRampToValueAtTime(0, t + 2.1);
    s.connect(lp).connect(am).connect(g).connect(this.master); s.start(t, Math.random() * 0.8, 2.2); o.start(t); o.stop(t + 2.3);
    for (let i = 0; i < 6; i++) { const f = 350 + Math.random() * 700; this.blip(f, f * 1.7, 0.05, 0.03, 'sine', 0.2 + Math.random() * 1.6); } // on the audio clock, so they never outlive the breath
  }
  ping() { // sonar: a clean tone and its echo
    const c = this.ctx; if (!c || !this.on) return; this.blip(1250, 1180, 1.6, 0.07); setTimeout(() => this.blip(1250, 1180, 1.2, 0.025), 900);
  }
  update(dt, place) {
    if (!this.ctx || !this.on) return; this.t += dt; const diver = place && place.mode === 'dive', deep = place && place.deep && !diver; // a diver hears no motors or sonar
    this.humG.gain.setTargetAtTime(deep ? (place.moving ? 0.07 : 0.025) : 0, this.ctx.currentTime, 0.3);
    if (this.t > this.nextBub && !deep && this.place !== 'ar') { this.nextBub = this.t + 0.4 + Math.random() * 2.5; const f = 500 + Math.random() * 900; this.blip(f, f * 1.8, 0.05 + Math.random() * 0.05, 0.03); }
    const C = CALLS[this.place];
    if (C && !deep && this.t > this.nextCall) {
      const [f, v] = C.list[Math.floor(Math.random() * C.list.length)];
      this.nextCall = this.t + (this.call(f, v, true) ? C.gap[0] + Math.random() * (C.gap[1] - C.gap[0]) : 2); // not loaded yet: try again soon
    }
    if (deep && this.t > this.nextPing) { this.nextPing = this.t + 7 + Math.random() * 3; this.ping(); }
    // sperm whales hunt between about 1,000 and 3,000 m: their clicks come through the hull
    if (deep && place.depth > 900 && place.depth < 3200 && this.t > this.nextSperm) this.nextSperm = this.t + (this.call('spermwhale', 0.45, false) ? 20 + Math.random() * 10 : 2);
  }
}
