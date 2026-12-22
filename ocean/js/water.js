// DUET Ocean Lab 360 · the water.
// What makes it look like the real sea and not a swimming pool (devtools/OCEAN.md):
//  - Light coming down is lost colour by colour, red first, blue last (Beer–Lambert: e^(-K·depth), K per metre per colour).
//  - Looking through water, things fade into the water's own glow, again red first (e^(-c·distance), per colour).
//  - Sunlight under the waves: moving caustic nets on everything that faces up, shafts of light (god rays), and the
//    surface seen from below: a bright circle of sky (Snell's window, 48.6° from straight up) and a dim mirror around it.
//  - Specks drifting in the water (marine snow) all around you, lit by the sun near the top and by your lamp in the deep.
//  - In the deep there is no sunlight: only the submersible's lamps and the animals' own light.
// Every surface in the app uses one material family (Lambert + this water code), switched by uniforms, so phones and the
// Quest compile few shaders and draw fast.
import * as THREE from 'three';

const TAU = Math.PI * 2;

// shared uniforms (one set for the whole scene)
export const U = {
  uTime: { value: 0 },
  uSurf: { value: 0 },                                    // world height of the sea surface (depth = uSurf − y)
  uK: { value: new THREE.Vector3(0.30, 0.060, 0.030) },   // light lost per metre going down (R, G, B)
  uC: { value: new THREE.Vector3(0.34, 0.11, 0.085) },    // light lost per metre along the line of sight (R, G, B)
  uWater: { value: new THREE.Color(0.0024, 0.205, 0.283) }, // the water's own glow looking level (linear), at depth uRefD
  uWaterU: { value: new THREE.Color(0.054, 0.468, 0.584) }, // … looking up
  uWaterD: { value: new THREE.Color(0.0006, 0.046, 0.087) }, // … looking down
  uRefD: { value: 6 },
  uSun: { value: 1 },                                     // daylight at the surface (0 at night / in the deep sea)
  uSunDir: { value: new THREE.Vector3(0.25, -1, 0.15).normalize() }, // sunlight's direction under water (refracted)
  uCaus: { value: 1 },                                    // caustic strength
  uCausTex: { value: null },
  uLamp: { value: 0 },                                    // submersible / diver lamp strength
  uCamFwd: { value: new THREE.Vector3(0, 0, -1) },        // where the lamp points (the camera's forward)
  uSnow: { value: 1 },                                    // marine snow amount
};

// ----------------------------------------------------------------------------- caustics: one tiling picture, sampled twice
// (two copies moving different ways, their minimum: the dancing net of light on the sand), computed once at start.
export function makeCausticTexture(N = 256) {
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = (x / N) * TAU - 250, py = (y / N) * TAU - 250; let ix = px, iy = py, c = 1; const inten = 0.005;
    for (let n = 0; n < 5; n++) {
      const t = 1.3 * (1 - 3.5 / (n + 1));
      const nx = px + Math.cos(t - ix) + Math.sin(t + iy), ny = py + Math.sin(t - iy) + Math.cos(t + ix); ix = nx; iy = ny;
      c += 1 / Math.hypot(px / (Math.sin(ix + t) / inten), py / (Math.cos(iy + t) / inten));
    }
    c /= 5; c = 1.17 - Math.pow(c, 1.4); const v = Math.min(1, Math.pow(Math.abs(c), 7));
    const k = (y * N + x) * 4; data[k] = data[k + 1] = data[k + 2] = Math.round(v * 255); data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
U.uCausTex.value = makeCausticTexture(); U.uCausTex.value.userData.keep = true;

const DECL = `uniform float uTime, uSurf, uSun, uCaus, uLamp;
uniform vec3 uK, uC, uWater, uWaterU, uWaterD, uSunDir, uCamFwd; uniform float uRefD;
vec3 uwCol(float vy) { return vy < 0.0 ? mix(uWater, uWaterD, smoothstep(0.0, -0.85, vy)) : mix(uWater, uWaterU, smoothstep(0.0, 0.85, vy)); }
uniform sampler2D uCausTex;`;
export const CAUSTIC_GLSL = `vec3 uwCaustic(vec2 p) {
  vec2 a = p * 0.23 + vec2(uTime * 0.021, uTime * 0.013);
  vec2 b = p * 0.19 * mat2(0.8, -0.6, 0.6, 0.8) - vec2(uTime * 0.017, -uTime * 0.024);
  float o = 0.0025;
  float r = min(texture2D(uCausTex, a + o).r, texture2D(uCausTex, b + o).r);
  float g = min(texture2D(uCausTex, a).r, texture2D(uCausTex, b).r);
  float bl = min(texture2D(uCausTex, a - o).r, texture2D(uCausTex, b - o).r);
  return vec3(r, g, bl) * 1.6;
}`;

// the water seen along one line of sight: what is left of a surface's light, and the water's glow added on the way
export const FOG_GLSL = `vec3 uwFog(vec3 col, vec3 wp, float L) {
  float dCam = max(0.0, uSurf - cameraPosition.y), dObj = max(0.0, uSurf - wp.y);
  vec3 ext = exp(-uC * L);
  // the water behind: brighter looking up, darker looking down (as the water all round: makeDome)
  float vy = (wp.y - cameraPosition.y) / max(L, 1e-3);
  // far away, the haze is the water at your own depth (so the far floor melts into the water all round, with no line)
  float dEff = mix(mix(dCam, dObj, 0.5), dCam, clamp(L / 35.0, 0.0, 1.0));
  vec3 ins = uwCol(vy) * uSun * exp(-uK * max(0.0, dEff - uRefD));
  return col * ext + ins * (1.0 - ext);
}`;

// ----------------------------------------------------------------------------- the material family
// o: map, color, emissive, emissiveMap, normalMap, transparent, opacity, side, caus (0..1 caustics on top faces),
//    motion: 'swim' (body wave along an axis), 'sway' (plants: bend with height), 'flap' (ray wings), 'pulse' (jellyfish)
//    axis/centre/half (swim), height (sway), amp, k (waves along the body), rate (beats per second)
const WHITE = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
export function uwMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({
    map: o.map === undefined ? null : o.map, color: o.color ?? 0xffffff, transparent: !!o.transparent, opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide, depthWrite: o.depthWrite ?? !o.transparent, emissive: o.emissive ?? 0x000000,
    emissiveMap: o.emissiveMap || null, normalMap: o.normalMap || null, alphaTest: o.alphaTest || 0, vertexColors: !!o.vertexColors,
  });
  if (o.normalMap && o.normalScale) m.normalScale = new THREE.Vector2(o.normalScale, o.normalScale);
  if (o.blending) m.blending = o.blending;
  if (o.map2) m.defines = { ...(m.defines || {}), UW_MAP2: '' };
  if (o.tri) m.defines = { ...(m.defines || {}), UW_TRI: '' };
  if (o.emissiveVC) m.defines = { ...(m.defines || {}), UW_EVC: '' }; // the glow follows the vertex colours too (light through thin ice)
  const own = m.userData.u = {
    uMatCaus: { value: o.caus ?? 0.6 }, uAmp: { value: o.amp ?? 0 }, uK2: { value: o.k ?? 3 }, uPh: { value: Math.random() * 10 },
    uAx: { value: new THREE.Vector3(...(o.axis || [1, 0, 0])) }, uSide: { value: new THREE.Vector3(...(o.sideAx || [0, 0, 1])) },
    uCtr: { value: new THREE.Vector3(...(o.centre || [0, 0, 0])) }, uHalf: { value: o.half ?? 1 }, uLampMul: { value: o.lampMul ?? 1 },
    uGlow: { value: o.glow ?? 0 }, uMap2: { value: o.map2 || null }, uNorm2: { value: o.normalMap2 || o.normalMap || null }, uMap2Rep: { value: o.map2Rep ?? 1 }, uTri: { value: o.tri || 1 },
  };
  const motion = o.motion || ''; m.userData.motion = motion; m.userData.rate = o.rate ?? 1;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, own);
    const MOT = { swim: 1, sway: 2, flap: 3, pulse: 4 }[motion] || 0;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
${DECL}
uniform float uAmp, uK2, uPh, uHalf; uniform vec3 uAx, uSide, uCtr;
varying vec3 vUwW;
#ifdef UW_MAP2
attribute float blend; varying float vBlend;
#endif
#ifdef UW_TRI
varying vec3 vWN;
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef UW_MAP2
vBlend = blend;
#endif
#if ${MOT} > 0
{
  float iph = uPh;
  #ifdef USE_INSTANCING
  iph += dot(instanceMatrix[3].xyz, vec3(1.71, 2.37, 3.13));
  #endif
  #if ${MOT} == 1
  // a fish: its body bends in a wave that runs back to the tail, growing towards it (the head stays almost still)
  float s = dot(transformed - uCtr, uAx) / uHalf;           // +1 at the snout, -1 at the tail
  float tk = clamp((0.6 - s) / 1.6, 0.0, 1.0);
  transformed += uSide * sin(s * uK2 - iph) * uAmp * uHalf * (0.12 + tk * tk);
  #elif ${MOT} == 2
  // a plant: it leans with the swell, more the higher it is
  float h = clamp((transformed.y - uCtr.y) / uHalf, 0.0, 1.5);
  vec3 wpos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #ifdef USE_INSTANCING
  wpos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #endif
  float sw = sin(uTime * 0.9 + wpos.x * 0.35 + wpos.z * 0.22 + iph * 0.2) + 0.45 * sin(uTime * 2.1 + wpos.z * 0.9 + iph);
  transformed.x += sw * uAmp * h * h * uHalf;
  transformed.z += cos(uTime * 0.7 + wpos.x * 0.3 + iph * 0.3) * uAmp * 0.6 * h * h * uHalf;
  #elif ${MOT} == 3
  // a ray: the wings beat in a wave from the body to the tips
  float sp = abs(dot(transformed - uCtr, uSide)) / uHalf;   // 0 at the body, 1 at a wing tip
  float ch = dot(transformed - uCtr, uAx) / uHalf;
  transformed.y += sin(iph - sp * 1.6 + ch * 0.8) * uAmp * uHalf * pow(sp, 1.5);
  #elif ${MOT} == 4
  // a jellyfish: the bell squeezes and opens, the tentacles trail
  float hh = clamp((transformed.y - uCtr.y) / uHalf, 0.0, 1.0);
  float bell = smoothstep(0.45, 0.85, hh);
  float sq = 0.5 + 0.5 * sin(iph);
  transformed.xz *= 1.0 - uAmp * sq * bell * 0.9 + uAmp * 0.25 * (1.0 - bell) * sin(iph - 1.5);
  transformed.y += uAmp * uHalf * 0.15 * sq * bell;
  transformed.xz += vec2(sin(iph * 0.7 + transformed.y * 5.0), cos(iph * 0.6 + transformed.y * 4.0)) * uAmp * 0.3 * uHalf * (1.0 - bell);
  #endif
}
#endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  vec4 uwp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  uwp = instanceMatrix * uwp;
  #endif
  vUwW = (modelMatrix * uwp).xyz;
  #ifdef UW_TRI
  vec3 trn = objectNormal;
  #ifdef USE_INSTANCING
  trn = mat3(instanceMatrix) * trn;
  #endif
  vWN = normalize(mat3(modelMatrix) * trn);
  #endif
}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
${DECL}
uniform float uMatCaus, uLampMul, uGlow;
varying vec3 vUwW;
#ifdef UW_MAP2
uniform sampler2D uMap2, uNorm2; uniform float uMap2Rep; varying float vBlend;
#endif
#ifdef UW_TRI
uniform float uTri; varying vec3 vWN;
vec4 triTex(sampler2D t, vec3 p, vec3 n, float s) { vec3 b = pow(abs(n), vec3(4.0)); b /= (b.x + b.y + b.z + 1e-5);
  return texture2D(t, p.zy / s) * b.x + texture2D(t, p.xz / s) * b.y + texture2D(t, p.xy / s + 0.37) * b.z; }
#endif
${CAUSTIC_GLSL}
${FOG_GLSL}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined(UW_EVC) && defined(USE_COLOR)\n totalEmissiveRadiance *= vColor.rgb;\n#endif')
      .replace('#include <map_fragment>', o.tri ? (o.map2
        ? `vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), triTex(uMap2, vUwW, vWN, uTri), smoothstep(0.0, 1.0, vBlend)); diffuseColor *= sampledDiffuseColor;`
        : `vec4 sampledDiffuseColor = triTex(map, vUwW, vWN, uTri); diffuseColor *= sampledDiffuseColor;
           diffuseColor.rgb *= mix(0.72, 1.18, texture2D(map, vUwW.xz / 9.0 + 0.5).g * 1.4 - 0.2);`)
        : o.map2 ? THREE.ShaderChunk.map_fragment.replace('vec4 sampledDiffuseColor = texture2D( map, vMapUv );', `vec4 sampledDiffuseColor = texture2D( map, vMapUv );
sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(uMap2, vMapUv * uMap2Rep), smoothstep(0.0, 1.0, vBlend));`) : '#include <map_fragment>')
      .replace('#include <normal_fragment_maps>', o.map2 ? THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
mapN = mix(mapN, texture2D(uNorm2, vMapUv * uMap2Rep).xyz * 2.0 - 1.0, smoothstep(0.0, 1.0, vBlend));`) : '#include <normal_fragment_maps>')
      .replace('#include <opaque_fragment>', `{
  float dObj = max(0.0, uSurf - vUwW.y);
  vec3 down = exp(-uK * dObj) * uSun;
  vec3 lit = outgoingLight - totalEmissiveRadiance;
  vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float facing = max(0.0, dot(normal, upV));
  float caw = uCaus * uMatCaus * facing * exp(-dObj * 0.05);
  lit *= down;
  if (caw > 0.001) { vec3 ca = uwCaustic(vUwW.xz + uSunDir.xz / max(0.2, -uSunDir.y) * vUwW.y); lit *= mix(vec3(1.0), 0.8 + 0.75 * ca, caw); }
  vec3 toF = vUwW - cameraPosition; float L = length(toF);
  if (uLamp > 0.0) {
    float cone = smoothstep(0.72, 0.97, dot(toF / max(L, 1e-4), uCamFwd));
    lit += diffuseColor.rgb * uLamp * uLampMul * (0.1 + cone * 1.5) * exp(-uC * L) / (1.0 + 0.04 * L * L);
  }
  outgoingLight = uwFog(lit + totalEmissiveRadiance * (1.0 + uGlow), vUwW, L);
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'uw1-' + motion + (o.map2 ? '-m2' : '') + (o.tri ? '-tri' : '');
  m.userData.map0 = o.map || WHITE;
  return m;
}

// put every mesh of a loaded scan on the water material (keeps its colour map), one material per original
export function uwize(root, o = {}) {
  const conv = new Map();
  root.traverse((x) => {
    if (!x.isMesh) return; x.castShadow = false; x.receiveShadow = false; x.frustumCulled = !x.isSkinnedMesh;
    const vc = !!x.geometry.attributes.color; // museum scans coloured per vertex instead of by a texture
    const one = (old) => {
      if (!old) return old; const key = vc ? old.uuid + ':vc' : old; if (conv.has(key)) return conv.get(key);
      const see = old.transparent || (old.opacity ?? 1) < 1;
      const nm = uwMat({ map: old.map || null, color: old.color ? old.color.getHex() : 0xffffff, transparent: see || !!o.transparent,
        opacity: o.opacity ?? (see ? Math.min(old.opacity ?? 1, 0.85) : 1), side: see || o.double ? THREE.DoubleSide : THREE.FrontSide,
        emissive: o.emissive ?? 0, emissiveMap: o.emissiveMap || null, caus: o.caus ?? 0.5, motion: o.motion, amp: o.amp, k: o.k,
        axis: o.axis, sideAx: o.sideAx, centre: o.centre, half: o.half, glow: o.glow, depthWrite: o.depthWrite, vertexColors: vc });
      if (old.map) { old.map.anisotropy = 4; }
      conv.set(key, nm); return nm;
    };
    x.material = Array.isArray(x.material) ? x.material.map(one) : one(x.material);
  });
  return root;
}

// ----------------------------------------------------------------------------- the water all round you
// A big sphere that moves with you. Down and to the sides: the water's own glow, darker below. Up: the surface from
// underneath: inside Snell's window the bright sky through rippling waves and the sun's glare; outside it the surface
// is a mirror of the dark water below. Both seen through the water between you and the surface.
export function makeDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 0.0)).xyz; vec4 p = projectionMatrix * viewMatrix * vec4((modelMatrix * vec4(position,1.0)).xyz, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `${DECL}
varying vec3 vD;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 d = normalize(vD);
  float dCam = max(0.0, uSurf - cameraPosition.y);
  vec3 att = uSun * exp(-uK * max(0.0, dCam - uRefD));
  vec3 base = uWater * att;
  vec3 col = uwCol(d.y) * att;
  if (d.y > 0.02 && dCam < 400.0) {
    float cz = d.y;                                  // cos of the angle from straight up
    float path = dCam / cz;                          // metres of water up to the surface along this line
    vec2 sp = cameraPosition.xz + d.xz / cz * dCam;  // where the line meets the surface
    // the surface from below: two wave layers (1.8 m and 0.25 m) bend the sky into moving fragments, and the edge of
    // Snell's window (48.6°) wobbles with them
    vec2 w1 = sp / 1.8 + uTime * vec2(0.06, 0.035) / 1.8, w2 = sp / 0.25 - uTime * vec2(0.18, 0.11) / 0.25;
    float rip = vnoise(w1) * 0.65 + vnoise(w2) * 0.35;
    vec2 cz2 = d.xz * 0.08 + vec2(vnoise(w1 + 7.0) - 0.5, vnoise(w1 - 3.0) - 0.5) * 0.06;
    float cw = 0.6613 + (rip - 0.5) * 0.05;
    float win = smoothstep(cw - 0.015, cw + 0.02, cz);
    float frag = texture2D(uCausTex, sp * 0.11 + cz2 + uTime * vec2(0.012, -0.009)).r;
    vec3 sky = vec3(0.30, 0.62, 0.80) * (0.55 + 0.9 * frag + 0.25 * rip);
    float ring = exp(-pow((cz - cw) * 30.0, 2.0)) * 0.6;
    float sd = max(0.0, dot(normalize(d + vec3(cz2.x, 0.0, cz2.y)), -uSunDir));
    vec3 sun = vec3(1.0, 0.96, 0.86) * (pow(sd, 1400.0) * 40.0 + pow(sd, 90.0) * 1.2 + pow(sd, 8.0) * 0.25) * (0.6 + 0.8 * frag);
    vec3 mirror = uWater * att * (0.5 + 0.6 * rip);
    vec3 S = mix(mirror, sky + sun + vec3(0.6, 0.85, 1.0) * ring, win) * uSun;
    vec3 e = exp(-uC * path * 0.9);                 // looking up, the light comes from a bright, nearby surface
    col = S * e + col * (1.0 - e);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), mat); m.renderOrder = 1000; m.frustumCulled = false; m.name = 'dome'; // drawn after the sea floor and rocks: only the open water is shaded
  m.onBeforeRender = (r, s, cam) => { cam.getWorldPosition(m.position); m.updateMatrixWorld(); };
  return m;
}

// ----------------------------------------------------------------------------- shafts of sunlight
// Tall soft planes hanging from the surface, leaning with the sun, turning to face you, their streaks drifting with the
// waves. Added light (no darkening), fading with depth, with distance, and when you are close to one.
export function makeGodRays(n = 9) {
  const g = new THREE.Group(); g.name = 'godrays';
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uRayAmt: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${DECL}
uniform float uRayAmt; varying vec2 vUv; varying vec3 vW;
void main(){
  float u = vUv.x;
  float st = 0.5 + 0.5 * sin(u * 19.0 + uTime * 0.31 + vW.x * 0.07) * sin(u * 7.3 - uTime * 0.23 + vW.z * 0.05);
  float tap = mix(0.18, 0.45, vUv.y);                        // the shaft narrows towards the surface, spreads with depth
  st = pow(st, 2.0) * smoothstep(0.5 - tap, 0.5 - tap * 0.35, u) * smoothstep(0.5 + tap, 0.5 + tap * 0.35, u);
  float dObj = max(0.0, uSurf - vW.y);
  vec3 toP = vW - cameraPosition; float L = length(toP);
  float sunward = 0.35 + 1.4 * pow(max(0.0, dot(toP / max(L, 1e-3), -uSunDir)), 3.0);
  float a = st * smoothstep(0.0, 0.12, vUv.y) * exp(-dObj * 0.06) * smoothstep(2.5, 8.0, L) * exp(-L * 0.03) * sunward;
  vec3 c = vec3(0.55, 0.85, 1.0) * exp(-uK * dObj) * uSun * uRayAmt * 0.09;
  gl_FragColor = vec4(c * a, 1.0);
}`,
  });
  const geo = new THREE.PlaneGeometry(1, 1, 1, 1); geo.translate(0, -0.5, 0);
  const rays = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5;
    m.userData.r = { a: Math.random() * TAU, d: 5 + Math.random() * 22, w: 1.2 + Math.random() * 3.6, len: 22 + Math.random() * 18, sp: (Math.random() - 0.5) * 0.01 };
    rays.push(m); g.add(m);
  }
  g.userData.mat = mat;
  const yAx = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  g.update = (camPos, dt) => {
    const sd = U.uSunDir.value; const lean = new THREE.Vector3(-sd.x, -sd.y, -sd.z).normalize(); // up the shaft, towards the sun
    for (const m of rays) {
      const r = m.userData.r; r.a += r.sp * dt;
      // shafts stay round you as you swim: wrap their foot points in a 60 m square around you
      let x = camPos.x + Math.cos(r.a) * r.d, z = camPos.z + Math.sin(r.a) * r.d;
      const top = U.uSurf.value;
      m.position.set(x - lean.x / lean.y * 0, top, z);
      m.scale.set(r.w, r.len, 1);
      // lean with the sun, face the camera around the shaft's own axis
      const axis = lean; tmp.copy(camPos).sub(m.position); tmp.addScaledVector(axis, -tmp.dot(axis)).normalize();
      const xAx = new THREE.Vector3().crossVectors(axis, tmp).normalize();
      const mtx = new THREE.Matrix4().makeBasis(xAx, axis, tmp); m.quaternion.setFromRotationMatrix(mtx);
    }
  };
  return g;
}

// ----------------------------------------------------------------------------- specks in the water (marine snow)
// A box of specks round you that wraps as you swim, so they never run out; they sink slowly and drift with the current.
export function makeSnow(n = 2200, box = 13) {
  const geo = new THREE.BufferGeometry(); const a = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i * 3] = Math.random(); a[i * 3 + 1] = Math.random(); a[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
  geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uBox: { value: box }, uPx: { value: 1 }, uSnowCol: { value: new THREE.Color(1, 1, 1) }, uBio: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: `${DECL}
uniform float uBox, uPx, uSnow, uBio; attribute float seed; varying float vA; varying vec3 vC;
void main(){
  vec3 drift = vec3(0.035, -0.012, 0.018) * uTime + vec3(sin(uTime * 0.3 + seed * 30.0), cos(uTime * 0.23 + seed * 17.0), sin(uTime * 0.27 + seed * 9.0)) * 0.03 + vec3(0.0, uSurf, 0.0);
  vec3 p = (fract(position + (drift - cameraPosition) / uBox) - 0.5) * uBox + cameraPosition;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float L = -mv.z;
  gl_Position = projectionMatrix * mv;
  float sz = (0.0015 + 0.004 * seed * seed) * uPx * 900.0 / max(L, 0.1);
  gl_PointSize = clamp(sz, 1.0, 6.0);
  float dObj = max(0.0, uSurf - p.y);
  vec3 sunL = vec3(0.75, 0.95, 1.0) * exp(-uK * dObj) * uSun * 0.9;
  vec3 dir = normalize(p - cameraPosition);
  float cone = smoothstep(0.7, 0.97, dot(dir, uCamFwd));
  vec3 lampL = vec3(1.0, 0.97, 0.9) * uLamp * (0.05 + cone * 1.6) / (1.0 + 0.12 * L * L);
  float bio = uBio * step(0.985, fract(seed * 97.0 + floor(uTime * 0.5 + seed * 5.0) * 0.37)) * (0.5 + 0.5 * sin(uTime * 3.0 + seed * 50.0));
  vC = sunL + lampL + vec3(0.2, 0.8, 1.0) * bio * 3.0;
  vA = (uSnow * (0.08 + 0.14 * seed) + uLamp * cone * 0.25 / (1.0 + 0.08 * L * L)) * smoothstep(7.0, 3.5, L) * smoothstep(0.15, 0.5, L) * exp(-uC.g * L) + bio * 0.9;
}`,
    fragmentShader: `varying float vA; varying vec3 vC;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.renderOrder = 6; p.name = 'snow';
  return p;
}

// ----------------------------------------------------------------------------- rising bubbles from a few sources
export function makeBubbles(sources, n = 260) {
  const geo = new THREE.BufferGeometry(); const a = new Float32Array(n * 3), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const src = sources[i % sources.length]; a.set([src.x, src.y, src.z], i * 3); s[i * 2] = Math.random(); s[i * 2 + 1] = Math.random(); }
  geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(s, 2));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uRise: { value: 6 }, uPx: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: `${DECL}
uniform float uRise, uPx; attribute vec2 seed; varying float vA; varying vec3 vC;
void main(){
  float t = fract(uTime / (6.0 + seed.x * 6.0) + seed.y);
  vec3 p = position + vec3(sin(t * 30.0 + seed.x * 20.0) * 0.08 + (seed.x - 0.5) * 0.4, t * uRise, cos(t * 27.0 + seed.y * 20.0) * 0.08 + (seed.y - 0.5) * 0.4);
  vec4 mv = viewMatrix * vec4(p, 1.0); float L = -mv.z; gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((0.006 + 0.02 * seed.x) * (1.0 + t) * uPx * 900.0 / max(L, 0.1), 1.0, 20.0);
  float dObj = max(0.0, uSurf - p.y);
  vC = vec3(0.8, 0.95, 1.0) * (exp(-uK * dObj) * uSun + uLamp * 0.3 / (1.0 + 0.1 * L * L) + 0.05);
  vA = smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.85, t) * exp(-uC.g * L);
}`,
    fragmentShader: `varying float vA; varying vec3 vC;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard;
  float rim = smoothstep(0.55, 0.95, r) + 0.6 * smoothstep(0.35, 0.0, length(q - vec2(-0.35, 0.35)));
  gl_FragColor = vec4(vC, vA * rim * 0.8);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.renderOrder = 7; return p;
}

// ----------------------------------------------------------------------------- the looks of the different waters
// K: light lost per metre going down; C: per metre of sight (absorption + haze); water: the water's own glow.
export const WATERS = {
  // K: light lost per metre going down; C: per metre of sight (absorption + 0.045 haze); colours: level / up / down, at refD
  reef:  { K: [0.18, 0.055, 0.025], C: [0.17, 0.078, 0.056], water: '#0b7f9e', up: '#46b6d6', down: '#022f4c', refD: 6, sun: 1.0, caus: 1.0, snow: 1.0 },
  kelp:  { K: [0.22, 0.065, 0.06], C: [0.22, 0.075, 0.08], water: '#1b6b74', up: '#5aa8aa', down: '#052f34', refD: 7, sun: 0.95, caus: 0.8, snow: 1.3 },
  grass: { K: [0.18, 0.06, 0.045], C: [0.17, 0.068, 0.06], water: '#1f8a96', up: '#62c0c8', down: '#0a4248', refD: 3, sun: 1.0, caus: 1.0, snow: 1.2 },
  blue:  { K: [0.20, 0.045, 0.018], C: [0.24, 0.085, 0.058], water: '#0a5b8e', up: '#3c9fd0', down: '#021c38', refD: 10, sun: 1.0, caus: 0.5, snow: 0.8 },
  deep:  { K: [0.20, 0.04, 0.012], C: [0.11, 0.085, 0.075], water: '#0a5b8e', up: '#3c9fd0', down: '#021c38', refD: 0, sun: 1.0, caus: 0.0, snow: 1.2 },
  wreck: { K: [0.17, 0.045, 0.022], C: [0.16, 0.07, 0.052], water: '#127aa0', up: '#4ab0d8', down: '#053552', refD: 10, sun: 1.0, caus: 0.9, snow: 1.2 },
  coast: { K: [0.22, 0.075, 0.09], C: [0.24, 0.1, 0.13], water: '#2c6656', up: '#6a9e88', down: '#0e2c24', refD: 4, sun: 0.9, caus: 0.7, snow: 2.0 },
  mangrove: { K: [0.24, 0.13, 0.3], C: [0.2, 0.14, 0.24], water: '#58583a', up: '#8e8e62', down: '#24220f', refD: 1.5, sun: 0.85, caus: 0.45, snow: 2.6 },
  polar: { K: [0.16, 0.05, 0.035], C: [0.1, 0.042, 0.034], water: '#11587a', up: '#74b8d2', down: '#042436', refD: 4, sun: 0.85, caus: 0.25, snow: 0.5 },
  air: { K: [0.02, 0.01, 0.008], C: [0.0011, 0.001, 0.0009], water: '#d8e4ec', up: '#dfeaf2', down: '#1e5a74', refD: 0, sun: 1.0, caus: 0.0, snow: 0.0 }, // above the waves: only the haze of distance
  photo360: { K: [0.18, 0.055, 0.025], C: [0.17, 0.078, 0.056], water: '#0b7f9e', up: '#46b6d6', down: '#022f4c', refD: 6, sun: 1.0, caus: 0.0, snow: 0.0 }, // Real 360° photos
  shore: { K: [0.15, 0.045, 0.04], C: [0.12, 0.05, 0.045], water: '#2a9eb0', up: '#8ad8e6', down: '#0e5462', refD: 2, sun: 1.1, caus: 1.4, snow: 0.7 },
  arctic: { K: [0.17, 0.06, 0.05], C: [0.11, 0.055, 0.045], water: '#175f6e', up: '#70b0bc', down: '#05262e', refD: 4, sun: 0.9, caus: 0.3, snow: 0.8 },
  odisha: { K: [0.2, 0.08, 0.1], C: [0.18, 0.1, 0.1], water: '#3c6e64', up: '#86b8a8', down: '#14322c', refD: 2.5, sun: 1.0, caus: 0.7, snow: 1.8 },
  room:  { K: [0.04, 0.012, 0.008], C: [0.03, 0.012, 0.01], water: '#06404f', up: '#1a6f80', down: '#022028', refD: 0, sun: 1.0, caus: 0.9, snow: 0.3 },
};
export function setWater(w, o = {}) {
  U.uK.value.set(...w.K); U.uC.value.set(...w.C); U.uWater.value.set(w.water); U.uWaterU.value.set(w.up); U.uWaterD.value.set(w.down); U.uRefD.value = w.refD; U.uSun.value = o.sun ?? w.sun; U.uCaus.value = w.caus; U.uSnow.value = w.snow;
}
