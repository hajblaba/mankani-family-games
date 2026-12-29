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
// Speed, jump and control go from 1 to 5. Only add new boards at the end: saved games remember them by position.
const board = (name, price, speed, jump, control) => ({ name, price, stats: [speed, jump, control],
  paddle: 4.5 + 0.6 * speed, jump: 0.6 * (jump - 1), glide: 1 + 0.28 * jump, flip: 0.74 - 0.056 * control, safe: 0.21 + 0.042 * control });
const BOARDS = [
  board("Foam board", 0, 1, 1, 1), board("Retro fish", 150, 2, 2, 2), board("Shortboard", 500, 3, 3, 3), board("Carbon pro", 1200, 5, 4, 4),
  board("Sunset longboard", 80, 2, 1, 2), board("Great wave", 300, 3, 2, 2), board("Hibiscus", 400, 2, 3, 3), board("Checkerboard", 650, 3, 4, 3),
  board("Flame", 800, 4, 4, 3), board("Tiger shark", 1000, 4, 4, 4), board("Galaxy", 1800, 5, 5, 4), board("Gold", 3000, 5, 5, 5),
  // These carry the player's initials. Everyone owns the first one.
  board("My board", 0, 1, 1, 1), board("My stripes", 350, 3, 2, 3), board("My night board", 900, 4, 4, 4), board("My champion", 2200, 5, 5, 4),
  board("Watermelon", 200, 2, 2, 2), board("Rainbow", 250, 2, 3, 2), board("Dolphin", 450, 3, 3, 3), board("Cherry blossom", 550, 3, 3, 4),
  board("Octopus", 700, 4, 3, 4), board("Lightning", 1400, 5, 5, 3), board("Northern lights", 1600, 4, 5, 5), board("Dragon", 2600, 5, 4, 5),
];
// Everything you can wear. style: each point gives 1% extra coins.
const MY_BOARD = 12;
const cleanName = text => [...String(text ?? "").replace(/\s+/g, " ").trim()].slice(0, 16).join("");
const cleanInitials = text => [...String(text ?? "").replace(/\s+/g, "").toUpperCase()].slice(0, 3).join("");
// "Maya Lee" gives ML, "Maya" gives M.
function initialsFrom(name) {
  const words = cleanName(name).split(/[\s_.-]+/).filter(Boolean), first = w => w ? [...w][0] : "";
  return cleanInitials(first(words[0]) + (words.length > 1 ? first(words[words.length - 1]) : ""));
}
const initialsOf = g => g.initials || "WR";
function setName(g, name, letters) {
  const first = !g.name;
  g.name = cleanName(name);
  g.initials = g.name ? cleanInitials(letters) || initialsFrom(g.name) : "";
  // Show off the initials straight away.
  if (first && g.name && g.board === 0) { g.board = MY_BOARD; if (g.tab === "board") g.pick = MY_BOARD; }
}
const item = (name, price, style) => ({ name, price, style });
const GEAR = {
  body: [item("Boy", 0, 0), item("Ponytail girl", 0, 0), item("Long hair girl", 0, 0), item("Braid girl", 0, 0)],
  board: BOARDS,
  suit: [item("Classic black", 0, 0), item("Deep blue", 100, 2), item("Lifeguard", 200, 3), item("Sunset fade", 350, 4), item("Zebra", 550, 5), item("Reef camo", 700, 5), item("Neon", 1000, 7), item("Gold rush", 2000, 9),
    item("Flamingo", 150, 2), item("Racing stripes", 250, 3), item("Ocean waves", 300, 3), item("Tropical flowers", 450, 4), item("Leopard", 600, 5), item("Rainbow", 800, 6), item("Galaxy", 1200, 7), item("Dragon scales", 1600, 8)],
  hat: [item("No hat", 0, 0), item("Surf cap", 80, 1), item("Bucket hat", 180, 2), item("Straw hat", 300, 3), item("Shark fin", 600, 5), item("Crown", 1800, 8)],
  shades: [item("No shades", 0, 0), item("Black", 60, 1), item("Red mirror", 150, 2), item("Ice blue", 250, 2), item("Neon green", 350, 3), item("Gold", 900, 5)],
  hair: [item("Dark brown", 0, 0), item("Sun-bleached", 60, 1), item("Jet black", 60, 1), item("Copper", 120, 1), item("Ocean blue", 260, 2), item("Hot pink", 260, 2)],
  pose: [item("Relaxed", 0, 0), item("Wave hello", 50, 1), item("Arms up", 150, 2), item("Strong", 250, 2), item("Dance", 450, 3)],
  // Avatars unlock once you have this many coins, and you keep the coins.
  avatar: [item("Surfer", 0, 0), item("Robot", 50000, 10), item("Astronaut", 100000, 12), item("Shark", 250000, 15), item("Lava titan", 500000, 18), item("Golden legend", 1000000, 25)],
};
const TABS = Object.keys(GEAR);
const itemOrder = c => GEAR[c].map((x, i) => i).sort((a, b) => GEAR[c][a].price - GEAR[c][b].price);
const ownedOf = (g, c) => c === "board" ? g.owned : g.got[c], wornOf = (g, c) => c === "board" ? g.board : g.wear[c];
// What the surfer is showing: in the menu this includes something you're trying on.
const shownOf = (g, c) => g.mode === "menu" && g.tab === c ? g.pick : wornOf(g, c);
const styleOf = g => TABS.reduce((n, c) => n + (GEAR[c][wornOf(g, c)].style || 0), 0);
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
  const g = { random, coins: 0, rides: 0, level: 1, wavesDone: 0, tricksDone: 0, board: 0, owned: [0], tab: "board", ...save, time: 0, events: [], prev: {}, did: { trick: 0, wave: 0 } };
  // Older saves have no outfits yet.
  const wear = {}, got = {};
  for (const c of TABS) if (c !== "board") {
    got[c] = Array.isArray(g.got?.[c]) ? [...g.got[c]] : [];
    GEAR[c].forEach((x, i) => { if (!x.price && !got[c].includes(i)) got[c].push(i); }); // free things belong to everyone
    wear[c] = got[c].includes(g.wear?.[c]) && GEAR[c][g.wear[c]] ? g.wear[c] : 0;
  }
  Object.assign(g, { wear, got });
  // name is null until the player has been asked, and "" if they skipped it.
  g.name = typeof g.name === "string" ? cleanName(g.name) : null;
  g.initials = g.name ? cleanInitials(g.initials) || initialsFrom(g.name) : "";
  if (!g.owned.includes(MY_BOARD)) g.owned = [...g.owned, MY_BOARD];
  startPaddle(g, 0);
  return g;
}
const saveOf = g => ({ coins: g.coins, rides: g.rides, level: g.level, wavesDone: g.wavesDone, tricksDone: g.tricksDone, board: g.board, owned: g.owned, wear: g.wear, got: g.got, name: g.name, initials: g.initials });
// What other players on the same server see of you.
const MODES = ["menu", "paddle", "ride", "crash", "wash"], ACTS = ["prone", "duck", "sit", "belly", "tumble", "ride", "air", "tuck", "grab", "glide"];
const shareOf = (g, body = {}) => ({
  name: g.name || "Surfer", initials: initialsOf(g), board: g.board, body: g.wear.body, suit: g.wear.suit, hat: g.wear.hat, shades: g.wear.shades, hair: g.wear.hair, avatar: g.wear.avatar, pose: g.wear.pose,
  mode: g.mode, d: g.d, phase: g.phase || 0, y: g.y || 0, level: g.level, coins: g.coins, trick: g.did.trick, wave: g.did.wave, act: "prone", angle: 0, q: [0, 0, 0, 1], ...body,
});
// Never trust what arrives over the internet: keep only sensible values.
function cleanPlayer(raw) {
  if (!raw || typeof raw !== "object") return null;
  const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : Math.max(lo, Math.min(hi, 0));
  const pick = (v, list) => Number.isInteger(v) && list[v] ? v : 0, one = (v, list) => list.includes(v) ? v : list[0], text = v => typeof v === "string" ? v.slice(0, 200) : "";
  const q = Array.isArray(raw.q) && raw.q.length === 4 ? raw.q.map(v => num(v, -1, 1)) : [0, 0, 0, 1];
  return {
    name: cleanName(text(raw.name)) || "Surfer", initials: cleanInitials(text(raw.initials)) || "WR", board: pick(raw.board, BOARDS),
    body: pick(raw.body, GEAR.body), suit: pick(raw.suit, GEAR.suit), hat: pick(raw.hat, GEAR.hat), shades: pick(raw.shades, GEAR.shades), hair: pick(raw.hair, GEAR.hair), avatar: pick(raw.avatar, GEAR.avatar), pose: pick(raw.pose, GEAR.pose),
    mode: one(raw.mode, MODES), act: one(raw.act, ACTS), d: num(raw.d, 0, 1000), phase: num(raw.phase, -1e6, 1e6), y: num(raw.y, 0, 20), angle: num(raw.angle, -20, 20),
    level: Math.floor(num(raw.level, 1, 9999)), coins: Math.floor(num(raw.coins, 0, 1e9)), trick: Math.floor(num(raw.trick, 0, 1e9)), wave: Math.floor(num(raw.wave, 0, 1e9)),
    q: q.some(v => Math.abs(v) > 0.01) ? q : [0, 0, 0, 1],
  };
}
const standing = g => g.rides >= BELLY_WAVES;
// kind says how to show it: wave, trick, level (celebrated), bad or info.
function say(g, text, coins = 0, kind = "info", detail = "") {
  coins = Math.round(coins * (1 + styleOf(g) / 100));
  g.coins += coins;
  g.events.push({ text, coins, kind, detail });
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
  else if (g.mode === "menu") stepMenu(g, fresh);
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
  else if (input.up || input.auto) g.d = Math.min(LINEUP, g.d + BOARDS[g.board].paddle * dt);
  // Time slows down while you can catch a wave. Before your first ride, the wave waits for you.
  const ready = catchable(g), gap = ready ? ready.x - g.d : 0;
  g.slow = !ready || input.up || g.duck ? 1 : g.rides || g.coins ? 0.55 : gap > 5 ? 0.7 : 0;
  moveWaves(g, dt * g.slow);
  // Pressing up a moment too early still counts.
  g.wantCatch = input.up ? 0.6 : (g.wantCatch || 0) - dt;
  const w = g.wantCatch > 0 && !g.duck && catchable(g);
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
  say(g, why, 0, "bad");
}
function surfaceAgain(g) {
  g.mode = "paddle";
  // Leave time to breathe before the next wave arrives.
  g.waves = g.waves.filter(w => w.x < g.d || w.x > g.d + 16);
  g.waves.forEach(w => { if (w.x < g.d) w.hit = true; });
}

function startRide(g, wave) {
  Object.assign(g, { mode: "ride", wantCatch: 0, slow: 1, size: wave.size, caught: wave.x - g.d, rideTime: 0, phase: 0, air: false, belly: !standing(g),
    y: 0, vy: 0, airTime: 0, glide: 1, gliding: false, glideTime: 0, flip: null, flips: [], grab: false,
    grabTime: 0, wantJump: 0, wantFlip: 0, turn: 0, turnWait: 0, things: [], nextThing: 0.5 });
  say(g, `${SIZES[wave.size].name} wave caught!`, SIZES[wave.size].coins, "wave", g.belly ? "Hold on and ride it to the end" : "Now jump and do tricks");
}
// 1 at the top of the wave, 0 at the bottom. The board carves up and down by itself.
const carve = phase => 0.5 - 0.5 * Math.cos(phase);

// ---------- Rocks and planks to jump over: planks from level 2, rocks from level 3 ----------
const rideSpeed = g => 9 + (g.size || 0) * 1.5, AHEAD = 45;
const hasObstacles = g => !g.belly && g.level >= 2;
// The next one you still have to jump over, and whether this is the moment to jump.
const nextThing = g => g.things.find(o => !o.done) || null;
const jumpNow = g => { const o = nextThing(g); return !!o && !g.air && o.x < rideSpeed(g) * 1.15; };
function stepThings(g, dt) {
  const speed = rideSpeed(g);
  if (hasObstacles(g) && g.rideTime >= g.nextThing && g.rideTime + AHEAD / speed < SIZES[g.size].time - 1) {
    g.things.push({ id: g.things.length + g.rideTime, kind: g.level >= 3 && g.random() < 0.55 ? "rock" : "wood", x: AHEAD, done: false, hit: false });
    g.nextThing = g.rideTime + (g.level >= 4 ? 3.2 : 4) + 2 * g.random();
  }
  for (const o of g.things) {
    o.x -= speed * dt;
    if (o.done || o.x > 0) continue;
    o.done = true;
    const rock = o.kind === "rock";
    if (g.air && g.y > (rock ? 0.5 : 0.25)) say(g, rock ? "Jumped the rocks!" : "Jumped the planks!", rock ? 10 : 5, "trick");
    else {
      o.hit = true;
      if (rock) {
        Object.assign(g, { mode: "crash", air: false, gliding: false, grab: false, flip: null, y: 0, wash: 2.6, washTime: 2.6 });
        say(g, "Hit the rocks!", 0, "bad", "Jump when you see the green message");
        return;
      }
      const lost = Math.min(5, g.coins);
      g.coins -= lost; g.turn = 1; g.turnDir = 1;
      say(g, "Bumped the planks!", 0, "bad", lost ? `You dropped ${lost} coins` : "Jump over the next ones");
    }
  }
  g.things = g.things.filter(o => o.x > -14);
}

function stepRide(g, input, fresh, dt) {
  g.rideTime += dt;
  stepThings(g, dt);
  if (g.mode !== "ride") return;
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
    say(g, "Wipeout", 0, "bad", "Finish your flip before you land");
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
  if (coins) g.did.trick++;
  if (coins) g.tricksDone += n + (g.grabTime > 0.3) + (g.glideTime > 0.4);
  else { names.push("Clean jump"); coins = 3; }
  const goal = levelInfo(g.level).tricks, praise = coins >= 40 ? "Unbelievable! " : coins >= 20 ? "Amazing! " : "";
  say(g, praise + names.join(" + "), coins * (g.size + 1), "trick", coins <= 3 ? "Flip, grab or glide to make it a trick" : !goal ? "" : g.tricksDone >= goal ? "Trick goal complete!" : `Trick ${g.tricksDone} of ${goal}`);
}

function finishRide(g) {
  g.rides++;
  g.wavesDone++;
  g.did.wave++;
  const goal = levelInfo(g.level);
  say(g, "You rode it to the end!", SIZES[g.size].coins, "wave", g.wavesDone >= goal.waves ? "Wave goal complete!" : `Wave ${g.wavesDone} of ${goal.waves}`);
  g.levelUp = g.wavesDone >= goal.waves && g.tricksDone >= goal.tricks;
  if (g.levelUp) {
    g.level++;
    g.wavesDone = g.tricksDone = 0;
    const before = g.coins;
    say(g, `Level ${g.level - 1} complete!`, 20 * (g.level - 1), "level");
    startPaddle(g, 0);
    openMenu(g, `Level ${g.level - 1} complete${g.name ? `, ${g.name}` : ""}!`, `You won ${g.coins - before} coins.` + (g.level === 2 ? " Now you can stand up, jump and do tricks." : " Ready for bigger waves?"));
  } else startPaddle(g, 44);
}

// ---------- Menu: dress your surfer, pick a board, see your goals ----------
const canBuy = (g, c) => GEAR[c].some((x, i) => !ownedOf(g, c).includes(i) && x.price <= g.coins);
function openMenu(g, title = "", text = "") {
  g.mode = "menu";
  pickTab(g, g.tab);
  g.result = title ? { title, text } : null;
}
function pickTab(g, c) {
  g.result = null;
  g.tab = c;
  g.pick = wornOf(g, c);
}
function pickItem(g, i) {
  g.result = null;
  g.pick = i;
  if (!ownedOf(g, g.tab).includes(i)) return; // just trying it on
  if (g.tab === "board") g.board = i; else g.wear[g.tab] = i;
}
function buyPicked(g) {
  const { price } = GEAR[g.tab][g.pick];
  if (ownedOf(g, g.tab).includes(g.pick) || price > g.coins) return false;
  if (g.tab !== "avatar") g.coins -= price;
  if (g.tab === "board") g.owned = [...g.owned, g.pick]; else g.got[g.tab] = [...g.got[g.tab], g.pick];
  pickItem(g, g.pick);
  return true;
}
function play(g) {
  g.mode = "paddle";
  g.result = null;
}
// Arrow keys: left and right choose, down goes to the next kind of gear, up buys or plays.
function stepMenu(g, fresh) {
  const move = (fresh.right ? 1 : 0) - (fresh.left ? 1 : 0), order = itemOrder(g.tab), n = order.length;
  if (move) pickItem(g, order[(order.indexOf(g.pick) + move + n) % n]);
  if (fresh.down) pickTab(g, TABS[(TABS.indexOf(g.tab) + 1) % TABS.length]);
  if (fresh.up && !buyPicked(g)) play(g);
}
