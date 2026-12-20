// DUET Ocean Lab 360 · the sound of being under water, made in code (no sound files): the low rush of the sea, little
// bubbles, a far-off whale in the open ocean, and in the submersible the hum of its motors and the ping of its sonar.
export class Sound {
  constructor() { this.on = (() => { try { return localStorage.getItem('duet.ocean.sound') !== '0'; } catch (e) { return true; } })(); this.ctx = null; this.place = 'reef'; this.t = 0; this.nextBub = 1; this.nextWhale = 12; this.nextPing = 4; }
  unlock() {
    if (this.ctx || !this.on) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    // the sea: brown noise through a low-pass filter, gently swelling
    const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const n = c.createBufferSource(); n.buffer = buf; n.loop = true; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 520;
    this.sea = c.createGain(); this.sea.gain.value = 0.35; n.connect(this.lp).connect(this.sea).connect(this.master); n.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 0.1; lfo.connect(lg).connect(this.sea.gain); lfo.start();
    // the submersible's motors (only in the deep)
    this.hum = c.createOscillator(); this.hum.type = 'sawtooth'; this.hum.frequency.value = 48; const hl = c.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 140; this.humG = c.createGain(); this.humG.gain.value = 0;
    this.hum.connect(hl).connect(this.humG).connect(this.master); this.hum.start();
    this.mode(this.place);
  }
  toggle() { this.on = !this.on; try { localStorage.setItem('duet.ocean.sound', this.on ? '1' : '0'); } catch (e) {} if (!this.on && this.ctx) { this.ctx.suspend(); } else if (this.on) { if (this.ctx) this.ctx.resume(); else this.unlock(); } }
  mode(p) { this.place = p; if (!this.ctx) return; const t = this.ctx.currentTime; this.lp.frequency.setTargetAtTime(p === 'deep' ? 200 : p === 'blue' ? 420 : 560, t, 0.5); this.sea.gain.setTargetAtTime(p === 'ar' ? 0.12 : 0.35, t, 0.5); }
  blip(f0, f1, dur, vol, type = 'sine') {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  click() { this.blip(1800, 900, 0.06, 0.08, 'triangle'); }
  whale() { // a slow, rising and falling moan, far away
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 600; o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(240, t + 1.4); o.frequency.linearRampToValueAtTime(110, t + 3.6);
    v.frequency.value = 5; vg.gain.value = 6; v.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.8); g.gain.linearRampToValueAtTime(0, t + 3.8);
    o.connect(f).connect(g).connect(this.master); o.start(t); v.start(t); o.stop(t + 4); v.stop(t + 4);
  }
  ping() { // sonar: a clean tone and its echo
    const c = this.ctx; if (!c || !this.on) return; this.blip(1250, 1180, 1.6, 0.07); setTimeout(() => this.blip(1250, 1180, 1.2, 0.025), 900);
  }
  update(dt, place) {
    if (!this.ctx || !this.on) return; this.t += dt; const deep = place && place.deep;
    this.humG.gain.setTargetAtTime(deep ? (place.moving ? 0.07 : 0.025) : 0, this.ctx.currentTime, 0.3);
    if (this.t > this.nextBub && !deep && this.place !== 'ar') { this.nextBub = this.t + 0.4 + Math.random() * 2.5; const f = 500 + Math.random() * 900; this.blip(f, f * 1.8, 0.05 + Math.random() * 0.05, 0.03); }
    if (this.place === 'blue' && this.t > this.nextWhale) { this.nextWhale = this.t + 18 + Math.random() * 20; this.whale(); }
    if (deep && this.t > this.nextPing) { this.nextPing = this.t + 7 + Math.random() * 3; this.ping(); }
  }
}
