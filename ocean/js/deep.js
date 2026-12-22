// DUET Ocean Lab 360 · Dive to the Deep. You sit in a submersible like India's Matsya-6000 and go down from the surface to
// the Challenger Deep, stopping on the way. You stay at the middle of the scene (y ≈ 0); the depth is the height of the
// sea surface above you (U.uSurf), so the light, the water's colour, the pressure and the animals all follow the depth.
// Everything at a given depth sits at world y = uSurf − depth, so it rises past the windows as you sink.
import * as THREE from 'three';
import { U, uwMat, makeBubbles } from './water.js';
import { scan } from './models.js';
import { School } from './school.js';
import { creature, photo, cruise, wander } from './places.js';
import * as T from './things.js';
import * as L2 from './life2.js';
import { STOPS } from './content.js';
import * as P from './proc.js';

const { TAU, rng, fbm } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export async function deep(ctx) {
  const Qm = ctx.q, r = rng(71);
  const group = new THREE.Group(); group.name = 'place-deep';
  const P0 = { id: 'deep', group, animals: [], ticks: [], schools: [], water: 'deep', deep: true, finds: ['turtle', 'shark', 'grouper', 'whaleshark', 'jellyfish', 'hatchet', 'lantern', 'blackchin', 'squid', 'nautilus', 'combjelly', 'sanjose', 'isopod', 'vampire', 'barreleye', 'gulper', 'angler', 'atolla', 'spermwhale', 'vent', 'tubeworm', 'shrimp', 'beaked', 'titanic', 'nodules', 'cucumber', 'whalefall', 'brittlestar', 'dumbo', 'snailfish', 'amphipod', 'lophelia', 'coldseep', 'brinepool', 'squatlobster'] };
  P0.depth = 2; P0.target = 2; P0.stop = 0; P0.lamp = 0; P0.lampOn = true;
  // two ways down: 'sub' (in the submersible, stop by stop) or 'dive' (you are the diver: swim anywhere, down to the
  // deepest any person has dived in a suit, 332 m; deeper than that only a submersible can go)
  P0.mode = 'sub'; P0.LIMIT = 332; P0.diveTime = 0;
  P0.start = { p: V(0, 0, 0), yaw: 0, pitch: -0.18 }; P0.bounds = { r: 3, top: 1.5, bottom: -1.5 };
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
  const ventRock = uwMat({ map: P.deepTex('rock'), caus: 0, lampMul: 1.2 });
  const floorPatch = (d, kind, size = 70, seg = 70) => {
    const map = P.deepTex(kind === 'mud' ? 'mud' : 'rock10');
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
    if (fd === 4500) { const wf = T.whaleSkeleton(16, 3); wf.position.set(-3, f.userData.h(-3, -9) - 0.15, -9); wf.rotation.y = 0.35; f.add(wf); const o = new THREE.Object3D(); o.position.set(-3, f.userData.h(-3, -9) + 0.6, -9); f.add(o); P0.animal('whalefall', o, 4); }
    for (let i = 0; i < 3; i++) { const c = creature(P.cucumberGeo(0.25), { color: 0xf09ab0, transparent: true, opacity: 0.75, motion: 'swim', amp: 0.08, rate: 0.25, caus: 0, depthWrite: false, emissive: 0x1a0408 });
      c.position.set(-2 + i * 1.8, f.userData.h(-2 + i * 1.8, -3 - i) + 0.08 + (i === 1 ? 0.6 : 0), -3 - i); c.rotation.y = r() * TAU; f.add(c); P0.ticks.push((dt) => c.tick(dt)); P0.animal('cucumber', c, 0.18); }
    for (let i = 0; i < 2; i++) { const b = scan('brittlestar', { k: 1.1 }); b.position.set(1.5 - i * 3.4, f.userData.h(1.5 - i * 3.4, -1.6 - i), -1.6 - i); b.rotation.y = r() * TAU; f.add(b); P0.animal('brittlestar', b, 0.2, 0.02); }
    if (fd === 6000) { const du = creature(P.dumboGeo(0.3), { map: P.dumboTex(), motion: 'flap', axis: [0, 0, 1], sideAx: [1, 0, 0], half: 0.3, amp: 0.4, rate: 0.6, side: THREE.DoubleSide, caus: 0 });
      du.children[0].material.userData.u.uCtr.value.set(0, 0.35, 0); f.add(du); const ph = r() * 10; P0.ticks.push((dt) => { du.tick(dt); const t = U.uTime.value * 0.15 + ph; du.position.set(Math.sin(t) * 1.8, f.userData.h(0, -3) + 1.0 + Math.sin(t * 2.3) * 0.25, -3 + Math.cos(t) * 1.2); du.rotation.y = -t; }); P0.animal('dumbo', du, 0.3); }
  }
  // --- 6,957 m: the deepest octopus ever seen, on a trench slope (Java Trench, 2019)
  const fD = floorPatch(6957, 'trench'); at(fD, 6959.4, 0, 0, 0);
  const du2 = creature(P.dumboGeo(0.3), { map: P.dumboTex(), motion: 'flap', axis: [0, 0, 1], sideAx: [1, 0, 0], half: 0.3, amp: 0.4, rate: 0.6, side: THREE.DoubleSide, caus: 0 });
  du2.children[0].material.userData.u.uCtr.value.set(0, 0.35, 0); fD.add(du2);
  P0.ticks.push((dt) => { du2.tick(dt); const t = U.uTime.value * 0.13 + 4; du2.position.set(Math.sin(t) * 1.5, fD.userData.h(0, -3) + 0.9 + Math.sin(t * 2.1) * 0.2, -3 + Math.cos(t) * 1.0); du2.rotation.y = -t; }); P0.animal('dumbo', du2, 0.3);
  // --- the trench (8,336 m, the deepest fish ever filmed): snailfish over pale mud; Challenger Deep (10,935 m): amphipods
  const fT = floorPatch(8336, 'trench'); at(fT, 8338.4, 0, 0, 0);
  const snailMat = { map: P.fishTex('snail'), transparent: true, opacity: 0.82, motion: 'swim', amp: 0.12, rate: 0.7, caus: 0, depthWrite: true };
  for (let i = 0; i < 5; i++) { const s = creature(P.snailfishGeo(0.25), snailMat); fT.add(s); const ph = r() * 10, R = 1.2 + r() * 2;
    P0.ticks.push((dt) => { s.tick(dt); const t = U.uTime.value * 0.12 + ph; s.position.set(Math.cos(t) * R, fT.userData.h(0, -4) + 0.4 + Math.sin(t * 3) * 0.15, -4 + Math.sin(t) * R * 0.7); s.rotation.y = -t - Math.PI / 2; }); P0.animal('snailfish', s, 0.18); }
  const fC = floorPatch(10935, 'mud'); at(fC, 10937.4, 0, 0, 0);
  for (const [hold, d] of [[fT, 8336], [fC, 10935]]) {
    const amp = new School({ geo: P.fishGeo('round', 0.035), map: P.fishTex('shrimp'), n: [40, 60, 90][Qm], centre: V(0.5, hold.userData.h(0, -3) + 0.35, -3), path: (t) => V(Math.cos(t * 0.4) * 0.6, Math.sin(t * 0.7) * 0.1, Math.sin(t * 0.4) * 0.6), shape: [1.2, 0.25, 1.2], speed: 0.2, avoid: 0.6, len: 0.035, amp: 0.4 });
    hold.add(amp.mesh); P0.schools.push({ s: amp, hold }); P0.animals.push({ id: 'amphipod', school: amp, r: 1.2, hold });
  }
  for (let i = 0; i < 2; i++) { const c = creature(P.cucumberGeo(0.2), { color: 0xf5c0c8, transparent: true, opacity: 0.7, motion: 'swim', amp: 0.08, rate: 0.25, caus: 0, depthWrite: false }); c.position.set(-1.2 + i * 2.6, fC.userData.h(-1.2 + i * 2.6, -2.6) + 0.06, -2.6); fC.add(c); P0.ticks.push((dt) => c.tick(dt)); P0.animal('cucumber', c, 0.15); }


  // ================= more depths: a reef wall in the sunlit zone, then a stop for each famous depth
  // --- the reef wall (about 3–150 m): corals thick near the top, only sea fans and plate corals by 100 m
  const WALL = 76; // the wall's middle depth: an item at depth dd sits at local y = WALL − dd
  const wallG = new THREE.PlaneGeometry(56, 146, 56, 146); const wp = wallG.attributes.position, wuv = wallG.attributes.uv;
  const wz = (x, y) => fbm(x * 0.12, y * 0.08, 1.3, 4) * 2.2 + Math.pow(Math.max(0, Math.sin(y * 0.33 + fbm(x * 0.1, 2, 0, 2) * 2)), 3) * 1.2; // relief and ledges
  for (let i = 0; i < wp.count; i++) { wp.setZ(i, wz(wp.getX(i), wp.getY(i))); wuv.setXY(i, wuv.getX(i) * 14, wuv.getY(i) * 36); }
  wallG.computeVertexNormals();
  // the wall stands off to the right, facing the windows at a slant, so you see open blue water and the reef side by side
  const wall = new THREE.Group(); const wallM = new THREE.Mesh(wallG, uwMat({ map: photo('reefrock'), caus: 0.6, color: 0xd8d0c4 })); wallM.position.set(3.2, 0, -8); wallM.rotation.y = -1.35; /* about 5 m to the right of the windows */ wall.add(wallM); at(wall, WALL, 0, 0, 0);
  const onWall = (x, dd, out = 0.15) => V(x, WALL - dd, wz(x, WALL - dd) + out); // in the wall's own frame (children of wallM)
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler();
  const band = () => { const k = r(); return k < 0.5 ? 10 + (r() - 0.5) * 12 : k < 0.8 ? 40 + (r() - 0.5) * 12 : 100 + (r() - 0.5) * 14; }; // most coral round the three stops
  const nearX = () => 2 + (r() - 0.5) * 12; // ahead and to the right of the windows
  { // staghorn and table corals in the sunlit band, sea fans all the way down
    const stagMat = uwMat({ map: P.coralTex('#a8865a', '#efe2c4'), caus: 0.7 }); const stagG = P.staghornGeo(2, 0.9); const nS = [20, 30, 46][Qm]; const stag = new THREE.InstancedMesh(stagG, stagMat, nS);
    for (let i = 0; i < nS; i++) { let dd = band(); if (dd > 80) dd = 10 + (r() - 0.5) * 12; const p = onWall(nearX(), dd, 0); Q4.setFromEuler(E4.set(Math.PI / 2 - 0.3, 0, r() * TAU)); const s2 = 1.1 + r() * 1.1; M4.compose(p, Q4, V(s2, s2, s2)); stag.setMatrixAt(i, M4); stag.setColorAt(i, new THREE.Color().setHSL(0.08 + r() * 0.05, 0.3, 0.55 + r() * 0.2)); }
    stag.computeBoundingSphere(); wallM.add(stag);
    const tabMat = uwMat({ map: P.tableTex(), caus: 0.8, side: THREE.DoubleSide }); const tabG = P.tableCoralGeo(1, 3); const nT = [8, 12, 16][Qm]; const tab = new THREE.InstancedMesh(tabG, tabMat, nT);
    for (let i = 0; i < nT; i++) { const dd = band(); const p = onWall(nearX(), dd, 0.35); Q4.setFromEuler(E4.set(0.15, r() * TAU, 0)); const s2 = dd > 80 ? 1.0 + r() * 0.7 : 0.6 + r() * 0.5; M4.compose(p, Q4, V(s2, s2 * 0.5, s2)); tab.setMatrixAt(i, M4); }
    tab.computeBoundingSphere(); wallM.add(tab);
    const fanG = new THREE.PlaneGeometry(1, 1, 4, 4); fanG.translate(0, 0.5, 0);
    const fanMat = uwMat({ map: P.seaFanTex('#e8e8e8'), side: THREE.DoubleSide, alphaTest: 0.35, motion: 'sway', centre: [0, 0, 0], half: 1, amp: 0.05, caus: 0.4 }); const nF = [18, 28, 40][Qm]; const fans = new THREE.InstancedMesh(fanG, fanMat, nF);
    for (let i = 0; i < nF; i++) { let dd = band(); if (dd < 20 && r() < 0.6) dd += 30; const p = onWall(nearX(), dd, 0.1); Q4.setFromEuler(E4.set(0.4, (r() - 0.5) * 0.8, 0)); const s2 = 0.9 + r() * 1.3; M4.compose(p, Q4, V(s2 * 1.2, s2, s2)); fans.setMatrixAt(i, M4); fans.setColorAt(i, new THREE.Color([0x9a3a4a, 0xc8642a, 0x7a3a6a, 0xc8a040, 0xb85a3a][i % 5])); }
    fans.computeBoundingSphere(); wallM.add(fans);
    for (const [dd, id, rr] of [[10, 'staghorn', 3], [40, 'seafan', 3], [100, 'tablecoral', 3], [104, 'seafan', 2.5]]) { const o = new THREE.Object3D(); o.userData.d = dd; o.position.copy(onWall(2, dd, 0.8)); wallM.add(o); P0.animal(id, o, rr); }
  }
  // fish by the wall: anthias at 10 m, a turtle, sharks and a grouper at 40 m, a whale shark at 100 m
  const reefHold = new THREE.Group(); at(reefHold, 10, 0, 0, 0);
  const anth = new School({ geo: P.fishGeo('deep', 0.1), map: P.fishTex('anthias'), n: [30, 45, 70][Qm], centre: V(-1, 0.5, -5), path: (t) => V(Math.sin(t * 0.12) * 1.5, Math.sin(t * 0.3) * 0.5, Math.cos(t * 0.1) * 0.6), shape: [2.5, 1, 1], speed: 0.3, avoid: 1.2, len: 0.1 });
  reefHold.add(anth.mesh); P0.schools.push({ s: anth, hold: reefHold }); P0.animals.push({ id: 'anthias', school: anth, r: 2.5, hold: reefHold });
  const tur = scan('seaturtle', { play: true }); tur.userData.speed = 0.7; const turHold = new THREE.Group(); turHold.add(tur); at(turHold, 14, 0, 0, 0); P0.ticks.push(cruise(tur, { c: V(-4.5, 0, -5), rx: 3.5, rz: 3, speed: 0.45, bob: 0.4 })); P0.animal('turtle', tur, 0.7);
  const sharkHold = new THREE.Group(); at(sharkHold, 40, 0, 0, 0);
  for (let i = 0; i < 2; i++) { const sh = scan('shark', { play: true }); sh.userData.speed = 0.9; sharkHold.add(sh); P0.ticks.push(cruise(sh, { c: V(-6 - i, i * 1.5 - 0.5, -6), rx: 4 + i, rz: 5 + i * 2, speed: 0.9, a0: i * 2.5, dir: i ? -1 : 1, bob: 0.4, roll: 0.15 })); P0.animal('shark', sh, 1.0); }
  const grpTex = P.fishTex('grouper'); const grp = creature(P.fishGeo('round', 1.1), { map: grpTex, motion: 'swim', amp: 0.08, rate: 0.7 }); sharkHold.add(grp); grp.position.set(-2.5, 0.6, -5.4); P0.ticks.push((dt) => { grp.tick(dt); const t = U.uTime.value * 0.1; grp.position.x = -2.5 + Math.sin(t) * 1.5; grp.position.z = -5.4 + Math.sin(t * 2) * 0.3; const want = Math.cos(t) >= 0 ? 0 : Math.PI; let d = want - grp.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); grp.rotation.y += d * Math.min(1, dt * 1.5); }); /* it turns round smoothly at each end */ P0.animal('grouper', grp, 0.7);
  const wsHold = new THREE.Group(); at(wsHold, 100, 0, 0, 0); const ws = creature(P.whaleSharkGeo(9), { map: P.whaleSharkTex(), motion: 'swim', amp: 0.06, rate: 0.25, caus: 0 }); wsHold.add(ws);
  P0.ticks.push(cruise(ws, { c: V(-9, 1, -6), rx: 6, rz: 9, speed: 1.0, bob: 0.6, a0: 2 })); P0.animal('whaleshark', ws, 3);
  // --- a coelacanth hovering by the wall at about 200 m, a giant oarfish hanging head-up at about 350 m, a giant squid at about 700 m
  { const co = creature(P.fishGeo('deep', 1.8, { N: 10, along: 14 }), { map: P.fishTex('coelacanth'), motion: 'swim', amp: 0.05, k: 2, rate: 0.35 }); at(co, 200, 1.4, 0, -3.4); co.rotation.y = 2.4;
    P0.ticks.push((dt) => { co.tick(dt); co.rotation.y = 2.4 + Math.sin(U.uTime.value * 0.07) * 0.4; }); P0.animal('coelacanth', co, 0.9);
    const oar = creature(P.oarfishGeo(7), { map: P.fishTex('oarfish'), motion: 'swim', amp: 0.1, k: 9, rate: 0.5 }); oar.rotation.z = Math.PI / 2; at(oar, 352, -1.6, 0, -4.2);
    P0.ticks.push((dt) => oar.tick(dt)); P0.animal('oarfish', oar, 1.2);
    const tint = (c) => (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.color) mm.color.multiply(new THREE.Color(c)); });
    const gsq = scan('squid', { len: 9, motion: 'swim', amp: 0.04, rate: 0.35, onLoad: tint(0xe08070) }); at(gsq, 702, 2.2, 0, -5.5); gsq.rotation.y = -0.6;
    P0.ticks.push((dt) => { gsq.tick(dt); gsq.rotation.y = -0.6 + Math.sin(U.uTime.value * 0.05) * 0.3; }); P0.animal('giantsquid', gsq, 2.5); }
  // --- twilight: a school of hatchetfish with glowing bellies (about 300 m)
  const hEm = P.canvasTex(256, 160, (x, W, H) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#7fd8ff'; for (let i = 0; i < 12; i++) for (const v of [0.05, 0.85]) { x.beginPath(); x.arc(W * (0.2 + i * 0.055), H * v + 4, 3, 0, TAU); x.fill(); } });
  const hatch = new School({ geo: P.fishGeo('deep', 0.07), map: P.fishTex('hatchet'), emissiveMap: hEm, emissive: 0x66ccff, glow: 1.2, n: [40, 60, 90][Qm], centre: V(0, 0, -5), path: (t) => V(Math.cos(t * 0.12) * 3, Math.sin(t * 0.25) * 0.5, Math.sin(t * 0.12) * 2), shape: [2.5, 1.2, 2], speed: 0.4, avoid: 1.3, len: 0.07 });
  const hatchHold = new THREE.Group(); hatchHold.add(hatch.mesh); at(hatchHold, 300, 0, 0, 0); P0.schools.push({ s: hatch, hold: hatchHold }); P0.animals.push({ id: 'hatchet', school: hatch, r: 2.5, hold: hatchHold });
  // --- 332 m: the depth line of the deepest scuba dive, with a tag
  const rope = new THREE.Group(); rope.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 160, 5), uwMat({ color: 0xe8d8a0, caus: 0 })));
  const tagTex = P.canvasTex(256, 128, (x, W, H) => { x.fillStyle = '#f0b030'; x.fillRect(0, 0, W, H); x.fillStyle = '#1a1a1a'; x.font = 'bold 64px sans-serif'; x.textAlign = 'center'; x.fillText('332 m', W / 2, 78); x.font = '22px sans-serif'; x.fillText('2014', W / 2, 112); });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), uwMat({ map: tagTex, side: THREE.DoubleSide, caus: 0, emissive: 0x302008 })); tag.position.set(0.2, 0, 0); rope.add(tag);
  for (const dy of [-30, -12, 12, 30]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), uwMat({ color: 0x404040 })); w.position.y = dy; rope.add(w); }
  at(rope, 332, 1.3, 0, -2.6);
  { const nau = L2.make('nautilus'); nau.scale.setScalar(1.4); const nh = new THREE.Group(); nh.add(nau); at(nh, 333, -1.1, 0, -2.4); P0.ticks.push((dt) => { nau.tick(dt); const t = U.uTime.value * 0.3; nau.position.set(Math.sin(t) * 0.6, Math.sin(t * 1.7) * 0.15, Math.cos(t) * 0.3); nau.rotation.y = -t + Math.PI / 2; }); P0.animal('nautilus', nau, 0.3); }
  // --- 600 m: a treasure galleon on a ledge, gold coins in the lamp light
  const ledge = floorPatch(600, 'mud', 34, 34); at(ledge, 602.6, 0, 0, -20);
  const gal = T.galleonWreck(24, 9); gal.rotation.set(0.3, 0.9, 0, 'YXZ'); gal.position.set(-1.5, ledge.userData.h(-1.5, 11) + 1.2, 11); ledge.add(gal);
  gal.traverse((m) => { if (m.isMesh) { m.material.userData.u.uMatCaus.value = 0; } });
  const gc = T.coinsAround([60, 90, 140][Qm], 3, (x, z) => ledge.userData.h(2.5 + x, 15 + z), 31); gc.position.set(2.5, 0, 15); ledge.add(gc);
  const ch = T.chestGroup(1.0, 8); ch.position.set(2.5, ledge.userData.h(2.5, 15) - 0.08, 15); ch.rotation.y = -0.5; ledge.add(ch);
  const cGeo = T.cannonGeo(2.4); const cMat = uwMat({ color: 0x4a3e34, caus: 0 }); for (const [x, z, ry] of [[-5, 15, 0.4], [5, 13, 2.0], [-2, 16, 1.2]]) { const c = new THREE.Mesh(cGeo, cMat); c.position.set(x, ledge.userData.h(x, z) + 0.1, z); c.rotation.y = ry; ledge.add(c); }
  { const o = new THREE.Object3D(); o.position.set(0, ledge.userData.h(0, 13) + 1.0, 13); ledge.add(o); P0.animal('sanjose', o, 3.5); }
  // --- 700 m: vampire squid in the low-oxygen layer, eyes and fin lights glowing blue
  for (let i = 0; i < 2; i++) {
    const vs = creature(P.vampireGeo(0.28), { color: 0x5a1420, caus: 0, side: THREE.DoubleSide, emissive: 0x120206 });
    for (const sd of [-1, 1]) { const e = glowSprite(0x4ab0ff, 0.05); e.position.set(0.035, 0.11, sd * 0.03); vs.add(e); const f = glowSprite(0x4ab0ff, 0.07); f.position.set(0, 0.14, sd * 0.065); vs.add(f); }
    const vh = new THREE.Group(); vh.add(vs); at(vh, 700 + i * 0.9, -0.8 + i * 1.7, 0, -2.4 - i * 0.6); const ph = r() * 10;
    P0.ticks.push(() => { const t = U.uTime.value + ph; vs.position.set(Math.sin(t * 0.2) * 0.3, Math.sin(t * 0.7) * 0.15, 0); vs.rotation.set(Math.sin(t * 0.5) * 0.25, t * 0.15, Math.sin(t * 0.4) * 0.2); });
    P0.animal('vampire', vs, 0.25, 0.05);
  }

  // --- more of the twilight and midnight zones: a comb jelly (503 m), a giant isopod on the treasure ledge (600 m),
  // a barreleye with its see-through head (698 m) and a gulper eel with a glowing tail tip (1,000 m)
  { const cj = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 12), uwMat({ color: 0xcfe8ff, transparent: true, opacity: 0.25, depthWrite: false, emissive: 0x0a1820, caus: 0 }));
    body.scale.set(1, 1.45, 1); cj.add(body);
    const rb = P.canvasTex(64, 8, (x, W, H) => { const g = x.createLinearGradient(0, 0, W, 0); ['#ff4040', '#ffd040', '#40ff80', '#40c0ff', '#a040ff', '#ff4040'].forEach((c, i) => g.addColorStop(i / 5, c)); x.fillStyle = g; x.fillRect(0, 0, W, H); }); rb.wrapS = THREE.RepeatWrapping;
    const combM = new THREE.MeshBasicMaterial({ map: rb, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const pts = []; for (let i = 0; i <= 12; i++) { const t = -0.75 + i / 12 * 1.5; pts.push(V(Math.cos(a) * 0.062 * Math.cos(t), 0.087 * Math.sin(t), Math.sin(a) * 0.062 * Math.cos(t))); }
      const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0035, 4); cj.add(new THREE.Mesh(tg, combM)); }
    const cjh = new THREE.Group(); cjh.add(cj); at(cjh, 503.5, 1.1, 0, -2.6); const ph = r() * 9;
    P0.ticks.push((dt) => { rb.offset.x -= dt * 1.6; const t = U.uTime.value + ph; cj.position.set(Math.sin(t * 0.13) * 0.25, Math.sin(t * 0.31) * 0.12, 0); cj.rotation.set(Math.sin(t * 0.2) * 0.3, t * 0.1, 0); });
    P0.animal('combjelly', cj, 0.15); }
  { const S = 0.34; const shell = new THREE.SphereGeometry(S * 0.5, 22, 12, 0, TAU, 0, Math.PI / 2); shell.scale(1, 0.42, 0.62); const parts = [shell];
    for (const sd of [-1, 1]) { for (let k = 0; k < 7; k++) { const l = new THREE.CylinderGeometry(0.004, 0.003, S * 0.22, 4); l.rotateX(sd * 1.0); l.translate((k - 3) * S * 0.11, -S * 0.01, sd * S * 0.3); parts.push(l); }
      const an = new THREE.CylinderGeometry(0.003, 0.002, S * 0.5, 4); an.rotateZ(-1.2); an.rotateY(sd * 0.5); an.translate(S * 0.62, S * 0.06, sd * S * 0.12); parts.push(an); }
    const isoTex = P.canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#b4a8ae'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(60,50,56,0.6)'; x.lineWidth = 3; for (let k = 1; k < 9; k++) { x.beginPath(); x.moveTo(W * k / 9, 0); x.lineTo(W * k / 9, H); x.stroke(); } });
    const iso = creature(T.merge(parts), { map: isoTex, motion: 'swim', amp: 0.01, rate: 0.3, caus: 0 });
    iso.position.set(0.5, ledge.userData.h(0.5, 16), 16); ledge.add(iso); { const t = wander(iso, { box: [-1.5, 1.5, -1, -0.99, 14.5, 16.5], speed: 0.05, floor: ledge.userData.h, above: 0.0, seed: 607, turn: 0.3 }); P0.ticks.push((dt) => { t(dt); iso.position.y = ledge.userData.h(iso.position.x, iso.position.z); iso.rotation.z = 0; }); } P0.animal('isopod', iso, 0.25, 0.04); }
  { const be = creature(P.fishGeo('slim', 0.15), { color: 0x6a5040, motion: 'swim', amp: 0.05, rate: 0.5, caus: 0 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), uwMat({ color: 0xd8f4ff, transparent: true, opacity: 0.3, depthWrite: false, emissive: 0x0a1418, caus: 0 })); dome.scale.set(1.5, 1, 0.9); dome.position.set(0.045, 0.017, 0); be.add(dome);
    for (const sd of [-1, 1]) { const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.016, 10), new THREE.MeshBasicMaterial({ color: 0x5aff8a })); eye.position.set(0.045, 0.02, sd * 0.006); be.add(eye); }
    const bh = new THREE.Group(); bh.add(be); at(bh, 700.5, 0.15, 0, -1.9); /* inside the porthole's view, beside the vampire squid */ const ph = r() * 9;
    P0.ticks.push((dt) => { be.tick(dt); const t = U.uTime.value + ph; be.position.set(Math.sin(t * 0.08) * 0.2, Math.sin(t * 0.4) * 0.05, 0); be.rotation.y = Math.sin(t * 0.08) * 0.6 + 1.2; });
    P0.animal('barreleye', be, 0.12, 0.02); }
  { const L = 0.8; const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(V(-L * t, Math.sin(t * 5) * 0.03, Math.sin(t * 7 + 1) * 0.06)); }
    const body = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6); { const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const x = -p.getX(i) / L; const k = Math.max(0.15, 1 - x); p.setY(i, pts[0].y + (p.getY(i) - pts[0].y) * k); } }
    const mouth = new THREE.SphereGeometry(0.06, 16, 10, 0, TAU, 0, Math.PI * 0.85); mouth.scale(0.7, 1.5, 0.8); mouth.rotateZ(Math.PI / 2); mouth.translate(0.075, 0, 0); // the huge mouth opens forwards
    const gu = creature(T.merge([body, mouth]), { color: 0x3a2c34, motion: 'swim', amp: 0.18, k: 6, rate: 0.35, caus: 0, side: THREE.DoubleSide }); const tip = glowSprite(0xff5aa0, 0.06); tip.position.copy(pts[20]); gu.add(tip);
    const gh = new THREE.Group(); gh.add(gu); at(gh, 1000.6, -0.6, 0, -2.9); const ph = r() * 9;
    P0.ticks.push((dt) => { gu.tick(dt); const t = U.uTime.value + ph; const a = t * 0.08; gu.position.set(Math.cos(a) * 0.8, Math.sin(t * 0.3) * 0.12, Math.sin(a) * 0.5); gu.rotation.y = Math.atan2(-Math.cos(a) * 0.5, -Math.sin(a) * 0.8); tip.material.opacity = 0.6 + 0.4 * Math.sin(t * 2.3); });
    P0.animal('gulper', gu, 0.4, 0); }
  // --- 2,250 m: a sperm whale hunting in the dark; 2,992 m: two Cuvier's beaked whales
  // a dark animal in the sub's lamps: its own materials catch more of the light, so it shows as more than a shadow
  const lampLit = (k) => (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.userData.u) mm.userData.u.uLampMul.value = k; });
  const swHold = new THREE.Group(); at(swHold, 2250, 0, 0, 0); const sw = scan('spermwhale', { play: true, centreY: true, onLoad: lampLit(2.6) }); sw.userData.speed = 0.5; swHold.add(sw); // an artist's sperm whale model, swimming
  P0.ticks.push(cruise(sw, { c: V(0, 0.3, -6), rx: 9, rz: 2.5, speed: 1.1, bob: 0.6, a0: 1.6, roll: 0.1 })); P0.animal('spermwhale', sw, 4);
  const bwHold = new THREE.Group(); at(bwHold, 2992, 0, 0, 0); for (let i = 0; i < 2; i++) { const bw = creature(P.deepWhaleGeo('beaked', 5.8), { map: P.deepWhaleTex('beaked'), motion: 'swim', amp: 0.05, rate: 0.3, caus: 0 }); bwHold.add(bw);
    P0.ticks.push(cruise(bw, { c: V(0, i * 1.6 - 0.6, -6), rx: 9 + i * 2, rz: 3.5 + i, speed: 1.4, a0: i * 2.2, dir: i ? -1 : 1, bob: 0.5, roll: 0.12 })); P0.animal('beaked', bw, 1.8); }
  // --- 3,800 m: the bow of a great liner on the mud, hung with rusticles (like the Titanic's)
  const fTi = floorPatch(3800, 'mud', 60, 50); at(fTi, 3802.6, 0, 0, -18);
  const bow = T.steelBow(36, 22, 12, { caus: 0, seed: 5, n: [140, 220, 320][Qm] }); bow.rotation.y = -1.21; bow.position.set(-9.6, fTi.userData.h(-9.6, -24.8) - 1.5, -24.8); fTi.add(bow); // the stem rises about 9 m in front of the windows
  { const o = new THREE.Object3D(); o.position.set(32, 7, 0); bow.add(o); P0.animal('titanic', o, 6); }

  // --- 332 m: a thicket of deep-water white coral (Lophelia) on a rocky mound below the scuba line, white and orange colonies
  { const hold = new THREE.Group(); at(hold, 335.2, -2.6, 0, -3.4);
    const mound = new THREE.Mesh(P.rockGeo(91, 2, 0.4, 0.5), uwMat({ map: photo('darkrock'), caus: 0, color: 0x8a8278 })); mound.scale.set(2.6, 1.3, 2.2); hold.add(mound);
    const white = uwMat({ map: P.coralTex('#d8d2c4', '#fbf8f0'), caus: 0, emissive: 0x0e0c0a }), orange = uwMat({ map: P.coralTex('#d07a3a', '#f6c08a'), caus: 0, emissive: 0x0e0602 });
    for (let i = 0; i < [6, 9, 13][Qm]; i++) { const a = r() * TAU, d = 0.4 + r() * 1.6; const g = new THREE.Mesh(P.staghornGeo(40 + i, 0.55 + r() * 0.35), i % 4 === 3 ? orange : white); g.position.set(Math.cos(a) * d, 0.9 - d * 0.35, Math.sin(a) * d * 0.8); g.rotation.set((r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5); hold.add(g); }
    const o = new THREE.Object3D(); o.position.set(0, 1.3, 0); hold.add(o); o.userData.d = 334; P0.animal('lophelia', o, 1.8);
    // Venus' flower baskets (glass sponges) on the flanks of the mound, and Atlantic hagfish tearing at a dead fish (they live down to about 1,200 m)
    const probe = new THREE.Mesh(mound.geometry); probe.scale.copy(mound.scale); probe.updateMatrixWorld(true); const rc = new THREE.Raycaster();
    const top = (x, z) => { rc.set(V(x, 5, z), V(0, -1, 0)); const h = rc.intersectObject(probe)[0]; return h ? h.point.y : 0.2; };
    for (let i = 0; i < 3; i++) { const [a, d] = [[0.3, 1.8], [0.6, 1.45], [1.6, 1.7]][i], x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8; const gs = L2.make('glasssponge'); gs.position.set(x, top(x, z) - 0.03, z); gs.rotation.y = r() * TAU; hold.add(gs); P0.ticks.push(gs.tick); if (i === 0) { gs.userData.d = 333; P0.animal('glasssponge', gs, 0.2, 0.14); } }
    { const cx = 0.75, cz = 1.15, cy = top(cx, cz); const carcass = new THREE.Mesh(P.fishGeo('deep', 0.6), uwMat({ map: P.fishTex('grouper'), color: 0xc8c0b8, caus: 0, side: THREE.DoubleSide })); carcass.position.set(cx, cy + 0.06, cz); carcass.rotation.set(Math.PI / 2, 0, 0.6); hold.add(carcass);
      for (let i = 0; i < 3; i++) { const a = 0.6 + i * 2.1, dx = Math.cos(a), dz = Math.sin(a); const hf = L2.make('hagfish'); hf.position.set(cx - dx * 0.24, top(cx - dx * 0.24, cz - dz * 0.24) + 0.03, cz - dz * 0.24); hf.rotation.y = Math.atan2(-dz, dx); hold.add(hf); P0.ticks.push(hf.tick); if (i === 0) { hf.userData.d = 333; P0.animal('hagfish', hf, 0.3, 0.03); } } } }
  // --- 1,800 m: a cold seep like India's in the Krishna-Godavari basin: white bacterial mats, a mussel bed round a brine pool,
  // thin seep tubeworms, hairy white squat lobsters and streams of methane bubbles rising from the mud
  { const fS = floorPatch(1800, 'mud', 50, 50); at(fS, 1802.6, 0, 0, 0); const h = fS.userData.h;
    const pool = { x: 1.2, z: -5.2, rx: 1.9, rz: 1.3 };
    const pg = new THREE.CircleGeometry(1, 40); pg.rotateX(-Math.PI / 2); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 3) * 0.08; p.setX(i, p.getX(i) * pool.rx * k); p.setZ(i, p.getZ(i) * pool.rz * k); } }
    const brine = new THREE.Mesh(pg, uwMat({ color: 0x0b1a2a, caus: 0, emissive: 0x050c16, lampMul: 2.2 })); brine.position.set(pool.x, h(pool.x, pool.z) - 0.08, pool.z); fS.add(brine);
    const mg = new THREE.SphereGeometry(0.045, 8, 5); mg.scale(1.6, 0.6, 0.8); const nM = [90, 150, 220][Qm]; const mus = new THREE.InstancedMesh(mg, uwMat({ color: 0x6a5440, caus: 0 }), nM); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < nM; i++) { const a = r() * TAU, k = 1.02 + r() * 0.45; const x = pool.x + Math.cos(a) * pool.rx * k, z = pool.z + Math.sin(a) * pool.rz * k; Q.setFromEuler(E.set((r() - 0.5) * 0.8, r() * TAU, (r() - 0.5) * 0.6)); M.compose(V(x, h(x, z) + 0.02, z), Q, V(1, 1, 1).multiplyScalar(0.7 + r() * 0.6)); mus.setMatrixAt(i, M); }
    mus.computeBoundingSphere(); fS.add(mus);
    const matTex = P.canvasTex(128, 128, (x, W, H) => { const rr = P.rng(81); x.clearRect(0, 0, W, H); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(245,240,225,${0.25 + rr() * 0.5})`; x.beginPath(); x.arc(W / 2 + (rr() - 0.5) * W * 0.7, H / 2 + (rr() - 0.5) * H * 0.7, 3 + rr() * 12, 0, TAU); x.fill(); } });
    const matM = uwMat({ map: matTex, transparent: true, depthWrite: false, caus: 0, emissive: 0x0a0a08 });
    for (const [x, z, s2] of [[-2.2, -3.6, 1.6], [3.8, -7.2, 2.2], [-0.8, -8.4, 1.4], [-3.5, -6.5, 1.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s2 * 1.6, s2), matM); m.rotation.x = -Math.PI / 2; m.rotation.z = r() * TAU; m.position.set(x, h(x, z) + 0.02, z); fS.add(m); }
    const tw = creature(P.tubewormGeo(77, [12, 18, 26][Qm]), { color: 0xd8ccb0, motion: 'sway', axis: [0, 1, 0], half: 1.5, amp: 0.03, rate: 0.3, side: THREE.FrontSide, caus: 0 }); tw.children[0].material.userData.u.uCtr.value.set(0, 0, 0); tw.position.set(-1.8, h(-1.8, -6.2) - 0.05, -6.2); tw.scale.set(0.7, 1.2, 0.7); fS.add(tw); P0.ticks.push(tw.tick);
    { const o = new THREE.Object3D(); o.position.set(pool.x, h(pool.x, pool.z) + 0.3, pool.z); fS.add(o); o.userData.d = 1802; P0.animal('brinepool', o, 1.6); }
    { const o = new THREE.Object3D(); o.position.set(-2.2, h(-2.2, -3.6) + 0.3, -3.6); fS.add(o); o.userData.d = 1802; P0.animal('coldseep', o, 1.4); }
    // squat lobsters: a small white body, long arms, a coat of bristles
    const sqG = (() => { const parts = []; const b = new THREE.SphereGeometry(0.035, 10, 6); b.scale(1.3, 0.7, 1); parts.push(b); const t = new THREE.SphereGeometry(0.025, 8, 5); t.scale(1.4, 0.5, 0.9); t.translate(-0.055, -0.005, 0); parts.push(t);
      for (const sd of [-1, 1]) { const arm = new THREE.CylinderGeometry(0.006, 0.008, 0.11, 5); arm.rotateZ(Math.PI / 2); arm.rotateY(sd * 0.5); arm.translate(0.08, 0, sd * 0.035); parts.push(arm); const cl = new THREE.SphereGeometry(0.012, 6, 4); cl.scale(1.8, 0.7, 1); cl.translate(0.13, 0, sd * 0.06); parts.push(cl);
        for (let k = 0; k < 3; k++) { const lg = new THREE.CylinderGeometry(0.004, 0.003, 0.07, 4); lg.rotateX(sd * 1.0); lg.translate(0.01 - k * 0.02, -0.02, sd * 0.045); parts.push(lg); } }
      return T.merge(parts); })();
    const sqM = uwMat({ color: 0xf2ece0, caus: 0, emissive: 0x0c0a08 });
    for (let i = 0; i < [3, 5, 7][Qm]; i++) { const sq = new THREE.Group(); sq.add(new THREE.Mesh(sqG, sqM)); sq.scale.setScalar(1.6); const a = r() * TAU; const x = pool.x + Math.cos(a) * pool.rx * 1.25, z = pool.z + Math.sin(a) * pool.rz * 1.25; sq.position.set(x, h(x, z) + 0.04, z); sq.rotation.y = r() * TAU; fS.add(sq);
      if (i === 0) { sq.userData.d = 1802; P0.animal('squatlobster', sq, 0.25, 0.03); } const ph = r() * 10; P0.ticks.push(() => { sq.rotation.y += Math.sin(U.uTime.value * 0.3 + ph) * 0.002; }); }
    // methane bubbles rising from two spots in the mud
    const nB = [16, 24, 36][Qm], bub2 = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), uwMat({ color: 0xeaf6ff, transparent: true, opacity: 0.55, caus: 0, emissive: 0x18242c, depthWrite: false, lampMul: 2 }), nB);
    const vents = [V(-2.6, h(-2.6, -4.2), -4.2), V(3.4, h(3.4, -7.6), -7.6)], bs = []; for (let i = 0; i < nB; i++) bs.push({ v: vents[i % 2], t: r() * 6, sp: 0.5 + r() * 0.4, wob: r() * 10 });
    bub2.frustumCulled = false; fS.add(bub2);
    P0.ticks.push((dt) => { for (let i = 0; i < nB; i++) { const b = bs[i]; b.t += dt * b.sp; if (b.t > 7) b.t -= 7; const y = b.t, s2 = 0.6 + y * 0.12; M.compose(V(b.v.x + Math.sin(b.t * 3 + b.wob) * 0.05, b.v.y + y, b.v.z + Math.cos(b.t * 2.6 + b.wob) * 0.05), Q.identity(), V(s2, s2, s2)); bub2.setMatrixAt(i, M); } bub2.instanceMatrix.needsUpdate = true; }); }

  // bubbles streaming up past the hull while you move
  const bub = makeBubbles([V(-0.9, -1.2, -1.2), V(0.9, -1.2, -1.2), V(0, -1.4, 0.8)], 120); bub.material.uniforms.uRise.value = 3; group.add(bub);

  // breath bubbles: each breath out sends a puff of bubbles up past the sides of your mask
  const NB = 70, bp = new Float32Array(NB * 3), bl = new Float32Array(NB).fill(9), bv = new Float32Array(NB * 3); let bn = 0;
  for (let k = 0; k < NB; k++) bp[k * 3 + 1] = -1e4; // unused bubbles wait out of sight
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1e5);
  const bTex = P.canvasTex(64, 64, (x) => { const g = x.createRadialGradient(28, 26, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.55, 'rgba(210,235,255,0.35)'); g.addColorStop(0.8, 'rgba(230,245,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const breath = new THREE.Points(bg, new THREE.PointsMaterial({ map: bTex, size: 0.035, transparent: true, depthWrite: false, sizeAttenuation: true, color: 0xdff2ff }));
  breath.frustumCulled = false; breath.renderOrder = 30; breath.visible = false; group.add(breath);
  P0.exhale = (cam) => { // a puff from beside the mouthpiece, left and right of the mask
    const q = new THREE.Quaternion(); cam.getWorldQuaternion(q); const p = V(); cam.getWorldPosition(p);
    for (let i = 0; i < 26; i++) { const k = bn++ % NB, side = i % 2 ? 1 : -1; const o = V(side * (0.09 + Math.random() * 0.05), -0.1 - Math.random() * 0.04, -0.06 - Math.random() * 0.05).applyQuaternion(q).add(p);
      bp.set([o.x, o.y, o.z], k * 3); bv.set([side * 0.04 * Math.random(), 0.5 + Math.random() * 0.45, (Math.random() - 0.5) * 0.06], k * 3); bl[k] = -i * 0.035; }
    breath.visible = true; };
  P0.ticks.push((dt) => { if (!breath.visible) return; let any = false; for (let k = 0; k < NB; k++) { if (bl[k] > 4) continue; bl[k] += dt; any = true; const w = Math.sin(bl[k] * 9 + k) * 0.08;
    bp[k * 3] += (bv[k * 3] + w * 0.3) * dt; bp[k * 3 + 1] += bv[k * 3 + 1] * dt * (1 + bl[k] * 0.4); bp[k * 3 + 2] += (bv[k * 3 + 2] + w * 0.2) * dt; if (bl[k] > 4) bp[k * 3 + 1] = -1e4; }
    bg.attributes.position.needsUpdate = true; if (!any) breath.visible = false; });
  P0.setMode = (m) => { // returns false when a diver may not go out here (deeper than any diver has been)
    if (m === 'dive' && P0.depth > P0.LIMIT + 0.5) return false;
    if (m !== 'dive') { breath.visible = false; bl.fill(9); for (let k = 0; k < NB; k++) bp[k * 3 + 1] = -1e4; bg.attributes.position.needsUpdate = true; }
    P0.mode = m; P0.target = P0.depth; P0.bounds = m === 'dive' ? { r: 22, top: 1.6, bottom: -1.6 } : { r: 3, top: 1.5, bottom: -1.5 }; return true; };

  // ---- the dive itself
  const stopsAt = STOPS.map((s) => s.d);
  P0.goStop = (i) => { P0.stop = Math.max(0, Math.min(STOPS.length - 1, i)); P0.target = Math.max(2, stopsAt[P0.stop]); };
  P0.update = (dt, cam) => {
    // ease towards the target depth; long legs go faster (a real dive takes hours: here a few seconds per stop)
    const now = performance.now(), rdt = Math.min(0.5, (now - (P0._t || now)) / 1000); P0._t = now; // real time, even when frames are slow
    const diff = P0.target - P0.depth; const v = Math.sign(diff) * Math.min(Math.abs(diff) * 0.9 + 2, 900 + Math.abs(diff) * 0.35);
    P0.depth += Math.abs(v * rdt) > Math.abs(diff) ? diff : v * rdt;
    P0.moving = Math.abs(diff) > 0.5; bub.visible = P0.moving && P0.mode === 'sub'; if (P0.mode === 'dive') P0.diveTime += rdt;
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
