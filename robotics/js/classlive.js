// DUET Robotics Lab 360 in the teacher's live class (class/ page; classlite.js and classnet.js are the shared copies).
// 👥 in the top bar (in the headset: the 👥 tab of the panel): join with the 4-digit class code and a roll number. The
// teacher's page sees the lesson and its step, VR or screen, battery and a raised hand, and can open any lesson here.
// A finished lesson (with its stars and score from the school layer) is kept on the device and sent to the teacher.
// Privacy: only the roll number is sent, never the name of the student's profile (that stays on the device); in a
// headset the class runs only on the direct link (no relay through a server), as the headset rule asks. A headset is
// known by its browser name, and also by WebXR: any device that can start immersive VR counts as one (a Quest in
// "desktop view" has a desktop browser name). The relay also stops at once when VR starts on any device.
import * as THREE from 'three';
import { L } from './i18n.js';
import { BY_ID } from './lessons.js';

const UA_HEADSET = /OculusBrowser|Quest|Pico|Vive|Wolvic/i.test(navigator.userAgent || '');
let vrDevice = false; // set once the browser says it can start immersive VR

export function installClass(app) {
  import('./classlite.js').then(({ ClassLite }) => {
    const st = app.stage;
    // (asked before every relay request: false in a headset, on a device that can start VR, and while in VR)
    const relayOk = () => !UA_HEADSET && !vrDevice && !(app.xr && app.xr.session) && !st.renderer.xr.isPresenting;
    const cl = app.cls = new ClassLite({
      app: 'robotics', relay: relayOk, THREE, renderer: st.renderer, scene: st.scene, camera: st.camera, mount: document.querySelector('#tools'),
      lang: () => L.lang, setLang: (l) => app.setLang(l),
      defaultRoll: () => { const s = app.school && app.school.state; const p = s && s.profiles && s.profiles[s.me]; return (p && p.roll) || ''; },
      status: () => {
        const r = app.rt; if (app.mode !== 'lesson' || !r.lesson) return { act: 'free', mode: 'Free build' };
        return { act: app.lessonId, step: r.i, of: r.lesson.steps.length, state: r.complete ? 'finished' : app.lab.mcu.state === 'running' ? 'running' : '' };
      },
      open: (id) => { if (id === 'free') { app.openFree(); return app.mode === 'free'; } if (!BY_ID[id]) return false; app.openLesson(id); if (app.xr && app.xr.ui) app.xr.ui.tab = 'step'; return app.lessonId === id; },
      titleOf: (id) => (BY_ID[id] ? BY_ID[id].title[L.lang] || BY_ID[id].title.en : id),
      // Build 23: the teacher leads the class – the same lesson step (the step's parts glow on the bench, as always)
      goStep: (i) => { const r = app.rt; if (app.mode === 'lesson' && r.lesson && i !== r.i) { r.go(i); app.afterStep(); if (app.xr && app.xr.ui) app.xr.ui.tab = 'step'; } },
      freeze: () => { if (app.stage.kick) app.stage.kick(); },
      dirty: () => { if (app.stage.kick) app.stage.kick(); },
    });
    // a finished lesson: after the school layer has scored it (stars, score, active time)
    const done = app.onLessonComplete.bind(app);
    app.onLessonComplete = (lesson) => {
      done(lesson);
      const at = app.school && app.school.attempt; const mine = at && at.id === lesson.id && at.done;
      cl.done({ id: lesson.id, title: lesson.title.en, steps: lesson.steps.length, done: lesson.steps.length, ok: true, secs: mine ? at.t : 0, stars: mine ? at.st : undefined, score: mine ? at.sc : undefined, total: mine ? 100 : undefined });
    };
    const fr = app.frame.bind(app); app.frame = (dt) => { fr(dt); try { cl.frame(dt); } catch (e) {} };
    // leave the relay the moment it is no longer allowed (VR started, or the device turned out to be a headset)
    const check = () => { if (cl.link.via === 'relay' && !relayOk()) cl.link.dropRelay(); };
    try { st.renderer.xr.addEventListener('sessionstart', check); } catch (e) {}
    if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then((v) => { if (v) { vrDevice = true; check(); cl.refresh(); } }).catch(() => {});
  }).catch(() => {});
}
