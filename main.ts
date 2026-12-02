// Verdant Acres — a 2D gardening game (make.fun bounty entry)
// `node main.ts` writes the complete playable game to out/index.html.
// Zero dependencies, Node 22+. All art is drawn in code on canvas.
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const GAME_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Verdant Acres — 2D Gardening Game</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #1d2b1a; color: #f3f7ec; font-family: "Trebuchet MS", Verdana, sans-serif;
    display: flex; flex-direction: column; align-items: center; min-height: 100vh; padding: 12px; }
  h1 { font-size: 28px; letter-spacing: 1px; color: #b8e986; text-shadow: 0 2px 0 #2c4a22; margin-bottom: 4px; }
  h1 span { color: #ffd75e; }
  .sub { font-size: 13px; color: #cfe3b8; margin-bottom: 8px; }
  #hud { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-bottom: 8px; width: 960px; max-width: 100%; }
  .pill { background: #2c4a22; border: 2px solid #557a3d; border-radius: 999px; padding: 5px 14px;
    font-size: 14px; font-weight: bold; white-space: nowrap; }
  .pill b { color: #ffd75e; }
  #wrap { position: relative; }
  canvas { display: block; background: #79b5d6; border: 4px solid #557a3d; border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,.45); max-width: 100%; height: auto; cursor: pointer; }
  #shop { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-top: 10px; width: 960px; max-width: 100%; }
  .seedBtn { background: #3c5f2a; border: 2px solid #7ba24f; color: #f3f7ec; border-radius: 10px;
    padding: 8px 10px; font-size: 13px; cursor: pointer; min-width: 150px; text-align: left; line-height: 1.35; }
  .seedBtn:hover { background: #4a7434; }
  .seedBtn.sel { border-color: #ffd75e; background: #567d33; box-shadow: 0 0 0 2px #ffd75e55; }
  .seedBtn:disabled { opacity: .45; cursor: not-allowed; }
  .seedBtn .nm { font-weight: bold; font-size: 14px; }
  .seedBtn .pr { color: #ffd75e; font-weight: bold; }
  #actions { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-top: 10px; }
  .actBtn { background: #e8a13a; border: 2px solid #b97e1e; color: #3a2503; border-radius: 10px;
    padding: 8px 16px; font-size: 14px; font-weight: bold; cursor: pointer; }
  .actBtn:hover { background: #f5b654; }
  .actBtn.alt { background: #4a7434; border-color: #7ba24f; color: #f3f7ec; }
  .actBtn.alt:hover { background: #5b8a42; }
  #msg { margin-top: 8px; font-size: 14px; color: #ffe9a8; min-height: 20px; text-align: center; }
  #help { margin-top: 6px; font-size: 12px; color: #a9c48d; text-align: center; max-width: 960px; line-height: 1.5; }
  kbd { background: #33482a; border: 1px solid #7ba24f; border-radius: 4px; padding: 0 5px; font-family: inherit; }
</style>
</head>
<body>
<h1>🌱 Verdant <span>Acres</span> 🌻</h1>
<div class="sub">Plant, water, harvest — earn <b>500 coins</b> before the end of Day 14!</div>
<div id="hud">
  <div class="pill">📅 Day <b id="hudDay">1</b>/14</div>
  <div class="pill">🍂 <b id="hudSeason">Spring</b></div>
  <div class="pill">🪙 Coins <b id="hudCoins">40</b></div>
  <div class="pill">💧 Water <b id="hudWater">30</b>/30</div>
  <div class="pill">🎯 Earned <b id="hudEarned">0</b>/500</div>
  <div class="pill">🌱 Seeds <b id="hudSeeds">5</b></div>
  <div class="pill">⏰ <b id="hudClock">Morning</b></div>
</div>
<div id="wrap"><canvas id="game" width="960" height="620"></canvas></div>
<div id="shop"></div>
<div id="actions">
  <button class="actBtn" id="btnStart">▶ Start / Resume</button>
  <button class="actBtn alt" id="btnNextDay">🌙 Next Day</button>
  <button class="actBtn alt" id="btnWell">💧 Refill Water (free)</button>
  <button class="actBtn alt" id="btnFert">🌿 Fertilizer — 30🪙</button>
  <button class="actBtn alt" id="btnSprink">🚿 Sprinkler — 50🪙</button>
  <button class="actBtn alt" id="btnPause">⏸ Pause</button>
  <button class="actBtn alt" id="btnMute">🔊 Sound: On</button>
  <button class="actBtn alt" id="btnRestart">↺ Restart</button>
</div>
<div id="msg">Welcome to Verdant Acres! Pick a seed, click a plot to plant it.</div>
<div id="help">
  <b>How to play:</b> Click a soil plot to plant the selected seed · click a planted plot to water it ·
  click a glowing crop to harvest it · click weeds to pull them and aphids to squash them ·
  buy more seeds in the shop · <kbd>1</kbd>–<kbd>5</kbd> select seed · <kbd>Space</kbd> pause ·
  <kbd>N</kbd> next day · <kbd>M</kbd> mute · <kbd>R</kbd> restart.<br>
  Seasons change growth speed: Summer is fastest, Winter is slowest. Weeds choke crops and aphids eat them — clear them fast!
</div>
<script>
"use strict";
var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");
var W = 960, H = 620;

// ---------- crop catalogue ----------
var CROPS = {
  lettuce:   { name: "Lettuce",   emoji: "🥬", color: "#7ed957", dark: "#3f9e3a", days: 2, water: 1, cost: 3,  sell: 8,  key: "1" },
  carrot:    { name: "Carrot",    emoji: "🥕", color: "#ff8c42", dark: "#c85a17", days: 3, water: 2, cost: 5,  sell: 14, key: "2" },
  tomato:    { name: "Tomato",    emoji: "🍅", color: "#ff5964", dark: "#c02734", days: 4, water: 2, cost: 8,  sell: 22, key: "3" },
  pumpkin:   { name: "Pumpkin",   emoji: "🎃", color: "#ffa62b", dark: "#d97b06", days: 5, water: 3, cost: 12, sell: 35, key: "4" },
  sunflower: { name: "Sunflower", emoji: "🌻", color: "#ffd93d", dark: "#d9a400", days: 3, water: 1, cost: 6,  sell: 18, key: "5" }
};
var CROP_ORDER = ["lettuce", "carrot", "tomato", "pumpkin", "sunflower"];
var SEASONS = [
  { name: "Spring", mult: 1.0,  sky: ["#8ec9ee", "#cfeef7"], ground: "#7fae4e" },
  { name: "Summer", mult: 1.25, sky: ["#5fb2ec", "#bfe8ff"], ground: "#86b844" },
  { name: "Autumn", mult: 0.9,  sky: ["#e8a35c", "#f7d9a8"], ground: "#a8873c" },
  { name: "Winter", mult: 0.5,  sky: ["#a9bfd4", "#dde8f2"], ground: "#9db08a" }
];
var DAY_LENGTH = 45; // seconds per in-game day
var GOAL = 500, MAX_DAY = 14;
var COLS = 8, ROWS = 5;
var PLOT_W = 100, PLOT_H = 74, GAP = 8, OX = 44, OY = 96;

// ---------- state ----------
function freshPlots() {
  var arr = [];
  for (var i = 0; i < COLS * ROWS; i++) {
    arr.push({ crop: null, growth: 0, moisture: 0, weed: false, pest: false, health: 1, withered: false, flash: 0 });
  }
  return arr;
}
function freshState() {
  return {
    screen: "title", day: 1, timeOfDay: 0.25, coins: 40, earned: 0,
    water: 30, waterMax: 30,
    seeds: { lettuce: 3, carrot: 2, tomato: 0, pumpkin: 0, sunflower: 0 },
    selected: "lettuce", plots: freshPlots(),
    fertilizer: false, sprinkler: false, muted: false,
    weedTimer: 7, pestTimer: 11, msg: "", msgTimer: 0,
    butterflies: [], bees: [], clouds: [], particles: []
  };
}
var S = freshState();
for (var bi = 0; bi < 4; bi++) S.butterflies.push({ x: 100 + bi * 200, y: 60 + bi * 14, t: bi * 1.7, c: ["#ff9ff3", "#feca57", "#48dbfb", "#ff6b6b"][bi] });
for (var be = 0; be < 3; be++) S.bees.push({ x: 200 + be * 260, y: 130 + be * 22, t: be * 2.1 });
for (var cl = 0; cl < 3; cl++) S.clouds.push({ x: 120 + cl * 320, y: 34 + cl * 18, s: 0.8 + cl * 0.25 });

function season() { return SEASONS[Math.floor((S.day - 1) / 3) % 4]; }
function seasonName() { return season().name; }
function totalSeeds() {
  var n = 0;
  for (var k in S.seeds) n += S.seeds[k];
  return n;
}
function plantedCount() {
  var n = 0;
  for (var i = 0; i < S.plots.length; i++) if (S.plots[i].crop) n++;
  return n;
}
function clockLabel() {
  var t = S.timeOfDay;
  if (t < 0.2) return "Dawn";
  if (t < 0.5) return "Morning";
  if (t < 0.7) return "Afternoon";
  if (t < 0.85) return "Evening";
  return "Night";
}
function setMsg(m) {
  S.msg = m; S.msgTimer = 4;
  var el = document.getElementById("msg");
  if (el) el.textContent = m;
}


// ---------- audio (WebAudio bleeps, no assets) ----------
var AC = null;
function audio() {
  if (S.muted) return null;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    return AC;
  } catch (e) { return null; }
}
function beep(freq, dur, type, vol, slide) {
  var ac = audio();
  if (!ac) return;
  try {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  } catch (e) {}
}
function sfx(kind) {
  if (kind === "plant") beep(300, 0.12, "triangle", 0.14, 520);
  else if (kind === "water") { beep(600, 0.18, "sine", 0.1, 240); setTimeout(function(){ beep(500, 0.15, "sine", 0.08, 220); }, 90); }
  else if (kind === "coin") { beep(880, 0.1, "square", 0.07); setTimeout(function(){ beep(1320, 0.16, "square", 0.07); }, 90); }
  else if (kind === "error") beep(160, 0.2, "sawtooth", 0.08, 110);
  else if (kind === "weed") beep(220, 0.1, "triangle", 0.12, 330);
  else if (kind === "pest") beep(700, 0.08, "square", 0.09, 900);
  else if (kind === "win") { [523, 659, 784, 1046].forEach(function(f, i){ setTimeout(function(){ beep(f, 0.25, "triangle", 0.14); }, i * 140); }); }
  else if (kind === "lose") { [400, 350, 300, 200].forEach(function(f, i){ setTimeout(function(){ beep(f, 0.3, "sawtooth", 0.07); }, i * 160); }); }
  else if (kind === "day") { beep(523, 0.15, "sine", 0.1); setTimeout(function(){ beep(784, 0.2, "sine", 0.1); }, 130); }
}

// ---------- garden actions ----------
function plotAt(px, py) {
  for (var r = 0; r < ROWS; r++) {
    for (var c = 0; c < COLS; c++) {
      var x = OX + c * (PLOT_W + GAP), y = OY + r * (PLOT_H + GAP);
      if (px >= x && px <= x + PLOT_W && py >= y && py <= y + PLOT_H) return r * COLS + c;
    }
  }
  return -1;
}
function plotXY(i) {
  var r = Math.floor(i / COLS), c = i % COLS;
  return { x: OX + c * (PLOT_W + GAP), y: OY + r * (PLOT_H + GAP) };
}
function burst(x, y, color, n) {
  for (var i = 0; i < (n || 10); i++) {
    S.particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120,
      life: 0.7 + Math.random() * 0.4, t: 0, color: color, r: 2 + Math.random() * 3 });
  }
}
function clickPlot(i) {
  if (S.screen !== "playing") return;
  var p = S.plots[i];
  var cxy = plotXY(i), cx = cxy.x + PLOT_W / 2, cy = cxy.y + PLOT_H / 2;
  if (p.withered) { p.crop = null; p.withered = false; p.growth = 0; p.health = 1; burst(cx, cy, "#9c8a6a", 8); setMsg("Cleared a withered plant."); sfx("weed"); refreshHUD(); return; }
  if (p.weed) { p.weed = false; burst(cx, cy, "#7ed957", 10); setMsg("Weed pulled! The soil breathes again."); sfx("weed"); refreshHUD(); return; }
  if (p.pest) { p.pest = false; p.health = Math.min(1, p.health + 0.3); burst(cx, cy, "#ff6b6b", 10); setMsg("Aphid squashed! Crop saved."); sfx("pest"); refreshHUD(); return; }
  if (!p.crop) {
    var key = S.selected, def = CROPS[key];
    if (S.seeds[key] <= 0) { setMsg("No " + def.name + " seeds left — buy more in the shop!"); sfx("error"); return; }
    S.seeds[key]--;
    p.crop = key; p.growth = 0; p.moisture = 0.6; p.health = 1;
    burst(cx, cy, def.color, 8);
    setMsg("Planted " + def.name + "! Water it to help it grow.");
    sfx("plant"); refreshHUD(); return;
  }
  if (p.growth >= 1) {
    var def2 = CROPS[p.crop];
    S.coins += def2.sell; S.earned += def2.sell;
    burst(cx, cy, "#ffd75e", 14);
    setMsg("Harvested " + def2.name + " for +" + def2.sell + " coins!");
    sfx("coin");
    p.crop = null; p.growth = 0; p.moisture = 0; p.health = 1;
    if (S.earned >= GOAL) { winGame(); return; }
    refreshHUD(); return;
  }
  // growing crop: water it
  if (S.water <= 0) { setMsg("Water tank empty! Click 'Refill Water' (free)."); sfx("error"); return; }
  var need = CROPS[p.crop].water;
  if (p.moisture >= 0.95) { setMsg("This crop is already well watered."); return; }
  S.water -= 1; p.moisture = 1;
  burst(cx, cy + 10, "#4db2ff", 10);
  setMsg("Watered the " + CROPS[p.crop].name + ". (" + need + "💧 needed per day)");
  sfx("water"); refreshHUD();
}
function buySeed(key) {
  if (S.screen !== "playing" && S.screen !== "paused") return;
  var def = CROPS[key];
  if (S.coins < def.cost) { setMsg("Not enough coins for " + def.name + " seeds (" + def.cost + "🪙)."); sfx("error"); return; }
  S.coins -= def.cost; S.seeds[key]++;
  setMsg("Bought 1 " + def.name + " seed for " + def.cost + " coins.");
  sfx("coin"); refreshHUD();
}
function buyFertilizer() {
  if (S.fertilizer) { setMsg("Fertilizer already active!"); return; }
  if (S.coins < 30) { setMsg("Fertilizer costs 30 coins."); sfx("error"); return; }
  S.coins -= 30; S.fertilizer = true;
  setMsg("Fertilizer bought! All crops grow 50% faster.");
  sfx("coin"); refreshHUD();
}
function buySprinkler() {
  if (S.sprinkler) { setMsg("Sprinkler already installed!"); return; }
  if (S.coins < 50) { setMsg("Sprinkler costs 50 coins."); sfx("error"); return; }
  S.coins -= 50; S.sprinkler = true;
  setMsg("Sprinkler installed! Plots auto-water every morning.");
  sfx("coin"); refreshHUD();
}
function refillWater() {
  S.water = S.waterMax;
  setMsg("Water tank refilled to " + S.waterMax + ".");
  sfx("water"); refreshHUD();
}
function nextDay() {
  if (S.screen !== "playing") return;
  S.day++;
  S.timeOfDay = 0.25;
  S.water = S.waterMax;
  if (S.sprinkler) { for (var i = 0; i < S.plots.length; i++) if (S.plots[i].crop) S.plots[i].moisture = 1; }
  sfx("day");
  if (S.day > MAX_DAY) { endOfSeason(); return; }
  setMsg("Day " + S.day + " — " + seasonName() + ". " + (S.sprinkler ? "Sprinkler watered everything. " : "") + "A fresh morning!");
  refreshHUD();
}
function endOfSeason() {
  if (S.earned >= GOAL) winGame();
  else loseGame("The 14 days are up — you earned " + S.earned + " of " + GOAL + " coins.");
}
function checkBankrupt() {
  if (S.coins < 3 && totalSeeds() === 0 && plantedCount() === 0) {
    loseGame("Out of coins and seeds with nothing growing. The garden is broke!");
  }
}
function winGame() {
  S.screen = "win"; sfx("win");
  setMsg("🏆 You did it! Verdant Acres is thriving.");
  refreshHUD();
}
function loseGame(reason) {
  S.screen = "lose"; sfx("lose");
  S.loseReason = reason || "";
  setMsg("🥀 " + S.loseReason);
  refreshHUD();
}
function startGame() {
  if (S.screen === "title" || S.screen === "win" || S.screen === "lose") {
    if (S.screen === "win" || S.screen === "lose") S = freshState();
    S.screen = "playing";
    setMsg("Day 1 — Spring. Plant your first seeds!");
    sfx("day");
  } else if (S.screen === "paused") { S.screen = "playing"; setMsg("Back to the garden!"); }
  refreshHUD();
}
function restartGame() {
  var muted = S.muted;
  S = freshState(); S.muted = muted; S.screen = "playing";
  setMsg("Fresh garden! Day 1 — Spring.");
  refreshHUD();
}
function togglePause() {
  if (S.screen === "playing") { S.screen = "paused"; setMsg("Paused. Press Space or Start to resume."); }
  else if (S.screen === "paused") { S.screen = "playing"; setMsg("Back to the garden!"); }
  refreshHUD();
}
function toggleMute() {
  S.muted = !S.muted;
  var b = document.getElementById("btnMute");
  if (b) b.textContent = S.muted ? "🔇 Sound: Off" : "🔊 Sound: On";
}

// ---------- update loop ----------
var lastT = 0;
function update(dt) {
  if (S.screen !== "playing") return;
  S.timeOfDay += dt / DAY_LENGTH;
  if (S.timeOfDay >= 1) { nextDay(); if (S.screen !== "playing") return; }
  var mult = season().mult * (S.fertilizer ? 1.5 : 1);
  for (var i = 0; i < S.plots.length; i++) {
    var p = S.plots[i];
    if (p.flash > 0) p.flash -= dt;
    if (p.crop && p.growth < 1 && !p.withered) {
      if (p.weed) { /* weeds choke growth entirely */ }
      else {
        var rate = (p.moisture > 0.2 ? 1 : 0.25) * mult / (CROPS[p.crop].days * DAY_LENGTH);
        p.growth = Math.min(1, p.growth + rate * dt);
      }
      p.moisture = Math.max(0, p.moisture - dt / 25);
      if (p.pest) {
        p.health -= dt / 20;
        if (p.health <= 0) { p.withered = true; p.pest = false; setMsg("A crop withered from aphids! Click it to clear."); }
      }
    }
  }
  // weeds
  S.weedTimer -= dt;
  if (S.weedTimer <= 0) {
    S.weedTimer = 7 + Math.random() * 6;
    var idx = Math.floor(Math.random() * S.plots.length);
    var pl = S.plots[idx];
    if (!pl.weed && !pl.withered) { pl.weed = true; setMsg("A weed sprouted! Click it to pull it out."); }
  }
  // pests (aphids)
  S.pestTimer -= dt;
  if (S.pestTimer <= 0) {
    S.pestTimer = 11 + Math.random() * 8;
    var grown = [];
    for (var j = 0; j < S.plots.length; j++) {
      var q = S.plots[j];
      if (q.crop && q.growth > 0.25 && q.growth < 1 && !q.pest && !q.withered) grown.push(j);
    }
    if (grown.length) {
      var pick = grown[Math.floor(Math.random() * grown.length)];
      S.plots[pick].pest = true;
      setMsg("Aphids on a crop! Click them to squash them.");
    }
  }
  // ambient critters
  for (var b = 0; b < S.butterflies.length; b++) {
    var bf = S.butterflies[b]; bf.t += dt;
    bf.x += Math.sin(bf.t * 1.3) * 22 * dt; bf.y += Math.cos(bf.t * 0.9) * 12 * dt;
    if (bf.x > W + 20) bf.x = -20; if (bf.x < -20) bf.x = W + 20;
    if (bf.y < 30) bf.y = 30; if (bf.y > 150) bf.y = 150;
  }
  for (var e = 0; e < S.bees.length; e++) {
    var bee = S.bees[e]; bee.t += dt;
    bee.x += Math.cos(bee.t * 2.2) * 30 * dt; bee.y += Math.sin(bee.t * 3.1) * 16 * dt;
  }
  for (var c = 0; c < S.clouds.length; c++) {
    S.clouds[c].x += 6 * dt;
    if (S.clouds[c].x > W + 80) S.clouds[c].x = -80;
  }
  for (var pi = S.particles.length - 1; pi >= 0; pi--) {
    var pt = S.particles[pi]; pt.t += dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt;
    if (pt.t >= pt.life) S.particles.splice(pi, 1);
  }
  if (S.msgTimer > 0) S.msgTimer -= dt;
}
function loop(ts) {
  requestAnimationFrame(loop);
  if (!lastT) lastT = ts;
  var dt = Math.min(0.1, (ts - lastT) / 1000);
  lastT = ts;
  update(dt);
  draw();
  refreshHUD();
}

// ---------- HUD + shop ----------
function el(id) { return document.getElementById(id); }
function refreshHUD() {
  if (el("hudDay")) el("hudDay").textContent = Math.min(S.day, MAX_DAY);
  if (el("hudSeason")) el("hudSeason").textContent = seasonName();
  if (el("hudCoins")) el("hudCoins").textContent = S.coins;
  if (el("hudWater")) el("hudWater").textContent = S.water;
  if (el("hudEarned")) el("hudEarned").textContent = S.earned;
  if (el("hudSeeds")) el("hudSeeds").textContent = totalSeeds();
  if (el("hudClock")) el("hudClock").textContent = clockLabel();
  var fert = el("btnFert");
  if (fert) fert.textContent = S.fertilizer ? "🌿 Fertilizer — Owned ✓" : "🌿 Fertilizer — 30🪙";
  var spr = el("btnSprink");
  if (spr) spr.textContent = S.sprinkler ? "🚿 Sprinkler — Owned ✓" : "🚿 Sprinkler — 50🪙";
  var start = el("btnStart");
  if (start) start.textContent = S.screen === "playing" ? "▶ Playing…" : (S.screen === "paused" ? "▶ Resume" : "▶ Start");
  renderShop();
}
function renderShop() {
  var shop = el("shop");
  if (!shop) return;
  var html = "";
  for (var i = 0; i < CROP_ORDER.length; i++) {
    var key = CROP_ORDER[i], def = CROPS[key];
    var sel = S.selected === key ? " sel" : "";
    var dis = S.coins < def.cost ? " disabled" : "";
    html += '<button class="seedBtn' + sel + '" data-seed="' + key + '"' + dis + '>' +
      '<span class="nm">' + def.emoji + " " + def.name + " (key " + def.key + ")" + "</span><br>" +
      "🌱 " + def.days + "d · 💧" + def.water + " · <span class='pr'>" + def.cost + "🪙</span> → sells " + def.sell + "🪙" +
      "<br>Owned: <b>" + S.seeds[key] + "</b> seeds</button>";
  }
  if (shop._html !== html) { shop.innerHTML = html; shop._html = html; }
  var btns = shop.querySelectorAll(".seedBtn");
  for (var j = 0; j < btns.length; j++) {
    (function(btn) {
      btn.onclick = function() {
        S.selected = btn.getAttribute("data-seed");
        setMsg("Selected " + CROPS[S.selected].name + " seeds. Click a plot to plant.");
        refreshHUD();
      };
      btn.ondblclick = function() { buySeed(btn.getAttribute("data-seed")); };
    })(btns[j]);
  }
}

// ---------- drawing ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawSky() {
  var t = S.timeOfDay;
  var dayTop = "#6fb7e8", dayBot = "#cfeef7";
  var duskTop = "#e8873a", duskBot = "#f7c98a";
  var nightTop = "#16233d", nightBot = "#2c4a6b";
  var top, bot;
  function mix(a, b, f) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - f) + ((pb >> 16) & 255) * f);
    var g = Math.round(((pa >> 8) & 255) * (1 - f) + ((pb >> 8) & 255) * f);
    var bl = Math.round((pa & 255) * (1 - f) + (pb & 255) * f);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }
  if (t < 0.7) { top = dayTop; bot = dayBot; }
  else if (t < 0.85) { var f = (t - 0.7) / 0.15; top = mix(dayTop, duskTop, f); bot = mix(dayBot, duskBot, f); }
  else { var f2 = Math.min(1, (t - 0.85) / 0.15); top = mix(duskTop, nightTop, f2); bot = mix(duskBot, nightBot, f2); }
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // stars at night
  if (t > 0.8) {
    ctx.fillStyle = "rgba(255,255,255," + Math.min(0.9, (t - 0.8) * 4) + ")";
    for (var s = 0; s < 40; s++) {
      var sx = (s * 137) % W, sy = (s * 71) % 90;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
  // sun / moon arc
  var ang = Math.PI * (0.05 + t * 0.9);
  var sx2 = 60 + (W - 120) * (t / 1), sy2 = 78 - Math.sin(ang) * 46;
  if (t < 0.85) {
    ctx.fillStyle = "#ffd93d";
    ctx.beginPath(); ctx.arc(sx2, sy2, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,61,.6)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx2, sy2, 33, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath(); ctx.arc(sx2, sy2, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d8d3b8";
    ctx.beginPath(); ctx.arc(sx2 - 7, sy2 - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx2 + 6, sy2 + 7, 4, 0, Math.PI * 2); ctx.fill();
  }
  // clouds
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (var c = 0; c < S.clouds.length; c++) {
    var cl = S.clouds[c];
    ctx.beginPath();
    ctx.ellipse(cl.x, cl.y, 42 * cl.s, 14 * cl.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cl.x + 26 * cl.s, cl.y + 4, 30 * cl.s, 11 * cl.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cl.x - 28 * cl.s, cl.y + 5, 26 * cl.s, 10 * cl.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // rolling hills + ground
  ctx.fillStyle = season().ground;
  ctx.beginPath(); ctx.moveTo(0, 84); ctx.quadraticCurveTo(W / 2, 58, W, 84);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.08)";
  ctx.fillRect(0, 84, W, 4);
}
function drawCrop(p, x, y) {
  var cx = x + PLOT_W / 2, base = y + PLOT_H - 12;
  var def = CROPS[p.crop];
  if (p.withered) {
    ctx.strokeStyle = "#8a7a5a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 8, base); ctx.lineTo(cx - 3, base - 22);
    ctx.moveTo(cx + 8, base); ctx.lineTo(cx + 3, base - 20); ctx.stroke();
    ctx.fillStyle = "#a08c5a"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("withered — click to clear", cx, y + 14);
    return;
  }
  var g = p.growth;
  ctx.strokeStyle = "#2f7d32"; ctx.lineWidth = 3;
  if (g < 0.35) {
    // sprout
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - 14 - g * 30); ctx.stroke();
    ctx.fillStyle = "#7ed957";
    ctx.beginPath(); ctx.ellipse(cx - 7, base - 12 - g * 26, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 7, base - 12 - g * 26, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (g < 1) {
    var hgt = 16 + g * 26;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - hgt); ctx.stroke();
    ctx.fillStyle = def.color;
    for (var l = 0; l < 4; l++) {
      var lx = cx + (l % 2 === 0 ? -11 : 11), ly = base - 8 - l * 7 - g * 8;
      ctx.beginPath(); ctx.ellipse(lx, ly, 9, 5, l % 2 === 0 ? -0.6 : 0.6, 0, Math.PI * 2); ctx.fill();
    }
    if (p.crop === "sunflower") {
      ctx.fillStyle = "#ffd93d";
      ctx.beginPath(); ctx.arc(cx, base - hgt - 4, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#7a4a12";
      ctx.beginPath(); ctx.arc(cx, base - hgt - 4, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // mature: big, glowing
    var pulse = 1 + Math.sin(Date.now() / 280) * 0.06;
    ctx.save();
    ctx.translate(cx, base - 12); ctx.scale(pulse, pulse);
    if (p.crop === "lettuce") {
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(0, -6, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.dark;
      ctx.beginPath(); ctx.arc(-6, -10, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -4, 8, 0, Math.PI * 2); ctx.fill();
    } else if (p.crop === "carrot") {
      ctx.fillStyle = "#3f9e3a";
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-8, -48); ctx.lineTo(-2, -34);
      ctx.lineTo(4, -50); ctx.lineTo(9, -34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.moveTo(-11, -32); ctx.lineTo(11, -32); ctx.lineTo(5, -4); ctx.lineTo(-5, -4); ctx.closePath(); ctx.fill();
    } else if (p.crop === "tomato") {
      ctx.fillStyle = "#3f9e3a";
      ctx.beginPath(); ctx.ellipse(0, -26, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(-8, -12, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9, -12, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -20, 11, 0, Math.PI * 2); ctx.fill();
    } else if (p.crop === "pumpkin") {
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.ellipse(0, -10, 22, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = def.dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(4, -34, 10, -32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(-8, 4); ctx.moveTo(8, -24); ctx.lineTo(8, 4); ctx.stroke();
    } else if (p.crop === "sunflower") {
      ctx.strokeStyle = "#2f7d32"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
      ctx.fillStyle = "#ffd93d";
      for (var pt = 0; pt < 8; pt++) {
        var a = pt * Math.PI / 4;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 16, -38 + Math.sin(a) * 16, 8, 4, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#7a4a12";
      ctx.beginPath(); ctx.arc(0, -38, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#fff3b0"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("✦ READY ✦", cx, y + 13);
  }
  // moisture drops
  if (p.crop && p.growth < 1 && p.moisture > 0.2) {
    ctx.fillStyle = "rgba(77,178,255,.9)";
    ctx.beginPath(); ctx.arc(x + PLOT_W - 12, y + 12, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  if (p.crop && p.growth < 1 && p.moisture <= 0.2) {
    ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("💧 thirsty!", cx, y + 13);
  }
}
function drawPlot(p, i) {
  var xy = plotXY(i), x = xy.x, y = xy.y;
  var isSel = false;
  ctx.fillStyle = p.weed ? "#5d7a35" : "#6b4a2b";
  roundRect(x, y, PLOT_W, PLOT_H, 10); ctx.fill();
  ctx.fillStyle = p.moisture > 0.2 ? "#7d5a35" : "#8a6a42";
  roundRect(x + 5, y + 5, PLOT_W - 10, PLOT_H - 10, 8); ctx.fill();
  // soil furrows
  ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 2;
  for (var f = 1; f < 3; f++) {
    ctx.beginPath(); ctx.moveTo(x + 8, y + f * (PLOT_H / 3)); ctx.lineTo(x + PLOT_W - 8, y + f * (PLOT_H / 3)); ctx.stroke();
  }
  if (!p.crop && !p.weed) {
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.font = "20px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("+", x + PLOT_W / 2, y + PLOT_H / 2 + 7);
  }
  if (p.crop) drawCrop(p, x, y);
  if (p.weed) {
    ctx.strokeStyle = "#4c8c2b"; ctx.lineWidth = 3;
    for (var w = 0; w < 5; w++) {
      var wx = x + 18 + w * 15;
      ctx.beginPath(); ctx.moveTo(wx, y + PLOT_H - 12);
      ctx.quadraticCurveTo(wx + 4, y + PLOT_H - 34, wx + (w % 2 ? 10 : -6), y + PLOT_H - 40); ctx.stroke();
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🌿 weed — click!", x + PLOT_W / 2, y + 13);
  }
  if (p.pest) {
    ctx.fillStyle = "#2b2b2b";
    for (var a = 0; a < 4; a++) {
      ctx.beginPath(); ctx.arc(x + 24 + a * 16, y + 22 + (a % 2) * 10, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#ff5964"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🐛 aphids — click!", x + PLOT_W / 2, y + 13);
  }
  // growth bar
  if (p.crop && p.growth < 1 && !p.withered) {
    ctx.fillStyle = "rgba(0,0,0,.4)";
    roundRect(x + 8, y + PLOT_H - 8, PLOT_W - 16, 5, 2); ctx.fill();
    ctx.fillStyle = "#8be26b";
    roundRect(x + 8, y + PLOT_H - 8, (PLOT_W - 16) * p.growth, 5, 2); ctx.fill();
  }
  if (p.flash > 0) {
    ctx.fillStyle = "rgba(255,255,255," + Math.min(0.5, p.flash) + ")";
    roundRect(x, y, PLOT_W, PLOT_H, 10); ctx.fill();
  }
}
function drawCritters() {
  for (var b = 0; b < S.bees.length; b++) {
    var bee = S.bees[b];
    ctx.fillStyle = "#ffcf3f";
    ctx.beginPath(); ctx.ellipse(bee.x, bee.y, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#333"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bee.x - 1, bee.y - 4); ctx.lineTo(bee.x - 1, bee.y + 4);
    ctx.moveTo(bee.x + 2, bee.y - 4); ctx.lineTo(bee.x + 2, bee.y + 4); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.8)";
    ctx.beginPath(); ctx.ellipse(bee.x - 2, bee.y - 6, 4, 2.5, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  for (var i = 0; i < S.butterflies.length; i++) {
    var bf = S.butterflies[i];
    var flap = Math.sin(bf.t * 14) * 0.7;
    ctx.fillStyle = bf.c;
    ctx.beginPath(); ctx.ellipse(bf.x - 5, bf.y, 6, 4 + flap * 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bf.x + 5, bf.y, 6, 4 + flap * 3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#333";
    ctx.fillRect(bf.x - 1, bf.y - 4, 2, 8);
  }
}
function drawParticles() {
  for (var i = 0; i < S.particles.length; i++) {
    var pt = S.particles[i];
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawWell() {
  var x = W - 120, y = H - 44;
  ctx.fillStyle = "#8a6a42";
  roundRect(x, y, 96, 30, 8); ctx.fill();
  ctx.fillStyle = "#4db2ff";
  roundRect(x + 8, y + 6, 80, 18, 6); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("💧 Well — click to refill", x + 48, y - 6);
}
function drawOverlay(title, lines, btn) {
  ctx.fillStyle = "rgba(20,32,16,.72)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fff8e1";
  roundRect(W / 2 - 320, H / 2 - 170, 640, 340, 18); ctx.fill();
  ctx.fillStyle = "#2c4a22"; ctx.textAlign = "center";
  ctx.font = "bold 40px 'Trebuchet MS', sans-serif";
  ctx.fillText(title, W / 2, H / 2 - 108);
  ctx.font = "16px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#4a5d3a";
  for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], W / 2, H / 2 - 62 + i * 26);
  ctx.fillStyle = "#e8a13a";
  roundRect(W / 2 - 130, H / 2 + 66, 260, 52, 12); ctx.fill();
  ctx.fillStyle = "#3a2503"; ctx.font = "bold 20px 'Trebuchet MS', sans-serif";
  ctx.fillText(btn, W / 2, H / 2 + 100);
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  drawSky();
  if (S.screen === "title") {
    drawCritters();
    drawOverlay("🌱 Verdant Acres 🌻", [
      "Grow a garden, earn 500 coins before Day 14 ends.",
      "Plant seeds • water thirsty crops • harvest when ready.",
      "Pull weeds, squash aphids, mind the seasons!",
      "Summer grows fastest — Winter is slow. Good luck, gardener!"
    ], "▶  START  (Enter)");
    return;
  }
  for (var i = 0; i < S.plots.length; i++) drawPlot(S.plots[i], i);
  drawCritters();
  drawParticles();
  drawWell();
  // day progress bar
  ctx.fillStyle = "rgba(0,0,0,.35)";
  roundRect(24, H - 22, 260, 10, 5); ctx.fill();
  ctx.fillStyle = "#ffd75e";
  roundRect(24, H - 22, 260 * S.timeOfDay, 10, 5); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "left";
  ctx.fillText("Day " + Math.min(S.day, MAX_DAY) + " • " + seasonName() + " • " + clockLabel(), 24, H - 28);
  ctx.textAlign = "right";
  ctx.fillText("Goal: " + S.earned + "/" + GOAL + " 🪙", W - 24, H - 28);
  if (S.screen === "paused") {
    drawOverlay("⏸ Paused", ["Take a breath — the garden will wait.", "Press Space or Start to keep gardening."], "▶  RESUME");
  } else if (S.screen === "win") {
    drawOverlay("🏆 Harvest Hero!", [
      "You earned " + S.earned + " coins in " + Math.min(S.day, MAX_DAY) + " days!",
      "Verdant Acres is the finest garden in the valley.",
      "Press R or Start to play again."
    ], "↺  PLAY AGAIN");
  } else if (S.screen === "lose") {
    drawOverlay("🥀 Season Over", [
      S.loseReason || "The garden did not reach its goal.",
      "You earned " + S.earned + " of " + GOAL + " coins.",
      "Press R or Start to try again."
    ], "↺  TRY AGAIN");
  }
}

// ---------- input ----------
function canvasPos(e) {
  var r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener("click", function(e) {
  var p = canvasPos(e);
  if (S.screen === "title" || S.screen === "win" || S.screen === "lose") { startGame(); return; }
  if (S.screen === "paused") { togglePause(); return; }
  // well click
  if (p.x >= W - 120 && p.x <= W - 24 && p.y >= H - 44 && p.y <= H - 14) { refillWater(); return; }
  var i = plotAt(p.x, p.y);
  if (i >= 0) { S.plots[i].flash = 0.25; clickPlot(i); }
});
canvas.addEventListener("mousemove", function(e) {
  var p = canvasPos(e);
  var i = plotAt(p.x, p.y);
  canvas.style.cursor = (i >= 0 || S.screen !== "playing") ? "pointer" : "default";
});
document.addEventListener("keydown", function(e) {
  if (e.key === "Enter") { startGame(); return; }
  if (e.key === " ") { e.preventDefault(); togglePause(); return; }
  if (e.key === "m" || e.key === "M") { toggleMute(); return; }
  if (e.key === "r" || e.key === "R") { restartGame(); return; }
  if (e.key === "n" || e.key === "N") { nextDay(); return; }
  for (var i = 0; i < CROP_ORDER.length; i++) {
    if (e.key === CROPS[CROP_ORDER[i]].key) {
      S.selected = CROP_ORDER[i];
      setMsg("Selected " + CROPS[S.selected].name + " seeds. Click a plot to plant.");
      refreshHUD();
    }
  }
});
function bindBtn(id, fn) { var b = document.getElementById(id); if (b) b.addEventListener("click", fn); }
bindBtn("btnStart", startGame);
bindBtn("btnNextDay", nextDay);
bindBtn("btnWell", refillWater);
bindBtn("btnFert", buyFertilizer);
bindBtn("btnSprink", buySprinkler);
bindBtn("btnPause", togglePause);
bindBtn("btnMute", toggleMute);
bindBtn("btnRestart", restartGame);

// ---------- debug / test hook ----------
window.GARDEN = {
  state: function() {
    return {
      screen: S.screen, day: S.day, season: seasonName(), timeOfDay: S.timeOfDay,
      coins: S.coins, earned: S.earned, goal: GOAL, water: S.water,
      seeds: JSON.parse(JSON.stringify(S.seeds)), selected: S.selected,
      fertilizer: S.fertilizer, sprinkler: S.sprinkler, muted: S.muted,
      plots: S.plots.map(function(p) {
        return { crop: p.crop, growth: Math.round(p.growth * 1000) / 1000, moisture: Math.round(p.moisture * 100) / 100,
          weed: p.weed, pest: p.pest, withered: p.withered, health: Math.round(p.health * 100) / 100 };
      }),
      planted: plantedCount(), totalSeeds: totalSeeds()
    };
  },
  start: startGame, nextDay: nextDay, restart: restartGame,
  select: function(key) { if (CROPS[key]) { S.selected = key; refreshHUD(); } },
  buySeed: buySeed, clickPlot: clickPlot, plotXY: plotXY,
  addCoins: function(n) { S.coins += n; refreshHUD(); },
  addSeeds: function(key, n) { if (CROPS[key]) { S.seeds[key] += n; refreshHUD(); } },
  setDay: function(d) { S.day = d; refreshHUD(); },
  forceWeed: function(i) { S.plots[i == null ? 0 : i].weed = true; },
  forcePest: function(i) {
    var idx = i;
    if (idx == null) {
      for (var j = 0; j < S.plots.length; j++) if (S.plots[j].crop) { idx = j; break; }
      if (idx == null) idx = 0;
    }
    S.plots[idx].pest = true;
  },
  growAll: function() { for (var i = 0; i < S.plots.length; i++) if (S.plots[i].crop) S.plots[i].growth = 1; },
  setTime: function(t) { S.timeOfDay = t; },
  crops: CROPS
};

refreshHUD();
requestAnimationFrame(loop);
</script>
</body>
</html>`;

const outDir = process.env.MAKEFUN_OUTPUT_DIR || path.join(__dirname, "out");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "index.html");
fs.writeFileSync(outFile, GAME_HTML, "utf8");
console.log("Wrote " + outFile + " (" + GAME_HTML.length + " bytes)");
