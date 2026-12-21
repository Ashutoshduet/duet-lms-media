// DUET Ocean Lab 360 · Real 360° photos: not drawn, real. You stand inside a photograph taken under water by a camera
// that sees all round (a photo sphere) and look up, down and behind you, on a phone, a computer or in a headset.
// The photos are from the XL Catlin Seaview Survey: © Underwater Earth / XL Catlin Seaview Survey, CC BY-SA 3.0, from
// Wikimedia Commons (credited on each photo's toast and in credits.html; resized, nothing else changed).
import * as THREE from 'three';
import { base } from './places.js';
import { BASE } from './models.js';

// site id (content.js PLACES real360.sites) → photo file in real360/, a 4096 px copy and a 2048 px copy for phones
export const PHOTOS360 = { heron: 'heron-bommie', ladyelliot: 'lady-elliot' };

export async function real360(ctx) {
  const P0 = base('real360', 'photo360'); P0.noRays = true; P0.photo = true;
  P0.floor = () => -100; // no sea floor to stand on: you only look round
  const geo = new THREE.SphereGeometry(30, 96, 48); geo.scale(-1, 1, 1); // seen from the inside
  const mat = new THREE.MeshBasicMaterial({ color: 0x0b3346, toneMapped: false, depthWrite: false, fog: false }); // deep blue until the photo is in
  const sph = new THREE.Mesh(geo, mat); sph.renderOrder = -10; sph.frustumCulled = false; P0.add(sph);
  const big = (ctx.q ?? 2) >= 2, loader = new THREE.TextureLoader();
  let want = null;
  // One photo in memory at a time: the old one is freed when the new one is in, and the last one when you leave
  // (the photo is marked userData.own so the app's clean-up frees it).
  P0.onSite = (id) => {
    const name = PHOTOS360[id] || PHOTOS360.heron; if (name === want) return; want = name;
    loader.load(BASE + 'real360/' + name + (big ? '-4k' : '-2k') + '.jpg', (tx) => {
      if (sph.userData.dead || want !== name) { tx.dispose(); return; }
      tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.userData.own = true;
      const old = mat.map; mat.map = tx; mat.color.set(0xffffff); mat.needsUpdate = true; if (old) old.dispose();
    }, undefined, () => { if (want === name) want = null; }); // a failed load can be tried again
  };
  const up = P0.update; P0.update = (dt, cam) => { if (cam) sph.position.copy(cam); up(dt, cam); };
  P0.start = { p: new THREE.Vector3(0, -2, 0), yaw: 0, pitch: 0 }; P0.bounds = { r: 0.01, top: -1.99, bottom: -2.01 }; // no swimming here
  return P0;
}
