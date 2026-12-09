// DUET classroom for Science Lab 360, Maths Lab 360 and Human Body 360: quizzes and the picture of the student's view.
// science/js/classroom.js is the master copy; body/js/classroom.js is a copy kept in step by the pre-commit hook.
//
// A teacher opens the class page (duet-lms-media/class/) and gets a 4-digit class code. Each student types the code and
// a roll number in the app (keypad in the headset). The link to the teacher's page is classnet.js (all six apps): what
// the student is doing (activity, step, VR or screen, battery), a raised hand, a small picture of the view (only while
// the teacher's page asks, direct link only), every quiz and activity result (kept on the device until confirmed).
// The teacher's page sends: "eyes on me" (pause), open an activity, start a quiz, a message, a language, end class.
import * as THREE from 'three';

// the link itself (direct WebRTC, or the relay when a school network blocks that) is in classnet.js, shared by all six apps
export { CLASS_VER, classPeerId, ICE, cstore, loadPeer, ClassLink, PRESETS, cleanRoll, cleanCode, APP_NAMES, APPS, RELAY_ONLY } from './classnet.js';

// ---------------------------------------------------------------- a quiz: questions with 3 or 4 choices, answered one by one
// q: { q: {en,hi,hg}, opts: [{en,hi,hg}…], right: index, kind, img? , part? }
export class QuizRun {
  constructor(meta, questions) {
    this.meta = meta; // { id, title: {en,hi,hg}, kind: 'activity'|'chapter'|'parts' }
    this.qs = questions; this.i = 0; this.picks = []; this.t0 = Date.now(); this.state = 'ask'; // ask → shown (after a pick) → … → done
  }
  get cur() { return this.qs[this.i]; }
  get score() { return this.picks.filter((p, i) => p === this.qs[i].right).length; }
  pick(k) { if (this.state !== 'ask') return false; this.picks[this.i] = k; this.state = 'shown'; return k === this.cur.right; }
  next() { if (this.state !== 'shown') return; if (this.i + 1 < this.qs.length) { this.i++; this.state = 'ask'; } else { this.state = 'done'; this.t1 = Date.now(); } }
  result(lang = 'en') {
    const T = (o) => (o && (o.en || o[lang])) || '', TL = (o) => (o && (o[lang] || o.en)) || ''; const both = lang !== 'en';
    return { kind: 'quiz', id: this.meta.id, title: T(this.meta.title), qkind: this.meta.kind, score: this.score, total: this.qs.length, secs: Math.round(((this.t1 || Date.now()) - this.t0) / 1000), lang,
      items: this.qs.map((q, i) => { const p = this.picks[i] == null ? null : q.opts[this.picks[i]], r = q.opts[q.right];
        const it = { q: T(q.q), pick: p ? T(p) : '', right: T(r), ok: this.picks[i] === q.right };
        if (both) Object.assign(it, { lq: TL(q.q), lpick: p ? TL(p) : '', lright: TL(r) }); return it; }) };
  }
}
// shuffle a question's choices (the right one moves with them); deterministic for a seed
export function shuffled(arr, seed = Math.random() * 1e9) {
  const a = arr.slice(); let s = Math.floor(seed) % 2147483647 || 1;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function makeQ(q, right, wrong, extra = {}, seed) {
  const opts = shuffled([right, ...wrong.slice(0, 3)], seed);
  return { q, opts, right: opts.indexOf(right), ...extra };
}

// a JPEG under 16 000 characters: PeerJS (1.5) drops a JSON message of 16 300 bytes or more ("message too big")
// (a big, busy picture – the classroom board's 640×360 – that does not fit even at low quality is sent smaller)
// The board's bigger picture: WebP first where the browser makes it (Chromium, Meta Quest Browser: about a third smaller);
// when a busy view does not fit even so, the next pictures skip it for a while (no time spent on a picture that is not sent).
const WEBP = { miss: 0, n: 0 };
const smallJpeg = (cv) => {
  if (cv.width >= 600 && (WEBP.miss < 2 || ++WEBP.n % 12 === 0)) {
    for (const q of [0.55, 0.35]) { const d = cv.toDataURL('image/webp', q); if (d.startsWith('data:image/webp') && d.length < 16000) { WEBP.miss = 0; return d; } }
    WEBP.miss++;
  }
  for (const q of [0.62, 0.45, 0.3, 0.2]) { const d = cv.toDataURL('image/jpeg', q); if (d.length < 16000) return d; }
  if (cv.width < 400) return null; const c2 = document.createElement('canvas'); c2.width = Math.round(cv.width * 0.75); c2.height = Math.round(cv.height * 0.75);
  c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); for (const q of [0.45, 0.3, 0.2]) { const d = c2.toDataURL('image/jpeg', q); if (d.length < 16000) return d; } return null;
};
// ---------------------------------------------------------------- what the student sees, as a small JPEG (for the teacher's screen)
const SNAP = { rt: null, cv: null, cam: new THREE.PerspectiveCamera(70, 16 / 9, 0.02, 60), px: null };
export function snapView(renderer, scene, camera, w = 192, h = 108) {
  try {
    if (!SNAP.rt || SNAP.rt.width !== w) { if (SNAP.rt) SNAP.rt.dispose(); SNAP.rt = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace }); SNAP.px = new Uint8Array(w * h * 4); SNAP.cv = document.createElement('canvas'); SNAP.cv.width = w; SNAP.cv.height = h; }
    const xr = renderer.xr, live = xr.enabled && xr.isPresenting; const src = live ? xr.getCamera() : camera;
    const C = SNAP.cam; src.updateMatrixWorld(); C.position.setFromMatrixPosition(src.matrixWorld); C.quaternion.setFromRotationMatrix(new THREE.Matrix4().extractRotation(src.matrixWorld));
    C.fov = live ? 80 : camera.fov; C.aspect = w / h; C.near = 0.02; C.far = 60; C.updateProjectionMatrix(); C.updateMatrixWorld(true);
    const prev = renderer.getRenderTarget(), en = xr.enabled, sh = renderer.shadowMap.autoUpdate;
    xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(SNAP.rt); renderer.clear(); renderer.render(scene, C);
    renderer.readRenderTargetPixels(SNAP.rt, 0, 0, w, h, SNAP.px);
    renderer.setRenderTarget(prev); xr.enabled = en; renderer.shadowMap.autoUpdate = sh;
    const X = SNAP.cv.getContext('2d'), im = X.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(SNAP.px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); // the picture comes out upside down
    X.putImageData(im, 0, 0); return smallJpeg(SNAP.cv);
  } catch (e) { return null; }
}
