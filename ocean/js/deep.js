// DUET Ocean Lab 360 · Dive to the Deep. You sit in a submersible like India's Matsya-6000 and go down from the surface to
// the Challenger Deep, stopping on the way. You stay at the middle of the scene (y ≈ 0); the depth is the height of the
// sea surface above you (U.uSurf), so the light, the water's colour, the pressure and the animals all follow the depth.
// Everything at a given depth sits at world y = uSurf − depth, so it rises past the windows as you sink.
import * as THREE from 'three';
import { U, uwMat, makeBubbles } from './water.js';
import { scan } from './models.js';
import { School } from './school.js';
import { creature } from './places.js';
import { STOPS } from './content.js';
import * as P from './proc.js';

const { TAU, rng, fbm } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export async function deep(ctx) {
  const Qm = ctx.q, r = rng(71);
  const group = new THREE.Group(); group.name = 'place-deep';
  const P0 = { id: 'deep', group, animals: [], ticks: [], schools: [], water: 'deep', deep: true, finds: ['jellyfish', 'lantern', 'blackchin', 'squid', 'angler', 'atolla', 'vent', 'tubeworm', 'shrimp', 'nodules', 'cucumber', 'brittlestar', 'dumbo', 'snailfish', 'amphipod'] };
  P0.depth = 2; P0.target = 2; P0.stop = 0; P0.lamp = 0; P0.lampOn = true;
  P0.start = { p: V(0, 0, 0), yaw: 0, pitch: -0.05 }; P0.bounds = { r: 3, top: 1.5, bottom: -1.5 };
  P0.floor = () => -1e5;
  // things anchored at a depth: { obj, d } → obj.position.y = uSurf − d + its own offset
  const anchored = []; const at = (obj, d, x, y, z) => { obj.userData.base = V(x, y, z); obj.userData.d = d; anchored.push(obj); group.add(obj); return obj; };
  P0.animal = (id, obj, r2, yc = 0) => { P0.animals.push({ id, obj, r: r2, yc }); return obj; };

  // --- sunlit: a few jellyfish near the top
  for (let i = 0; i < 3; i++) { const j = scan('jellyfish', { motion: 'pulse', amp: 0.16, rate: 0.45, transparent: true, opacity: 0.6, double: true, emissive: 0x1a2a38, depthWrite: false, centreY: true });
    at(j, 25 + i * 18, (r() - 0.5) * 6, 0, -4 - r() * 5); P0.ticks.push((dt) => j.tick(dt)); P0.animal('jellyfish', j, 0.35); }
  // --- twilight (300–700 m): a school of lanternfish with blue lights, squid, a blackchin
  const lanternEm = P.canvasTex(256, 160, (x, W, H) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#9fe0ff';
    for (let i = 0; i < 12; i++) for (const v of [0.08, 0.82]) { x.beginPath(); x.arc(W * (0.15 + i * 0.065), H * 0.9 * v + 4, 3, 0, TAU); x.fill(); } });
  const lantern = new School({ geo: P.fishGeo('slim', 0.09), map: P.fishTex('lantern'), emissiveMap: lanternEm, emissive: 0x66ccff, glow: 1.5, n: [60, 100, 140][Qm], centre: V(0, 0, -6), path: (t) => V(Math.cos(t * 0.1) * 4, Math.sin(t * 0.3) * 0.6, Math.sin(t * 0.1) * 3), shape: [3, 1.5, 2.2], speed: 0.5, avoid: 1.5, len: 0.09 });
  const lanternHold = new THREE.Group(); lanternHold.add(lantern.mesh); at(lanternHold, 504, 0, 0, 0); P0.schools.push({ s: lantern, hold: lanternHold });
  P0.animals.push({ id: 'lantern', school: lantern, r: 3, hold: lanternHold });
  for (let i = 0; i < 3; i++) { const s = scan('squid', { motion: 'swim', amp: 0.05, rate: 1.1 }); at(s, i ? 503.3 + i * 0.4 : 300, -1.6 + i * 1.8, 0, -2.8 - i * 0.6); P0.ticks.push((dt) => { s.tick(dt); s.rotation.y = Math.sin(U.uTime.value * 0.2 + i) * 0.5; }); P0.animal('squid', s, 0.3); }
  for (let i = 0; i < 2; i++) { const b = scan('lanternfish', { motion: 'swim', amp: 0.08, rate: 1.5, k: 1.4 }); at(b, 503.4 + i * 0.5, 1.0 - i * 1.8, 0, -2.2 - i * 0.4); P0.ticks.push((dt) => { b.tick(dt); b.userData.base.x += Math.sin(U.uTime.value * 0.3 + i) * dt * 0.1; }); P0.animal('blackchin', b, 0.12); }
  // --- midnight (1,000 m): anglerfish with glowing lures, alarm jellyfish flashing blue
  const glowTex = P.canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(160,240,255,0.8)'); g.addColorStop(1, 'rgba(0,80,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const glowSprite = (col, s) => { const m = new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }); const sp = new THREE.Sprite(m); sp.scale.setScalar(s); return sp; };
  for (let i = 0; i < 2; i++) {
    const g = P.anglerGeo(0.18 * (1 + i * 0.3)); const a = creature(g, { map: P.anglerTex(), motion: 'swim', amp: 0.06, rate: 0.6, side: THREE.DoubleSide, caus: 0 });
    const lure = glowSprite(0x9ff2ff, 0.12); lure.position.copy(g.userData.lure); a.add(lure); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8ffff })); bulb.position.copy(g.userData.lure); a.add(bulb);
    at(a, 1000.2 + i * 0.5, -0.6 + i * 1.4, 0, -1.6 - i * 0.8); a.rotation.y = 0.6 - i * 1.6; P0.ticks.push((dt) => { a.tick(dt); lure.material.opacity = 0.75 + 0.25 * Math.sin(U.uTime.value * 2 + i); }); P0.animal('angler', a, 0.15);
  }
  for (let i = 0; i < [3, 4, 6][Qm]; i++) {
    const j = scan('jellyfish', { motion: 'pulse', amp: 0.2, rate: 0.5, transparent: true, opacity: 0.7, double: true, emissive: 0x200408, depthWrite: false, centreY: true, k: 0.4 });
    // the alarm: a ring of blue flashes
    const ring = new THREE.Group(); for (let k = 0; k < 10; k++) { const s = glowSprite(0x3a8cff, 0.06); s.position.set(Math.cos(k / 10 * TAU) * 0.09, 0.03, Math.sin(k / 10 * TAU) * 0.09); ring.add(s); } j.add(ring);
    at(j, 1000.5 + i * (i % 2 ? 1.2 : -0.9), (r() - 0.5) * 5, 0, -2.5 - r() * 3); const ph = r() * 10;
    P0.ticks.push((dt) => { j.tick(dt); const t = U.uTime.value + ph; ring.rotation.y += dt * 2; const f = Math.max(0, Math.sin(t * 1.7)) ** 6; ring.children.forEach((s, k) => { s.material.opacity = f * (0.5 + 0.5 * Math.sin(t * 9 + k)); }); });
    j.traverse((m) => { if (m.isMesh) m.material.color && m.material.color.setHex(0xa02030); }); P0.animal('atolla', j, 0.25);
  }
  // --- a hydrothermal vent field at 2,500 m: black smokers, tube worms, shrimp
  const ventFloor = 2500;
  const ventRock = uwMat({ map: P.rockTex('deep', 9), caus: 0, lampMul: 1.2 });
  const floorPatch = (d, kind, size = 70, seg = 70) => {
    const map = kind === 'mud' ? P.canvasTex(512, 512, (x, W, H) => { const im = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const n = fbm(i / 40, j / 40, d * 0.01, 3) * 0.5 + 0.5, k = (j * W + i) * 4; const v = 70 + n * 50; im.data[k] = v; im.data[k + 1] = v * 0.92; im.data[k + 2] = v * 0.8; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); }, { repeat: [8, 8] }) : P.rockTex('deep', d % 13);
    if (kind !== 'mud') { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(10, 10); }
    const h = kind === 'ridge' ? (x, z) => fbm(x * 0.08, 0.5, z * 0.08, 4) * 4 + Math.max(0, -z * 0.12) : kind === 'trench' ? (x, z) => fbm(x * 0.06, 2.5, z * 0.06, 3) * 2 + Math.max(0, -z - 10) * 0.9 : (x, z) => fbm(x * 0.05, 1.5, z * 0.05, 2) * 0.6;
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const m = new THREE.Mesh(g, uwMat({ map, caus: 0, lampMul: 1 })); m.userData.h = h; return m;
  };
  const fV = floorPatch(ventFloor, 'ridge'); at(fV, ventFloor + 3.2, 0, 0, 0);
  const smoke = [];
  for (const [x, z, h] of [[-2.5, -7, 6], [3, -10, 8], [0.5, -14, 5]]) {
    const v = new THREE.Mesh(P.ventGeo(h, (x * 7) | 0), ventRock); v.position.set(x, fV.userData.h(x, z) - 0.2, z); fV.add(v);
    const tw = creature(P.tubewormGeo((x * 3) | 0, [14, 20, 28][Qm]), { map: P.tubewormTex(), motion: 'sway', axis: [0, 1, 0], half: 1.5, amp: 0.04, rate: 0.4, side: THREE.FrontSide, caus: 0 });
    tw.children[0].material.userData.u.uCtr.value.set(0, 0, 0); tw.position.set(x + 1.4, fV.userData.h(x + 1.4, z + 1) - 0.05, z + 1); fV.add(tw);
    smoke.push(V(x, fV.userData.h(x, z) + h - 0.3, z));
  }
  P0.animal('vent', (() => { const o = new THREE.Object3D(); o.position.set(-2.5, fV.userData.h(-2.5, -7) + 3, -7); fV.add(o); return o; })(), 2.2);
  P0.animal('tubeworm', (() => { const o = new THREE.Object3D(); o.position.set(-1.1, fV.userData.h(-1.1, -6) + 0.8, -6); fV.add(o); return o; })(), 0.9);
  // black smoke: dark puffs rising and spreading from each chimney
  const smokeGeo = new THREE.BufferGeometry(); const nS = 240, sp = new Float32Array(nS * 3), ss = new Float32Array(nS * 2);
  for (let i = 0; i < nS; i++) { const s0 = smoke[i % smoke.length]; sp.set([s0.x, s0.y, s0.z], i * 3); ss[i * 2] = Math.random(); ss[i * 2 + 1] = Math.random(); }
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); smokeGeo.setAttribute('seed', new THREE.BufferAttribute(ss, 2)); smokeGeo.boundingSphere = new THREE.Sphere(V(), 1e6);
  const smokeMat = new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uLamp; uniform vec3 uCamFwd; attribute vec2 seed; varying float vA; varying vec3 vC;
      void main(){ float t = fract(uTime / (5.0 + seed.x * 3.0) + seed.y); vec3 p = position + vec3((seed.x - 0.5) * t * 2.5 + sin(t * 6.0 + seed.y * 9.0) * 0.3, t * 7.0, (seed.y - 0.5) * t * 2.5);
        vec4 w = modelMatrix * vec4(p, 1.0); vec4 mv = viewMatrix * w; float L = -mv.z; gl_Position = projectionMatrix * mv; gl_PointSize = clamp((0.4 + t * 2.0) * 500.0 / max(L, 0.5), 2.0, 160.0);
        float cone = smoothstep(0.7, 0.97, dot(normalize(w.xyz - cameraPosition), uCamFwd)); vC = vec3(0.12, 0.11, 0.1) * (0.15 + uLamp * (0.1 + cone) / (1.0 + 0.04 * L * L)) + vec3(0.5, 0.18, 0.02) * (1.0 - smoothstep(0.0, 0.08, t)) * 0.6;
        vA = smoothstep(0.0, 0.05, t) * (1.0 - t) * 0.55; }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const smokePts = new THREE.Points(smokeGeo, smokeMat); smokePts.frustumCulled = false; fV.add(smokePts);
  const shrimp = new School({ geo: P.fishGeo('slim', 0.05), map: P.fishTex('shrimp'), n: [40, 70, 100][Qm], centre: V(-2.5, 0, -7), path: (t) => V(Math.cos(t * 0.3) * 0.8, Math.sin(t * 0.5) * 0.5, Math.sin(t * 0.3) * 0.8), shape: [1.4, 1.6, 1.4], speed: 0.3, avoid: 0.8, len: 0.05, amp: 0.3 });
  const shrimpHold = new THREE.Group(); shrimpHold.add(shrimp.mesh); at(shrimpHold, ventFloor - 0.5, 0, 0, 0); P0.schools.push({ s: shrimp, hold: shrimpHold }); P0.animals.push({ id: 'shrimp', school: shrimp, r: 1.6, hold: shrimpHold });
  // --- the abyssal plain (4,500 m and 6,000 m): soft mud, nodules, sea cucumbers, brittle stars, a dumbo octopus
  for (const fd of [4500, 6000]) {
    const f = floorPatch(fd, 'mud'); at(f, fd + 2.6, 0, 0, 0);
    const nod = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.06, 0), uwMat({ color: 0x2a2420, caus: 0 }), [200, 400, 700][Qm]); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < nod.count; i++) { const x = (r() - 0.5) * 30, z = (r() - 0.5) * 30 - 4; Q.setFromEuler(E.set(r() * 3, r() * 3, r() * 3)); const s = 0.5 + r() * 1.2; M.compose(V(x, f.userData.h(x, z) + 0.01, z), Q, V(s, s * 0.6, s)); nod.setMatrixAt(i, M); }
    nod.computeBoundingSphere(); f.add(nod);
    const nr = new THREE.Object3D(); nr.position.set(0.6, f.userData.h(0.6, -2.4) + 0.05, -2.4); f.add(nr); P0.animal('nodules', nr, 0.5);
    for (let i = 0; i < 3; i++) { const c = creature(P.cucumberGeo(0.25), { color: 0xf09ab0, transparent: true, opacity: 0.75, motion: 'swim', amp: 0.08, rate: 0.25, caus: 0, depthWrite: false, emissive: 0x1a0408 });
      c.position.set(-2 + i * 1.8, f.userData.h(-2 + i * 1.8, -3 - i) + 0.08 + (i === 1 ? 0.6 : 0), -3 - i); c.rotation.y = r() * TAU; f.add(c); P0.ticks.push((dt) => c.tick(dt)); P0.animal('cucumber', c, 0.18); }
    for (let i = 0; i < 2; i++) { const b = scan('brittlestar', { k: 1.1 }); b.position.set(1.5 - i * 3.4, f.userData.h(1.5 - i * 3.4, -1.6 - i), -1.6 - i); b.rotation.y = r() * TAU; f.add(b); P0.animal('brittlestar', b, 0.2, 0.02); }
    if (fd === 6000) { const du = creature(P.dumboGeo(0.3), { map: P.dumboTex(), motion: 'flap', axis: [0, 0, 1], sideAx: [1, 0, 0], half: 0.3, amp: 0.4, rate: 0.6, side: THREE.DoubleSide, caus: 0 });
      du.children[0].material.userData.u.uCtr.value.set(0, 0.35, 0); f.add(du); const ph = r() * 10; P0.ticks.push((dt) => { du.tick(dt); const t = U.uTime.value * 0.15 + ph; du.position.set(Math.sin(t) * 1.8, f.userData.h(0, -3) + 1.0 + Math.sin(t * 2.3) * 0.25, -3 + Math.cos(t) * 1.2); du.rotation.y = -t; }); P0.animal('dumbo', du, 0.3); }
  }
  // --- the trench (8,000 m): snailfish over pale mud; Challenger Deep (10,935 m): amphipods
  const fT = floorPatch(8000, 'mud'); at(fT, 8002.4, 0, 0, 0);
  const snailMat = { map: P.fishTex('snail'), transparent: true, opacity: 0.82, motion: 'swim', amp: 0.12, rate: 0.7, caus: 0, depthWrite: true };
  for (let i = 0; i < 5; i++) { const s = creature(P.snailfishGeo(0.25), snailMat); fT.add(s); const ph = r() * 10, R = 1.2 + r() * 2;
    P0.ticks.push((dt) => { s.tick(dt); const t = U.uTime.value * 0.12 + ph; s.position.set(Math.cos(t) * R, fT.userData.h(0, -4) + 0.4 + Math.sin(t * 3) * 0.15, -4 + Math.sin(t) * R * 0.7); s.rotation.y = -t - Math.PI / 2; }); P0.animal('snailfish', s, 0.18); }
  const fC = floorPatch(10935, 'mud'); at(fC, 10937.4, 0, 0, 0);
  for (const [hold, d] of [[fT, 8000], [fC, 10935]]) {
    const amp = new School({ geo: P.fishGeo('round', 0.035), map: P.fishTex('shrimp'), n: [40, 60, 90][Qm], centre: V(0.5, hold.userData.h(0, -3) + 0.35, -3), path: (t) => V(Math.cos(t * 0.4) * 0.6, Math.sin(t * 0.7) * 0.1, Math.sin(t * 0.4) * 0.6), shape: [1.2, 0.25, 1.2], speed: 0.2, avoid: 0.6, len: 0.035, amp: 0.4 });
    hold.add(amp.mesh); P0.schools.push({ s: amp, hold }); P0.animals.push({ id: 'amphipod', school: amp, r: 1.2, hold });
  }
  for (let i = 0; i < 2; i++) { const c = creature(P.cucumberGeo(0.2), { color: 0xf5c0c8, transparent: true, opacity: 0.7, motion: 'swim', amp: 0.08, rate: 0.25, caus: 0, depthWrite: false }); c.position.set(-1.2 + i * 2.6, fC.userData.h(-1.2 + i * 2.6, -2.6) + 0.06, -2.6); fC.add(c); P0.ticks.push((dt) => c.tick(dt)); P0.animal('cucumber', c, 0.15); }

  // bubbles streaming up past the hull while you move
  const bub = makeBubbles([V(-0.9, -1.2, -1.2), V(0.9, -1.2, -1.2), V(0, -1.4, 0.8)], 120); bub.material.uniforms.uRise.value = 3; group.add(bub);

  // ---- the dive itself
  const stopsAt = STOPS.map((s) => s.d);
  P0.goStop = (i) => { P0.stop = Math.max(0, Math.min(STOPS.length - 1, i)); P0.target = Math.max(2, stopsAt[P0.stop]); };
  P0.update = (dt, cam) => {
    // ease towards the target depth; long legs go faster (a real dive takes hours: here a few seconds per stop)
    const now = performance.now(), rdt = Math.min(0.5, (now - (P0._t || now)) / 1000); P0._t = now; // real time, even when frames are slow
    const diff = P0.target - P0.depth; const v = Math.sign(diff) * Math.min(Math.abs(diff) * 0.9 + 2, 900 + Math.abs(diff) * 0.35);
    P0.depth += Math.abs(v * rdt) > Math.abs(diff) ? diff : v * rdt;
    P0.moving = Math.abs(diff) > 0.5; bub.visible = P0.moving;
    U.uSurf.value = P0.depth;
    // lamps: on by themselves once it gets dark, unless switched off
    const want = P0.lampOn && P0.depth > 150 ? 3.6 : 0; P0.lamp += (want - P0.lamp) * Math.min(1, rdt * 2); U.uLamp.value = P0.lamp;
    for (const o of anchored) { const b = o.userData.base; const y = P0.depth - o.userData.d + b.y; o.position.set(b.x, y, b.z); o.visible = Math.abs(y) < 90; }
    for (const t of P0.ticks) t(dt);
    for (const { s, hold } of P0.schools) { if (!hold.visible) continue; const lc = cam.clone(); hold.worldToLocal(lc); s.update(dt, lc); }
    // twinkling plankton in the dark (bioluminescence), strongest in the midnight zone
    ctx.setBio(P0.depth > 700 ? Math.min(1, (P0.depth - 700) / 400) * (P0.depth > 3000 ? 0.4 : 1) : 0);
  };
  return P0;
}
