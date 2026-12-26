// Builds a smooth human figure and board, and bends the figure into surfing poses.
import * as THREE from "./vendor/three.module.min.js";
import { buildBoard, PERSONAL, paintedInitials } from "./boards.js?v=5";
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// The figure comes from the MakeHuman project's public domain (CC0) model, packed into surfer.bin.
const buffer = await (await fetch(new URL("./surfer.bin", import.meta.url))).arrayBuffer();
const headLength = new DataView(buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headLength)));
const J = {};
for (const k in info.joints) J[k] = V(...info.joints[k]);
const BONES = [["pel", "mid"], ["mid", "neck"], ["neck", "head"], ["sL", "eL"], ["eL", "wL"], ["sR", "eR"], ["eR", "wR"],
  ["hL", "kL"], ["kL", "aL"], ["hR", "kR"], ["kR", "aR"], ["aL", "tL"], ["aR", "tR"]];
const UPPER_ARM = J.sL.distanceTo(J.eL), FOREARM = J.eL.distanceTo(J.wL), THIGH = J.hL.distanceTo(J.kL), SHIN = J.kL.distanceTo(J.aL), BACK = J.pel.distanceTo(J.neck);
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

function buildGeometry() {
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
  const inverse = BONES.map(([a]) => new THREE.Matrix4().makeTranslation(-J[a].x, -J[a].y, -J[a].z));
  const mesh = new THREE.SkinnedMesh(buildGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }));
  mesh.frustumCulled = false;
  bones.forEach(b => mesh.add(b));
  mesh.bind(new THREE.Skeleton(bones, inverse), new THREE.Matrix4());
  let board = null, kind = -1;
  let painted = "";
  function setBoard(k) {
    const now = PERSONAL.includes(k) ? paintedInitials() : "";
    if (k === kind && now === painted) return;
    painted = now;
    if (board) { spin.remove(board); board.geometry.dispose(); board.material.map.dispose(); }
    board = buildBoard(kind = k); board.position.y = 0.05; spin.add(board);
  }
  setBoard(0); spin.add(mesh); group.add(spin);
  const now = POSES.prone();
  const restDir = BONES.map(([a, b]) => J[b].clone().sub(J[a]).normalize());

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
  let look = "", extras = null;
  function setWear(w) {
    const key = [w.suit, w.hat, w.shades, w.hair].join();
    if (key === look) return;
    look = key;
    const { region } = mesh.geometry.userData, p = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color, hair = hex(HAIR[w.hair]);
    for (let i = 0; i < region.length; i++) {
      const r = region[i], v = r === 3 ? hair : r === 1 || r === 2 ? SUITS[w.suit](p.getX(i), p.getY(i), p.getZ(i), r === 2) : null;
      if (v) c.setXYZ(i, v.r, v.g, v.b);
    }
    c.needsUpdate = true;
    if (extras) bones[2].remove(extras);
    extras = new THREE.Group(); extras.position.copy(J.neck).negate(); extras.add(buildHat(w.hat), buildShades(w.shades)); bones[2].add(extras);
  }
  return { group, spin, mesh, update, setBoard, setWear, board: () => board };
}
