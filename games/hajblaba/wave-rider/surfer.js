// Builds a smooth human figure and board, and bends the figure into surfing poses.
import * as THREE from "./vendor/three.module.min.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Joints of the figure standing with arms out, facing +z.
const J = {
  pel: V(0, 0.95, 0), mid: V(0, 1.14, 0), neck: V(0, 1.47, 0), head: V(0, 1.72, 0.02),
  sL: V(0.18, 1.42, 0), eL: V(0.46, 1.42, 0), wL: V(0.72, 1.42, 0), sR: V(-0.18, 1.42, 0), eR: V(-0.46, 1.42, 0), wR: V(-0.72, 1.42, 0),
  hL: V(0.095, 0.92, 0), kL: V(0.105, 0.5, 0), aL: V(0.11, 0.08, 0), hR: V(-0.095, 0.92, 0), kR: V(-0.105, 0.5, 0), aR: V(-0.11, 0.08, 0),
};
const BONES = [["pel", "mid"], ["mid", "neck"], ["neck", "head"], ["sL", "eL"], ["eL", "wL"], ["sR", "eR"], ["eR", "wR"],
  ["hL", "kL"], ["kL", "aL"], ["hR", "kR"], ["kR", "aR"], ["aL", "tL"], ["aR", "tR"]];
J.tL = V(0.12, 0.04, 0.17); J.tR = V(-0.12, 0.04, 0.17);

function segment(p, a, b) {
  const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq()));
  return [p.distanceTo(a.clone().addScaledVector(ab, t)), t];
}
const cone = (a, b, r0, r1) => p => { const [d, t] = segment(p, a, b); return d - r0 - (r1 - r0) * t; };
const blob = (x, y, z, a, b, c) => p => {
  const k = Math.hypot((p.x - x) / a, (p.y - y) / b, (p.z - z) / c);
  return (k - 1) * Math.min(a, b, c);
};
const PARTS = [blob(0, 1.29, 0, 0.175, 0.19, 0.115), blob(0, 1.09, 0, 0.14, 0.18, 0.098), blob(0, 0.95, -0.01, 0.162, 0.13, 0.115),
  cone(V(0, 1.42, 0), V(0, 1.58, 0.01), 0.058, 0.05), blob(0, 1.68, 0.01, 0.084, 0.108, 0.098), blob(0, 1.62, 0.035, 0.052, 0.058, 0.058)];
for (const s of ["L", "R"]) {
  const k = s === "L" ? 1 : -1;
  PARTS.push(cone(J["s" + s], J["e" + s], 0.06, 0.044), cone(J["e" + s], J["w" + s], 0.045, 0.029), blob(k * 0.79, 1.42, 0, 0.09, 0.022, 0.043),
    cone(J["h" + s], J["k" + s], 0.086, 0.057), cone(J["k" + s], J["a" + s], 0.058, 0.037), cone(V(k * 0.11, 0.045, -0.04), J["t" + s], 0.04, 0.03));
}
function body(p) {
  let d = 9;
  for (const f of PARTS) {
    const e = f(p), h = Math.max(0, 0.035 - Math.abs(d - e)) / 0.035;
    d = Math.min(d, e) - h * h * 0.00875;
  }
  return d;
}

// Turns the body shape into triangles ("surface nets").
function buildGeometry() {
  const S = 0.021, nx = 88, ny = 90, nz = 20, ox = -0.92, oy = -0.03, oz = -0.17;
  const at = (i, j, k) => i + nx * (j + ny * k), field = new Float32Array(nx * ny * nz), p = V();
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) field[at(i, j, k)] = body(p.set(ox + i * S, oy + j * S, oz + k * S));
  const ids = new Int32Array(nx * ny * nz).fill(-1), pos = [], index = [];
  const edges = [];
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let x = 0, y = 0, z = 0, n = 0;
    const v = a => field[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))];
    for (const [a, b] of edges) {
      const fa = v(a), fb = v(b);
      if (fa < 0 === fb < 0) continue;
      const t = fa / (fa - fb);
      x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++;
    }
    if (n) { ids[at(i, j, k)] = pos.length / 3; pos.push(ox + (i + x / n) * S, oy + (j + y / n) * S, oz + (k + z / n) * S); }
  }
  const quad = (a, b, c, d, flip) => flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f = field[at(i, j, k)] < 0;
    if (f !== field[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !f);
    if (f !== field[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !f);
    if (f !== field[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !f);
  }
  const g = new THREE.BufferGeometry(), count = pos.length / 3;
  const color = new Float32Array(count * 3), normal = new Float32Array(count * 3), si = new Uint16Array(count * 4), sw = new Float32Array(count * 4);
  const suit = new THREE.Color("#10161d"), panel = new THREE.Color("#1d5a6b"), skin = new THREE.Color("#a56a48"), hair = new THREE.Color("#1c120c");
  for (let n = 0; n < count; n++) {
    p.fromArray(pos, n * 3);
    const e = 0.004, q = V();
    const N = V(body(q.copy(p).setX(p.x + e)) - body(q.copy(p).setX(p.x - e)), body(q.copy(p).setY(p.y + e)) - body(q.copy(p).setY(p.y - e)), body(q.copy(p).setZ(p.z + e)) - body(q.copy(p).setZ(p.z - e))).normalize();
    N.toArray(normal, n * 3);
    const ax = Math.abs(p.x);
    let c = suit;
    if (p.y > 1.52 && ax < 0.2) c = p.y > 1.7 + p.z * 0.55 || p.z < -0.02 ? hair : skin;
    else if (ax > 0.7 || p.y < 0.085) c = skin;
    else if ((ax > 0.115 && ax < 0.3 && p.y > 1.02 && p.y < 1.5) || (ax > 0.15 && p.y < 0.9 && p.y > 0.55)) c = panel;
    c.toArray(color, n * 3);
    const w = BONES.map(([a, b], i) => {
      let d = segment(p, J[a], J[b])[0];
      if (i === 2 && p.y < 1.46) d += 1;
      return [i, 1 / (d + 0.012) ** 7];
    }).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = w.reduce((a, b) => a + b[1], 0);
    w.forEach(([i, x], m) => { si[n * 4 + m] = i; sw[n * 4 + m] = x / sum; });
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  g.setIndex(index);
  return g;
}

// Colour, stripe, length and width of each board in the shop.
export const LOOKS = [["#d9e4e2", "#2f7f8c", 1.12, 1.14], ["#f0c95a", "#b8402a", 0.94, 1.1], ["#ece8dc", "#b8402a", 1, 1], ["#23282d", "#e0a63a", 1, 0.95]];
export function buildBoard(kind = 0) {
  const [base, band, long, wide] = LOOKS[kind], L = 1.95 * long, pos = [], col = [], idx = [], A = 48, B = 24;
  for (let i = 0; i <= A; i++) {
    const t = i / A, x = (t - 0.5) * L;
    const w = 0.262 * wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)), 0.62) * (1 - 0.1 * t);
    const lift = 0.13 * Math.pow(Math.max(0, t - 0.55) / 0.45, 2.2) + 0.03 * Math.pow(Math.max(0, 0.25 - t) / 0.25, 2);
    for (let j = 0; j <= B; j++) {
      const a = j / B * Math.PI * 2, z = Math.cos(a) * w, y = lift + Math.sin(a) * 0.032 * Math.min(1, w * 9);
      pos.push(x, y, z);
      const stripe = Math.abs(z) < 0.006, nose = t > 0.72 && t < 0.76 || t > 0.78 && t < 0.79;
      const c = new THREE.Color(stripe ? "#8d7350" : nose ? band : base);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const board = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide }));
  const fin = new THREE.Shape(); fin.moveTo(0.07, 0); fin.quadraticCurveTo(0, -0.05, -0.05, -0.13); fin.quadraticCurveTo(-0.05, -0.04, -0.04, 0);
  for (const [x, z] of [[-0.82, 0], [-0.66, 0.12], [-0.66, -0.12]]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(fin), new THREE.MeshStandardMaterial({ color: "#20262b", side: THREE.DoubleSide }));
    m.position.set(x, -0.02, z); board.add(m);
  }
  return board;
}

// Poses: board points along +x, top is +y. Hands and feet have fixed targets; knees and elbows follow.
const pose = (pel, neck, face, look, handL, handR, footL, footR) => ({ pel, neck, face, look, handL, handR, footL, footR });
const POSES = {
  prone: () => pose(V(-0.2, 0.21, 0), V(0.3, 0.35, 0), V(0.2, -1, 0), V(1, 0.25, 0), V(0.65, 0, -0.35), V(0.65, 0, 0.35), V(-1.03, 0.17, -0.1), V(-1.03, 0.17, 0.1)),
  duck: () => pose(V(-0.25, 0.14, 0), V(0.25, 0.17, 0), V(0.1, -1, 0), V(1, -0.2, 0), V(0.5, 0.05, -0.24), V(0.5, 0.05, 0.24), V(-1.05, 0.2, -0.1), V(-1.05, 0.12, 0.1)),
  ride: () => pose(V(-0.1, 0.62, -0.1), V(0.08, 1.08, 0.05), V(0.45, -0.15, 1), V(1, 0, 0.25), V(0.68, 0.98, 0.3), V(-0.5, 1.12, 0.15), V(0.4, 0.13, 0), V(-0.45, 0.12, 0)),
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
  function setBoard(k) {
    if (k === kind) return;
    if (board) { spin.remove(board); board.geometry.dispose(); }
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
    for (const key in now) now[key].lerp(goal[key], k);
    const up = now.neck.clone().sub(now.pel), q = basis(up, now.face), front = V(0, 0, 1).applyQuaternion(q);
    const from = (joint, base, at) => J[joint].clone().sub(J[base]).applyQuaternion(q).add(at);
    const mid = now.pel.clone().lerp(now.neck, 0.37).addScaledVector(front, -0.03);
    place(0, now.pel, mid, front); place(1, mid, now.neck, front);
    const look = now.look.clone().normalize(), headUp = up.clone().normalize().multiplyScalar(0.45).add(V(0, 0.8, 0)).addScaledVector(look, -0.1);
    place(2, now.neck, now.neck.clone().add(headUp), look);
    const prone = Math.max(0, 1 - now.pel.y / 0.4);
    ["L", "R"].forEach((s, n) => {
      const out = V(n ? -1 : 1, 0, 0).applyQuaternion(q);
      const sh = from("s" + s, "neck", now.neck), [el, wr] = bend(sh, now["hand" + s], 0.28, 0.26, V(0, -0.8 + prone * 1.6, 0).addScaledVector(front, -0.5).addScaledVector(out, 0.4));
      place(3 + n * 2, sh, el, front); place(4 + n * 2, el, wr, front);
      const hip = from("h" + s, "pel", now.pel), [kn, an] = bend(hip, now["foot" + s], 0.42, 0.42, front.clone().multiplyScalar(1).addScaledVector(out, 0.7).add(V(0, 0.2, 0)));
      const kneeFront = front.clone().addScaledVector(out, 0.5);
      place(7 + n * 2, hip, kn, kneeFront); place(8 + n * 2, kn, an, kneeFront);
      const toe = V(n ? 0.1 : 0.35, -0.12, 1).lerp(V(-1, -0.1, 0), prone);
      place(11 + n, an, an.clone().add(toe), V(0, 1, 0));
    });
  }
  return { group, spin, update, setBoard, board: () => board };
}
