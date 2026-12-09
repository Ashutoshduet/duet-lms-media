// DUET Robotics Lab 360 – "Hand in to my LMS" (Build 17, Hand-in 2.0). The lab never signs in to the LMS and never sees an LMS
// cookie or token: on the student's tap it opens the LMS's own hand-in page (duetpower.in/lms/handin.html) with this page's
// address after #from=, waits for that window to say "ready" from exactly the LMS's address, and then gives it the work by
// postMessage to that address only – the sketch (.ino, or .py for a Python board) and a picture of the bench. The student
// picks the lesson and confirms inside the LMS; all the lab hears back is "done" or "cancelled".
import { t, L } from './i18n.js';
import { BY_ID } from './lessons.js';

const PROD_LMS = 'https://duetpower.in';
/** where the LMS is: on duetpower.in the same website; a local test copy (127.0.0.1 / localhost) names its LMS port with
    ?lmsport=; everywhere else (GitHub Pages, …) duetpower.in */
export function lmsOrigin(loc = location) {
  if (/(^|\.)duetpower\.in$/.test(loc.hostname) && loc.protocol === 'https:') return loc.origin;
  if (/^(127\.0\.0\.1|localhost)$/.test(loc.hostname)) { const p = new URLSearchParams(loc.search).get('lmsport') || ''; return /^\d{2,5}$/.test(p) ? `http://${loc.hostname}:${p}` : ''; }
  return PROD_LMS;
}
/** a file name the LMS keeps (letters, numbers, spaces, . _ ( ) -) */
export function safeName(s, ext) { const b = String(s || '').replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'robotics-lab'; return `${b}.${ext}`; }
/** a picture of the bench as the student sees it now (drawn once more, read at once – before the browser shows the frame) */
function benchPicture(app) {
  try {
    const st = app.stage, r = st.renderer; if (!r || (r.xr && r.xr.isPresenting)) return null;
    r.render(st.scene, st.camera);
    const src = r.domElement, k = Math.min(1, 1600 / Math.max(src.width, src.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    const b64 = c.toDataURL('image/jpeg', 0.85).split(',')[1] || ''; const bin = atob(b64); const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.length > 2000 ? u.buffer : null;
  } catch (e) { return null; }
}
/** what is handed in: the code and the bench, at the moment of the tap */
export function collect(app) {
  const lesson = app.mode === 'lesson' && app.lessonId && BY_ID[app.lessonId] ? BY_ID[app.lessonId] : null;
  const title = lesson ? (lesson.title && (lesson.title.en || lesson.title)) : 'Free build';
  const py = !!(app.editor && app.editor.mode);
  const code = new TextEncoder().encode(String((app.editor && app.editor.value) || '')).buffer;
  const shot = benchPicture(app);
  return { channel: 'duet-handin', type: 'work', v: 1, app: 'lab360', title: String(title).slice(0, 60),
    files: code.byteLength ? [{ name: safeName(title, py ? 'py' : 'ino'), data: code }] : [], shot: shot ? { type: 'image/jpeg', data: shot } : null };
}
export function installHandIn(app) {
  const btn = document.getElementById('b-handin'); if (!btn) return;
  // inside the DUET Android app (window.DuetNative) there is no second window: window.open would send the LMS page to the
  // phone's browser, which cannot hear back from the app – so the button is not shown there (Google Play, Dec 2026)
  const lms = lmsOrigin(); if (!lms || (typeof window !== 'undefined' && window.DuetNative)) { btn.hidden = true; return; }
  let live = null;   // one hand-in at a time
  btn.onclick = () => {
    if (live) live.stop();
    const lang = L.lang === 'hg' ? 'hng' : L.lang;
    // (opened at once, in the tap itself: a window opened later is blocked as a pop-up)
    const w = window.open(`${lms}/lms/handin.html#from=${encodeURIComponent(location.origin)}&lang=${lang}`, 'duet-handin');
    if (!w) { app.toast(t('hiBlocked'), 'bad', 7000); return; }
    const work = collect(app); let sent = false;
    const stop = () => { removeEventListener('message', on); clearTimeout(timer); if (live && live.stop === stop) live = null; };
    const on = (e) => {
      if (e.source !== w || e.origin !== lms) return;   // only that window, only from the LMS's address
      const m = e.data; if (!m || m.channel !== 'duet-handin' || m.v !== 1) return;
      if (m.type === 'ready' && !sent) {
        if (!work.files.length && !work.shot) { app.toast(t('hiNothing'), 'bad'); stop(); return; }
        sent = true; w.postMessage(work, lms); app.toast(t('hiOpen'), '', 6000);
      } else if (m.type === 'done') { app.toast(t('hiDone'), '', 6000); stop(); }
      else if (m.type === 'cancel') stop();
    };
    addEventListener('message', on); const timer = setTimeout(stop, 15 * 60000);
    live = { stop };
  };
}
