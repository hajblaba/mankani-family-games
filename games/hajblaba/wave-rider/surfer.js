// Builds a smooth human figure and board, and bends the figure into surfing poses.
import * as THREE from "./vendor/three.module.min.js";
import { buildBoard, PERSONAL, paintedInitials } from "./boards.js?v=8";
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// The figure comes from the MakeHuman project's public domain (CC0) model, packed into surfer.bin.
// Figure 0 is the boy, figure 1 the girl.
const FIGURES = await Promise.all(["./surfer.bin", "./surfer-girl.bin"].map(async file => {
  const buffer = await (await fetch(new URL(file, import.meta.url))).arrayBuffer(), headLength = new DataView(buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headLength))), J = {};
  for (const k in info.joints) J[k] = V(...info.joints[k]);
  return { buffer, headLength, info, J, UPPER_ARM: J.sL.distanceTo(J.eL), FOREARM: J.eL.distanceTo(J.wL), THIGH: J.hL.distanceTo(J.kL), SHIN: J.kL.distanceTo(J.aL), BACK: J.pel.distanceTo(J.neck) };
}));
const BONES = [["pel", "mid"], ["mid", "neck"], ["neck", "head"], ["sL", "eL"], ["eL", "wL"], ["sR", "eR"], ["eR", "wR"],
  ["hL", "kL"], ["kL", "aL"], ["hR", "kR"], ["kR", "aR"], ["aL", "tL"], ["aR", "tR"]];
// Skin, wetsuit, wetsuit stripe, hair, eyebrow, (spare), eye white, iris, pupil.
const COLORS = ["#b07a58", "#12181f", "#2b7f8e", "#20150f", "#6b452e", "#000000", "#e4dfd8", "#4b3423", "#080606"].map(c => new THREE.Color(c));

// Wetsuit designs: the colour at each point of the suit (x across, y up, z forwards, in metres). "stripe" is the arm band.
const mixColor = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
const tint = {}; const hex = c => tint[c] ||= new THREE.Color(c);
export const SUITS = [
  (x, y, z, stripe) => hex(stripe ? "#2b7f8e" : "#12181f"),
  (x, y, z, stripe) => stripe ? hex("#e8f1f4") : Math.abs(x) > 0.105 && y > 1 && Math.abs(x) < 0.2 ? hex("#2f8fd0") : mixColor("#0e2a55", "#1b4f8c", (y - 0.4) / 1.1),
  (x, y, z, stripe) => hex(stripe || (y > 1.2 && y < 1.3) ? "#f4f1ea" : y < 0.93 ? "#1b2233" : "#c92f2a"),
  (x, y, z, stripe) => stripe ? hex("#ffe3a0") : y > 0.95 ? mixColor("#ef6a3a", "#5a2a72", (y - 0.95) / 0.55) : mixColor("#f7b84e", "#ef6a3a", (y - 0.2) / 0.75),
  (x, y, z, stripe) => hex(stripe ? "#d43b34" : Math.sin(y * 62 + Math.sin(x * 26) * 1.7 + z * 9) > 0 ? "#f2efe8" : "#15171a"),
  (x, y, z, stripe) => { const n = Math.sin(x * 31 + 2) + Math.sin(y * 27 + x * 13) + Math.sin(z * 34 + y * 17); return hex(stripe ? "#e9a23b" : n > 0.8 ? "#3fa08c" : n > -0.5 ? "#1f6a68" : "#123a45"); },
  (x, y, z, stripe) => hex(stripe ? "#ff3d9a" : Math.abs(x) > 0.19 && y > 1 ? "#c6f135" : y < 0.95 && Math.abs(x) > 0.14 ? "#c6f135" : "#14161b"),
  (x, y, z, stripe) => stripe ? hex("#3b2407") : mixColor("#b9801f", "#f6d878", 0.5 + 0.5 * Math.sin(y * 9 + x * 5)),
];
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

const SKIN = ["#b07a58", "#c08a66", "#cf9a76", "#7d5038"];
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
export function buildHair(kind, color, hat) {
  const g = new THREE.Group(), m = hairLook(color), sway = g.userData.sway = [];
  // Everything that sways hangs from a pivot where it is tied.
  const hang = (x, y, z, ...parts) => { const p = new THREE.Group(); p.position.set(x, y, z); for (const o of parts) { o.position.x -= x; o.position.y -= y; o.position.z -= z; p.add(o); } sway.push(p); g.add(p); };
  // Fuller hair over the crown, under any hat.
  if (!hat) { const top = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), m); top.scale.set(0.089, 0.083, 0.112); top.position.set(0, 1.727, 0.012); top.rotation.x = -0.42; g.add(top); }
  const tie = (x, y, z, r, turn = 0) => { const t = part(new THREE.TorusGeometry(r, r * 0.36, 12, 28), "#f2647a", x, y, z); t.rotation.x = turn; return t; };
  if (kind === 1) {
    const high = hat ? 1.67 : 1.745;
    hang(0, high, -0.085, lock([V(0, high, -0.07), V(0, high + 0.025, -0.125), V(0, high - 0.05, -0.18), V(0, high - 0.2, -0.185), V(0, high - 0.36, -0.15)], t => 0.012 + 0.036 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.82)) ** 0.8, m, 5), tie(0, high + 0.012, -0.098, 0.021, 0.25));
  }
  if (kind === 2) {
    // A curtain of hair around the back and sides, open at the face.
    const A = 60, B = 26, pos = [], idx = [];
    for (let i = 0; i <= A; i++) { const u = i / A * 2 - 1, a = Math.PI + u * 1.78; for (let j = 0; j <= B; j++) {
      const v = j / B, side = Math.abs(u), strand = 0.0035 * Math.sin(u * 95) * (0.3 + v) + 0.004 * Math.sin(u * 23 + v * 5), top = Math.min(1, v / 0.2), dome = hat ? 1 : Math.sqrt(1 - (1 - top) ** 2), w = (0.097 + 0.016 * v) * dome, d = (hat ? 0.122 : 0.128) * dome;
      pos.push(Math.sin(a) * (w + strand * dome), (hat ? 1.735 : 1.822) - v * ((hat ? 0.373 : 0.46) - 0.07 * side * side) + 0.006 * Math.sin(u * 41) * v, 0.018 + Math.cos(a) * (d + strand * dome) - 0.012 * v * (1 - side));
    } }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const c = new THREE.BufferGeometry(); c.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); c.setIndex(idx); c.computeVertexNormals(); hang(0, 1.76, 0, new THREE.Mesh(c, m));
  }
  if (kind === 3) for (const k of [1, -1]) {
    const line = new THREE.CatmullRomCurve3([V(k * 0.07, 1.665, -0.035), V(k * 0.103, 1.61, -0.03), V(k * 0.118, 1.52, 0.035), V(k * 0.112, 1.42, 0.115), V(k * 0.105, 1.31, 0.135)]), parts = [];
    for (let i = 0; i < 15; i++) { const t = i / 14, p = line.getPointAt(t), s = 0.0235 * (1 - 0.3 * t); for (const q of [1, -1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m); b.position.copy(p).add(V(q * s * 0.42, 0, 0)); b.scale.set(s * 0.8, s * 1.15, s * 0.8); b.rotation.z = q * 0.6; parts.push(b); } }
    const end = line.getPointAt(1), tuft = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 14), m); tuft.position.set(end.x, end.y - 0.042, end.z); tuft.rotation.x = Math.PI;
    hang(k * 0.07, 1.665, -0.035, ...parts, tuft, tie(end.x, end.y - 0.01, end.z, 0.0165, Math.PI / 2));
  }
  return g;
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
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(normal, 3)); g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(bones, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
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
  // Bright colours can shine by themselves (lava, robot lights).
  mesh.material.onBeforeCompile = s => { s.uniforms.uGlow = glow; s.fragmentShader = "uniform float uGlow;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * uGlow * smoothstep(0.25, 0.7, max(vColor.r, vColor.b) - min(vColor.r, vColor.b));"); };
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
  let swing = null; // long hair sways a little
  const restOf = J => BONES.map(([a, b]) => J[b].clone().sub(J[a]).normalize());
  let restDir = restOf(J);
  function setFigure(n) {
    if (n === figure) return;
    figure = n; ({ J, UPPER_ARM, FOREARM, THIGH, SHIN, BACK } = FIGURES[n]); restDir = restOf(J);
    mesh.geometry.dispose(); mesh.geometry = buildGeometry(FIGURES[n]); mesh.skeleton.dispose(); mesh.bind(new THREE.Skeleton(bones, inverseOf(J)), new THREE.Matrix4());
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
    if (swing) for (const m of swing.userData.sway) m.rotation.set(0.05 * Math.sin(t * 2.1), 0, 0.07 * Math.sin(t * 2.7 + 1));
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
      const r = region[i], v = special ? (r === 6 ? COLORS[6] : special.color(p.getX(i), p.getY(i), p.getZ(i), r)) : r === 0 ? hex(SKIN[body]) : r !== 1 && r !== 2 && r !== 3 ? COLORS[r] : r === 3 ? hair : r === 1 || r === 2 ? SUITS[w.suit](p.getX(i), p.getY(i), p.getZ(i), r === 2) : null;
      if (v) c.setXYZ(i, v.r, v.g, v.b);
    }
    c.needsUpdate = true;
    mesh.material.metalness = special ? special.metal : 0; mesh.material.roughness = special ? special.rough : 0.42; glow.value = special ? special.glow : 0;
    for (const old of [extras, back]) if (old) { old.removeFromParent(); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
    back = avatarBack(w.avatar); back.position.copy(J.mid).negate(); bones[1].add(back);
    extras = new THREE.Group(); extras.position.copy(J.neck).negate(); if (special) extras.add(avatarHead(w.avatar)); swing = null; if (!special?.covers) { extras.add(buildHat(w.hat), buildShades(w.shades)); if (body) extras.add(swing = buildHair(body, w.avatar === 4 ? "#ff8a1e" : w.avatar === 5 ? "#fff3c4" : HAIR[w.hair], !!w.hat)); } bones[2].add(extras);
  }
  return { group, spin, mesh, update, setBoard, setWear, board: () => board };
}
