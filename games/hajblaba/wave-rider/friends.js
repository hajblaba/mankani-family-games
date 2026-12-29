// Playing together. One player starts a server and the others join it with a short code.
// Players connect straight to the one who started it; PeerJS only introduces them. There is no chat, on purpose.
import * as THREE from "./vendor/three.module.min.js";
import { createSurfer } from "./surfer.js?v=10";
import { surface, waveAt } from "./ocean.js?v=10";
const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
const MAX = 6, LETTERS = "BCDFGHJKMNPQRTVWXYZ", ROOM = "mankani-wave-rider-", GONE = 9000;
const LANES = { menu: [-1.35, 1.75, -2.1, 2.3, -1.75], water: [-3, 3, -6, 6, -9], ride: [2.8, -2.4, 5.2, 7.6, 10] };
const newCode = () => [...crypto.getRandomValues(new Uint32Array(5))].map(n => LETTERS[n % LETTERS.length]).join("");
const tidyCode = text => String(text).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);

export function createFriends({ scene, camera, share }) {
  const players = new Map(); // id -> { p: latest news, at: when, s: surfer, show: smoothed values, tag }
  let peer = null, role = "", code = "", host = null, guests = new Map(), nextId = 1, me = 0, timer = 0, status = "", attempt = 0, heard = 0;

  // ---------- Connecting ----------
  function library() {
    return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/peerjs.min.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
  }
  function say(text) { status = text; draw(); }
  function stop(text = "") {
    attempt++; clearInterval(timer);
    const old = peer; peer = null; role = ""; code = ""; host = null; guests = new Map();
    if (old) old.destroy();
    for (const id of [...players.keys()]) drop(id);
    say(text);
  }
  async function open(id, ready) {
    const mine = ++attempt;
    try { await library(); } catch { return stop("Couldn't connect. Check your internet and try again."); }
    if (mine !== attempt) return;
    const p = peer = id ? new Peer(id) : new Peer();
    p.on("open", () => { if (p === peer) ready(p); });
    p.on("disconnected", () => { if (p === peer && role) setTimeout(() => { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
    p.on("error", e => {
      if (p !== peer) return;
      if (e.type === "unavailable-id" && !role) return start();
      if (e.type === "peer-unavailable") return stop("There's no server with that code. Check the letters.");
      if (!role) stop("Couldn't connect. Check your internet and try again.");
    });
    setTimeout(() => { if (mine === attempt && p === peer && !role) stop("Couldn't connect. Check the code, or try another Wi-Fi."); }, 15000);
  }
  function start() {
    if (peer) stop();
    const c = newCode(); say("Starting your server…");
    open(ROOM + c.toLowerCase(), p => {
      if (role) return;
      role = "host"; code = c; me = 0; say("");
      p.on("connection", link => link.on("open", () => {
        if (guests.size >= MAX - 1) { link.send({ t: "full" }); setTimeout(() => link.close(), 500); return; }
        const id = nextId++; guests.set(id, link);
        link.on("data", m => { if (m && m.t === "me" && guests.has(id)) news(id, m.p); });
        const bye = () => { guests.delete(id); drop(id); };
        link.on("close", bye); link.on("error", bye);
      }));
      timer = setInterval(() => {
        const list = [[0, share()]]; for (const [id, f] of players) list.push([id, f.p]);
        for (const [id, link] of guests) if (link.open) link.send({ t: "all", you: id, list });
        quiet();
      }, 100);
    });
  }
  function join(text) {
    const c = tidyCode(text);
    if (c.length < 5) return say("Type the 5 letters of your friend's code.");
    if (peer) stop();
    say("Joining…");
    open("", p => {
      const link = host = p.connect(ROOM + c.toLowerCase(), { reliable: true });
      link.on("open", () => { role = "guest"; code = c; heard = Date.now(); say(""); timer = setInterval(() => { if (link.open) link.send({ t: "me", p: share() }); if (Date.now() - heard > 25000) return stop("Lost the server. Ask your friend for a new code."); quiet(); }, 100); });
      link.on("data", m => {
        if (link !== host || !m) return;
        if (m.t === "full") return stop("That server is full.");
        if (m.t !== "all" || !Array.isArray(m.list)) return;
        heard = Date.now(); me = m.you;
        const here = new Set();
        for (const row of m.list.slice(0, MAX)) if (Array.isArray(row) && Number.isInteger(row[0]) && row[0] !== me) { here.add(row[0]); news(row[0], row[1]); }
        for (const id of [...players.keys()]) if (!here.has(id)) drop(id);
      });
      link.on("close", () => { if (link === host) stop("The server has closed."); });
    });
  }
  addEventListener("pagehide", () => { if (peer) peer.destroy(); });

  // ---------- Who is here ----------
  function news(id, raw) {
    const p = cleanPlayer(raw), old = players.get(id);
    if (!p) return;
    if (!old) {
      if (players.size >= MAX - 1) return;
      const s = createSurfer(), tag = document.createElement("div"); tag.className = "tag"; $("tags").append(tag); scene.add(s.group); s.group.visible = false;
      players.set(id, { p, at: Date.now(), s, tag, show: null }); toast(`${p.name} joined`); return;
    }
    if (p.level > old.p.level) toast(`${p.name} reached level ${p.level}!`);
    else if (p.wave > old.p.wave) toast(`${p.name} rode a wave!`);
    else if (p.trick > old.p.trick) toast(`${p.name} landed a trick!`);
    old.p = p; old.at = Date.now();
  }
  function drop(id) {
    const f = players.get(id); if (!f) return;
    players.delete(id); scene.remove(f.s.group); f.tag.remove();
    f.s.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } } });
    toast(`${f.p.name} left`);
  }
  // Someone whose iPad went to sleep disappears, and comes back if they do.
  function quiet() { if (role === "host") for (const [id, f] of players) if (Date.now() - f.at > GONE) drop(id); }
  function toast(text) {
    const d = document.createElement("div"); d.textContent = text; $("feed").append(d);
    while ($("feed").children.length > 3) $("feed").firstChild.remove();
    setTimeout(() => d.remove(), 4000);
  }

  // ---------- Drawing the others ----------
  function update(game, dt, t, ride, seaRide) {
    let n = 0; const inMenu = game.mode === "menu", riding = game.mode === "ride" || game.mode === "crash", k = 1 - Math.exp(-dt * 9);
    for (const f of players.values()) {
      const { p, s } = f, lane = n++, g = s.group, theirRide = p.mode === "ride" || p.mode === "crash";
      f.show ||= { d: p.d, y: p.y, phase: p.phase, angle: p.angle, q: new THREE.Quaternion(...p.q) };
      const w = f.show; w.d += (p.d - w.d) * k; w.y += (p.y - w.y) * k; w.phase = p.phase; w.angle = p.angle < w.angle - 3 || p.angle > w.angle + 3 ? p.angle : w.angle + (p.angle - w.angle) * k; w.q.slerp(new THREE.Quaternion(...p.q).normalize(), k);
      s.setBoard(p.board, p.initials); s.setWear(p);
      let seen = false;
      if (inMenu) {
        if (p.mode === "menu") { seen = true; g.position.set(LANES.menu[lane], 0.62, -0.75); g.quaternion.identity(); s.spin.position.set(0, 0, 0); s.spin.rotation.set(0, 0, 0); }
        s.board().visible = false; s.update(GEAR.pose[p.pose].name, dt, t + lane);
      } else if (p.mode !== "menu" && riding === theirRide) {
        const x = (riding ? LANES.ride : LANES.water)[lane];
        let z = game.d - w.d;
        if (riding) { const wave = waveAt(0, x); z = (wave.z + wave.front * (0.9 + 0.35 * Math.cos(w.phase))) * seaRide; }
        seen = Math.abs(z) < 70;
        const sea = surface(x, z); g.position.set(x, sea.y - 0.01 + w.y * 0.7 - (p.act === "duck" ? 0.7 : 0), sea.z); g.quaternion.copy(w.q);
        s.spin.rotation.set(0, 0, w.angle); s.spin.position.set(0.6 * Math.sin(w.angle), 0.6 - 0.6 * Math.cos(w.angle), 0);
        s.board().visible = true; s.board().position.set(0, 0.05, 0); s.board().rotation.set(0, 0, 0); s.update(p.act, dt, t + lane);
      }
      g.visible = seen;
      // The name floats above their head.
      const tip = g.position.clone().add(V(0, inMenu ? 2.05 : riding ? 2.1 : 1.35, 0)).project(camera), on = seen && tip.z < 1 && Math.abs(tip.x) < 1.05 && Math.abs(tip.y) < 1.05;
      f.tag.hidden = !on;
      if (on) f.tag.style.transform = `translate(-50%,-100%) translate(${((tip.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tip.y) / 2 * innerHeight).toFixed(1)}px)`;
      if (f.tag.textContent !== p.name) f.tag.textContent = p.name;
    }
    draw();
  }

  // ---------- The friends page and the scoreboard ----------
  let drawn = "";
  function draw() {
    const all = role ? [{ ...share(), you: true }, ...[...players.values()].map(f => f.p)].sort((a, b) => b.level - a.level || b.coins - a.coins) : [];
    const key = JSON.stringify([role, code, status, !!peer, all.map(p => [p.name, p.level, p.coins, p.mode])]);
    if (key === drawn) return; drawn = key;
    $("friendsOut").hidden = !!role; $("friendsIn").hidden = !role; $("friendsStatus").textContent = status;
    for (const id of ["startServer", "joinServer"]) $(id).disabled = !!peer && !role;
    $("codeShown").textContent = code; $("serverNote").textContent = role === "host" ? "Keep this page open. The server closes when you leave." : "You joined your friend's server.";
    $("openFriends").textContent = role ? `Server ${code}: ${all.length} surfing` : "Play with friends";
    const row = p => { const li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("span"); b.textContent = p.name + (p.you ? " (you)" : ""); s.textContent = `Level ${p.level}, ${p.coins.toLocaleString()} coins`; li.append(b, s); return li; };
    $("friendList").replaceChildren(...all.map(row)); $("scores").replaceChildren(...all.map(row)); $("scores").hidden = all.length < 2;
  }
  const link = () => `${location.origin}${location.pathname}?join=${code}`;
  $("startServer").onclick = start;
  $("joinForm").onsubmit = e => { e.preventDefault(); join($("codeBox").value); };
  $("codeBox").oninput = () => { $("codeBox").value = tidyCode($("codeBox").value); };
  $("leaveServer").onclick = () => stop("You left the server.");
  $("invite").onclick = async () => {
    try { if (navigator.share && navigator.maxTouchPoints > 0) await navigator.share({ title: "Surf with me in Wave Rider", url: link() }); else { await navigator.clipboard.writeText(link()); $("invite").textContent = "Link copied"; setTimeout(() => $("invite").textContent = "Invite friends", 2000); } } catch {}
  };
  $("closeFriends").onclick = () => $("friends").close();
  $("openFriends").onclick = () => { $("openFriends").blur(); $("friends").showModal(); };
  const invited = tidyCode(new URLSearchParams(location.search).get("join") || "");
  if (invited) { $("codeBox").value = invited; status = "Tap Join to surf with your friend."; }
  draw();
  return { update, invited, start, join, stop, players, get code() { return code; }, get role() { return role; }, get status() { return status; } };
}
