// The menu: dress your surfer, choose a board, see your skills and goals. Inspired by the Ski game's menu.
import * as THREE from "./vendor/three.module.min.js";
import { boardImage, PERSONAL, paintedInitials } from "./boards.js?v=10";
import { createSurfer, buildHat, buildShades } from "./surfer.js?v=10";
const $ = id => document.getElementById(id);
const NAMES = { body: "Surfer", board: "Boards", suit: "Wetsuit", hat: "Hats", shades: "Shades", hair: "Hair", pose: "Pose", avatar: "Avatar" };
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

// ---------- Little pictures of every item, drawn a few at a time so the game starts quickly ----------
const pictures = {}, waiting = [];
let studio = null, person = 0; // person: the surfer shown in the pictures
for (const c of TABS) { pictures[c] = []; for (const i of itemOrder(c)) waiting.push([c, i]); }
function takePicture([c, i]) {
  if (c === "board") return boardImage(i).toDataURL();
  if (!studio) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.05, 20), model = createSurfer(), light = new THREE.DirectionalLight("#fff2dd", 2.6);
    renderer.setSize(180, 180, false); renderer.toneMapping = THREE.ACESFilmicToneMapping; light.position.set(2, 3, 4); model.board().visible = false;
    scene.add(new THREE.HemisphereLight("#e8f1f8", "#5d7a84", 2.4), light, model.group); studio = { renderer, scene, camera, model };
  }
  const { renderer, scene, camera, model } = studio, wear = { body: person, suit: 0, hat: 0, shades: 0, hair: 0, avatar: 0 };
  const alone = (c === "hat" && i ? buildHat(i) : c === "shades" && i ? buildShades(i) : null), at = (x, y, z, look) => { camera.position.set(x, y, z); camera.lookAt(0, look, c === "suit" || c === "pose" || c === "avatar" ? 0 : 0.05); };
  if (c in wear) wear[c] = i;
  model.group.visible = !alone; model.setWear(wear);
  for (let n = 0; n < 30; n++) model.update(c === "pose" ? GEAR.pose[i].name : "Relaxed", 0.1, 0.3);
  if (c === "body") at(0.5, 1.74, 1.75, 1.6); else if (c === "avatar") at(0.75, 1.6, 2.7, 1.42); else if (c === "suit") at(0.7, 1.15, 3.1, 1.02); else if (c === "pose") at(0, 1.1, 5, 1.0); else if (c === "hat" && alone) at(0.35, 1.93, 1.15, 1.77); else if (c === "shades" && alone) at(0.16, 1.74, 0.62, 1.69); else at(0.28, 1.72, 0.98, 1.69);
  if (alone) scene.add(alone);
  renderer.render(scene, camera);
  if (alone) scene.remove(alone);
  return renderer.domElement.toDataURL();
}
function morePictures() {
  const next = waiting.shift();
  if (!next) { if (studio) { studio.renderer.dispose(); studio.renderer.forceContextLoss(); studio = null; } return; }
  pictures[next[0]][next[1]] = takePicture(next);
  for (const img of document.querySelectorAll(`img[data-pic="${next.join()}"]`)) img.src = pictures[next[0]][next[1]];
}
function picture(c, i) {
  const img = make("img"); img.alt = ""; img.dataset.pic = `${c},${i}`; img.draggable = false;
  if (pictures[c][i]) img.src = pictures[c][i];
  return img;
}

// ---------- Drawing the menu ----------
let drawn = "", painted = paintedInitials();
export function drawMenu(game, actions) {
  const open = game.mode === "menu";
  if ($("menu").hidden === open) { $("menu").hidden = !open; $("hud").hidden = open; }
  if (!open) { drawn = ""; return; }
  if (person !== game.wear.body) { // new surfer: draw the clothes pictures again, the ones on the tabs first
    person = game.wear.body;
    const again = TABS.filter(c => c !== "board" && c !== "body"), worn = again.map(c => [c, wornOf(game, c)]), rest = again.flatMap(c => itemOrder(c).filter(i => i !== wornOf(game, c)).map(i => [c, i])), same = ([c, i]) => again.includes(c);
    const others = waiting.filter(w => !same(w)); waiting.length = 0; waiting.push(...worn, ...others, ...rest);
  }
  morePictures();
  if (painted !== paintedInitials()) {
    painted = paintedInitials();
    for (const i of PERSONAL) { pictures.board[i] = boardImage(i).toDataURL(); for (const img of document.querySelectorAll(`img[data-pic="board,${i}"]`)) img.src = pictures.board[i]; }
  }
  const key = JSON.stringify([game.tab, game.pick, game.coins, game.owned, game.got, game.wear, game.board, game.level, game.result, game.name, game.initials]);
  if (key === drawn) return;
  const slide = drawn === "" || JSON.parse(drawn)[0] !== game.tab; drawn = key;
  $("wallet").textContent = game.coins.toLocaleString();
  $("myName").textContent = game.name || "Add your name"; $("badge").textContent = game.name ? game.initials : "+";
  $("result").hidden = !game.result;
  if (game.result) { $("resultTitle").textContent = game.result.title; $("resultText").textContent = game.result.text; }
  $("tabs").replaceChildren(...TABS.map(c => {
    const b = make("button", "tab " + c + (c === game.tab ? " on" : "")); b.append(make("b", "", NAMES[c]), picture(c, wornOf(game, c)));
    if (canBuy(game, c)) { const dot = make("span", "new", "+"); dot.title = "Something new you can buy"; b.append(dot); }
    b.setAttribute("aria-pressed", c === game.tab);
    b.onclick = () => { b.blur(); pickTab(game, c); actions.click(); };
    return b;
  }));
  // Skills, including the board you're trying.
  const now = BOARDS[shownOf(game, "board")].stats, style = TABS.reduce((n, c) => n + (GEAR[c][shownOf(game, c)].style || 0), 0);
  [["Speed", now[0] * 20, now[0] * 20], ["Jump", now[1] * 20, now[1] * 20], ["Control", now[2] * 20, now[2] * 20], ["Style", Math.min(100, 4 + style * 3.4), `+${style}% coins`]].forEach(([name, v, label], i) => {
    let row = $("stats").children[i];
    if (!row) { row = make("div", "stat"); row.append(make("span", "", name), make("span"), make("div", "bar")); row.lastChild.append(make("i")); $("stats").append(row); }
    row.children[1].textContent = label; row.lastChild.firstChild.style.width = `${v}%`;
  });
  const goal = levelInfo(game.level);
  $("menuLevel").textContent = `Level ${game.level}: ${goal.name}`;
  $("menuGoals").replaceChildren(...[[`Ride ${goal.waves} waves to the end`, game.wavesDone, goal.waves], [`Land ${goal.tricks} tricks`, game.tricksDone, goal.tricks]].filter(x => x[2]).map(([t, done, need]) => make("li", done >= need ? "done" : "", done ? `${t} (${Math.min(done, need)} done)` : t)));
  $("menuPrize").textContent = `Prize: ${20 * game.level} coins`;
  $("items").replaceChildren(...itemOrder(game.tab).map(i => {
    const x = GEAR[game.tab][i], have = ownedOf(game, game.tab).includes(i), b = make("button", "item" + (i === game.pick ? " on" : "") + (have ? "" : " locked"));
    b.append(picture(game.tab, i), make("b", "", x.name), make("small", "", have ? (wornOf(game, game.tab) === i ? "Using" : "Yours") : `${game.tab === "avatar" ? "Have " : ""}${x.price.toLocaleString()} coins`));
    b.onclick = () => { b.blur(); pickItem(game, i); actions.click(); };
    return b;
  }));
  const strip = $("items"), chosen = strip.querySelector(".on"), left = chosen.offsetLeft - strip.offsetLeft - (strip.clientWidth - chosen.offsetWidth) / 2;
  strip.scrollTo({ left, behavior: slide ? "instant" : "smooth" });
  const x = GEAR[game.tab][game.pick], have = ownedOf(game, game.tab).includes(game.pick), short = x.price - game.coins;
  $("buy").hidden = have; $("buy").classList.toggle("poor", short > 0);
  $("buy").textContent = short > 0 ? `Need ${short.toLocaleString()} more coins` : game.tab === "avatar" ? `Unlock ${x.name}` : `Buy for ${x.price.toLocaleString()}`;
  $("upHint").textContent = have || short > 0 ? "Play" : game.tab === "avatar" ? "Unlock" : "Buy";
}
