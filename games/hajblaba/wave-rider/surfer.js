// Builds a smooth human figure and board, and bends the figure into surfing poses.
import * as THREE from "./vendor/three.module.min.js";
import { buildBoard } from "./boards.js?v=4";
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
  return { group, spin, update, setBoard, board: () => board };
}
