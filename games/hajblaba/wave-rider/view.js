// Shows the game: camera, waves, surfer, spray, sound, on-screen text and arrow keys.
import * as THREE from "./vendor/three.module.min.js";
import { createOcean, uniforms, surface, waveAt, MAX_WAVES, SUN, SKIES } from "./ocean.js?v=10";
import { drawMenu } from "./menu.js?v=10";
import { boardImage, setInitials } from "./boards.js?v=10";
import { createFriends } from "./friends.js?v=10";
import { createObstacles } from "./obstacles.js?v=10";
import { createSurfer } from "./surfer.js?v=10";

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
const damp = (rate, dt) => 1 - Math.exp(-rate * dt), clamp = x => Math.max(0, Math.min(1, x)), smoothstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let stored = {};
try { stored = JSON.parse(localStorage.getItem("wave-rider-save")) || {}; } catch {}
let game = newGame(Math.random, stored), savedText = "";
openMenu(game);

// ---------- Arrow keys (and matching on-screen arrows for phones) ----------
const NAMES = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
const held = {}, tapped = {};
function press(k) { startSound(); held[k] = tapped[k] = true; }
addEventListener("keydown", e => {
  const k = NAMES[e.key];
  if (!k || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
  e.preventDefault();
  if (!e.repeat) press(k);
});
addEventListener("keyup", e => { if (NAMES[e.key]) held[NAMES[e.key]] = false; });
addEventListener("blur", () => { for (const k in held) held[k] = false; });
// Touch: one button acts (catch, jump, glide), the other ducks, turns or flips.
let duckTime = 0;
function sideAction() {
  if (game.mode === "paddle") duckTime = 0.5;
  else if (game.mode === "ride") press("left");
}
function hold(b, down, up) {
  b.addEventListener("pointerdown", e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} down(); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, up);
  b.addEventListener("contextmenu", e => e.preventDefault());
}
hold($("main"), () => press("up"), () => { held.up = false; });
hold($("side"), sideAction, () => { held.left = false; });
// Anywhere else on the screen: tap or hold is the main button, swipe left or right flips, swipe down ducks or grabs.
const finger = { id: null, x: 0, y: 0, timer: 0, swiped: false };
$("view").addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse" || finger.id !== null) return;
  e.preventDefault();
  Object.assign(finger, { id: e.pointerId, x: e.clientX, y: e.clientY, swiped: false, timer: setTimeout(() => { finger.timer = 0; press("up"); }, 90) });
});
addEventListener("pointermove", e => {
  if (e.pointerId !== finger.id || finger.swiped) return;
  const x = e.clientX - finger.x, y = e.clientY - finger.y;
  if (Math.hypot(x, y) < 34) return;
  finger.swiped = true; clearTimeout(finger.timer); finger.timer = 0; held.up = false;
  if (Math.abs(x) > Math.abs(y)) press(x < 0 ? "left" : "right");
  else if (y > 0) game.mode === "paddle" ? sideAction() : press("down");
  else press("up");
});
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => {
  if (e.pointerId !== finger.id) return;
  if (finger.timer) { clearTimeout(finger.timer); if (t === "pointerup") press("up"); }
  finger.id = null; finger.timer = 0;
  for (const k of KEYS) held[k] = false;
});
// On a touch screen the surfer paddles out alone, and one tap on Duck lasts until the wave has passed.
function helpTouch(input, dt) {
  input.auto = true;
  if (game.mode !== "paddle") { duckTime = 0; return; }
  const w = game.waves.find(w => !w.hit && w.x - game.d < 15 && w.x - game.d > -1);
  if (duckTime > 0) { input.down = true; if (!w) duckTime -= dt; }
}

// ---------- Sound: filtered noise makes surf and wind ----------
let audio = null, muted = false;
function startSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (audio || !AC) return;
  try {
    const ctx = new AC(), buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const layer = (type, freq) => {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buffer; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = 0;
      s.connect(f).connect(g).connect(ctx.destination); s.start(0, Math.random() * 3);
      return g.gain;
    };
    audio = { ctx, surf: layer("lowpass", 420), hiss: layer("bandpass", 2600), wind: layer("bandpass", 700) };
  } catch { audio = null; }
}
function mixSound() {
  if (!audio) return;
  const t = audio.ctx.currentTime, on = muted || document.hidden ? 0 : 1, near = nextWave(game);
  const roar = game.mode === "paddle" || game.mode === "menu" ? (near ? 0.1 + 0.3 * Math.exp(-Math.abs(near.x - game.d) / 9) : 0.1) : 0.42 + (game.size || 0) * 0.08;
  audio.surf.setTargetAtTime(on * roar * (game.mode === "wash" || game.mode === "crash" ? 1.7 : 1), t, 0.2);
  audio.hiss.setTargetAtTime(on * (game.duck ? 0 : game.mode === "ride" && !game.air ? 0.05 : 0.012), t, 0.1);
  audio.wind.setTargetAtTime(on * (game.air ? 0.16 : 0.02), t, 0.15);
}
// Short happy notes for celebrations: higher and longer for bigger moments.
function chime(kind) {
  if (!audio || muted) return;
  const notes = kind === "level" ? [523, 659, 784, 1047, 1319] : kind === "trick" ? [659, 880, 1175] : [523, 784];
  notes.forEach((f, i) => {
    const t = audio.ctx.currentTime + 0.02 + i * 0.085, o = audio.ctx.createOscillator(), g = audio.ctx.createGain();
    o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g).connect(audio.ctx.destination); o.start(t); o.stop(t + 0.55);
  });
}
$("mute").addEventListener("click", () => { muted = !muted; startSound(); $("mute").classList.toggle("off", muted); $("mute").setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off"); $("mute").blur(); });

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $("view"), antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
const { sea, sky } = createOcean(), surfer = createSurfer();
const sun = new THREE.DirectionalLight("#ffd9a8", 3.6), fill = new THREE.DirectionalLight("#cfe0ee", 1.5);
sun.position.copy(SUN).multiplyScalar(50); fill.position.set(12, 16, 25);
scene.add(sky, sea, surfer.group, new THREE.HemisphereLight("#bcd2e6", "#1c5560", 1.7), sun, fill);
let quality = Math.min(devicePixelRatio || 1, 1.75), slow = 0;
function resize() {
  renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 68 : 48; camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

// ---------- Spray ----------
const MAX = 1800, drops = { p: new Float32Array(MAX * 3), v: new Float32Array(MAX * 3), a: new Float32Array(MAX * 3), next: 0 };
const sprayGeo = new THREE.BufferGeometry();
sprayGeo.setAttribute("position", new THREE.BufferAttribute(drops.p, 3)); sprayGeo.setAttribute("info", new THREE.BufferAttribute(drops.a, 3));
const sprayMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uScale: { value: 1 } },
  vertexShader: "attribute vec3 info; uniform float uScale; varying float vA; void main(){ vec4 m = viewMatrix*vec4(position,1.0); float k = clamp(info.x/info.y,0.0,1.0); vA = k*(info.z > .12 ? .2 : .75); gl_Position = projectionMatrix*m; gl_PointSize = info.x > 0.0 ? min(220.0, uScale*info.z*(1.0+(1.0-k)*1.6)/max(.2,-m.z)) : 0.0; }",
  fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.0; gl_FragColor = vec4(vec3(.93,.95,.96), vA*(1.0-smoothstep(.2,1.0,d))); }",
});
const spray = new THREE.Points(sprayGeo, sprayMat); spray.frustumCulled = false; scene.add(spray);
const rand = s => (Math.random() - 0.5) * 2 * s;
function splash(at, dir, count, spread, size = 0.06, life = 0.9) {
  for (let n = 0; n < count; n++) {
    const i = drops.next = (drops.next + 1) % MAX, mist = Math.random() < 0.22, l = life * (0.5 + Math.random() * 0.7);
    drops.p.set([at.x + rand(0.15), at.y + rand(0.08), at.z + rand(0.15)], i * 3);
    drops.v.set([dir.x + rand(spread), dir.y + rand(spread), dir.z + rand(spread)], i * 3);
    drops.a.set([l, l, mist ? size * 7 : size * (0.4 + Math.random())], i * 3);
  }
}
function moveSpray(dt, drift) {
  for (let i = 0; i < MAX; i++) {
    if (drops.a[i * 3] <= 0) continue;
    drops.a[i * 3] -= dt; drops.v[i * 3 + 1] -= 9 * dt;
    drops.p[i * 3] += (drops.v[i * 3] + drift.x) * dt; drops.p[i * 3 + 1] += drops.v[i * 3 + 1] * dt; drops.p[i * 3 + 2] += (drops.v[i * 3 + 2] + drift.z) * dt;
  }
  sprayGeo.attributes.position.needsUpdate = sprayGeo.attributes.info.needsUpdate = true;
}

// ---------- Moving everything ----------
const at = V(0, 0, 0), look = V(0, 1, -8), cam = V(1.4, 2.2, 5.5), turn = new THREE.Quaternion(), carry = { ride: 0, scroll: 0, mode: "paddle", wasAir: false, fade: 0, z0: 0, seaZ: 0, cut: true };
const heading = (forward, up) => { const x = forward.clone().normalize(), z = V().crossVectors(x, up).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z)); };

// In the menu the surfer stands on a wooden deck with the board beside them.
const DECK = 0.62, deck = new THREE.Group(), room = { turn: 0, drag: false };
for (let i = 0; i < 13; i++) {
  const plank = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 0.2), new THREE.MeshStandardMaterial({ color: new THREE.Color("#a77c50").multiplyScalar(0.8 + 0.3 * Math.abs(Math.sin(i * 12.9))), roughness: 0.85 }));
  plank.position.set(0.04 * Math.sin(i * 7), DECK - 0.03, 1.15 - i * 0.212); deck.add(plank);
}
for (const x of [-2, 2]) for (const z of [1, -1.2]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.4, 14), new THREE.MeshStandardMaterial({ color: "#6d4d32", roughness: 0.9 })); post.position.set(x, DECK - 0.75, z); deck.add(post); }
scene.add(deck);
function wearNow(g) { surfer.setBoard(shownOf(g, "board")); surfer.setWear({ body: shownOf(g, "body"), suit: shownOf(g, "suit"), hat: shownOf(g, "hat"), shades: shownOf(g, "shades"), hair: shownOf(g, "hair"), avatar: shownOf(g, "avatar") }); }
function animateMenu(dt) {
  const g = game, t = uniforms.uTime.value += dt, W = uniforms.uWaves.value;
  carry.mode = "menu"; carry.cut = true; carry.ride = 0; carry.dip = 0; carry.fade = 0;
  uniforms.uRide.value = 0; uniforms.uScroll.value.set(0, t * 0.3); uniforms.uTrail.value.x = 0; uniforms.uSurfer.value.w = 0;
  // Waves roll in behind the deck and fade before they reach it.
  W.forEach((w, i) => { const k = (t * 0.05 + i / 3) % 1; i < 3 ? w.set(-85 + 72 * k, 3.4 * Math.sin(Math.PI * k), 0.15 + 0.6 * k, smoothstep(0.55, 0.85, k)) : w.set(0, 0, 0, 0); });
  wearNow(g);
  if (!room.drag) room.turn += (0.22 * Math.sin(t * 0.5) - room.turn) * damp(1.2, dt);
  const L = surfer.board().geometry.boundingBox || (surfer.board().geometry.computeBoundingBox(), surfer.board().geometry.boundingBox), tall = L.max.x - L.min.x;
  surfer.group.position.set(-0.26, DECK, 0); surfer.group.quaternion.setFromAxisAngle(V(0, 1, 0), room.turn);
  surfer.spin.position.set(0, 0, 0); surfer.spin.rotation.set(0, 0, 0);
  surfer.board().position.set(0.8, tall / 2 + 0.01, -0.12);
  surfer.board().quaternion.setFromAxisAngle(V(0, 1, 0), Math.PI / 2 - 0.12).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2));
  surfer.update(GEAR.pose[shownOf(g, "pose")].name, dt, t);
  // Step back on tall screens so everything fits between the panels.
  const portrait = camera.aspect < 1, away = portrait ? 5.6 : 5.1;
  camera.position.set(0.05, 1.95, away); camera.lookAt(0.05, camera.aspect < 0.62 ? -0.25 : portrait ? 0.45 : 1.18, 0);
  $("fade").style.opacity = 0; $("under").style.opacity = 0;
  moveSpray(dt, V(0, 0, 0)); updateSky(dt);
}
function updateSky(dt) {
  const sky = SKIES[(game.level - 1) % SKIES.length], k = carry.sky ? damp(0.6, dt) : 1; carry.sky = true;
  for (const [u, key] of [["uLow", "low"], ["uMid", "mid"], ["uTop", "top"], ["uGlow", "glow"]]) uniforms[u].value.lerp(sky[key], k);
  uniforms.uCloud.value += (sky.cloud - uniforms.uCloud.value) * k;
  sprayMat.uniforms.uScale.value = renderer.domElement.height / Math.tan(camera.fov * Math.PI / 360);
}

function animate(dt) {
  const inMenu = game.mode === "menu";
  obstacles(game, uniforms.uTime.value, uniforms.uRide.value); deck.visible = inMenu; fill.intensity = inMenu ? 2.6 : 1.5;
  if (inMenu) return animateMenu(dt);
  const g = game, riding = g.mode === "ride" || g.mode === "crash", tumbling = g.mode === "crash" || g.mode === "wash", W = uniforms.uWaves.value;
  uniforms.uTime.value += dt * (g.mode === "paddle" ? Math.max(0.35, g.slow ?? 1) : 1);
  if (g.mode !== carry.mode) {
    if (g.mode === "ride") { carry.z0 = -g.caught; carry.ride = 0; }
    if (g.mode === "crash") splash(at.clone().add(V(0, 0.4, 0)), V(1, 5, 2), 420, 3.6, 0.09, 1.7);
    if (g.mode === "wash") splash(at.clone().add(V(0, 0.5, -0.5)), V(0, 3, 4), 360, 3, 0.09, 1.4);
    if (!riding && (carry.mode === "ride" || carry.mode === "crash")) { carry.ride = 0; carry.cut = true; carry.fade = 1; }
    carry.mode = g.mode;
  }
  carry.ride = riding ? Math.min(1, carry.ride + dt / 1.1) : 0;
  const r = carry.ride * carry.ride * (3 - 2 * carry.ride), speed = rideSpeed(g);
  uniforms.uRide.value = r;
  uniforms.uScroll.value.set(carry.scroll += riding ? speed * r * dt : 0, riding ? carry.seaZ : carry.seaZ = -g.d);
  for (const w of W) w.set(0, 0, 0, 0);
  if (riding) {
    W[0].set(carry.z0 * (1 - r), SIZES[g.size].h, 0.25, 0);
    // More swell lines rolling in behind.
    for (let i = 1; i < 4; i++) W[i].set(-34 * i - 6 + 3 * Math.sin(uniforms.uTime.value * 0.2 + i), SIZES[g.size].h * 0.75, 0.1, 0);
  }
  else g.waves.slice(0, MAX_WAVES).forEach((w, i) => {
    const s = clamp((BREAK_AT + 17 - w.x) / 17), broken = Math.max(clamp((BREAK_AT + 1 - w.x) / 5), g.mode === "wash" && w.hit && Math.abs(w.x - g.d) < 14 ? clamp((g.washTime - g.wash) * 2) : 0), rise = clamp((g.d + 95 - w.x) / 30);
    W[i].set(-(w.x - g.d), SIZES[w.size].h * (0.3 + 0.7 * rise) * (w.x < BREAK_AT ? Math.max(0.45, 1 - (BREAK_AT - w.x) / 70) : 1), 0.12 + s * 0.88, broken);
  });

  // Where the board touches the water.
  // Out past the breaking waves you sit and wait, then turn to face the beach when a wave comes.
  const coming = !riding && g.d >= LINEUP ? nextWave(g) : null, gap = coming ? coming.x - g.d : 99, waiting = g.mode === "paddle" && g.d >= LINEUP && !g.duck;
  let forward = V(0, 0, riding || waiting ? 1 : -1), up, water, name = g.duck ? "duck" : waiting && gap > 24 ? "sit" : "prone";
  const wave = waveAt(0, 0), height = riding ? carve(g.phase) : 0, tilt = riding ? Math.sin(g.phase) * (g.air ? 0.5 : 1) : 0;
  const p = riding ? (wave.z + wave.front * (0.9 + 0.35 * Math.cos(g.phase))) * r : 0;
  water = surface(0, p);
  const dx = surface(0.4, p).sub(water), dz = surface(0, p + 0.4).sub(water);
  up = V().crossVectors(dz, dx).normalize();
  if (riding) {
    const ride = dx.clone().normalize().addScaledVector(dz.clone().normalize(), -0.5 * tilt + (g.turn || 0) * (g.turnDir || 1) * -0.9);
    forward.lerp(ride, clamp(r * 1.5)).normalize();
    if (g.air) { up.lerp(V(0, 1, 0), 0.75).normalize(); forward.y *= 0.4; }
    name = tumbling ? "tumble" : g.belly ? "belly" : g.flip ? "tuck" : g.grab ? "grab" : g.gliding ? "glide" : g.air ? "air" : r > 0.35 ? "ride" : "prone";
  }
  at.copy(water); at.y += (riding ? g.y * 0.7 : 0) - (g.duck ? 0.75 : riding ? 0.02 : 0.01);
  if (g.duck || (carry.dip || 0) > 0.01) { carry.dip = (carry.dip || 0) + ((g.duck ? 1 : 0) - (carry.dip || 0)) * damp(8, dt); at.y = water.y - 0.01 - 0.75 * carry.dip; }
  if (g.mode === "wash") name = "tumble";
  if (tumbling) { at.y += 0.75 - 0.7 * Math.sin(Math.PI * clamp(1 - g.wash / g.washTime)); at.z += 0.9; }
  turn.slerp(heading(forward, up), carry.cut ? 1 : damp(g.air ? 6 : waiting ? 4 : 12, dt));
  surfer.group.position.copy(at); surfer.group.quaternion.copy(turn);
  // Flips turn around the middle of the body, not the board.
  const f = g.air && g.flip ? g.flip.t : 0, angle = f * f * (3 - 2 * f) * Math.PI * 2 * (g.flip ? g.flip.dir : 1);
  const roll = tumbling ? (g.washTime - g.wash) * 4.6 : 0;
  surfer.spin.rotation.set(roll * 0.8, roll * 0.35, angle + roll);
  // The board is ripped away and drags on its leash.
  wearNow(g);
  surfer.board().position.set(tumbling ? -0.9 : 0, tumbling ? 0.5 : 0.05, tumbling ? 0.8 : 0); surfer.board().rotation.set(0, roll * 0.7, 0);
  surfer.spin.position.set(0.6 * Math.sin(angle), 0.6 - 0.6 * Math.cos(angle), 0);
  carry.act = name; carry.angle = angle;
  surfer.update(name, dt, uniforms.uTime.value * (!riding && !held.up ? 0.25 : 1));
  uniforms.uSurfer.value.set(water.x, water.y, water.z, tumbling ? 0 : 1 / (1 + (g.y || 0)));
  uniforms.uTrail.value.set(riding && !g.air ? r : (uniforms.uTrail.value.x * (1 - damp(2, dt))), wave.front, g.phase || 0, 0.9);

  // Spray from the board, the breaking lip and landings.
  const back = V(-0.8, 0.05, 0).applyQuaternion(turn).add(at);
  if (g.mode === "ride" && !g.air && r > 0.5) splash(back, V(-2, 1.4 + 3.5 * g.turn, 1.2 + g.turn), 2 + Math.round(9 * g.turn), 0.8 + g.turn, 0.035, 0.7);
  if (!riding && held.up && !g.duck) splash(V(0.4 * Math.sign(Math.sin(uniforms.uTime.value * 5.5)), at.y + 0.05, -0.5), V(0, 0.8, 1), 1, 0.5, 0.025, 0.4);
  if (carry.wasAir && !g.air && g.mode === "ride") splash(at, V(-1, 3, 1.5), 130, 2, 0.05, 1);
  carry.wasAir = g.mode === "ride" && g.air;
  if (riding && r > 0.6) for (let n = 0; n < 4; n++) {
    const x = -5 - Math.random() * 16, w = waveAt(0, x);
    splash(surface(x, w.front * 0.35), V(-1, 1.2 + Math.random() * 2, 1.5), 1, 1.1, 0.1, 1.2);
  }
  if (!riding) for (let i = 0; i < Math.min(g.waves.length, MAX_WAVES); i++) if (W[i].w > 0.3 && Math.abs(W[i].x) < 30) splash(surface(rand(13), W[i].x + 0.8), V(0, 1.6, 4.5), 1, 1.2, 0.09, 0.9);
  if (tumbling) splash(at.clone().add(V(rand(1), 0.7, rand(0.6))), V(0, 2.2, 1.5), 7, 2, 0.08, 0.9);
  moveSpray(dt, riding ? V(-speed * 0.45, 0, 0) : V(0, 0, 0));

  // Camera: low behind you while paddling, then beside you in front of the wave.
  const H = riding ? SIZES[g.size].h : 0, tall = camera.aspect < 1 ? 1.35 : 1;
  // When there are things to jump over, the camera looks ahead so you see them coming.
  const scout = riding && hasObstacles(g);
  const wantCam = V(1.5, 1.7 + water.y * 0.75, 5.4 * tall).lerp(V(3.4, 1.25 + H * 0.28 + (g.y || 0) * 0.35, water.z + (4.5 + H * 0.62) * tall), r);
  if (scout) wantCam.lerp(V(tall > 1 ? -7.2 : -6.2, 2.5 + H * 0.3 + (g.y || 0) * 0.35, water.z + (tall > 1 ? 3.1 : 3.9) + H * 0.35), r);
  if (waiting) wantCam.set(2.3, 1.5 + water.y * 0.8, 5.2 * tall + water.z);
  const wantLook = V(0, 0.7 + water.y * 0.6, -7).lerp(scout ? V(tall > 1 ? 5 : 4.6, at.y * (g.air ? 0.8 : 0.6) + 0.5, water.z - 0.7) : V(-0.9, at.y * 0.8 + 0.75, water.z - 0.6), r);
  wantCam.y = Math.max(wantCam.y, surface(wantCam.x, wantCam.z).y + 0.9, surface(wantCam.x, wantCam.z - 1.5).y + 0.7);
  const follow = carry.cut ? 1 : damp(riding ? 5 : 6, dt);
  cam.lerp(wantCam, follow); look.lerp(wantLook, carry.cut ? 1 : damp(7, dt)); carry.cut = false;
  const shake = tumbling ? 0.16 : 0;
  camera.position.copy(cam).add(V(rand(shake), rand(shake), rand(shake))); camera.lookAt(look);
  carry.fade = Math.max(0, carry.fade - dt * 1.4);
  $("fade").style.opacity = carry.fade;
  // Pulled under: the screen goes murky, then clears as you come up.
  const gone = tumbling ? 1 - g.wash / g.washTime : 0, under = tumbling ? smoothstep(0.22, 0.45, gone) * (1 - smoothstep(0.78, 1, gone)) : g.duck ? 0.35 * (carry.dip || 0) : 0;
  $("under").style.opacity = under;
  $("under").style.transform = `rotate(${roll * 25}deg) scale(1.6)`;
  updateSky(dt);
}

const obstacles = createObstacles(scene, splash);

// ---------- Words on screen ----------
const touch = navigator.maxTouchPoints > 0;
if (touch) {
  document.body.classList.add("touch");
  // Stop iPad and phone gestures (zoom, scroll, text magnifier) from interrupting the game.
  document.addEventListener("touchmove", e => { if (!e.target.closest("#items, #tabs, #how, #who, #friends, aside")) e.preventDefault(); }, { passive: false });
  for (const t of ["gesturestart", "dblclick"]) document.addEventListener(t, e => e.preventDefault());
  // Sound on iPad may only start or resume after a tap.
  document.addEventListener("touchend", () => { if (audio && audio.ctx.state !== "running") audio.ctx.resume(); });
}
// The two buttons say what they do at each moment.
function labels() {
  const g = game, ride = g.mode === "ride", out = g.mode === "paddle";
  $("touch").hidden = !(ride || out);
  put("main", ride ? (g.air ? "Glide" : "Jump") : "Catch"); $("main").hidden = ride ? g.belly : g.d < LINEUP;
  put("side", ride ? (g.air ? "Flip" : "Turn") : "Duck");
  document.body.classList.toggle("duckNow", out && g.d < LINEUP && !g.duck && whiteWater(g));
}
const ARROW = { up: "↑", down: "↓", left: "←", right: "→" };
let shown = "", queue = [], bannerTime = 0;
// On iPad and phones the words match the buttons.
function touchPrompt(g) {
  if (g.mode === "crash" || g.mode === "wash") return [];
  if (g.mode === "paddle") {
    if (g.d < LINEUP) return [g.duck ? "Under you go" : whiteWater(g) ? "Tap Duck now!" : "Paddling out. Get ready to duck"];
    return [catchable(g) ? "Tap Catch now!" : "When the wave reaches the green, tap Catch"];
  }
  if (g.belly) return ["Enjoy the ride! Tap Turn for extra coins"];
  const o = nextThing(g);
  if (jumpNow(g)) return ["Tap Jump now!"];
  if (o && !g.air) return [o.kind === "rock" ? "Rocks ahead! Get ready to jump" : "Planks ahead! Get ready to jump"];
  return [g.air ? "Tap Flip, or hold Glide" : "Tap Jump"];
}
const whiteWater = g => g.waves.some(w => isBroken(w) && !w.hit && w.x - g.d < 14);
// Celebrations drop in at the top, one after another.
function celebrate(e) {
  const good = e.coins > 0 || e.kind === "level";
  $("banner").className = e.kind;
  put("bannerText", e.text); put("bannerCoins", e.coins ? `+${e.coins}` : ""); put("bannerDetail", e.detail);
  $("banner").getAnimations().forEach(a => a.cancel());
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm) $("banner").animate([{ transform: "translate(-50%,-60px) scale(.8)" }, { transform: "translate(-50%,6px) scale(1.05)", offset: 0.6 }, { transform: "translate(-50%,0) scale(1)" }], { duration: 420, easing: "ease-out" });
  if (!good || e.kind === "info") return;
  chime(e.kind);
  party($("banner"), 12 + Math.min(18, e.coins / 3), false);
}
// Coins (and ribbons for big moments) burst out from behind something on screen.
function party(from, count, big) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = from.getBoundingClientRect(), colors = ["#35d07f", "#ff7d6b", "#69c8ff", "#ffffff"];
  for (let i = 0; i < count; i++) {
    const s = document.createElement("i"), ribbon = big && i % 2, x = rand(big ? 420 : 240), y = 60 + Math.random() * 230;
    s.className = "bit" + (ribbon ? " ribbon" : ""); s.style.left = `${box.left + box.width / 2 + rand(box.width / 2)}px`; s.style.top = `${box.top + box.height / 2}px`;
    if (ribbon) s.style.background = colors[(i >> 1) % 4];
    document.body.append(s);
    s.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${x * 0.7}px,${-40 - Math.random() * 40}px) rotate(200deg)`, opacity: 1, offset: 0.35 }, { transform: `translate(${x}px,${y}px) rotate(620deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 600, easing: "cubic-bezier(.2,.6,.5,1)" }).onfinish = () => s.remove();
  }
}
function prompt() {
  const g = game;
  if (g.mode === "menu") return [];
  if (touch) return touchPrompt(g);
  if (g.mode === "crash") return ["Wipeout! You keep your coins"];
  if (g.mode === "wash") return ["Washed back towards the beach"];
  if (g.mode === "paddle") {
    const w = nextWave(g);
    if (g.d < LINEUP) {
      if (w && isBroken(w) && !w.hit && w.x - g.d < 13) return [["down"], "Hold to duck under the white water"];
      return [["up"], "Hold to paddle out"];
    }
    const c = catchable(g);
    if (c && c.x - g.d > 0) return [["up"], "Press now!"];
    if (c) return [["up"], `Catch it now! ${SIZES[c.size].name} wave, ${SIZES[c.size].coins} coins`];
    return ["Wait for the wave to reach the green, then press", ["up"]];
  }
  if (g.belly) { const n = BELLY_WAVES - g.rides; return [["left", "right"], `Turn. You stand up after ${n} more ${n > 1 ? "waves" : "wave"}`]; }
  if (g.air) return g.gliding ? [["left", "right"], "Flip while you glide"] : [["left", "right"], "Flip", ["up"], "Glide", ["down"], "Grab"];
  const o = nextThing(g);
  if (jumpNow(g) && !held.up) return [["up"], "Jump now!"];
  if (o && !held.up) return [o.kind === "rock" ? "Rocks ahead! Get ready to jump" : "Planks ahead! Get ready to jump"];
  if (held.up && g.rideTime > 0.8) return [["up"], "Let go, then press again to jump"];
  return [["up"], "Jump"];
}
const cache = {};
const put = (id, v) => { if (cache[id] !== v) $(id).textContent = cache[id] = v; };
function hud(dt) {
  const parts = prompt(), key = JSON.stringify(parts);
  if (key !== shown) {
    shown = key;
    $("prompt").replaceChildren(...parts.map(x => {
      if (!Array.isArray(x)) { const s = document.createElement("span"); s.textContent = x; return s; }
      const s = document.createElement("span"); s.className = "keys";
      for (const k of x) { const b = document.createElement("kbd"); b.textContent = ARROW[k]; s.append(b); }
      return s;
    }).filter(n => n.textContent));
  }
  // The catch meter: the wave slides towards you, and green means press up.
  const next = game.mode === "paddle" && game.d >= LINEUP ? nextWave(game) : null, near = next && next.x - game.d < 48;
  $("catch").hidden = !near;
  if (near) {
    $("wave").style.left = `${clamp((48 - (next.x - game.d)) / 48.5) * 100}%`;
    put("catchName", `${SIZES[next.size].name} wave, ${SIZES[next.size].coins} coins`);
  }
  document.body.classList.toggle("now", !!catchable(game) || (game.mode === "ride" && jumpNow(game)));
  put("coins", String(game.coins)); const goal = levelInfo(game.level);
  put("level", `Level ${game.level}: ${goal.name}`);
  for (const [id, words, done, need] of [["goalWaves", "Ride waves to the end", game.wavesDone, goal.waves], ["goalTricks", "Land tricks", game.tricksDone, goal.tricks]]) {
    put(id, `${done >= need ? "✓ " : ""}${words}: ${Math.min(done, need)} of ${need}`);
    $(id).classList.toggle("done", done >= need); $(id).hidden = !need;
  }
  $("openMenu").hidden = game.mode !== "paddle";
  const riding = game.mode === "ride";
  put("barName", riding ? "Wave left" : "Paddle out");
  $("bar").style.transform = `scaleX(${riding ? clamp(1 - game.rideTime / (game.belly ? 9 : SIZES[game.size].time)) : clamp(game.d / LINEUP)})`;
  for (const e of game.events.splice(0)) queue.push(e);
  // Finishing a level opens the menu, so the party happens there.
  if (game.mode === "menu") {
    if (queue.some(e => e.kind === "level")) { chime("level"); party($("result"), 60, true); }
    queue = []; bannerTime = 0;
  }
  bannerTime -= dt;
  // Small news never holds up a celebration.
  if (queue.length && (bannerTime <= 0 || (queue.length > 1 && bannerTime < 1.1))) { const e = queue.shift(); celebrate(e); bannerTime = e.kind === "info" ? 1.4 : 2.2; }
  $("banner").style.opacity = clamp(bannerTime * 4);
  const text = JSON.stringify(saveOf(game));
  if (text !== savedText) { savedText = text; try { localStorage.setItem("wave-rider-save", text); } catch {} }
}

const actions = { click() { startSound(); } };
function start() { startSound(); if (game.mode === "menu") play(game); for (const k of KEYS) held[k] = tapped[k] = false; }
$("play").addEventListener("click", () => { $("play").blur(); start(); });
$("buy").addEventListener("click", () => { $("buy").blur(); startSound(); if (buyPicked(game)) { chime("trick"); party($("buy"), 16, false); } });
$("openMenu").addEventListener("click", () => { $("openMenu").blur(); if (game.mode === "paddle") openMenu(game); });
$("help").addEventListener("click", () => { $("help").blur(); $("how").showModal(); });
$("gotit").addEventListener("click", () => $("how").close());
// The name page: your initials appear on the board as you type.
let typedInitials = false;
function previewName() {
  const name = $("nameBox").value;
  if (!typedInitials) $("initialsBox").value = initialsFrom(name);
  setInitials(cleanInitials($("initialsBox").value) || initialsFrom(name) || "WR");
  $("namePreview").replaceChildren(...[12, 14, 15].map(boardImage));
}
function askName() {
  $("nameBox").value = game.name || ""; $("initialsBox").value = game.initials;
  typedInitials = !!game.name && game.initials !== initialsFrom(game.name);
  for (const r of $("whoForm").elements.kind) r.checked = (r.value === "girl") === !!game.wear.body;
  $("skipName").textContent = game.name ? "Cancel" : "Skip for now";
  $("who").showModal(); previewName();
}
$("nameBox").addEventListener("input", previewName);
$("initialsBox").addEventListener("input", () => { typedInitials = $("initialsBox").value !== ""; previewName(); });
$("whoForm").addEventListener("submit", e => {
  e.preventDefault();
  if (!cleanName($("nameBox").value)) return $("nameBox").focus();
  const girl = $("whoForm").elements.kind.value === "girl";
  if (girl !== !!game.wear.body) { game.wear.body = girl ? 2 : 0; if (game.tab === "body") game.pick = game.wear.body; }
  setName(game, $("nameBox").value, $("initialsBox").value); $("who").close();
});
$("skipName").addEventListener("click", () => $("who").close());
$("who").addEventListener("close", () => { if (game.name === null) setName(game, "", ""); document.activeElement?.blur(); });
$("player").addEventListener("click", askName);
if (game.name === null) askName();
// Drag to turn the surfer around.
let dragX = 0;
$("stage").addEventListener("pointerdown", e => { room.drag = true; dragX = e.clientX; try { $("stage").setPointerCapture(e.pointerId); } catch {} });
$("stage").addEventListener("pointermove", e => { if (room.drag) { room.turn += (e.clientX - dragX) * 0.012; dragX = e.clientX; } });
for (const t of ["pointerup", "pointercancel"]) $("stage").addEventListener(t, () => { room.drag = false; room.turn = Math.atan2(Math.sin(room.turn), Math.cos(room.turn)); });

const friends = createFriends({ scene, camera, share: () => shareOf(game, { act: carry.act || "prone", angle: carry.angle || 0, q: turn.toArray() }) });
const showInvite = () => { if (friends.invited && !friends.role) $("friends").showModal(); };
if ($("who").open) $("who").addEventListener("close", showInvite, { once: true }); else showInvite();

let bank = 0;
function advance(dt, draw = true) {
  {
    bank += dt;
    while (bank >= 1 / 120) {
      const input = {};
      for (const k of KEYS) { input[k] = !!(held[k] || tapped[k]); tapped[k] = false; }
      if (touch) helpTouch(input, 1 / 120);
      step(game, input, 1 / 120);
      bank -= 1 / 120;
    }
  }
  animate(dt); friends.update(game, dt, uniforms.uTime.value, carry.ride, uniforms.uRide.value); hud(dt); if (!$("who").open) setInitials(initialsOf(game)); drawMenu(game, actions); if (touch) labels(); mixSound();
  if (draw) renderer.render(scene, camera);
}
let last = performance.now(), running = true;
function loop(now) {
  if (!running) return;
  const real = (now - last) / 1000; last = now;
  advance(Math.min(0.05, Math.max(0, real)));
  // If the computer is struggling, draw fewer pixels so it stays smooth.
  slow = real > 0.024 && real < 0.2 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 40 && quality > 0.7) { quality *= 0.8; slow = 0; resize(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
$("loading").hidden = true;
// Used by the automatic tests.
window.waveRider = { get game() { return game; }, set game(g) { game = g; }, advance, friends, stop() { running = false; }, canvas: renderer.domElement };
