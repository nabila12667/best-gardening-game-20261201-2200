// Play-test for Verdant Acres (best-gardening-game-20261201-2200).
// Launches headless Chromium via the cached playwright-core copy, plays the
// game with real mouse + keyboard input, verifies window.GARDEN state
// transitions, takes 4 screenshots, and fails on any console/page error.
const path = require("path");
const fs = require("fs");
const { chromium } = require("/home/hatch/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core");

const DIR = __dirname;
const GAME_URL = "file://" + path.join(DIR, "out", "index.html");
const SHOT_DIR = path.join(DIR, "screenshots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

const failures = [];
const consoleErrors = [];
const pageErrors = [];
function check(name, cond, extra) {
  console.log((cond ? "PASS" : "FAIL") + "  " + name + (extra !== undefined ? "  (" + extra + ")" : ""));
  if (!cond) failures.push(name);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    executablePath: "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => pageErrors.push(String(e)));

  await page.goto(GAME_URL);
  await sleep(800);

  const g = (expr) => page.evaluate(expr);
  check("window.GARDEN hook exists", await g("!!window.GARDEN"));
  check("starts on title screen", (await g("window.GARDEN.state().screen")) === "title");

  await page.screenshot({ path: path.join(SHOT_DIR, "01-title.png") });

  // Start with Enter key
  await page.keyboard.press("Enter");
  await sleep(300);
  check("Enter starts game", (await g("window.GARDEN.state().screen")) === "playing");

  // Pause / resume with Space
  await page.keyboard.press(" ");
  await sleep(200);
  check("Space pauses", (await g("window.GARDEN.state().screen")) === "paused");
  await page.keyboard.press(" ");
  await sleep(200);
  check("Space resumes", (await g("window.GARDEN.state().screen")) === "playing");

  // Mouse: plant lettuce on plot 0 via canvas click
  const box = await page.locator("#game").boundingBox();
  const scaleX = box.width / 960, scaleY = box.height / 620;
  const plotCenter = (i) => {
    const r = Math.floor(i / 8), c = i % 8;
    return { x: box.x + (44 + c * 108 + 50) * scaleX, y: box.y + (96 + r * 82 + 37) * scaleY };
  };
  const clickPlot = async (i) => { const p = plotCenter(i); await page.mouse.click(p.x, p.y); await sleep(150); };

  await page.keyboard.press("1"); // select lettuce
  const before = await g("window.GARDEN.state()");
  await clickPlot(0);
  const afterPlant = await g("window.GARDEN.state()");
  check("mouse plant: plot 0 has lettuce", afterPlant.plots[0].crop === "lettuce", JSON.stringify(afterPlant.plots[0]));
  check("mouse plant: lettuce seeds decrease", afterPlant.seeds.lettuce === before.seeds.lettuce - 1);

  // Water the crop by clicking it again
  await clickPlot(0);
  const afterWater = await g("window.GARDEN.state()");
  check("mouse water: moisture refilled", afterWater.plots[0].moisture >= 0.95, "moisture=" + afterWater.plots[0].moisture);
  check("mouse water: water tank decreases", afterWater.water === before.water - 1);

  // Growth over time (watered crop grows)
  await sleep(2500);
  const grown = await g("window.GARDEN.state()");
  check("crop grows over time", grown.plots[0].growth > afterWater.plots[0].growth, "growth=" + grown.plots[0].growth);

  await page.screenshot({ path: path.join(SHOT_DIR, "02-planting.png") });

  // Weeds: force one, clear it by clicking
  await g("window.GARDEN.forceWeed(1)");
  check("weed appears", (await g("window.GARDEN.state()")).plots[1].weed === true);
  await clickPlot(1);
  check("mouse click clears weed", (await g("window.GARDEN.state()")).plots[1].weed === false);

  // Pests: force aphids on the planted crop, squash by clicking
  await g("window.GARDEN.forcePest(0)");
  check("aphids appear", (await g("window.GARDEN.state()")).plots[0].pest === true);
  await clickPlot(0);
  check("mouse click squashes aphids", (await g("window.GARDEN.state()")).plots[0].pest === false);

  // Shop: buy a carrot seed via the game API, then plant + harvest it by mouse
  await g("window.GARDEN.buySeed('carrot')");
  const afterBuy = await g("window.GARDEN.state()");
  check("buy seed: carrot seeds +1, coins -5", afterBuy.seeds.carrot === before.seeds.carrot + 1 && afterBuy.coins === before.coins - 5,
    "coins=" + afterBuy.coins + " carrot=" + afterBuy.seeds.carrot);
  await page.keyboard.press("2");
  await clickPlot(2);
  check("carrot planted on plot 2", (await g("window.GARDEN.state()")).plots[2].crop === "carrot");
  await g("window.GARDEN.growAll()");
  const coinsBefore = (await g("window.GARDEN.state()")).coins;
  await clickPlot(2); // harvest mature carrot by mouse
  const afterHarvest = await g("window.GARDEN.state()");
  check("mouse harvest: carrot sold for 14", afterHarvest.coins === coinsBefore + 14 && afterHarvest.earned >= 14,
    "coins=" + afterHarvest.coins + " earned=" + afterHarvest.earned);
  check("harvested plot is empty again", afterHarvest.plots[2].crop === null);

  await page.screenshot({ path: path.join(SHOT_DIR, "03-harvest.png") });

  // Seasons + day advance
  await g("window.GARDEN.setDay(4)");
  check("day 4 is Summer", (await g("window.GARDEN.state()")).season === "Summer");
  await g("window.GARDEN.nextDay()");
  const d5 = await g("window.GARDEN.state()");
  check("nextDay advances to day 5", d5.day === 5, "day=" + d5.day);
  check("water refills each morning", d5.water === 30);
  await page.keyboard.press("n"); // keyboard next day
  await sleep(200);
  check("N key advances day", (await g("window.GARDEN.state()")).day === 6);

  await page.screenshot({ path: path.join(SHOT_DIR, "04-season.png") });

  // Win path: mass-plant lettuce, grow, harvest until goal reached
  await g("window.GARDEN.addSeeds('lettuce', 60)");
  for (let round = 0; round < 4; round++) {
    await g(`(() => { const G = window.GARDEN; for (let i = 0; i < 40; i++) { const s = G.state(); if (!s.plots[i].crop && !s.plots[i].weed) { G.select('lettuce'); G.clickPlot(i); } } G.growAll(); for (let i = 0; i < 40; i++) { const s = G.state(); if (s.plots[i].crop && s.plots[i].growth >= 1) G.clickPlot(i); } })()`);
    const s = await g("window.GARDEN.state()");
    if (s.screen === "win") break;
  }
  const winState = await g("window.GARDEN.state()");
  check("win reachable: earned >= 500 triggers win screen", winState.screen === "win" && winState.earned >= 500,
    "screen=" + winState.screen + " earned=" + winState.earned);

  // Lose path: restart, jump to day 14, advance past it with no earnings
  await g("window.GARDEN.restart()");
  await sleep(200);
  check("restart returns to playing, day 1", (await g("window.GARDEN.state()")).screen === "playing" &&
    (await g("window.GARDEN.state()")).day === 1);
  await g("window.GARDEN.setDay(14)");
  await g("window.GARDEN.nextDay()");
  const loseState = await g("window.GARDEN.state()");
  check("lose reachable: day 15 without goal shows lose screen", loseState.screen === "lose", "screen=" + loseState.screen);

  // Mute toggle via M key
  await g("window.GARDEN.restart()");
  await page.keyboard.press("m");
  await sleep(150);
  check("M key toggles mute", (await g("window.GARDEN.state()")).muted === true);

  // Screenshots exist and are non-trivial
  for (const f of ["01-title.png", "02-planting.png", "03-harvest.png", "04-season.png"]) {
    const p = path.join(SHOT_DIR, f);
    const ok = fs.existsSync(p) && fs.statSync(p).size > 10000;
    check("screenshot " + f + " exists (>10KB)", ok, ok ? fs.statSync(p).size + " bytes" : "missing");
  }

  console.log("CONSOLE ERRORS: " + (consoleErrors.length ? JSON.stringify(consoleErrors) : "none"));
  console.log("PAGE ERRORS: " + (pageErrors.length ? JSON.stringify(pageErrors) : "none"));
  if (consoleErrors.length) failures.push("console errors present");
  if (pageErrors.length) failures.push("page errors present");

  await browser.close();
  if (failures.length) {
    console.log("RESULT: FAIL (" + failures.length + " failures: " + failures.join("; ") + ")");
    process.exit(1);
  }
  console.log("RESULT: ALL CHECKS PASSED");
})().catch((e) => { console.error("TEST CRASH:", e); process.exit(1); });
