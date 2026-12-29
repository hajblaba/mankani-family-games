// Rocks and wooden planks that float towards you while you ride.
import * as THREE from "./vendor/three.module.min.js";
import { surface, waveAt } from "./ocean.js?v=10";
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function boulder(seed, r, stretch) {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, a = rng(seed), k = [a() * 9, a() * 9, a() * 9], colors = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + 0.2 * Math.sin(v.x * 3.1 + k[0]) * Math.sin(v.y * 3.7 + k[1]) + 0.13 * Math.sin(v.z * 6.3 + k[2] + v.x * 4) + 0.07 * Math.sin(v.y * 11 + v.x * 9) * Math.sin(v.z * 12) + 0.03 * Math.sin(v.x * 23 + v.y * 19 + v.z * 17);
    v.multiplyScalar(n); p.setXYZ(i, v.x * r, v.y * r * 0.85, v.z * r * stretch);
    // Dark and wet near the water, a little seaweed, lighter on top.
    const c = new THREE.Color("#2c2a28").lerp(new THREE.Color("#77716a"), Math.max(0, Math.min(1, v.y * 0.9 + 0.15 + 0.2 * Math.sin(v.x * 9 + v.z * 7))));
    if (v.y < 0.35 && Math.sin(v.x * 7 + v.z * 5 + k[0]) > 0.3) c.lerp(new THREE.Color("#3f5a2c"), 0.6);
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }));
}
function rocks(seed) {
  const g = new THREE.Group();
  for (const [r, s, x, z] of [[0.72, 1.15, 0, 0], [0.52, 1.2, 0.25, 1.15], [0.5, 1.1, -0.2, -1.1], [0.3, 1, 0.75, 0.55]]) { const m = boulder(seed++, r, s); m.position.set(x, 0, z); g.add(m); }
  return g;
}
function woodPicture() {
  const p = document.createElement("canvas"), c = p.getContext("2d"), a = rng(77); p.width = 512; p.height = 64;
  c.fillStyle = "#a87443"; c.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(70,38,16,${0.12 + a() * 0.3})`; c.lineWidth = 0.6 + a() * 2; const y = a() * 64; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + a() * 9 - 4, 340, y + a() * 9 - 4, 512, y); c.stroke(); }
  for (const x of [22, 490]) for (const y of [18, 46]) { c.fillStyle = "#33302e"; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function planks(map) {
  const g = new THREE.Group();
  for (const [x, y, z, turn, long, tint] of [[-0.24, 0, 0.1, 0.03, 3.1, "#ffffff"], [0.03, 0.02, -0.15, -0.02, 2.8, "#d9c3a8"], [0.3, 0, 0.2, 0.05, 2.9, "#f3dcc0"], [0.02, 0.09, 0.75, Math.PI / 2 + 0.06, 0.95, "#c9ad8c"], [0.02, 0.09, -0.85, Math.PI / 2 - 0.05, 0.95, "#c9ad8c"]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(long, 0.075, 0.24), new THREE.MeshStandardMaterial({ map, color: tint, roughness: 0.7 })); m.position.set(x, y, z); m.rotation.y = Math.PI / 2 + turn; g.add(m);
  }
  return g;
}
export function createObstacles(scene, splash) {
  const map = woodPicture(), pool = { rock: [rocks(11), rocks(47), rocks(83)], wood: [planks(map), planks(map), planks(map)] };
  for (const list of Object.values(pool)) for (const m of list) { m.visible = false; scene.add(m); }
  const V = (x, y, z) => new THREE.Vector3(x, y, z), seen = new WeakSet();
  return function update(game, t, r) {
    const used = { rock: 0, wood: 0 };
    if (game.mode === "ride" || game.mode === "crash") for (const o of game.things) {
      const m = pool[o.kind][used[o.kind]++]; if (!m) continue;
      const wave = waveAt(0, o.x), z = (wave.z + wave.front * 0.9) * r, at = surface(o.x, z);
      m.visible = true; m.position.copy(at);
      if (o.kind === "rock") { m.position.y -= 0.2; if (Math.random() < 0.7) splash(at.clone().add(V(-0.5, 0.15, (Math.random() - 0.5) * 2.6)), V(-3, 1.6, 0.4), 2, 0.9, 0.07, 0.6); }
      else {
        // Lies flat on the slope of the wave and bobs.
        const dx = surface(o.x + 0.4, z).sub(at).normalize(), dz = surface(o.x, z + 0.4).sub(at).normalize(), up = V().crossVectors(dz, dx).normalize(), side = V().crossVectors(up, dz).normalize();
        m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, V().crossVectors(side, up))); m.rotateX(0.05 * Math.sin(t * 2.3 + o.id)); m.rotateZ(0.09 * Math.sin(t * 1.7 + o.id)); m.position.y += 0.06 + 0.04 * Math.sin(t * 2 + o.id);
        if (o.hit) { m.position.y += 0.5 * Math.min(1, -o.x / 3); m.rotateX(-o.x * 0.7); }
      }
      if (o.hit && !seen.has(o)) { seen.add(o); splash(at.clone().add(V(0, 0.3, 0)), V(-2, 3.5, 1.5), 160, 2.4, 0.07, 1); }
    }
    for (const kind of ["rock", "wood"]) for (let i = used[kind]; i < pool[kind].length; i++) pool[kind][i].visible = false;
  };
}
