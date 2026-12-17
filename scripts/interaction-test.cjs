/**
 * Interaction test + screenshots for Market Blitz.
 * Drives the real production build in headless Chromium (Playwright cache):
 *  1. Loads the page, waits for LIVE prices.
 *  2. Starts a game, picks BONK, calls DOWN, stakes $500, locks the prediction.
 *  3. Screenshots the in-progress game (02-game-playing.png).
 *  4. Ends the game early (commit) and screenshots the receipt +
 *     leaderboard state (03-game-finished.png).
 * Screenshots are 1920px wide, full page height.
 */
const { chromium } = require("playwright-core");

const BASE = "http://localhost:3100";
const CHROME =
  "/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome";

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME,
    args: ["--no-sandbox", "--disable-gpu"],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.error("PAGE ERROR:", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error("CONSOLE ERROR:", m.text());
  });

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector("text=LIVE", { timeout: 30000 });
  // Wait for a real price to render (SOL card).
  await page.waitForFunction(
    () => /\$\d+\.\d{2}/.test(document.body.innerText),
    { timeout: 30000 },
  );
  console.log("live board loaded");

  // Start game.
  await page.getByRole("button", { name: /Start game/ }).click();
  await page.waitForSelector("text=End game", { timeout: 10000 });
  console.log("game started");

  // Pick BONK card, DOWN, $500 stake, lock prediction.
  await page.getByRole("button", { name: "Pick this token" }).nth(1).click();
  await page.getByRole("group", { name: "Direction", exact: true }).getByRole("button", { name: "▼ DOWN", exact: true }).click();
  await page.getByRole("group", { name: "Stake", exact: true }).getByRole("button", { name: "$500", exact: true }).click();
  await page.getByRole("button", { name: "Lock prediction" }).click();
  await page.waitForSelector("text=Prediction locked", { timeout: 10000 });
  console.log("prediction locked: BONK DOWN $500");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "public/screenshots/02-game-playing.png", fullPage: true });
  console.log("screenshot 02 saved");

  // End game early -> commit receipt + leaderboard entry.
  await page.getByRole("button", { name: /End game/ }).click();
  await page.waitForSelector("text=Commit receipt", { timeout: 10000 });
  await page.waitForTimeout(1200); // let undelegate phase flip
  await page.screenshot({ path: "public/screenshots/03-game-finished.png", fullPage: true });
  console.log("screenshot 03 saved");

  const body = await page.evaluate(() => document.body.innerText);
  const checks = {
    hasReceipt: body.includes("Commit receipt (local game)"),
    hasLeaderboardEntry: body.includes("Player") && body.includes("pts"),
    hasErMoves: body.includes("place prediction"),
    hasRoundResult: body.includes("Round 1:"),
  };
  console.log("checks:", JSON.stringify(checks));
  await browser.close();
})().catch((e) => {
  console.error("SCRIPT FAILED:", e);
  process.exit(1);
});
