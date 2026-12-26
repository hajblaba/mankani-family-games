// Wave Rider: game rules only (no drawing), so they can be tested on their own.
// Distances are metres, times are seconds. Everything is played with the four arrow keys.
const LINEUP = 62;        // how far out you wait for waves
const BREAK_AT = 50;      // waves closer to shore than this are white water
const PADDLE_SPEED = 5, WAVE_SPEED = 7, GRAVITY = 14;
const BELLY_WAVES = 2;    // you ride your first waves lying down, then stand up
const SIZES = [
  { name: "Small", h: 2.4, coins: 5, time: 16 },
  { name: "Big", h: 3.7, coins: 25, time: 20 },
  { name: "Monster", h: 5.4, coins: 60, time: 24 },
];
// Better boards paddle faster, jump higher, flip quicker and forgive messy landings.
const BOARDS = [
  { name: "Foam board", price: 0, paddle: 5, jump: 0, flip: 0.7, safe: 0.25, glide: 1.3, stats: [1, 1, 1] },
  { name: "Fish", price: 150, paddle: 6, jump: 0.7, flip: 0.62, safe: 0.32, glide: 1.6, stats: [3, 2, 2] },
  { name: "Shortboard", price: 500, paddle: 6.5, jump: 1.6, flip: 0.54, safe: 0.36, glide: 1.9, stats: [3, 4, 3] },
  { name: "Carbon pro", price: 1200, paddle: 7.5, jump: 2.4, flip: 0.46, safe: 0.42, glide: 2.4, stats: [5, 5, 5] },
];
// To finish a level: ride this many waves to the end and land this many tricks.
// "mix" is the chance of a small wave, then of a small or big one.
const LEVELS = [
  { name: "First waves", waves: 2, tricks: 0, mix: [1, 1] },
  { name: "Stand up", waves: 2, tricks: 2, mix: [0.7, 1] },
  { name: "Point break", waves: 3, tricks: 5, mix: [0.35, 0.9] },
  { name: "Storm swell", waves: 3, tricks: 8, mix: [0.15, 0.65] },
  { name: "Monster reef", waves: 4, tricks: 12, mix: [0.05, 0.4] },
];
const levelInfo = n => LEVELS[n - 1] || { name: "Open ocean", waves: 4, tricks: 12 + 2 * (n - LEVELS.length), mix: [0, 0.25] };
const KEYS = ["up", "down", "left", "right"];

// "save" is what was stored last time: coins, level, boards and progress.
function newGame(random = Math.random, save = {}) {
  const g = { random, coins: 0, rides: 0, level: 1, wavesDone: 0, tricksDone: 0, board: 0, owned: [0], offered: 0, ...save, time: 0, events: [], prev: {} };
  startPaddle(g, 0);
  return g;
}
const saveOf = g => ({ coins: g.coins, rides: g.rides, level: g.level, wavesDone: g.wavesDone, tricksDone: g.tricksDone, board: g.board, owned: g.owned, offered: g.offered });
const standing = g => g.rides >= BELLY_WAVES;
function say(g, text, coins = 0) {
  g.coins += coins;
  g.events.push({ text, coins });
}
function addWave(g, x) {
  const r = g.random(), [small, big] = levelInfo(g.level).mix;
  g.waves.push({ x, size: r < small ? 0 : r < big ? 1 : 2, hit: false });
}
function startPaddle(g, d) {
  Object.assign(g, { mode: "paddle", d, duck: false, waves: [], air: false });
  for (const ahead of [32, 57, 82]) addWave(g, d + ahead);
}
const isBroken = w => w.x < BREAK_AT;
// The next wave that has not gone past yet.
const nextWave = g => g.waves.filter(w => w.x - g.d > -2).sort((a, b) => a.x - b.x)[0] || null;
// The wave you can catch right now. It stays catchable for two seconds.
function catchable(g) {
  if (g.mode !== "paddle" || g.d < LINEUP) return null;
  return g.waves.find(w => !isBroken(w) && w.x - g.d < 14 && w.x - g.d > -0.5) || null;
}

function step(g, input, dt) {
  const fresh = {};
  for (const k of KEYS) { fresh[k] = !!input[k] && !g.prev[k]; g.prev[k] = !!input[k]; }
  g.time += dt;
  if (g.mode === "paddle") stepPaddle(g, input, dt);
  else if (g.mode === "ride") stepRide(g, input, fresh, dt);
  else if (g.mode === "shop") stepShop(g, fresh);
  else {
    // Tumbling under water: the wave carries you back towards the beach.
    g.wash -= dt;
    if (g.mode === "wash") { g.d = Math.max(0, g.d - g.drag * dt); moveWaves(g, dt); }
    if (g.wash <= 0) g.mode === "wash" ? surfaceAgain(g) : startPaddle(g, 30);
  }
}

function moveWaves(g, dt) {
  for (const w of g.waves) w.x -= WAVE_SPEED * dt;
  g.waves = g.waves.filter(w => w.x - g.d > -30);
  const far = Math.max(...g.waves.map(w => w.x), g.d);
  if (far < g.d + 80) addWave(g, Math.max(far + 24, g.d + 70) + g.random() * 6);
}
function stepPaddle(g, input, dt) {
  g.duck = !!input.down;
  if (g.duck) g.d = Math.min(LINEUP, g.d + 1.5 * dt);
  else if (input.up) g.d = Math.min(LINEUP, g.d + BOARDS[g.board].paddle * dt);
  moveWaves(g, dt);
  const w = input.up && !g.duck && catchable(g);
  if (w) return startRide(g, w);
  for (const w of g.waves) {
    if (w.hit || w.x - g.d > (isBroken(w) ? 1 : -0.5)) continue;
    w.hit = true;
    if (!isBroken(w) && g.d < LINEUP) continue; // not breaking yet: you float over it
    if (g.duck) say(g, "Ducked under it");
    else return washAway(g, w, isBroken(w) ? "Hit by white water" : "Missed it! Washed away");
  }
}
function washAway(g, wave, why) {
  const time = isBroken(wave) ? 1.2 : 2.4;
  Object.assign(g, { mode: "wash", wash: time, washTime: time, drag: (isBroken(wave) ? 5 : 20 + wave.size * 5) / time, duck: false });
  say(g, why);
}
function surfaceAgain(g) {
  g.mode = "paddle";
  // Leave time to breathe before the next wave arrives.
  g.waves = g.waves.filter(w => w.x < g.d || w.x > g.d + 16);
  g.waves.forEach(w => { if (w.x < g.d) w.hit = true; });
}

function startRide(g, wave) {
  Object.assign(g, { mode: "ride", size: wave.size, caught: wave.x - g.d, rideTime: 0, phase: 0, air: false, belly: !standing(g),
    y: 0, vy: 0, airTime: 0, glide: 1, gliding: false, glideTime: 0, flip: null, flips: [], grab: false,
    grabTime: 0, wantJump: 0, wantFlip: 0, turn: 0, turnWait: 0 });
  say(g, `${SIZES[wave.size].name} wave`, SIZES[wave.size].coins);
}
// 1 at the top of the wave, 0 at the bottom. The board carves up and down by itself.
const carve = phase => 0.5 - 0.5 * Math.cos(phase);

function stepRide(g, input, fresh, dt) {
  g.rideTime += dt;
  g.phase += dt * (g.air ? 0.5 : 1.7);
  // A key pressed slightly early still counts.
  g.wantJump = fresh.up ? 0.25 : g.wantJump - dt;
  if (fresh.left || fresh.right) { g.wantFlip = 0.25; g.flipDir = fresh.left ? 1 : -1; } else g.wantFlip -= dt;
  g.turn = Math.max(0, g.turn - dt * 1.6);
  g.turnWait -= dt;

  if (!g.air) {
    g.glide = Math.min(1, g.glide + dt);
    if (g.wantJump > 0 && g.rideTime > 0.6 && !g.belly) {
      Object.assign(g, { air: true, vy: 10 + BOARDS[g.board].jump + g.size * 1.2 + carve(g.phase) * 2.5, airTime: 0, glideTime: 0,
        grabTime: 0, flip: null, flips: [], wantJump: 0, wantFlip: 0 });
    } else if (g.wantFlip > 0 && g.turnWait <= 0) {
      Object.assign(g, { turn: 1, turnDir: g.flipDir, turnWait: 1.5 - BOARDS[g.board].stats[2] * 0.15, wantFlip: 0 });
      say(g, "Sharp turn", 2);
    } else if (g.rideTime >= (g.belly ? 9 : SIZES[g.size].time)) {
      finishRide(g);
    }
    return;
  }
  g.airTime += dt;
  g.vy -= GRAVITY * dt;
  g.gliding = !!input.up && g.vy < 0 && g.glide > 0;
  if (g.gliding) {
    g.vy = Math.max(g.vy, -1.5);
    g.glide = Math.max(0, g.glide - dt / BOARDS[g.board].glide);
    g.glideTime += dt;
  }
  g.grab = !!input.down;
  if (g.grab) g.grabTime += dt;
  if (!g.flip && g.wantFlip > 0) { g.flip = { dir: g.flipDir, t: 0 }; g.wantFlip = 0; }
  if (g.flip && (g.flip.t += dt / BOARDS[g.board].flip) >= 1) { g.flips.push(g.flip.dir); g.flip = null; }
  g.y += g.vy * dt;
  if (g.y <= 0 && g.vy < 0) land(g);
}

function land(g) {
  g.air = g.gliding = g.grab = false;
  g.y = 0;
  const safe = BOARDS[g.board].safe;
  if (g.flip && g.flip.t > safe && g.flip.t < 1 - safe) {
    g.mode = "crash";
    g.wash = g.washTime = 2.6;
    say(g, "Wipeout");
    return;
  }
  if (g.flip && g.flip.t >= 1 - safe) g.flips.push(g.flip.dir);
  g.flip = null;
  const names = [], n = g.flips.length;
  let coins = 0;
  if (n) {
    names.push(n > 1 ? `${n} flips` : g.flips[0] > 0 ? "Backflip" : "Frontflip");
    coins += 10 * n * n;
  }
  if (g.grabTime > 0.3) { names.push("Grab"); coins += 5; }
  if (g.glideTime > 0.4) { names.push("Glide"); coins += Math.round(g.glideTime * 6); }
  if (coins) g.tricksDone += n + (g.grabTime > 0.3) + (g.glideTime > 0.4);
  else { names.push("Clean jump"); coins = 3; }
  say(g, names.join(" + "), coins * (g.size + 1));
}

function finishRide(g) {
  g.rides++;
  g.wavesDone++;
  say(g, g.rides === BELLY_WAVES ? "Now you can stand up!" : "Rode it to the end", SIZES[g.size].coins);
  const goal = levelInfo(g.level);
  g.levelUp = g.wavesDone >= goal.waves && g.tricksDone >= goal.tricks;
  if (g.levelUp) {
    g.level++;
    g.wavesDone = g.tricksDone = 0;
    say(g, `Level ${g.level}`, 20 * (g.level - 1));
  }
  startPaddle(g, 44);
  // Visit the shop after each level, and the first time you can afford a new board.
  const next = BOARDS.findIndex((b, i) => !g.owned.includes(i) && i > g.offered && b.price <= g.coins);
  if (next > 0) g.offered = next;
  if (g.levelUp || next > 0) openShop(g, next > 0 ? next : g.board);
}
function openShop(g, pick = g.board) {
  g.mode = "shop";
  g.pick = pick;
}
function stepShop(g, fresh) {
  if (fresh.left) g.pick = (g.pick + BOARDS.length - 1) % BOARDS.length;
  if (fresh.right) g.pick = (g.pick + 1) % BOARDS.length;
  if (fresh.up) {
    const b = BOARDS[g.pick];
    if (!g.owned.includes(g.pick)) {
      if (g.coins < b.price) return say(g, `You need ${b.price - g.coins} more coins`);
      g.coins -= b.price;
      g.owned = [...g.owned, g.pick];
    }
    g.board = g.pick;
    say(g, `${b.name} ready`);
  }
  if (fresh.down) g.mode = "paddle";
}
