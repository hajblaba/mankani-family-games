// Wave Rider: game rules only (no drawing), so they can be tested on their own.
const LINEUP = 900, BREAK_X = 820, GRAVITY = 900;
const SIZES = [
  { name: "Small", h: 38, amp: 32, coins: 5, time: 14 },
  { name: "Big", h: 72, amp: 52, coins: 25, time: 19 },
  { name: "Monster", h: 112, amp: 74, coins: 60, time: 24 },
];

function newGame(random = Math.random) {
  const g = { random, mode: "paddle", coins: 0, rides: 0, time: 0, events: [], wave: null };
  startPaddle(g, 150);
  g.waves = [makeWave(g, 620), makeWave(g, 1150)];
  return g;
}
function makeWave(g, x) {
  const r = g.random(), bonus = Math.min(g.rides * 0.04, 0.2);
  return { x, size: r < 0.45 - bonus ? 0 : r < 0.83 - bonus ? 1 : 2, hit: false };
}
function startPaddle(g, x) {
  Object.assign(g, { mode: "paddle", px: x, ducking: false, breath: 1, tired: false, knock: 0, spawn: 2.5 });
  g.waves = [makeWave(g, x + 480), makeWave(g, x + 1000)];
}
function say(g, text, coins = 0) {
  g.coins += coins;
  g.events.push({ text, coins });
}
const isBroken = w => w.x < BREAK_X;
function paddleHeight(g, x) {
  let y = 0;
  for (const w of g.waves) y += SIZES[w.size].h * (isBroken(w) ? 0.7 : 1) * Math.exp(-(((x - w.x) / 75) ** 2));
  return y;
}
// The wave the surfer could catch right now, if there is one.
function catchable(g) {
  if (g.mode !== "paddle" || g.px < LINEUP || g.ducking) return null;
  return g.waves.find(w => !isBroken(w) && Math.abs(w.x - g.px) < 80) || null;
}

function rideHeight(g, s) {
  const a = SIZES[g.wave].amp;
  return a * Math.sin(s * 0.009) + a * 0.35 * Math.sin(s * 0.0048 + 1);
}
const rideSlope = (g, s) => (rideHeight(g, s + 2) - rideHeight(g, s - 2)) / 4;

function startRide(g, wave) {
  Object.assign(g, { mode: "ride", wave: wave.size, s: 0, v: 320, vy: 0, air: false, rot: 0, airTime: 0,
    glideTime: 0, glide: 1, gliding: false, rideTime: 0, crash: 0 });
  g.y = rideHeight(g, 0);
  g.angle = Math.atan(rideSlope(g, 0));
  say(g, `${SIZES[wave.size].name} wave!`, SIZES[wave.size].coins);
}

// input: left, right, down, jump (held) and jumpPressed (true for one step)
function step(g, input, dt) {
  g.time += dt;
  if (g.mode === "paddle") stepPaddle(g, input, dt);
  else if (g.mode === "ride") stepRide(g, input, dt);
  else if ((g.crash -= dt) <= 0) startPaddle(g, 420);
}

function stepPaddle(g, input, dt) {
  g.breath = Math.max(0, Math.min(1, g.breath + (g.ducking ? -dt / 1.4 : dt)));
  if (g.breath === 0) g.tired = true;
  if (g.breath > 0.4) g.tired = false;
  g.ducking = !!input.down && !g.tired && g.knock <= 0;
  if (g.knock > 0) {
    g.knock -= dt;
    g.px -= 210 * dt;
  } else {
    g.px += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * (g.ducking ? 55 : 135) * dt;
  }
  g.px = Math.max(130, Math.min(1250, g.px));

  for (const w of g.waves) {
    w.x -= 150 * dt;
    if (isBroken(w) && !w.hit && Math.abs(w.x - g.px) < 40 && !g.ducking) {
      w.hit = true;
      g.knock = 0.35 + w.size * 0.2;
      say(g, "Splash! Duck under the white water");
    }
  }
  g.waves = g.waves.filter(w => w.x > 60);
  if ((g.spawn -= dt) <= 0) {
    g.waves.push(makeWave(g, g.px + 900));
    g.spawn = 3.2 + g.random() * 1.4;
  }
  if (input.jumpPressed) {
    const w = catchable(g);
    if (w) startRide(g, w);
  }
}

function stepRide(g, input, dt) {
  const size = SIZES[g.wave];
  g.rideTime += dt;
  if (!g.air) {
    const slope = rideSlope(g, g.s);
    g.v += (-slope * 380 + (330 + g.wave * 35 - g.v) * 1.2) * dt;
    g.s += g.v * dt;
    g.y = rideHeight(g, g.s);
    g.angle = Math.atan(rideSlope(g, g.s));
    g.glide = Math.min(1, g.glide + dt * 0.9);
    if (input.jumpPressed) {
      Object.assign(g, { air: true, vy: Math.max(0, g.v * slope) * 0.8 + 440 + g.wave * 50, rot: 0, airTime: 0, glideTime: 0 });
    } else if (g.rideTime >= size.time) {
      g.rides++;
      say(g, "Wave finished!", size.coins);
      startPaddle(g, 620);
    }
    return;
  }
  g.airTime += dt;
  g.vy -= GRAVITY * dt;
  g.gliding = !!input.jump && g.vy < 0 && g.glide > 0;
  if (g.gliding) {
    g.vy = Math.max(g.vy, -80);
    g.glide = Math.max(0, g.glide - dt / 1.5);
    g.glideTime += dt;
  }
  g.s += g.v * dt;
  g.y += g.vy * dt;
  const slopeAngle = Math.atan(rideSlope(g, g.s));
  const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  // With no turn key held, the board gently levels itself.
  const off = wrap(slopeAngle - g.angle);
  const d = turn ? turn * 7.5 * dt : Math.max(-3 * dt, Math.min(3 * dt, off));
  g.angle += d;
  g.rot += d;
  if (g.y <= rideHeight(g, g.s)) land(g, slopeAngle);
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function land(g, slopeAngle) {
  g.air = g.gliding = false;
  g.y = rideHeight(g, g.s);
  if (Math.abs(wrap(g.angle - slopeAngle)) > 0.9) {
    g.mode = "crash";
    g.crash = 1.6;
    say(g, "Wipeout!");
    return;
  }
  const flips = Math.floor((Math.abs(g.rot) + 0.95) / (2 * Math.PI));
  const names = [];
  let coins = 0;
  if (flips) {
    names.push((flips > 1 ? `${flips}x ` : "") + (g.rot > 0 ? "Backflip" : "Frontflip"));
    coins += 10 * flips * flips;
  }
  if (g.glideTime > 0.5) { names.push("Glide"); coins += Math.round(g.glideTime * 5); }
  if (g.airTime > 1.6) { names.push("Big air"); coins += 5; }
  if (coins) say(g, names.join(" + "), coins * (g.wave + 1));
}
