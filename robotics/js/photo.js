// DUET Robotics Lab 360: a photo of the finished project, taken from straight above with the same 3D models the bench
// uses (the real-looking board, breadboard, parts and jumper wires), the way Tinkercad Circuits shows a circuit. The
// wiring diagram (diagram.js) draws its labels, wire numbers and the step's glow on top of it.
// The finished bench is built out of sight (diagram.model), photographed once per lesson into a picture (kept for the
// session), and its 3D objects are thrown away again. Works in a headset too (the renderer's XR is set aside for it).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { View } from './view.js';
import * as MD from './models.js';
import { model, frame } from './diagram.js';
import { nextFrame } from './stage.js';

const PHOTOS = new Map(); // lesson id -> Promise<{ url, box, mids }>
const PX_PER_MM = 6;      // a 260 mm bench -> about 1560 px wide
const MAX_PX = 2048, MAX_PX_XR = 1280;

export function photo(app, id) {
  if (!PHOTOS.has(id)) PHOTOS.set(id, take(app, id).catch((e) => { console.warn('photo', id, e); PHOTOS.delete(id); return null; }));
  return PHOTOS.get(id);
}

async function take(app, id) {
  const M = model(id); if (!M) return null;
  const st = app.stage, renderer = st.renderer;
  // a stage of its own for the copy of the bench: same light, its own camera from straight above
  const scene = new THREE.Scene(); scene.environment = st.scene.environment; scene.environmentIntensity = st.scene.environmentIntensity || 1;
  scene.background = new THREE.Color(0xffffff);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-60, 400, 160); scene.add(sun); scene.add(new THREE.HemisphereLight(0xffffff, 0x6b6b6b, 0.35));
  const root = new THREE.Group(); scene.add(root);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000); cam.position.set(0, 900, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  // (looking down with "up" towards −z: x to the right, z down the picture, as the SVG draws it)
  const fake = { root, scene, renderer, camera: cam, light: 1, anim: 0, kick() {} };
  const keep = M.lab.listeners.slice(); const xrOn = renderer.xr.enabled, prevRT = renderer.getRenderTarget(), prevPR = renderer.getPixelRatio(), sm = renderer.shadowMap.enabled;
  let url = null, box = null; const mids = {}; let rt = null, comp = null;
  try { // (everything inside: whatever fails, the renderer gets its headset and shadows back and the copy is thrown away)
    const view = new View(fake, M.lab);
    if (M.lab.def.id !== 'uno') view.setBoard();
    const desk = root.getObjectByName('desk'); if (desk) desk.visible = false; // the white page instead of the table
    for (let k = 0; k < 60 && view.parts.size < M.lab.parts.length; k++) { view.sync(); await nextFrame(); }
    view.sync(); await nextFrame(); await new Promise((r) => setTimeout(r, 350)); // (textures of models built just now)
    // the frame: everything on the bench but the mat (the board, breadboard, parts and wires), with a margin
    const bx = new THREE.Box3(); const add = (o) => { if (o) { o.updateMatrixWorld(true); bx.expandByObject(o); } };
    const onBB = M.lab.parts.some((p) => p.holes && Object.keys(p.holes).length) || M.lab.def.bb || M.wires.some(({ w }) => w.a.startsWith('H:') || w.b.startsWith('H:'));
    for (const o of root.children) { if (o === view.bench || (o === view.bb && !onBB) || !o.visible) continue; add(o); } // (all of it: the parts' merged pieces too)
    if (!onBB && view.bb) view.bb.visible = false;
    const fb = frame(id); bx.expandByPoint(new THREE.Vector3(fb[0] + 7, 0, fb[1] + 7)).expandByPoint(new THREE.Vector3(fb[0] + fb[2] - 7, 0, fb[1] + fb[3] - 7)); // (the labels' room too)
    const MG = 6; const x0 = bx.min.x - MG, z0 = bx.min.z - MG, W = bx.max.x - bx.min.x + 2 * MG, H = bx.max.z - bx.min.z + 2 * MG; box = [x0, z0, W, H];
    cam.left = x0; cam.right = x0 + W; cam.top = -z0; cam.bottom = -(z0 + H); cam.updateProjectionMatrix();
    // where each wire is highest: the middle of its arc, seen from above (for its number on the drawing)
    for (const [uid, o] of view.wires) {
      let best = null, by = -Infinity; const v = new THREE.Vector3();
      o.updateMatrixWorld(true);
      o.traverse((m) => { const pos = m.geometry && m.geometry.attributes && m.geometry.attributes.position; if (!pos) return; for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); if (v.y > by) { by = v.y; best = [v.x, v.z]; } } });
      if (best) mids[uid] = best;
    }
    // the picture: drawn through the same tone mapping as the bench, into a picture of its own (smaller in a headset:
    // the copy back from the GPU must not hold up the headset's frames)
    const maxPx = renderer.xr.isPresenting ? MAX_PX_XR : MAX_PX;
    let w = Math.round(W * PX_PER_MM), h = Math.round(H * PX_PER_MM); const k = Math.min(1, maxPx / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    renderer.xr.enabled = false; renderer.shadowMap.enabled = false;
    rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    comp = new EffectComposer(renderer, rt); comp.renderToScreen = false; comp.setPixelRatio(1); comp.setSize(w, h);
    comp.addPass(new RenderPass(scene, cam)); comp.addPass(new OutputPass());
    comp.render();
    const out = comp.readBuffer; const buf = new Uint8Array(w * h * 4); // (OutputPass swaps: its result is in readBuffer)
    const rt8 = new THREE.WebGLRenderTarget(w, h); // (read back as 8-bit: copy the result there first)
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: out.texture, toneMapped: false }));
    const qs = new THREE.Scene(); qs.add(q); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    try { renderer.setRenderTarget(rt8); renderer.render(qs, qc); renderer.readRenderTargetPixels(rt8, 0, 0, w, h, buf); } finally { rt8.dispose(); q.geometry.dispose(); q.material.dispose(); }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); const img = cx.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); // (WebGL rows are bottom-up)
    cx.putImageData(img, 0, 0); url = cv.toDataURL('image/jpeg', 0.86);
  } finally {
    renderer.setRenderTarget(prevRT); renderer.xr.enabled = xrOn; renderer.shadowMap.enabled = sm; renderer.setPixelRatio(prevPR);
    if (comp && comp.dispose) comp.dispose(); if (rt) rt.dispose();
    MD.dispose(root); M.lab.listeners = keep; // (the copy of the bench forgets this view)
    scene.clear(); st.kick && st.kick();
  }
  return url ? { url, box, mids } : null;
}
