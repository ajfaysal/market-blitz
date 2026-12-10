# Market Blitz — Play the Market

A real-time Solana market prediction game built for **Solana Blitz v11
(MagicBlock)**, theme **"Play the Market"**. Prepared 2026-12-10; the
build window opens **15 Dec 2026** and submissions close **22 Dec 2026**
— this repo is submission-ready except for the items in
`SUBMISSION.md` (GitHub repo, deployment, demo video).

**Live demo (local):** `npm install && npm run build && npm run start`
→ http://localhost:3000

## The game

Five 60-second rounds. Pick a token (**SOL, BONK, JUP**), call **UP** or
**DOWN**, stake virtual money ($100 / $250 / $500 / $1,000). Each round
settles on the **live CoinGecko price** at round start vs round end:

- Right call: stake back + points.
- Wrong call: lose the stake.
- Move under ±0.02%: push, stake returned.
- No fresh price: round void, stake returned — never resolved on stale
  or guessed data.

Points: `100 × stake multiplier × risk multiplier × streak bonus`
(stake $100→×1, $250→×1.5, $500→×2, $1,000→×3; riskier token = more
points; 3+ wins in a row = ×1.5). Virtual money only — no wallet, no
real trades, no funds moved. Not financial advice.

## Live data — no API key required

- **Prices / market cap / volume / 24h & 7d change:** CoinGecko public
  API (`/coins/markets` + `/market_chart`), one call for all three
  tokens. No key needed; an optional `COINGECKO_API_KEY` is honoured
  if set, never hardcoded.
- **On-chain liquidity / pools:** GeckoTerminal (public API).
- **Risk scores:** the Long Tail Lens scorer (`lib/scoring.ts`,
  reused verbatim), computed only from the live figures above.
  Mint/freeze authority is reported as "not verified via available
  data" — never inferred.
- **Memo:** a plain-English memo per token (`lib/memo.ts`, adapted
  from Long Tail Lens `lib/agent.ts`); every figure cited to its
  CoinGecko source.
- **Server cache:** 30s in `/api/markets`, so upstream calls stay at
  most ~4 per 30s no matter how often the client polls.

## MagicBlock Ephemeral Rollups — simulated in this build

The app shows an **Ephemeral Rollup session panel** that mirrors the
real ER lifecycle (delegate → fast moves → commit → undelegate) with
measured move latency and a JSON commit receipt. **It is clearly
labelled SIMULATED and runs locally in the browser: no account is
delegated on Solana and no transaction is sent.** The real integration
is documented in `docs/MAGICBLOCK.md`, with a draft Anchor program in
`programs/market-blitz/` (uncompiled — no Rust toolchain on the prep
machine). The devnet ER endpoints are public (no key, no account):
`https://devnet.magicblock.app`, router
`https://devnet-router.magicblock.app`; devnet SOL is free from the
faucet. Mainnet fees (for reference): 0.003 SOL per session,
0.001 SOL per commit after the first.

## Project layout

```
app/                  Next.js 14 app (page, layout, /api/markets)
components/           TokenCard, ErSessionPanel, Leaderboard, Sparkline
lib/                  coingecko.ts, scoring.ts, memo.ts, game.ts, types.ts
programs/market-blitz Anchor program — DRAFT, uncompiled (see its README)
public/screenshots/   Real screenshots (1920x1080 + full-page), viewed
scripts/              interaction-test.cjs (Playwright: plays a real game)
docs/                 TEST_RESULTS.md, MAGICBLOCK.md
DEMO_SCRIPT.md        ≤3 min demo narration
SUBMISSION.md         Submission package for the 15 Dec window
```

## Run it

```bash
npm install
npm run build     # must pass
npm run start     # http://localhost:3000
```

## Tests

```bash
node scripts/interaction-test.cjs   # needs the prod server on :3000
```

See `docs/TEST_RESULTS.md` for the real results (live prices, game-logic
assertions, interaction test, screenshots).

## Credits

Built by MD Faysal Howlader (GitHub `ajfaysal`, Superteam `DevFaysal`,
X `@0xFaysalAI`) for Solana Blitz v11. Pricing/risk code reused from
[Long Tail Lens](../long-tail/) (CoinGecko API × Solana). Data by
[CoinGecko](https://www.coingecko.com) and
[GeckoTerminal](https://www.geckoterminal.com).
