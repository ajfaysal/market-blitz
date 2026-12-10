# Market Blitz — Test Results

Test date: **2026-12-10** (all times UTC unless noted). Environment:
Node v24.22.1, npm 10.9.4, Next.js 14.2.5, React 18.3.1, production
build served on `http://localhost:3100`. No API keys used anywhere;
all data from the free public CoinGecko + GeckoTerminal APIs.

## 1. Production build — PASS

```
npm run build
✓ Compiled successfully
✓ Linting and checking validity of types
Route (app)              Size     First Load JS
┌ ○ /                    7.43 kB        94.5 kB
└ ƒ /api/markets         0 B                0 B
```

Build passes cleanly (run 3 times, including after the JUP fix and the
price-format fix). Note: npm prints a deprecation/security warning for
`next@14.2.5` (same version Long Tail Lens uses); the build itself
succeeds and the app runs. Upgrading Next is a build-window option,
not required for the demo.

## 2. Live-data API test — PASS (real numbers)

`GET /api/markets` — HTTP 200 in 1.5–2.0s (first cold call 2.02s).
Snapshot `2026-12-10T11:38:23Z`, `error: null`:

| Token | Price (USD) | 24h | 7d | Market cap | 24h volume | Safety | Sparkline |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SOL (Solana) | $59.90 | −1.53% | −8.22% | $35.57B | $3.93B | 100/100 | 48 pts |
| BONK (Bonk) | $0.00000189 | −0.03% | −6.07% | $165.93M | $18.44M | 100/100 | 48 pts |
| JUP (Jupiter) | $0.200885 | +1.40% | −5.79% | $666.81M | $42.70M | 100/100 | 48 pts |

- Mint addresses resolved live from CoinGecko (never hardcoded):
  wSOL `So11111111111111111111111111111111111111112`, BONK
  `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`, JUP
  `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`.
- Each token carries a sourced memo (every figure cited to its
  CoinGecko page) and a GeckoTerminal link.
- All three tokens score 100/100 on live data (large, liquid,
  high-volume). Consequence: the risk ×2 points tier is not reachable
  with these three tokens — the mechanic is implemented and
  unit-tested (see §3), but live play pays ×1. This is honest scoring,
  not a bug: the same scorer gave a tiny illiquid token 0/100 (§3).

### Bug found and fixed during testing

The first build used CoinGecko id `jupiter` for JUP. Live data showed
it was the wrong token: "Jupiter Project", $0.00013505, market cap
$135,049, rank 4929 — not the Jupiter Exchange token. Verified via
CoinGecko search (`/search?query=jupiter`): the real JUP is
`jupiter-exchange-solana` (rank 81). Fixed `TOKEN_IDS`, rebuilt,
re-tested — JUP now returns $0.200885, mcap $666.81M (table above).

### Price-format bug found and fixed

BONK first rendered as `$0.000002` (6 decimals). Fixed `fmtPrice` to
keep 8 decimals and trim trailing zeros → `$0.00000189`, verified in
screenshots 01–03.

## 3. Game-logic unit tests — PASS (13 assertions)

Compiled `lib/game.ts` + `lib/scoring.ts` with `tsc` and ran Node
assertions (`ALL GAME-LOGIC ASSERTIONS PASSED`):

- `resolveRound(100, 101, up)` → win; `(100, 99, up)` → loss;
  `(100, 99, down)` → win; `(100, 100.01, up)` → push (< ±0.02%);
  null start/end price → void; start price 0 → void.
- `pointsForWin(100, safety 100, streak 0)` = 100 pts.
- `pointsForWin(1000, safety 40, streak 0)` = 600 pts (100×3×2).
- `pointsForWin(250, safety 60, streak 0)` = 225 pts (100×1.5×1.5).
- `pointsForWin(100, safety 100, streak 3)` = 150 pts (streak ×1.5).
- `pointsForWin(500, safety null, streak 0)` = 300 pts (unknown → ×1.5).
- Scorer reuse: big liquid token → safety 100; synthetic tiny token
  (price −60% 24h, −70% 7d, $500k mcap, $5k volume, $5k liquidity,
  1 pool) → safety **0/100**, 7 flags.

## 4. Browser interaction test — PASS (real game played)

`scripts/interaction-test.cjs` (Playwright, headless Chromium from the
Playwright cache, production build, 2026-12-10 11:40 UTC):

- Page loaded, `LIVE` badge shown, real SOL price rendered.
- Game started → ER session delegated (`mb-s1o1zr`), round 1/5,
  timer 0:59.
- Prediction locked: **$JUP DOWN $500** (script note: it clicked the
  2nd "Pick this token" button, which resolved to JUP because SOL's
  button text changes to "Picked for this round" once selected — the
  app behaved correctly for the click it received).
- ER moves logged with measured latency (1 ms local).
- "End game & commit" → round resolved on live prices:
  **Round 1: $JUP DOWN $500 · $0.200885 → $0.200885 (+0.000%) →
  PUSH (flat)**. Stake returned, bankroll stayed $10,000, score 0.
- Commit receipt rendered (`sessionId mb-s1o1zr`, `moves: 3`,
  `finalScore: 0`, `finalBankroll: 10000`, `roundsPlayed: 1`,
  `roundsWon: 0`, `network: "local-simulation"`, `onChainTx: null`).
- Leaderboard saved to localStorage: `#1 Player — 0/1 won · $10,000 —
  0 pts`.
- All 4 checks true: receipt, leaderboard entry, ER moves, round result.
- One console error during the run: a 404 for the missing favicon.
  Fixed by adding `app/icon.svg` (verified HTTP 200 afterwards).

## 5. Screenshots — viewed, real

All taken against the production build with live data, in headless
Chromium (Playwright cache), and viewed:

| File | Size | Shows |
| --- | --- | --- |
| `public/screenshots/01-market-board.png` | 1920×1080 | Live market board: SOL $59.90, BONK $0.00000189, JUP $0.200885, sparklines, safety 100/100, ER panel (idle), leaderboard (empty) |
| `public/screenshots/02-game-playing.png` | 1920×1574 (full page) | Game in progress: round 1/5, 0:59 left, "$JUP DOWN $500" locked, ER session "Delegated — session live", 2 moves |
| `public/screenshots/03-game-finished.png` | 1920×1939 (full page) | Finished game: round result PUSH, commit receipt JSON, ER "Undelegated — session closed", leaderboard #1 Player 0 pts |

## 6. What was NOT tested

- **No full 5-round game was played end-to-end** (5 × 60s + polling
  ≈ 6 minutes of wall-clock; the timer/resolution path is the same
  code exercised in §4 for round 1, plus the unit tests in §3). A
  full game should be played once during the build window for the
  demo video.
- **No on-chain ER flow** — there is none in this build by design
  (see `docs/MAGICBLOCK.md`). The Anchor draft is uncompiled.
- **No deployment** — tested on localhost only. Vercel (free tier)
  deploy is a build-window step.
