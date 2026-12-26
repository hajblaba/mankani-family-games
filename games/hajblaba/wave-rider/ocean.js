// The sea and sky. The wave shape is written twice, for the graphics card (GLSL)
// and in JavaScript (so the surfer sits exactly on it). Keep the two in step.
import * as THREE from "./vendor/three.module.min.js";
export const MAX_WAVES = 6;
// Each level has its own light: horizon, middle and top of the sky, sun glow, clouds (0 to 1).
const c3 = (r, g, b) => new THREE.Vector3(r, g, b);
export const SKIES = [
  { low: c3(.50,.66,.80), mid: c3(.12,.32,.62), top: c3(.03,.12,.36), glow: c3(.55,.45,.30), cloud: .45 },
  { low: c3(.78,.50,.30), mid: c3(.20,.33,.52), top: c3(.05,.13,.32), glow: c3(1.0,.50,.18), cloud: .6 },
  { low: c3(.46,.60,.68), mid: c3(.10,.30,.48), top: c3(.03,.11,.27), glow: c3(.65,.55,.38), cloud: .7 },
  { low: c3(.34,.38,.42), mid: c3(.14,.18,.23), top: c3(.06,.08,.12), glow: c3(.30,.24,.17), cloud: 1 },
  { low: c3(.80,.34,.20), mid: c3(.24,.17,.34), top: c3(.05,.06,.20), glow: c3(1.1,.36,.12), cloud: .75 },
];
export const SUN = new THREE.Vector3(-0.42, 0.3, -0.86).normalize();

// Repeating texture: slopes of small ripples (r, g), foam bubbles (b), soft clouds (a).
function noiseTexture() {
  const N = 512, data = new Uint8Array(N * N * 4);
  const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const value = (x, y, P, s) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash((a + P) % P, (b + P) % P, s);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  };
  const height = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0.5, s = 0; for (let o = 0, P = 6; o < 6; o++, P *= 2, a *= 0.5) s += a * value(x / N * P, y / N * P, P, o); height[y * N + x] = s; }
  const C = 22;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = (a, b) => height[((b + N) % N) * N + (a + N) % N], i = (y * N + x) * 4;
    const cx = x / N * C + (h(x, y) - 0.5) * 1.6, cy = y / N * C + (h(x + 200, y + 90) - 0.5) * 1.6, ix = Math.floor(cx), iy = Math.floor(cy);
    let a = 9, b = 9;
    for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) {
      const px = (ix + n + C) % C, py = (iy + m + C) % C, d = Math.hypot(ix + n + hash(px, py, 8) - cx, iy + m + hash(px, py, 9) - cy);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    data[i] = 128 + (h(x + 1, y) - h(x - 1, y)) * 1500; data[i + 1] = 128 + (h(x, y + 1) - h(x, y - 1)) * 1500;
    data[i + 2] = 255 * Math.max(0, 1 - (b - a) * 2.1); data[i + 3] = 255 * Math.max(0, Math.min(1, h(x, y)));
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

const clamp = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
export const uniforms = {
  uLow: { value: c3(0, 0, 0) }, uMid: { value: c3(0, 0, 0) }, uTop: { value: c3(0, 0, 0) }, uGlow: { value: c3(0, 0, 0) }, uCloud: { value: 0.5 },
  uNoise: { value: null }, uTime: { value: 0 }, uRide: { value: 0 }, uScroll: { value: new THREE.Vector2() }, uSun: { value: SUN },
  uWaves: { value: Array.from({ length: MAX_WAVES }, () => new THREE.Vector4()) }, uSurfer: { value: new THREE.Vector4() }, uTrail: { value: new THREE.Vector4() },
};
const frontWidth = (H, curl) => mix(H * 1.6 + 2.5, H * 0.72 + 1.1, curl);
export function waveAt(i, x) {
  const w = uniforms.uWaves.value[i], r = i ? 0 : uniforms.uRide.value;
  let H = w.y, curl = w.z, broken = w.w;
  const s = x * Math.sqrt(3.6 / Math.max(H, 0.5));
  curl = mix(curl, 1 - smooth(-9, 7, s), r);
  broken = mix(broken, 1 - smooth(-21, -11, s), r);
  H *= mix(1, 1 - 0.5 * smooth(8, 48, s), r);
  return { z: w.x, H: H * (1 - 0.45 * broken), curl, broken, front: frontWidth(H, curl), back: H * 1.7 + 3 };
}
export function surface(x, p, out = new THREE.Vector3()) {
  const t = uniforms.uTime.value, s = uniforms.uScroll.value;
  let y = 0.13 * Math.sin((x + s.x) * 0.23 + (p + s.y) * 0.31 + t * 0.9) + 0.08 * Math.sin((x + s.x) * -0.41 + (p + s.y) * 0.52 + t * 1.3), z = p;
  for (let i = 0; i < MAX_WAVES; i++) {
    if (uniforms.uWaves.value[i].y < 0.01) continue;
    const w = waveAt(i, x), u = p - w.z, width = u < 0 ? w.back : w.front, b = Math.exp(-u * u / (width * width)), throwOut = w.curl * (1 - w.broken) * w.H * b ** 4;
    y += w.H * b - throwOut * 0.28 * smooth(0, 0.5 * w.front, u);
    z += throwOut * 1.15;
  }
  return out.set(x, y, z);
}

const common = `
uniform sampler2D uNoise; uniform vec3 uLow, uMid, uTop, uGlow; uniform float uTime, uRide, uCloud; uniform vec2 uScroll; uniform vec3 uSun; uniform vec4 uWaves[${MAX_WAVES}], uSurfer, uTrail;
vec3 skyColor(vec3 d, float detail) {
  float h = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);
  vec3 c = mix(uLow, uMid, smoothstep(0.0,.26,h));
  c = mix(c, uTop, smoothstep(.2,.8,h));
  c += uGlow * (.30*pow(s,8.0) + .8*pow(s,90.0));
  if (detail > 0.0) {
    vec2 q = d.xz / (h + .16);
    float n = texture2D(uNoise, q*.055 + uTime*.0006).a*.65 + texture2D(uNoise, q*.17 - uTime*.0005).a*.35;
    float cloud = smoothstep(.52-.16*uCloud,.68-.12*uCloud,n) * smoothstep(.01,.12,h);
    c = mix(c, mix(uMid*.6+uLow*.35, uLow*.75+uGlow*.55+.12, clamp(.2 + s*.75 + (.62-n)*2.0, 0.0, 1.0)), cloud*.85);
    c += vec3(14.0,10.5,6.5) * smoothstep(.99965,.9998,s) * (1.0-cloud*.7);
  }
  return c;
}`;
const vertex = common + `
varying vec3 vPos; varying vec3 vN; varying vec2 vP; varying vec4 vWave; varying float vFace;
float shapeB, shapeCurl, shapeBroken, shapeU, shapeH;
vec3 surf(vec2 q) {
  float y = .13*sin((q.x+uScroll.x)*.23+(q.y+uScroll.y)*.31+uTime*.9) + .08*sin((q.x+uScroll.x)*-.41+(q.y+uScroll.y)*.52+uTime*1.3), z = q.y;
  shapeB = 0.0; shapeCurl = 0.0; shapeBroken = 0.0; shapeU = 9.0; shapeH = 0.0;
  for (int i = 0; i < ${MAX_WAVES}; i++) {
    vec4 w = uWaves[i];
    if (w.y < .01) continue;
    float r = i == 0 ? uRide : 0.0, H = w.y, s = q.x * sqrt(3.6/max(H,.5));
    float curl = mix(w.z, 1.0-smoothstep(-9.0,7.0,s), r), broken = mix(w.w, 1.0-smoothstep(-21.0,-11.0,s), r);
    H *= mix(1.0, 1.0-.5*smoothstep(8.0,48.0,s), r);
    float wf = mix(H*1.6+2.5, H*.72+1.1, curl), wb = H*1.7+3.0;
    H *= 1.0-.45*broken;
    float u = q.y-w.x, wd = u < 0.0 ? wb : wf, b = exp(-u*u/(wd*wd)), th = curl*(1.0-broken)*H*b*b*b*b;
    float rough = texture2D(uNoise, vec2(q.x+uScroll.x, u*1.4 - uTime*2.2)*.045).a - .45;
    y += H*b - th*.28*smoothstep(0.0,.5*wf,u) + broken*b*H*rough*1.5;
    z += th*1.15 + broken*b*rough*1.6;
    if (b > shapeB) { shapeB = b; shapeCurl = curl; shapeBroken = broken; shapeU = u/wd; shapeH = H; }
  }
  return vec3(q.x, y, z);
}
void main() {
  vec2 q = position.xz;
  float e = .06 + .004*length(q);
  vec3 a = surf(q + vec2(e,0.0)), b = surf(q + vec2(0.0,e)), p = surf(q);
  vN = normalize(cross(b-p, a-p)); vPos = p; vP = q; vWave = vec4(shapeB, shapeCurl, shapeBroken, shapeU); vFace = shapeH;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const fragment = common + `
varying vec3 vPos; varying vec3 vN; varying vec2 vP; varying vec4 vWave; varying float vFace;
void main() {
  vec3 toEye = cameraPosition - vPos; float dist = length(toEye); vec3 V = toEye/dist, N = normalize(vN);
  if (dot(N,V) < 0.0) N = -N;
  vec2 q = vP + uScroll;
  float b = vWave.x, curl = vWave.y, broken = vWave.z, u = vWave.w, face = smoothstep(.15,.7,b)*step(0.0,u);
  vec2 flow = vec2(0.0, uTime*mix(.25,1.6,face));
  vec2 r = (texture2D(uNoise, (q+flow)*.045).rg - .5)*1.1 + (texture2D(uNoise, (q*mat2(.8,.6,-.6,.8) - vec2(uTime*.35,0.0) + flow)*.13).rg - .5)*.8
         + (texture2D(uNoise, (q + flow*1.3 + uTime*.2)*.41).rg - .5)*.4*exp(-dist*.03);
  r *= mix(1.0,.5,face) * mix(1.0,.45,smoothstep(15.0,120.0,dist));
  vec3 T = normalize(cross(N, vec3(0.0,0.0,1.0)) + vec3(1e-4,0.0,0.0)), B = cross(N,T);
  vec3 n = normalize(N + (T*r.x + B*r.y)*.62);
  float fres = .02 + .98*pow(1.0 - max(dot(n,V),0.0), 5.0);
  vec3 R = reflect(-V,n); R.y = abs(R.y)*.96+.04;
  vec3 sky = skyColor(normalize(R), 0.0);
  float thin = smoothstep(.35,1.0,b) * smoothstep(.6,3.2,vFace) * (1.0-broken);
  float back = pow(max(dot(-V,normalize(uSun+vec3(0.0,-.15,0.0))),0.0), 2.0);
  vec3 deep = mix(vec3(.006,.045,.075), vec3(.012,.095,.115), clamp(vPos.y*.3+.2,0.0,1.0));
  vec3 body = deep + vec3(.03,.36,.31)*thin*(.32+.85*back)*(.55+.45*curl) + vec3(.01,.10,.10)*face*.5;
  vec3 c = mix(body, sky, clamp(fres,0.0,1.0)*mix(.85,.6,face));
  vec3 H = normalize(V+uSun);
  c += vec3(1.0,.74,.46)*(pow(max(dot(n,H),0.0), 420.0)*7.0 + pow(max(dot(n,H),0.0), 60.0)*.22)*(1.0-thin*.6);

  // Foam: white water, the throwing lip, streaks drawn up the face, and the surfer's trail.
  float cells = texture2D(uNoise, (q + flow*.6)*.075).b*.42 + texture2D(uNoise, (q + flow*.6)*.23).b*.33 + texture2D(uNoise, (q + flow*.6)*.71).b*.25, soft = texture2D(uNoise, (q+flow*.5)*.05).a;
  float amount = -.12 + .24*smoothstep(.45,.62,soft)*smoothstep(-1.4,.4,u)*step(.02,vFace);
  amount += broken*smoothstep(.12,.55,b)*1.4;
  amount += smoothstep(.45,1.0,curl)*smoothstep(.93,1.0,b)*.75;
  amount += face*curl*.22*smoothstep(.4,.6,texture2D(uNoise, vec2(q.x*.12, vP.y*.012+uTime*.02)).a);
  amount += smoothstep(-2.2,-.5,u)*(1.0-smoothstep(-.5,0.0,u))*.24*max(curl,broken);
  float behind = -(vP.x - uSurfer.x), path = uTrail.y*(uTrail.w + .35*cos(uTrail.z - behind*.19));
  float trail = uTrail.x*step(0.0,behind)*exp(-behind*.16)*(1.0-smoothstep(.12+behind*.045,.3+behind*.09,abs(vP.y - path)));
  amount += trail*1.1;
  float foam = smoothstep(.92-amount, 1.3-amount*.72, cells + soft*.35);
  foam = max(foam, smoothstep(.75,1.5,amount)*(.72+.28*soft));
  float light = .5 + .5*max(dot(normalize(mix(N,n,.6)+vec3(0.0,.35,0.0)),uSun),0.0);
  vec3 foamColor = mix(uMid*.7+.12, uLow*.45+uGlow*.35+.36, light) * (.72+.4*cells*soft*1.6);
  c = mix(c, foamColor, clamp(foam,0.0,1.0)*.94*exp(-dist*.004));
  c *= 1.0 - .5*uSurfer.w*exp(-dot(vPos-uSurfer.xyz, (vPos-uSurfer.xyz)*vec3(1.1,.5,4.0)));
  float fog = 1.0-exp(-pow(dist*.0062,1.5));
  c = mix(c, skyColor(normalize(vec3(-V.x,.015,-V.z)),0.0), fog);
  gl_FragColor = vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createOcean() {
  uniforms.uNoise.value = noiseTexture();
  const nx = 300, nz = 440, pos = new Float32Array((nx + 1) * (nz + 1) * 3), index = [];
  for (let j = 0, n = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const a = i / nx * 2 - 1, b = j / nz * 2 - 1;
    pos[n++] = a ** 3 * 240 + a * 26; pos[n++] = 0; pos[n++] = b ** 3 * (b < 0 ? 300 : 60) + b * 19;
    if (i < nx && j < nz) { const k = j * (nx + 1) + i; index.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(index);
  const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide }));
  sea.frustumCulled = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }",
    fragmentShader: common + `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = skyColor(d,1.0);
      float az = atan(d.x,-d.z), hill = .052*smoothstep(.25,.75,az)*(.55+texture2D(uNoise,vec2(az*.22,.3)).a) + .02*smoothstep(.1,.5,az);
      c = mix(c, uMid*.55+uLow*.25, step(d.y,hill)*smoothstep(.2,.3,az)*.75); gl_FragColor = vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  sky.frustumCulled = false; sky.renderOrder = -1;
  return { sea, sky };
}
