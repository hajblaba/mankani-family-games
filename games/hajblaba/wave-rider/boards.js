// The surfboards: their shapes and their artwork. Position in LOOKS matches BOARDS in game.js.
import * as THREE from "./vendor/three.module.min.js";
const W = 256, H = 1024;
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function fade(c, ...stops) { const g = c.createLinearGradient(0, 0, 0, H); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function band(c, y, h, color) { c.fillStyle = color; c.fillRect(0, y, W, h); }
function path(c, points, color) { c.beginPath(); points.forEach(p => c.lineTo(...p)); c.closePath(); c.fillStyle = color; c.fill(); }
function flower(c, x, y, r, color, turn) {
  c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = color;
  for (let i = 0; i < 5; i++) { c.rotate(Math.PI * 0.4); c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.36, r * 0.52, 0, 0, 7); c.fill(); }
  c.fillStyle = "#f6c945"; c.beginPath(); c.arc(0, 0, r * 0.17, 0, 7); c.fill(); c.restore();
}
// The player's initials, painted across the board.
let initials = "WR";
function letters(c, y, size, color, edge, font = "italic 900") {
  c.save(); c.translate(W / 2, y); c.scale(1, 1.2); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.font = `${font} ${size}px "Avenir Next Condensed", Futura, "Arial Narrow", sans-serif`;
  const fit = Math.min(1, 176 / c.measureText(initials).width); c.scale(fit, fit);
  if (edge) { c.strokeStyle = edge; c.lineWidth = size * 0.13; c.strokeText(initials, 0, 0); }
  c.fillStyle = color; c.fillText(initials, 0, 0); c.restore();
}
const ART = {
  mine(c) { fade(c, "#f7f4ea", "#f7f4ea"); band(c, 0, 210, "#f2792b"); band(c, 226, 14, "#0f7d8c"); band(c, 800, 224, "#0f7d8c"); band(c, 770, 14, "#f2792b"); letters(c, 500, 190, "#0b2f45"); },
  stripes(c) { fade(c, "#ffd76a", "#ffd76a"); ["#e4573d", "#f7f1e0", "#1c6f8a"].forEach((k, i) => { c.fillStyle = k; c.fillRect(52 + i * 54, 0, 44, H); }); c.fillStyle = "#0b2f45"; c.beginPath(); c.ellipse(128, 440, 112, 134, 0, 0, 7); c.fill(); letters(c, 446, 150, "#ffd76a"); },
  night(c) {
    fade(c, "#0a1230", "#1b2c66", "#0f6d80", "#0a1230"); const r = rng(23);
    for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; c.beginPath(); c.arc(r() * W, r() * H, 1 + r() * 2.4, 0, 7); c.fill(); }
    c.save(); c.shadowColor = "#4df3ff"; c.shadowBlur = 42; letters(c, 470, 185, "#dffcff", "#22c7dd"); c.restore(); band(c, 720, 8, "#22c7dd"); band(c, 742, 4, "#22c7dd");
  },
  champion(c) {
    fade(c, "#7a1020", "#b01c30", "#5c0a18"); for (const x of [30, 214]) { c.fillStyle = "#e9bd55"; c.fillRect(x, 0, 12, H); }
    path(c, [[70, 300], [60, 210], [98, 250], [128, 190], [158, 250], [196, 210], [186, 300]], "#f3cd6a"); band(c, 0, 0, "#000");
    letters(c, 460, 185, "#f8dc8c", "#4a0712"); for (let i = 0; i < 3; i++) path(c, [[60, 690 + i * 60], [128, 640 + i * 60], [196, 690 + i * 60], [196, 712 + i * 60], [128, 662 + i * 60], [60, 712 + i * 60]], "#e9bd55");
  },
  foam(c) { fade(c, "#dfeaea", "#dfeaea"); band(c, 260, 60, "#2f7f8c"); band(c, 335, 14, "#2f7f8c"); },
  fish(c) { fade(c, "#f3cf63", "#efb93f"); band(c, 560, 60, "#b8402a"); band(c, 630, 60, "#e2762f"); band(c, 700, 60, "#f6ead0"); },
  short(c) { fade(c, "#f3f1ea", "#f3f1ea"); path(c, [[0, 250], [W, 130], [W, 210], [0, 330]], "#c23b2c"); path(c, [[0, 350], [W, 230], [W, 250], [0, 370]], "#1d2c3a"); },
  carbon(c) {
    fade(c, "#1a1d21", "#1a1d21");
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { c.fillStyle = (x + y) / 16 % 2 ? "#23272c" : "#15181b"; c.fillRect(x, y, 16, 16); }
    path(c, [[128, 120], [W, 420], [W, 450], [128, 160], [0, 450], [0, 420]], "#e0a63a");
  },
  sunset(c) {
    fade(c, "#2b2a5a", "#8d3a6b", "#e4603f", "#f6b04a", "#f8dc93");
    c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(128, 520, 74, 0, 7); c.fill();
    for (let i = 0; i < 6; i++) band(c, 530 + i * 14, 3 + i, "#e4703f");
    for (const [x, y, s] of [[70, 900, 1], [190, 950, 0.75]]) {
      c.strokeStyle = "#1d1a33"; c.lineCap = "round"; c.lineWidth = 9 * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 100 * s, x, y - 210 * s); c.stroke();
      for (let k = 0; k < 7; k++) { const a = Math.PI * (k / 6) + Math.PI; c.beginPath(); c.moveTo(x, y - 210 * s); c.quadraticCurveTo(x + Math.cos(a) * 45 * s, y - 210 * s + Math.sin(a) * 45 * s - 12, x + Math.cos(a) * 78 * s, y - 190 * s + Math.sin(a) * 22 * s); c.stroke(); }
    }
  },
  wave(c) {
    fade(c, "#efe3c6", "#efe3c6"); c.fillStyle = "#cf4632"; c.beginPath(); c.arc(140, 230, 52, 0, 7); c.fill();
    for (let r = 0; r < 9; r++) for (let x = -1; x < 4; x++) for (const [k, color] of [[1, "#f7f2e4"], [0.86, "#1f4a78"], [0.62, "#f7f2e4"], [0.5, "#3f7aa6"], [0.26, "#f7f2e4"]]) {
      c.fillStyle = color; c.beginPath(); c.arc(x * 86 + (r % 2) * 43 + 20, 470 + r * 66 + 60, 60 * k, 0, 7); c.fill();
    }
  },
  hibiscus(c) {
    fade(c, "#0f6f73", "#16a08d"); const r = rng(11);
    for (let i = 0; i < 26; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * 7); c.fillStyle = "#0b5a5c"; c.beginPath(); c.ellipse(0, 0, 14, 62, 0, 0, 7); c.fill(); c.restore(); }
    for (let i = 0; i < 9; i++) flower(c, i % 2 ? 78 : 182, 90 + i * 108, 74, i % 3 ? "#f2647a" : "#fbe9e0", i);
  },
  checker(c) {
    fade(c, "#f4f2ec", "#f4f2ec"); const s = 43;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) { c.fillStyle = "#16181b"; c.fillRect(x * s, 540 + y * s, s, s); }
    band(c, 505, 22, "#d43b34"); band(c, 160, 22, "#d43b34");
  },
  flame(c) {
    fade(c, "#14100f", "#1d1512");
    for (const [size, color] of [[1, "#c92a1c"], [0.78, "#ee6a1f"], [0.54, "#f9b934"]]) {
      c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0);
      const tips = [[230, 640], [186, 420], [150, 760], [104, 450], [62, 690], [22, 400]];
      c.lineTo(W, 300 * size);
      for (const [x, y] of tips) { c.quadraticCurveTo(x + 24, y * size * 0.8, x, y * size); c.quadraticCurveTo(x - 4, y * size * 0.7, x - 20, 250 * size); }
      c.lineTo(0, 0); c.fillStyle = color; c.fill();
    }
  },
  shark(c) {
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#dfe6e6"); g.addColorStop(0.25, "#6f8790"); g.addColorStop(0.5, "#3f565f"); g.addColorStop(0.75, "#6f8790"); g.addColorStop(1, "#dfe6e6"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let y = 330; y < 960; y += 58) for (const m of [0, 1]) path(c, [[128 + (m ? 8 : -8), y], [m ? W : 0, y - 34], [m ? W : 0, y - 8]], "#24343b");
    for (const x of [86, 170]) { c.fillStyle = "#0b0f12"; c.beginPath(); c.arc(x, 170, 11, 0, 7); c.fill(); }
    for (let i = 0; i < 9; i++) path(c, [[56 + i * 16, 235 + 10 * Math.sin(i / 8 * Math.PI)], [72 + i * 16, 235 + 10 * Math.sin((i + 1) / 8 * Math.PI)], [64 + i * 16, 266]], "#ffffff");
  },
  galaxy(c) {
    fade(c, "#0a0b24", "#23124a", "#0d2350", "#07081c"); const r = rng(5);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 46; i++) { const y = r() * H, x = 128 + Math.sin(y / 150) * 70 + (r() - 0.5) * 90, s = 40 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, ["rgba(214,70,170,.22)", "rgba(60,130,240,.22)", "rgba(120,60,220,.25)"][i % 3]); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() ** 5 * 5 + 0.8; c.beginPath(); c.arc(r() * W, r() * H, s, 0, 7); c.fill(); }
    c.globalCompositeOperation = "source-over";
  },
  gold(c) {
    fade(c, "#f8e3a0", "#c98f2c", "#f3d27a", "#a86f1c", "#eac468");
    c.strokeStyle = "rgba(90,52,8,.75)"; c.lineWidth = 5;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, 420 + i * 34); c.lineTo(128, 330 + i * 34); c.lineTo(W, 420 + i * 34); c.stroke(); }
    c.beginPath(); c.arc(128, 215, 46, 0, 7); c.stroke();
  },
};
// Artwork, length, width, and nose shape (small is round, large is pointed).
export const LOOKS = [["foam", 1.12, 1.12, 0.5], ["fish", 0.92, 1.12, 0.52], ["short", 1, 1, 0.64], ["carbon", 1, 0.96, 0.7], ["sunset", 1.3, 1.08, 0.4], ["wave", 1.08, 1.06, 0.5],
  ["hibiscus", 1.18, 1.05, 0.46], ["checker", 0.98, 1.03, 0.6], ["flame", 1, 0.98, 0.68], ["shark", 1.04, 1, 0.7], ["galaxy", 1.02, 0.98, 0.66], ["gold", 1.1, 0.98, 0.74],
  ["mine", 1.12, 1.12, 0.5], ["stripes", 1.12, 1.08, 0.48], ["night", 1.03, 1.02, 0.62], ["champion", 1.06, 1.02, 0.64]];
export const PERSONAL = [12, 13, 14, 15];
export const paintedInitials = () => initials;
export function setInitials(text) { if (text === initials) return; initials = text; for (const k of PERSONAL) delete pictures[k]; }
const halfWidth = (kind, t) => 0.262 * LOOKS[kind][2] * Math.pow(Math.sin(Math.PI * Math.min(1, 0.09 + t * 0.91)), LOOKS[kind][3]) * (1 - 0.1 * t);
const pictures = [];
function picture(kind, text = initials) {
  if (text !== initials && PERSONAL.includes(kind)) {
    // Another player's board: paint it with their initials.
    const mine = initials, kept = pictures[kind]; initials = text; delete pictures[kind];
    const theirs = picture(kind); initials = mine; if (kept) pictures[kind] = kept; else delete pictures[kind];
    return theirs;
  }
  if (pictures[kind]) return pictures[kind];
  const p = document.createElement("canvas"), c = p.getContext("2d"); p.width = W; p.height = H;
  ART[LOOKS[kind][0]](c);
  c.fillStyle = "rgba(60,40,20,.35)"; c.fillRect(W / 2 - 1.5, 0, 3, H);
  return pictures[kind] = p;
}
// A flat picture of the board for the shop.
export function boardImage(kind) {
  const out = document.createElement("canvas"), c = out.getContext("2d"), L = 1.95 * LOOKS[kind][1], k = 360 / 2.55;
  out.width = 120; out.height = 380; c.translate(60, 190); c.beginPath();
  for (let i = 0; i <= 160; i++) { const s = i <= 80 ? 1 : -1, t = i <= 80 ? i / 80 : 2 - i / 80; c.lineTo(s * halfWidth(kind, t) * k * 1.25, (0.5 - t) * L * k); }
  c.closePath(); c.save(); c.clip(); c.drawImage(picture(kind), -44, -L * k / 2, 88, L * k); c.restore();
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.stroke();
  return out;
}
export function buildBoard(kind = 0, text = initials) {
  const L = 1.95 * LOOKS[kind][1], pos = [], uv = [], idx = [], A = 64, B = 28;
  for (let i = 0; i <= A; i++) {
    const t = i / A, x = (t - 0.5) * L, w = halfWidth(kind, t);
    const lift = 0.13 * Math.pow(Math.max(0, t - 0.55) / 0.45, 2.2) + 0.03 * Math.pow(Math.max(0, 0.25 - t) / 0.25, 2);
    for (let j = 0; j <= B; j++) {
      const a = j / B * Math.PI * 2, z = Math.cos(a) * w;
      pos.push(x, lift + Math.sin(a) * 0.032 * Math.min(1, w * 9), z); uv.push(0.5 + z / 0.62, t);
    }
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const map = new THREE.CanvasTexture(picture(kind, text)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide }));
  const fin = new THREE.Shape(); fin.moveTo(0.07, 0); fin.quadraticCurveTo(0, -0.05, -0.05, -0.13); fin.quadraticCurveTo(-0.05, -0.04, -0.04, 0);
  for (const [x, z] of [[-0.42, 0], [-0.34, 0.12], [-0.34, -0.12]]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(fin), new THREE.MeshStandardMaterial({ color: "#20262b", side: THREE.DoubleSide }));
    m.position.set(x * L, -0.02, z); mesh.add(m);
  }
  return mesh;
}
