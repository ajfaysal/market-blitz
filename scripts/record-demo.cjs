/**
 * Demo video recorder for Market Blitz.
 * Drives the real production build in headless Chromium with video
 * recording (1920x1080): live board -> token memo -> start game ->
 * pick JUP, DOWN, $500 -> lock -> full 60s round resolves live ->
 * end game & commit -> receipt + leaderboard + ER session panel.
 * Output: demo-raw.webm in the given output dir (arg 1), plus a
 * timing log (JSON) marking segment boundaries for editing.
 */
const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");

const BASE = process.env.DEMO_BASE || "http://localhost:3100";
const OUT = process.argv[2] || "demo-out";
const CHROME =
  "/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome";

fs.mkdirSync(OUT, { recursive: true });
const marks = {};
const t0 = Date.now();
const mark = (name) => {
  marks[name] = (Date.now() - t0) / 1000;
  console.log(`MARK ${name} ${marks[name].toFixed(1)}s`);
};

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME,
    args: ["--no-sandbox", "--disable-gpu"],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("PAGE ERROR:", e.message));

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector("text=LIVE", { timeout: 30000 });
  await page.waitForFunction(
    () => /\$\d/.test(document.body.innerText),
    { timeout: 30000 },
  );
  mark("board_live");
  await page.waitForTimeout(6000); // hold on live board

  // Open a token memo (first "Memo" toggle if present).
  const memoBtn = page.getByRole("button", { name: /memo/i }).first();
  if (await memoBtn.count()) {
    await memoBtn.scrollIntoViewIfNeeded();
    await memoBtn.click();
    mark("memo_open");
    await page.waitForTimeout(6000);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1500);
  }

  // Start game -> ER session opens (SIMULATED label visible).
  await page.getByRole("button", { name: /Start game/ }).click();
  await page.waitForSelector("text=End game", { timeout: 10000 });
  mark("game_started");
  await page.waitForTimeout(4000);

  // Pick JUP, DOWN, $500, lock. SOL is preselected, so the remaining
  // "Pick this token" buttons are BONK (0) and JUP (1).
  await page.getByRole("button", { name: "Pick this token" }).nth(1).click();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: /DOWN/ }).click();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "$500", exact: true }).click();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Lock prediction" }).click();
  await page.waitForSelector("text=Prediction locked", { timeout: 10000 });
  mark("prediction_locked");

  // Scroll to ER session panel so SIMULATED label + moves are on screen.
  const er = page.locator("text=SIMULATED session").first();
  if (await er.count()) await er.scrollIntoViewIfNeeded();
  await page.waitForTimeout(5000);
  await page.evaluate(() => window.scrollTo(0, 0));

  // Wait for the full 60s round to resolve live.
  await page.waitForSelector("text=/Round 1:/", { timeout: 120000 });
  mark("round_resolved");
  await page.waitForTimeout(6000);

  // End game & commit -> receipt + leaderboard.
  await page.getByRole("button", { name: /End game/ }).click();
  await page.waitForSelector("text=Commit receipt", { timeout: 10000 });
  mark("committed");
  await page.waitForTimeout(7000);
  const lb = page.locator("text=/Leaderboard/i").first();
  if (await lb.count()) await lb.scrollIntoViewIfNeeded();
  await page.waitForTimeout(5000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(3000);
  mark("end");

  const body = await page.evaluate(() => document.body.innerText);
  const checks = {
    hasReceipt: body.includes("Commit receipt"),
    hasRoundResult: body.includes("Round 1:"),
    hasSimulated: body.includes("SIMULATED"),
    hasLeaderboard: /leaderboard/i.test(body),
  };
  console.log("checks:", JSON.stringify(checks));
  fs.writeFileSync(path.join(OUT, "marks.json"), JSON.stringify({ marks, checks }, null, 2));

  await ctx.close(); // flushes video
  await browser.close();
  const files = fs.readdirSync(OUT).filter((f) => f.endsWith(".webm"));
  console.log("video files:", files.join(", "));
  if (!checks.hasReceipt || !checks.hasRoundResult) process.exit(2);
})().catch((e) => {
  console.error("RECORD FAILED:", e);
  process.exit(1);
});
