// Builds a smooth human figure and board, and bends the figure into surfing poses.
import * as THREE from "./vendor/three.module.min.js";
import { buildBoard, PERSONAL, paintedInitials } from "./boards.js?v=10";
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A weak connection can drop a file, so try a few times before giving up.
async function again(get) {
  for (let i = 0; ; i++) try { return await get(); } catch (e) { if (i === 4) throw e; await new Promise(r => setTimeout(r, 300 * 2 ** i)); }
}
// The figure comes from the MakeHuman project's public domain (CC0) model, packed into surfer.bin.
// Figure 0 is the boy, figure 1 the girl. The girl also has MakeHuman's CC0 skin, eyes, lashes, brows and hair.
const FIGURES = await Promise.all(["./surfer.bin", "./girl/girl.bin?v=10"].map(async file => {
  const buffer = await again(async () => { const r = await fetch(new URL(file, import.meta.url)); if (!r.ok) throw new Error(file); return r.arrayBuffer(); }), headLength = new DataView(buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headLength))), J = {};
  for (const k in info.joints) J[k] = V(...info.joints[k]);
  return { buffer, headLength, info, J, UPPER_ARM: J.sL.distanceTo(J.eL), FOREARM: J.eL.distanceTo(J.wL), THIGH: J.hL.distanceTo(J.kL), SHIN: J.kL.distanceTo(J.aL), BACK: J.pel.distanceTo(J.neck) };
}));
const loader = new THREE.TextureLoader();
const PICS = Object.fromEntries(await Promise.all(["skin1", "skin2", "skin3", "eyes1", "eyes2", "eyes3", "hair1", "hair2", "hair3", "lashes", "brows"].map(async name => {
  const t = await again(() => loader.loadAsync(new URL(`./girl/${name}.jpg?v=10`, import.meta.url).href)).catch(() => new THREE.DataTexture(new Uint8Array([190, 150, 125, 255]), 1, 1));
  if (/skin|eyes/.test(name)) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; t.needsUpdate = true;
  return [name, t];
})));
const BONES = [["pel", "mid"], ["mid", "neck"], ["neck", "head"], ["sL", "eL"], ["eL", "wL"], ["sR", "eR"], ["eR", "wR"],
  ["hL", "kL"], ["kL", "aL"], ["hR", "kR"], ["kR", "aR"], ["aL", "tL"], ["aR", "tR"]];
// Skin, wetsuit, wetsuit stripe, hair, eyebrow, (spare), eye white, iris, pupil.
const COLORS = ["#b07a58", "#12181f", "#2b7f8e", "#20150f", "#6b452e", "#000000", "#e4dfd8", "#4b3423", "#080606"].map(c => new THREE.Color(c));

const mixColor = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
const tint = {}; const hex = c => tint[c] ||= new THREE.Color(c);
const HAIR = ["#20150f", "#c79a55", "#08080a", "#8a3a18", "#1d6fb8", "#e23c8c"];
const LENSES = [null, "#0b0d10", "#c92a1c", "#5cc3ea", "#43d15a", "#e0a63a"];
function part(geometry, color, x, y, z, extra = {}) {
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.65, side: THREE.DoubleSide, ...extra }));
  m.position.set(x, y, z);
  return m;
}
// Hats and shades are placed where the head is when the figure stands upright.
export function buildHat(kind) {
  const g = new THREE.Group(), dome = (r, h, d, color, y = 1.725) => { const m = part(new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), color, 0, y, 0.035); m.scale.set(r, h, d); g.add(m); return m; };
  const brim = (inner, outer, color, drop, y) => { const m = part(new THREE.LatheGeometry([[inner, 0], [(inner + outer) / 2, -drop * 0.35], [outer, -drop]].map(p => new THREE.Vector2(...p)), 44), color, 0, y, 0.035, { emissive: color, emissiveIntensity: 0.32 }); m.scale.z = 1.2; g.add(m); };
  if (kind === 1) {
    dome(0.098, 0.096, 0.124, "#1c4f7a"); const peak = part(new THREE.CylinderGeometry(0.088, 0.088, 0.007, 30, 1, false, -Math.PI / 2, Math.PI), "#f2efe6", 0, 1.732, 0.115); peak.scale.z = 1.05; peak.rotation.x = 0.16; g.add(peak);
    g.add(part(new THREE.SphereGeometry(0.009, 12, 8), "#f2efe6", 0, 1.822, 0.035));
  }
  if (kind === 2) { const m = part(new THREE.CylinderGeometry(0.082, 0.1, 0.09, 36), "#e6b84a", 0, 1.77, 0.035); m.scale.z = 1.22; g.add(m); brim(0.099, 0.158, "#d9a838", 0.05, 1.728); }
  if (kind === 3) { dome(0.1, 0.1, 0.126, "#d9b777", 1.735); brim(0.098, 0.25, "#cfa962", 0.03, 1.738); const b = part(new THREE.CylinderGeometry(0.1015, 0.1025, 0.026, 40, 1, true), "#b8402a", 0, 1.752, 0.035); b.scale.z = 1.25; g.add(b); }
  if (kind === 4) {
    dome(0.107, 0.106, 0.134, "#5d7683"); const f = new THREE.Shape(); f.moveTo(-0.075, 0); f.quadraticCurveTo(-0.05, 0.1, -0.085, 0.155); f.quadraticCurveTo(0.045, 0.11, 0.07, 0);
    const fin = part(new THREE.ExtrudeGeometry(f, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004 }), "#4a616d", 0.007, 1.805, 0.03); fin.rotation.y = -Math.PI / 2; g.add(fin);
  }
  if (kind === 5) {
    const gold = { metalness: 0.75, roughness: 0.28, emissive: "#6b4305", emissiveIntensity: 0.55 };
    const ring = part(new THREE.CylinderGeometry(0.104, 0.099, 0.04, 40, 1, true), "#f0bd3c", 0, 1.768, 0.03, gold); ring.scale.z = 1.22; g.add(ring);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.sin(a) * 0.102, z = 0.03 + Math.cos(a) * 0.125; g.add(part(new THREE.ConeGeometry(0.026, 0.062, 4), "#f0bd3c", x, 1.812, z, gold), part(new THREE.SphereGeometry(0.0085, 10, 8), i % 2 ? "#d42a3a" : "#2a7fd4", x * 1.03, 1.769, 0.03 + Math.cos(a) * 0.129)); }
  }
  return g;
}
export function buildShades(kind) {
  const g = new THREE.Group(), color = LENSES[kind];
  if (!color) return g;
  const shape = new THREE.Shape(); shape.moveTo(-0.027, 0.012); shape.quadraticCurveTo(0, 0.02, 0.028, 0.015); shape.quadraticCurveTo(0.03, -0.019, 0.004, -0.021); shape.quadraticCurveTo(-0.022, -0.019, -0.027, 0.012);
  for (const k of [1, -1]) {
    const lens = part(new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002 }), color, k * 0.034, 1.686, 0.153, { roughness: 0.12, metalness: 0.55, emissive: color, emissiveIntensity: 0.25 });
    lens.scale.x = k; lens.rotation.y = k * 0.22; g.add(lens);
    const arm = part(new THREE.BoxGeometry(0.005, 0.009, 0.125), "#15181c", k * 0.0745, 1.692, 0.088); arm.rotation.y = k * -0.12; g.add(arm);
  }
  g.add(part(new THREE.BoxGeometry(0.018, 0.005, 0.005), "#15181c", 0, 1.694, 0.163));
  return g;
}

const SKIN = "#b07a58";
// ---------- Girls' hair: 1 ponytail, 2 long and loose, 3 braids. Kept in place on the head, with the loose ends swaying. ----------
function hairLook(color) { return new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide }); }
// A lock of hair along a curve: thick in the middle, thin at the end, with fine grooves like strands.
function lock(points, radius, material, twist = 0, flat = 1) {
  const curve = new THREE.CatmullRomCurve3(points), A = 40, B = 22, pos = [], idx = [], frames = curve.computeFrenetFrames(A, false);
  for (let i = 0; i <= A; i++) {
    const t = i / A, c = curve.getPointAt(t), r = radius(t);
    for (let j = 0; j <= B; j++) { const a = j / B * Math.PI * 2, k = r * (1 + 0.07 * Math.sin(a * 9 + t * twist)); c.toArray(pos, pos.length); const n = pos.length - 3, N = frames.normals[i], M = frames.binormals[i]; for (const [q, axis] of ["x", "y", "z"].entries()) pos[n + q] += N[axis] * Math.cos(a) * k * flat + M[axis] * Math.sin(a) * k; }
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}
// Special avatars: the colour of the whole body, how shiny or glowing it is, and what is worn on the head and back.
const crack = (x, y, z) => Math.abs(Math.sin(x * 24 + Math.sin(y * 19) * 1.6) + Math.sin(y * 21 + z * 17 + Math.sin(x * 15) * 1.4));
const AVATARS = [null,
  { covers: true, metal: 0.45, rough: 0.3, glow: 1.3, color: (x, y, z, r) => { const joint = [0.52, 0.98, 1.2].some(h => Math.abs(y - h) < 0.022) && Math.abs(x) < 0.32; return hex(r === 2 ? "#25d8f5" : r === 0 ? "#3b444d" : joint ? "#23292f" : Math.abs(x) < 0.1 && y > 1.24 && y < 1.38 && z > 0.05 ? "#25d8f5" : y < 0.95 ? "#8c99a4" : "#c3ccd4"); } },
  { covers: true, metal: 0, rough: 0.6, glow: 0, color: (x, y, z, r) => hex(r === 2 ? "#e8622c" : r === 0 ? "#5b6670" : Math.abs(y - 0.97) < 0.03 && Math.abs(x) < 0.25 ? "#59636d" : Math.abs(x) < 0.08 && y > 1.2 && y < 1.34 && z > 0.05 ? "#2d6fc4" : "#eef1f3") },
  { covers: true, metal: 0.05, rough: 0.35, glow: 0, color: (x, y, z) => mixColor("#557483", "#eef3f3", (z - 0.035) * 28 * (Math.abs(x) < 0.17 ? 1 : 0)) },
  { covers: false, metal: 0, rough: 0.75, glow: 1.9, color: (x, y, z, r) => r === 7 || r === 8 ? hex("#ffd23a") : r === 3 ? hex("#ff8a1e") : (n => n < 0.2 ? hex("#ffb02a") : n < 0.42 ? hex("#e23a08") : hex("#241a1a"))(crack(x, y, z)) },
  { covers: false, metal: 0.6, rough: 0.24, glow: 0.28, color: (x, y, z, r) => r === 7 || r === 8 ? hex("#3b2407") : r === 2 || r === 3 ? hex("#fff3c4") : mixColor("#d99a24", "#ffe08a", 0.5 + 0.5 * Math.sin(y * 8 + x * 4)) },
];
function ball(color, x, y, z, sx, sy, sz, extra) { const m = part(new THREE.SphereGeometry(1, 36, 24), color, x, y, z, extra); m.scale.set(sx, sy, sz); return m; }
function avatarHead(kind) {
  const g = new THREE.Group(), box = (w, h, d, color, x, y, z, extra) => { const m = part(new THREE.BoxGeometry(w, h, d), color, x, y, z, extra); g.add(m); return m; };
  if (kind === 1) {
    const steel = { metalness: 0.45, roughness: 0.3 }, light = { emissive: "#25d8f5", emissiveIntensity: 1.6 }, shape = new THREE.Shape(), a = 0.125, b = 0.15, c = 0.045;
    shape.moveTo(-a + c, -b); shape.lineTo(a - c, -b); shape.quadraticCurveTo(a, -b, a, -b + c); shape.lineTo(a, b - c); shape.quadraticCurveTo(a, b, a - c, b); shape.lineTo(-a + c, b); shape.quadraticCurveTo(-a, b, -a, b - c); shape.lineTo(-a, -b + c); shape.quadraticCurveTo(-a, -b, -a + c, -b);
    g.add(part(new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 4 }), "#c3ccd4", 0, 1.705, -0.085, steel));
    box(0.205, 0.085, 0.02, "#10171d", 0, 1.735, 0.181); for (const x of [-0.05, 0.05]) g.add(ball("#25d8f5", x, 1.735, 0.192, 0.021, 0.021, 0.008, light));
    for (let i = 0; i < 5; i++) box(0.014, 0.026, 0.012, i % 2 ? "#25d8f5" : "#3b444d", -0.05 + i * 0.025, 1.62, 0.183, i % 2 ? light : {});
    for (const x of [-0.148, 0.148]) { const m = part(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 24), "#59636d", x, 1.71, 0.04, steel); m.rotation.z = Math.PI / 2; g.add(m); }
    g.add(part(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 10), "#59636d", 0, 1.91, 0.04, steel), ball("#ff5a3c", 0, 1.97, 0.04, 0.02, 0.02, 0.02, { emissive: "#ff5a3c", emissiveIntensity: 1.2 }));
  }
  if (kind === 2) {
    g.add(ball("#f3f5f6", 0, 1.7, 0.035, 0.18, 0.187, 0.19, { roughness: 0.35 }), ball("#e2a63c", 0, 1.71, 0.098, 0.152, 0.13, 0.152, { roughness: 0.08, metalness: 0.55, emissive: "#6b3d08", emissiveIntensity: 0.6 }));
    const ring = part(new THREE.TorusGeometry(0.115, 0.02, 14, 40), "#59636d", 0, 1.535, 0.02); ring.rotation.x = Math.PI / 2; g.add(ring);
    for (const x of [-0.178, 0.178]) { const m = part(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 20), "#e8622c", x, 1.7, 0.03); m.rotation.z = Math.PI / 2; g.add(m); }
  }
  if (kind === 3) {
    const skin = "#557483"; g.add(ball(skin, 0, 1.74, 0.03, 0.14, 0.185, 0.165, { roughness: 0.35 }), ball(skin, 0, 1.79, 0.13, 0.092, 0.07, 0.19, { roughness: 0.35 }), ball("#eef3f3", 0, 1.635, 0.075, 0.122, 0.075, 0.145, { roughness: 0.4 }), ball("#7d1f2a", 0, 1.688, 0.105, 0.108, 0.038, 0.128));
    for (let i = 0; i < 11; i++) { const a = -1.15 + i * 0.23, x = Math.sin(a) * 0.107, z = 0.105 + Math.cos(a) * 0.127; for (const up of [1, -1]) { const m = part(new THREE.ConeGeometry(0.0125, 0.032, 6), "#ffffff", x, 1.688 + up * 0.02, z); if (up > 0) m.rotation.x = Math.PI; g.add(m); } }
    for (const x of [-1, 1]) g.add(ball("#f4f7f7", x * 0.098, 1.8, 0.128, 0.027, 0.029, 0.024), ball("#0a0d10", x * 0.102, 1.799, 0.142, 0.018, 0.021, 0.018, { roughness: 0.05 }), ball("#ffffff", x * 0.1, 1.807, 0.159, 0.005, 0.005, 0.005, { emissive: "#ffffff" }));
  }
  if (kind === 4) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, m = part(new THREE.ConeGeometry(0.03, 0.12 + 0.05 * (i % 3), 7), i % 2 ? "#ff8a1e" : "#ffc52e", Math.sin(a) * 0.05, 1.86, 0.02 + Math.cos(a) * 0.06, { emissive: i % 2 ? "#ff5a0a" : "#ff9d1e", emissiveIntensity: 1.3 }); m.rotation.set(Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4); g.add(m); }
  if (kind === 5) { const m = part(new THREE.TorusGeometry(0.125, 0.011, 14, 56), "#fff0b0", 0, 1.94, 0.02, { emissive: "#ffd860", emissiveIntensity: 1.2 }); m.rotation.x = Math.PI / 2 - 0.12; g.add(m); }
  return g;
}
function avatarBack(kind) {
  const g = new THREE.Group();
  if (kind === 2) { g.add(part(new THREE.BoxGeometry(0.27, 0.36, 0.13), "#dfe5e8", 0, 1.3, -0.165)); for (const x of [-0.08, 0.08]) g.add(part(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 20), "#e8622c", x, 1.3, -0.25)); }
  if (kind === 3) { const s = new THREE.Shape(); s.moveTo(0.13, 0); s.quadraticCurveTo(0.06, 0.12, -0.03, 0.23); s.quadraticCurveTo(-0.02, 0.09, -0.12, 0); const m = part(new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005 }), "#46626f", 0.008, 1.33, -0.075); m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); m.rotation.order = "ZYX"; m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0))); g.add(m); }
  if (kind === 5) for (const k of [1, -1]) for (let i = 0; i < 6; i++) {
    const L = 0.86 - i * 0.1, s = new THREE.Shape(); s.moveTo(0, -0.03); s.quadraticCurveTo(L * 0.6, -0.075, L, 0.02); s.quadraticCurveTo(L * 0.5, 0.06, 0, 0.03);
    const m = part(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), i % 2 ? "#ffe9a6" : "#f3c14a", k * 0.05, 1.42 - i * 0.028, -0.115 - i * 0.008, { metalness: 0.4, roughness: 0.3, emissive: "#b87608", emissiveIntensity: 0.45 }), a = 0.85 - i * 0.28;
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(k * Math.cos(a), Math.sin(a), -0.28).normalize(), V(-k * Math.sin(a), Math.cos(a), 0), V(0, 0, k))); g.add(m);
  }
  return g;
}
function buildGeometry({ buffer, headLength, info }) {
  let at = 4 + headLength;
  const n = info.verts, take = (Type, count) => { const a = new Type(buffer.slice(at, at + count * Type.BYTES_PER_ELEMENT)); at += a.byteLength; return a; };
  const index = take(Uint16Array, info.tris * 3), packed = take(Int16Array, n * 3), group = take(Uint16Array, n), region = take(Uint8Array, n), bones = take(Uint8Array, n * 4), weights = take(Uint8Array, n * 4);
  const pos = Float32Array.from(packed, v => v / info.scale), color = new Float32Array(n * 3), sums = [], a = V(), b = V(), c = V();
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(pos, index[i] * 3); b.fromArray(pos, index[i + 1] * 3); c.fromArray(pos, index[i + 2] * 3);
    b.sub(a); c.sub(a); b.cross(c);
    for (let k = 0; k < 3; k++) (sums[group[index[i + k]]] ||= V()).add(b);
  }
  sums.forEach(v => v.normalize());
  const normal = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const N = sums[group[i]], r = region[i];
    N.toArray(normal, i * 3); COLORS[r].toArray(color, i * 3);
    const out = r === 1 || r === 2 ? 0.004 : r === 3 ? 0.007 + 0.004 * Math.sin(pos[i * 3] * 210 + pos[i * 3 + 2] * 60) : 0;
    pos[i * 3] += N.x * out; pos[i * 3 + 1] += N.y * out; pos[i * 3 + 2] += N.z * out;
  }
  const g = new THREE.BufferGeometry();
  g.userData.region = region;
  g.setAttribute("rest", new THREE.BufferAttribute(pos, 3)); g.setAttribute("edges", new THREE.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => { const r = region[i >> 1]; return i % 2 ? (r === 2 ? -1 : 1) : r === 1 || r === 2 ? 1 : -1; }), 2));
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(normal, 3)); g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(bones, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

// ---- The girl: real skin pictures, a wetsuit drawn per pixel, and hair made of strands.
const rgb = c => { const k = new THREE.Color(c); return `vec3(${[k.r, k.g, k.b].map(v => v.toFixed(4)).join()})`; };
// Wetsuit designs, in the order of GEAR.suit in game.js: the colour at each point of the suit (x across, y up, z forwards, in metres). b is the arm band (0 to 1).
const SUIT_CODE = `
float edge(float a, float x) { float w = fwidth(x) + 1e-5; return smoothstep(a - w, a + w, x); }
float dots(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 suitAt(vec3 p, float b, int kind) {
  float ax = abs(p.x), x = p.x, y = p.y, z = p.z;
  if (kind == 0) return mix(${rgb("#12181f")}, ${rgb("#2b7f8e")}, b);
  if (kind == 1) return mix(mix(mix(${rgb("#0e2a55")}, ${rgb("#1b4f8c")}, clamp((y - .4) / 1.1, 0., 1.)), ${rgb("#2f8fd0")}, edge(.105, ax) * edge(1., y)), ${rgb("#e8f1f4")}, b);
  if (kind == 2) return mix(mix(${rgb("#1b2233")}, ${rgb("#c92f2a")}, edge(.93, y)), ${rgb("#f4f1ea")}, max(b, edge(1.2, y) * (1. - edge(1.3, y))));
  if (kind == 3) return mix(y > .95 ? mix(${rgb("#ef6a3a")}, ${rgb("#5a2a72")}, clamp((y - .95) / .55, 0., 1.)) : mix(${rgb("#f7b84e")}, ${rgb("#ef6a3a")}, clamp((y - .2) / .75, 0., 1.)), ${rgb("#ffe3a0")}, b);
  if (kind == 4) return mix(mix(${rgb("#15171a")}, ${rgb("#f2efe8")}, edge(0., sin(y * 62. + sin(x * 26.) * 1.7 + z * 9.))), ${rgb("#d43b34")}, b);
  if (kind == 5) { float n = sin(x * 31. + 2.) + sin(y * 27. + x * 13.) + sin(z * 34. + y * 17.); return mix(mix(mix(${rgb("#123a45")}, ${rgb("#1f6a68")}, edge(-.5, n)), ${rgb("#3fa08c")}, edge(.8, n)), ${rgb("#e9a23b")}, b); }
  if (kind == 6) return mix(mix(${rgb("#14161b")}, ${rgb("#c6f135")}, max(edge(.19, ax) * edge(1., y), edge(.14, ax) * (1. - edge(.95, y)))), ${rgb("#ff3d9a")}, b);
  if (kind == 8) return mix(mix(mix(${rgb("#ff8fb0")}, ${rgb("#f0467e")}, clamp((y - .3) / 1.1, 0., 1.)), ${rgb("#fff1ea")}, edge(0., .032 - abs(y - 1.2 - ax * .55)) * edge(1.02, y)), ${rgb("#ff9a4a")}, b);
  if (kind == 9) { float up = edge(1.03, y), s = max((1. - edge(.05, ax)) * up, edge(1.015, y) * (1. - edge(1.045, y))); return mix(mix(mix(${rgb("#12499c")}, ${rgb("#ffffff")}, s), ${rgb("#e23a34")}, (1. - edge(.028, ax)) * edge(1.045, y)), ${rgb("#ffffff")}, b); }
  if (kind == 10) { float w = y + .022 * sin(x * 42. + z * 24.), n = floor(w * 9.), f = fract(w * 9.), k = fwidth(w * 9.) + 1e-4; vec3 c = mix(${rgb("#0b3f78")}, ${rgb("#38b6d8")}, .5 + .5 * sin(n * 2.4)); return mix(mix(c, ${rgb("#eefbff")}, smoothstep(.82 - k, .82 + k, f) * (1. - smoothstep(1. - k, 1., f) * .5)), ${rgb("#ffd24a")}, b); }
  if (kind == 11) {
    vec2 q = vec2(x + z * .6, y) * 9.; q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), f = fract(q) - .5; float a = atan(f.y, f.x) + dots(id) * 6., d = length(f), petal = 1. - edge(.27 + .13 * cos(a * 5.), d);
    vec3 c = mix(${rgb("#0d5f66")}, ${rgb("#17907f")}, edge(.2, sin(q.x * 3. + q.y * 5.) * sin(q.y * 2.3 - q.x * 4.))); c = mix(c, dots(id + 3.) > .5 ? ${rgb("#ff5f86")} : ${rgb("#ffb03a")}, petal); return mix(mix(c, ${rgb("#fff3b0")}, 1. - edge(.085, d)), ${rgb("#ff5f86")}, b);
  }
  if (kind == 12) {
    vec2 q = vec2(x + z * .7, y) * 24., id = floor(q); float near = 9.; vec2 at = vec2(0.);
    for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 c = id + vec2(i, j), o = c + .5 + .3 * (vec2(dots(c), dots(c + 7.)) - .5) * 2.; float d = length(q - o); if (d < near) { near = d; at = q - o; } }
    float ring = near + .07 * sin(atan(at.y, at.x) * 3. + id.x); return mix(mix(mix(${rgb("#b06a28")}, ${rgb("#e0a458")}, edge(.24, ring)), ${rgb("#2a1a10")}, edge(.24, ring) * (1. - edge(.4, ring))), ${rgb("#2a1a10")}, b);
  }
  if (kind == 13) { float h = fract(y * 1.5 + ax * .9); return mix(clamp(abs(fract(h + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.) * vec3(.85, .62, .85) + .03, vec3(.95), b); }
  if (kind == 14) {
    float n = .5 + .5 * sin(x * 13. + 3. * sin(y * 7.) + z * 9.), m = .5 + .5 * sin(y * 11. + 2. * sin(x * 15.)); vec3 c = mix(${rgb("#0a0a26")}, ${rgb("#6a2fb0")}, n * m) + ${rgb("#d63f9c")} * pow(n * (1. - m), 2.) * .8;
    vec2 q = vec2(x + z * .8, y) * 52., id = floor(q); float s = dots(id); c += step(.82, s) * (1. - smoothstep(.04, .05 + .3 * fract(s * 91.), length(fract(q) - .5))); return mix(c, ${rgb("#7fe9ff")}, b);
  }
  if (kind == 15) {
    vec2 q = vec2(x + z * .7, y) * vec2(26., 34.); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - vec2(.5, 1.); float d = length(f * vec2(1.15, .95)), belly = (1. - edge(.075, ax)) * step(.0, z) * step(.9, y);
    vec3 c = mix(${rgb("#0f5b3c")}, ${rgb("#3fc07a")}, clamp(d * 1.05, 0., 1.)) * (1. - .75 * edge(.78, d)); return mix(mix(c, mix(${rgb("#e9a531")}, ${rgb("#a8641a")}, edge(.8, fract(y * 24.))), belly), ${rgb("#e9a531")}, b);
  }
  return mix(mix(${rgb("#b9801f")}, ${rgb("#f6d878")}, .5 + .5 * sin(y * 9. + x * 5.)), ${rgb("#3b2407")}, b);
}`;
const reader = figure => { let at = 4 + figure.headLength; const start = at; return { start, go: to => { at = to; }, take: (Type, count) => { const a = new Type(figure.buffer.slice(at, at + count * Type.BYTES_PER_ELEMENT)); at += a.byteLength; return a; } }; };
function smoothNormals(pos, index, group) {
  const sums = [], a = V(), b = V(), c = V(), out = new Float32Array(pos.length);
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(pos, index[i] * 3); b.fromArray(pos, index[i + 1] * 3); c.fromArray(pos, index[i + 2] * 3); b.sub(a); c.sub(a); b.cross(c);
    for (let k = 0; k < 3; k++) (sums[group[index[i + k]]] ||= V()).add(b);
  }
  sums.forEach(v => v.normalize());
  for (let i = 0; i < group.length; i++) sums[group[i]]?.toArray(out, i * 3);
  return out;
}
const geometryOf = (pos, normal, uv, index, bones, weights) => {
  const g = new THREE.BufferGeometry(), set = (name, a, n, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, n, norm));
  set("position", pos, 3); set("normal", normal, 3); set("uv", uv, 2, true); set("skinIndex", bones, 4); set("skinWeight", weights, 4, weights instanceof Uint8Array); g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
};
function girlGeometry(figure) {
  const { info } = figure, n = info.verts, { take } = reader(figure), scale = v => v / info.scale;
  const index = take(Uint16Array, info.tris * 3), pos = Float32Array.from(take(Int16Array, n * 3), scale), group = take(Uint16Array, n), uv = take(Uint16Array, n * 2), edges = Float32Array.from(take(Int16Array, n * 2), scale), bones = take(Uint8Array, n * 4), weights = take(Uint8Array, n * 4);
  const normal = smoothNormals(pos, index, group), region = new Uint8Array(n), rest = pos.slice();
  for (let i = 0; i < n; i++) {
    const [suit, band] = [edges[i * 2], edges[i * 2 + 1]], out = 0.003 * Math.max(0, Math.min(1, suit / 0.004));
    region[i] = suit < 0 ? 0 : band < 0 ? 2 : 1;
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += normal[i * 3 + k] * out;
  }
  const g = geometryOf(pos, normal, uv, index, bones, weights);
  g.setAttribute("rest", new THREE.BufferAttribute(rest, 3)); g.setAttribute("edges", new THREE.BufferAttribute(edges, 2)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.userData.region = region;
  return g;
}
const partCache = {};
function girlPart(figure, name) {
  if (partCache[name]) return partCache[name];
  const { at, verts: n, tris } = figure.info.parts[name], { start, go, take } = reader(figure); go(start + at);
  const index = take(Uint16Array, tris * 3), pos = Float32Array.from(take(Int16Array, n * 3), v => v / figure.info.scale), group = take(Uint16Array, n), uv = take(Uint16Array, n * 2), bones = new Uint8Array(n * 4), weights = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { // hair below the neck follows the back, the rest follows the head
    const y = pos[i * 3 + 1], head = name.startsWith("hair") ? THREE.MathUtils.smoothstep(y, 1.36, 1.56) : 1;
    bones[i * 4] = 2; bones[i * 4 + 1] = 1; weights[i * 4] = head; weights[i * 4 + 1] = 1 - head;
  }
  return partCache[name] = geometryOf(pos, smoothNormals(pos, index, group), uv, index, bones, weights);
}
function girlSkin(shared) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: PICS.skin1, roughness: 0.55 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = "attribute vec3 rest; attribute vec2 edges; varying vec3 vRest; varying vec2 vEdges;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vRest = rest; vEdges = edges;");
    s.fragmentShader = "uniform float uGlow, uSpecial; uniform vec3 uHair; uniform int uSuit; varying vec3 vRest; varying vec2 vEdges;\n" + SUIT_CODE + "\n" + s.fragmentShader
      .replace("#include <map_fragment>", `
  float worn = edge(0., vEdges.x), hem = worn * (1. - edge(.004, vEdges.x));
  vec3 skin = texture2D(map, vMapUv).rgb, cloth = suitAt(vRest, 1. - edge(0., vEdges.y), uSuit) * (1. - .45 * hem);
  // Rosy lips and cheeks.
  float ax = abs(vRest.x), lip = smoothstep(1.15, .75, length(vec2(ax / .029, (vRest.y - 1.603) / .0145))) * step(.12, vRest.z);
  float blush = exp(-pow(length(vec2(ax - .043, (vRest.y - 1.637) * 1.2)) / .019, 2.)) * smoothstep(.07, .11, vRest.z);
  skin *= mix(vec3(1.), vec3(.95, .60, .66), lip) * mix(vec3(1.), vec3(1.04, .78, .78), blush * .7) * vec3(.93, .88, .85);
  // The scalp takes the hair's colour, so no gaps show under a hat.
  skin = mix(skin, uHair * .5, smoothstep(0., .012, vRest.y - 1.70 - max(0., vRest.z - .02) * .75));
  vec3 own = mix(skin, cloth, worn);`)
      .replace("#include <color_fragment>", "diffuseColor.rgb = mix(own, vColor.rgb, uSpecial);")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(.52, .44, worn), roughness, uSpecial);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
  totalEmissiveRadiance += uSpecial * vColor.rgb * uGlow * smoothstep(0.25, 0.7, max(vColor.r, vColor.b) - min(vColor.r, vColor.b));
  // Skin lets a little warm light through, most at its edges.
  totalEmissiveRadiance += (1. - uSpecial) * (1. - worn) * skin * vec3(.10, .035, .02) * (1. + 2. * pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.));`);
  };
  return m;
}
function strands(map, shared, lash) {
  // The picture holds brightness in its top half and the see-through part in its bottom half.
  const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.5, alphaTest: lash ? 0.04 : 0.35, transparent: lash, depthWrite: !lash, alphaToCoverage: !lash });
  // Soft hair edges must not make holes in the picture itself.
  if (!lash) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    if (!lash) s.vertexShader = "uniform float uTime, uHat, uTie; varying float vTie;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
  float low = max(0., 1.55 - position.y); transformed.x += low * .07 * sin(uTime * 2.7 + position.y * 5.); transformed.z += low * .04 * sin(uTime * 2.1);
  float cap = uHat * smoothstep(1.69, 1.73, position.y); transformed.xz = mix(transformed.xz, vec2(0., .015) + (transformed.xz - vec2(0., .015)) * .94, cap); transformed.y -= cap * .012;
  vTie = uTie * smoothstep(1.222, 1.227, position.y) * smoothstep(1.25, 1.245, position.y); transformed += normal * .005 * vTie;`);
    s.fragmentShader = (lash ? "" : "varying float vTie;\n") + s.fragmentShader.replace("#include <map_fragment>", `
  float shine = texture2D(map, vec2(vMapUv.x, .5 + vMapUv.y * .5)).r / .43;
  diffuseColor.rgb *= pow(shine, 1.25); diffuseColor.a *= texture2D(map, vec2(vMapUv.x, vMapUv.y * .5)).r;${lash ? "" : `
  diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb("#f2558a")}, step(.5, vTie));`}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness + .18 * (1. - shine), .3, .8);");
  };
  m.customProgramCacheKey = () => lash ? "lash" : "hair";
  return m;
}
function girlEyes(map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.12 });
  // The clear front of the eye is a see-through patch in the picture's corner.
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "if (vMapUv.x > .84 && vMapUv.y < .16) discard;\n#include <map_fragment>"); };
  m.customProgramCacheKey = () => "eyes";
  return m;
}

// A hibiscus for long hair and a soft tie for the ponytail.
function hairPiece(body, hat) {
  const g = new THREE.Group();
  if (body === 1) { const t = part(new THREE.TorusGeometry(0.018, 0.009, 14, 32), "#f2558a", 0, 1.645, -0.112, { roughness: 0.8 }); t.rotation.x = 1.25; g.add(t); }
  if (body === 2 && !hat) {
    const f = new THREE.Group(); f.position.set(0.108, 1.715, 0.082); f.lookAt(0.3, 1.75, 0.3);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = part(new THREE.SphereGeometry(1, 20, 14), "#f45b90", Math.cos(a) * 0.016, Math.sin(a) * 0.016, 0.002); p.scale.set(0.0165, 0.0125, 0.004); p.rotation.set(0, -0.35, 0); p.rotation.z = a; g.add(p); f.add(p); }
    f.add(part(new THREE.SphereGeometry(0.0055, 14, 10), "#ffd34d", 0, 0, 0.007)); g.add(f);
  }
  return g;
}

// Poses: board points along +x, top is +y. Hands and feet have fixed targets; knees and elbows follow.
const pose = (pel, neck, face, look, handL, handR, footL, footR) => ({ pel, neck, face, look, handL, handR, footL, footR });
const POSES = {
  prone: () => pose(V(-0.2, 0.21, 0), V(0.3, 0.35, 0), V(0.2, -1, 0), V(1, 0.25, 0), V(0.65, 0, -0.35), V(0.65, 0, 0.35), V(-1.03, 0.17, -0.1), V(-1.03, 0.17, 0.1)),
  duck: () => pose(V(-0.25, 0.14, 0), V(0.25, 0.17, 0), V(0.1, -1, 0), V(1, -0.2, 0), V(0.5, 0.05, -0.24), V(0.5, 0.05, 0.24), V(-1.05, 0.2, -0.1), V(-1.05, 0.12, 0.1)),
  ride: () => pose(V(-0.12, 0.6, -0.12), V(0.12, 1.08, 0.1), V(0.55, -0.2, 1), V(1, -0.05, 0.3), V(0.66, 0.86, 0.34), V(-0.42, 0.98, 0.3), V(0.4, 0.13, 0), V(-0.45, 0.12, 0)),
  sit: () => pose(V(-0.3, 0.2, 0), V(-0.24, 0.8, 0), V(1, 0.05, 0), V(1, 0, 0.15), V(0.12, 0.2, -0.16), V(0.12, 0.2, 0.16), V(0.02, -0.42, -0.34), V(0.02, -0.42, 0.34)),
  // Standing on the deck in the menu.
  Relaxed: () => pose(V(0, 0.955, 0), V(0, 1.53, 0), V(0, 0, 1), V(0, 0, 1), V(0.36, 0.93, 0.1), V(-0.36, 0.93, 0.1), V(0.14, 0.075, 0.02), V(-0.14, 0.075, 0)),
  "Wave hello": () => pose(V(0.02, 0.955, 0), V(0, 1.53, 0), V(0, 0, 1), V(0, 0.05, 1), V(0.36, 0.93, 0.1), V(-0.46, 1.78, 0.14), V(0.14, 0.075, 0.02), V(-0.14, 0.075, 0)),
  "Arms up": () => pose(V(0, 0.95, 0), V(0, 1.53, 0), V(0, 0, 1), V(0, 0.15, 1), V(0.42, 1.88, 0.05), V(-0.42, 1.88, 0.05), V(0.18, 0.075, 0), V(-0.18, 0.075, 0)),
  Strong: () => pose(V(0, 0.94, 0), V(0, 1.53, 0), V(0, 0, 1), V(0.3, 0.05, 1), V(0.4, 1.66, 0.08), V(-0.4, 1.66, 0.08), V(0.2, 0.075, 0), V(-0.2, 0.075, 0)),
  Dance: () => pose(V(0, 0.9, 0), V(0, 1.5, 0), V(0, 0, 1), V(0, 0, 1), V(0.42, 1.3, 0.25), V(-0.42, 1.3, 0.25), V(0.2, 0.075, 0.03), V(-0.2, 0.075, 0)),
  belly: () => pose(V(-0.22, 0.21, 0), V(0.24, 0.39, 0), V(0.45, -1, 0), V(1, 0.1, 0), V(0.5, 0.07, -0.24), V(0.5, 0.07, 0.24), V(-1.05, 0.18, -0.1), V(-1.05, 0.17, 0.1)),
  tumble: () => pose(V(-0.2, 0.75, 0.3), V(0.15, 1.15, 0.5), V(0.4, -0.6, 1), V(0.6, -0.5, 0.6), V(0.55, 1.5, 0.3), V(-0.5, 1.35, 0.8), V(0.3, 0.2, 0.6), V(-0.75, 0.35, 0.3)),
  air: () => pose(V(-0.05, 0.56, -0.12), V(0.08, 1.02, 0.06), V(0.3, -0.3, 1), V(1, -0.3, 0.3), V(0.7, 1.12, 0.2), V(-0.55, 1.2, 0.1), V(0.36, 0.13, 0), V(-0.42, 0.12, 0)),
  tuck: () => pose(V(-0.05, 0.42, -0.16), V(0.06, 0.85, 0.08), V(0.2, -0.4, 1), V(1, -0.3, 0.4), V(0.45, 0.45, 0.3), V(-0.42, 0.5, 0.3), V(0.36, 0.13, 0), V(-0.42, 0.12, 0)),
  grab: () => pose(V(-0.08, 0.44, -0.2), V(0.1, 0.82, 0.12), V(0.2, -0.5, 1), V(1, -0.2, 0.3), V(0.6, 1.2, -0.1), V(0.0, 0.08, 0.25), V(0.38, 0.13, 0), V(-0.42, 0.12, 0)),
  glide: () => pose(V(-0.05, 0.7, -0.08), V(0.1, 1.17, 0.04), V(0.35, 0, 1), V(1, -0.1, 0.2), V(0.72, 1.32, 0.1), V(-0.55, 1.35, 0), V(0.4, 0.13, 0), V(-0.45, 0.12, 0)),
};
const basis = (up, face) => {
  const y = up.clone().normalize(), x = new THREE.Vector3().crossVectors(y, face).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
};
function bend(a, target, l1, l2, pole) {
  const dir = target.clone().sub(a), d = Math.max(0.12, Math.min(dir.length(), l1 + l2 - 0.004));
  dir.normalize();
  const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  return [a.clone().addScaledVector(dir, x).addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - x * x))), a.clone().addScaledVector(dir, d)];
}

export function createSurfer() {
  const group = new THREE.Group(), spin = new THREE.Group();
  const bones = BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = true; return b; });
  let { J, UPPER_ARM, FOREARM, THIGH, SHIN, BACK } = FIGURES[0], figure = 0;
  const inverseOf = J => BONES.map(([a]) => new THREE.Matrix4().makeTranslation(-J[a].x, -J[a].y, -J[a].z));
  const mesh = new THREE.SkinnedMesh(buildGeometry(FIGURES[0]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })), glow = { value: 0 };
  const shared = { uGlow: glow, uSpecial: { value: 0 }, uSuit: { value: 0 }, uTime: { value: 0 }, uHat: { value: 0 }, uTie: { value: 0 }, uHair: { value: new THREE.Color() } }, boySkin = mesh.material;
  // Bright colours can shine by themselves (lava, robot lights).
  boySkin.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = "attribute vec3 rest; attribute vec2 edges; varying vec3 vRest; varying vec2 vEdges;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vRest = rest; vEdges = edges;");
    s.fragmentShader = "uniform float uGlow, uSpecial; uniform int uSuit; varying vec3 vRest; varying vec2 vEdges;\n" + SUIT_CODE + "\n" + s.fragmentShader
      .replace("#include <color_fragment>", "diffuseColor.rgb = mix(vColor.rgb, suitAt(vRest, 1. - edge(0., vEdges.y), uSuit), (1. - uSpecial) * edge(0., vEdges.x));")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * uGlow * smoothstep(0.25, 0.7, max(vColor.r, vColor.b) - min(vColor.r, vColor.b));");
  };
  mesh.frustumCulled = false;
  bones.forEach(b => mesh.add(b));
  mesh.bind(new THREE.Skeleton(bones, inverseOf(J)), new THREE.Matrix4());
  let board = null, kind = -1;
  let painted = "";
  function setBoard(k, text = paintedInitials()) {
    const now = PERSONAL.includes(k) ? text : "";
    if (k === kind && now === painted) return;
    painted = now;
    if (board) { spin.remove(board); board.geometry.dispose(); board.material.map.dispose(); }
    board = buildBoard(kind = k, text); board.position.y = 0.05; spin.add(board);
  }
  setBoard(0); spin.add(mesh); group.add(spin);
  const now = POSES.prone();
  let parts = null, girlBody = null; // the girl's eyes, lashes, brows and hair
  const restOf = J => BONES.map(([a, b]) => J[b].clone().sub(J[a]).normalize());
  let restDir = restOf(J);
  function setFigure(n) {
    if (n === figure) return;
    figure = n; ({ J, UPPER_ARM, FOREARM, THIGH, SHIN, BACK } = FIGURES[n]); restDir = restOf(J);
    mesh.geometry.dispose(); mesh.geometry = n ? girlGeometry(FIGURES[1]) : buildGeometry(FIGURES[0]); mesh.material = n ? girlBody ||= girlSkin(shared) : boySkin; mesh.skeleton.dispose(); mesh.bind(new THREE.Skeleton(bones, inverseOf(J)), new THREE.Matrix4());
  }

  function dressGirl(body, hair, special, hat) {
    if (!parts) {
      parts = {};
      for (const [name, material] of [["eyes", girlEyes(PICS.eyes1)], ["brows", strands(PICS.brows, shared, true)], ["lashes", strands(PICS.lashes, shared, true)], ["hair", strands(PICS.hair1, shared, false)]]) {
        parts[name] = new THREE.SkinnedMesh(girlPart(FIGURES[1], name === "hair" ? "hair1" : name), material); parts[name].frustumCulled = false; mesh.add(parts[name]);
      }
    }
    for (const name in parts) { parts[name].visible = !!body && !special?.covers; if (body) parts[name].bind(mesh.skeleton, new THREE.Matrix4()); }
    if (!body) return;
    mesh.material.map = PICS["skin" + body]; parts.eyes.material.map = PICS["eyes" + body];
    parts.hair.geometry = girlPart(FIGURES[1], "hair" + body); parts.hair.material.map = PICS["hair" + body];
    parts.hair.material.color.set(hair).lerp(new THREE.Color("#5a3a2a"), hair === "#08080a" ? 0.22 : hair === "#20150f" ? 0.18 : 0); shared.uHair.value.copy(parts.hair.material.color); parts.lashes.material.color.set("#0b0706"); parts.brows.material.color.set(hair).lerp(new THREE.Color("#1a0f0a"), 0.55);
    shared.uHat.value = hat ? 1 : 0; shared.uTie.value = body === 3 ? 1 : 0;
  }

  function place(i, a, b, face) {
    // Turn the bone so its rest direction points from a to b, keeping its front towards "face".
    bones[i].position.copy(a);
    bones[i].quaternion.copy(basis(b.clone().sub(a), face)).multiply(basis(restDir[i], i > 10 ? V(0, 1, 0) : V(0, 0, 1)).invert());
  }
  function update(name, dt, t) {
    const goal = POSES[name](), k = 1 - Math.exp(-dt * 11);
    if (name === "prone") {
      for (const [h, s, o] of [["handL", -1, 0], ["handR", 1, Math.PI]]) goal[h].set(0.32 + 0.48 * Math.cos(t * 5.5 + o), 0.1 - 0.3 * Math.sin(t * 5.5 + o), s * 0.36);
    } else if (name === "ride" || name === "glide") {
      goal.handL.y += 0.05 * Math.sin(t * 2.3); goal.handR.y += 0.06 * Math.sin(t * 1.9 + 1); goal.pel.y += 0.03 * Math.sin(t * 3.4);
    }
    if (name === "Wave hello") goal.handR.x += 0.12 * Math.sin(t * 7);
    if (name === "Arms up") { const b = Math.abs(Math.sin(t * 4)) * 0.05; for (const h of ["handL", "handR"]) goal[h].y += b; }
    if (name === "Relaxed" || name === "Strong") goal.neck.z += 0.008 * Math.sin(t * 1.8);
    if (name === "Dance") {
      const b = Math.sin(t * 6); goal.pel.x += b * 0.07; goal.pel.y -= Math.abs(b) * 0.05; goal.neck.x -= b * 0.03; goal.face.x += b * 0.25;
      goal.handL.y += 0.28 * b; goal.handR.y -= 0.28 * b; goal.handL.x += 0.06 * b; goal.handR.x += 0.06 * b;
    }
    shared.uTime.value = t;
    for (const key in now) now[key].lerp(goal[key], k);
    const up = now.neck.clone().sub(now.pel).setLength(BACK), neck = now.pel.clone().add(up), q = basis(up, now.face), front = V(0, 0, 1).applyQuaternion(q);
    const from = (joint, base, at) => J[joint].clone().sub(J[base]).applyQuaternion(q).add(at);
    const mid = now.pel.clone().lerp(neck, 0.3).addScaledVector(front, -0.03);
    place(0, now.pel, mid, front); place(1, mid, neck, front);
    const look = now.look.clone().normalize(), headUp = up.clone().normalize().multiplyScalar(0.45).add(V(0, 0.8, 0)).addScaledVector(look, -0.1);
    place(2, neck, neck.clone().add(headUp), look);
    const prone = Math.max(0, 1 - now.pel.y / 0.4);
    ["L", "R"].forEach((s, n) => {
      const out = V(n ? -1 : 1, 0, 0).applyQuaternion(q);
      const sh = from("s" + s, "neck", neck), [el, wr] = bend(sh, now["hand" + s], UPPER_ARM, FOREARM, V(0, -0.8 + prone * 1.6, 0).addScaledVector(front, -0.5).addScaledVector(out, 0.4));
      place(3 + n * 2, sh, el, front); place(4 + n * 2, el, wr, front);
      const hip = from("h" + s, "pel", now.pel), [kn, an] = bend(hip, now["foot" + s], THIGH, SHIN, front.clone().multiplyScalar(1).addScaledVector(out, 0.7).add(V(0, 0.2, 0)));
      const kneeFront = front.clone().addScaledVector(out, 0.5);
      place(7 + n * 2, hip, kn, kneeFront); place(8 + n * 2, kn, an, kneeFront);
      const toe = V(n ? 0.1 : 0.35, -0.12, 1).lerp(V(-1, -0.1, 0), prone);
      place(11 + n, an, an.clone().add(toe), V(0, 1, 0));
    });
  }
  let look = "", extras = null, back = null;
  function setWear(w) {
    const key = [w.body, w.suit, w.hat, w.shades, w.hair, w.avatar].join();
    if (key === look) return;
    look = key;
    const body = w.body || 0; setFigure(body ? 1 : 0);
    const special = AVATARS[w.avatar || 0];
    const { region } = mesh.geometry.userData, p = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color, hair = hex(HAIR[w.hair]);
    for (let i = 0; i < region.length; i++) {
      const r = region[i], v = special ? (r === 6 ? COLORS[6] : special.color(p.getX(i), p.getY(i), p.getZ(i), r)) : r === 0 ? hex(SKIN) : r !== 1 && r !== 2 && r !== 3 ? COLORS[r] : r === 3 ? hair : null;
      if (v) c.setXYZ(i, v.r, v.g, v.b);
    }
    c.needsUpdate = true;
    shared.uSpecial.value = special ? 1 : 0; shared.uSuit.value = w.suit;
    dressGirl(body, w.avatar === 4 ? "#ff8a1e" : w.avatar === 5 ? "#fff3c4" : HAIR[w.hair], special, w.hat);
    mesh.material.metalness = special ? special.metal : 0; mesh.material.roughness = special ? special.rough : 0.42; glow.value = special ? special.glow : 0;
    for (const old of [extras, back]) if (old) { old.removeFromParent(); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
    back = avatarBack(w.avatar); back.position.copy(J.mid).negate(); bones[1].add(back);
    extras = new THREE.Group(); extras.position.copy(J.neck).negate(); if (special) extras.add(avatarHead(w.avatar)); if (!special?.covers) { const hat = buildHat(w.hat); if (body) { hat.position.y -= 1.72 * 0.05 + 0.006; hat.scale.multiplyScalar(1.05); extras.add(hairPiece(body, w.hat)); } extras.add(hat, buildShades(w.shades)); } bones[2].add(extras);
  }
  return { group, spin, mesh, update, setBoard, setWear, board: () => board };
}
