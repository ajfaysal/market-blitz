# Market Blitz — Play the Market

A real-time Solana market prediction game. Call SOL, BONK and JUP up
or down in 60-second rounds, stake virtual money, and settle every
round on the **live CoinGecko price** — no real trades, no real funds
moved. Its Anchor program is live on Solana devnet with MagicBlock
Ephemeral Rollups (proof below).

**▶ Play it live: https://ajfaysal.github.io/market-blitz/**

Local: `npm install && npm run build && npm run start`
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
- **Fetching:** the browser calls CoinGecko/GeckoTerminal directly
  (`lib/markets-client.ts`, sparklines cached 2 min client-side), so
  the static site needs no server. `/api/markets` remains as a
  server-side fallback on server deployments (30s cache).

## MagicBlock Ephemeral Rollups — live on Solana devnet

The Anchor program (`programs/market-blitz/`, ephemeral-rollups-sdk
0.18) is **deployed on Solana devnet** and a real session lifecycle
has been executed against it. The site's ER panel reads the session
account live from both layers every 15s, and its **"Run a real
on-chain round"** button executes the full lifecycle from your
browser with a throwaway devnet keypair (airdrop → initialize →
delegate → predict in the ER → settle + commit → undelegate).

- **Program:** [`5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`](https://explorer.solana.com/address/5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj?cluster=devnet)
- **Proof session:** [`6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS`](https://explorer.solana.com/address/6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS?cluster=devnet)
  (live state on the site; 2 rounds played, 2 won at last check)

Executed lifecycle proof:

| Step | Layer | Transaction |
| --- | --- | --- |
| Program deploy | Solana devnet | [`4rDHCxQV…`](https://explorer.solana.com/tx/4rDHCxQVZHPP84jDLvmPRgwccQ43GYozuMJKfdkv9RfTeFCVNFC3i6pWqSptZkGM1tJFFMFXFa6bbWugtqx6N5zH?cluster=devnet) |
| `initialize_session` | Solana devnet | [`5Aojcgt…`](https://explorer.solana.com/tx/5Aojcgtrow68qKq2bvYr9XCB4mi5oZhSpU4vgULbRwq76ghkVpKvcPTUYB8hfLMuTwDhbc7PaaJShz9v9vMgeEFB?cluster=devnet) |
| `delegate_session` | Solana devnet | [`2puj4bP…`](https://explorer.solana.com/tx/2puj4bPBGWNnbbt6BnEgKE7pemfLGGERszncm1MMSpgjVQ6nbAkWPPeBY8t62h995hTmkiqoQbeDCTZBipLpv1HC?cluster=devnet) |
| `place_prediction` | Ephemeral Rollup | [`WAcGx3Z…`](https://explorer.solana.com/tx/WAcGx3Zst2kEWCQ9ptwyPDd4xPnJLwtjxErS22o6HR6NnENFtBo2BsRLwg1ekGoJSExvcopJDKxpCirhDhk41Su?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app) |
| `settle_round` + commit | Ephemeral Rollup | [`B6rCtWA…`](https://explorer.solana.com/tx/B6rCtWAPwuyvjqPzSiUyNg74g6oMgFfw1TCt3qtxF9auLgSMZq2e1r94eT1R1KC9d3FbwxfNrPgt85CKDCdbfdH?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app) |
| `undelegate_session` | Ephemeral Rollup | [`3gJS2NX…`](https://explorer.solana.com/tx/3gJS2NXAFuPnW77hsDYDgJ8Cc39EkXzRvr3G7WprbDMSjRLsuCBey92TET2WsbnhqRr2oBXqemhXB5dJNZfeaHzZ?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app) |

Honest scope: the 5-round browser game itself is local and virtual
(labelled as such in the UI); the on-chain path is the button above
plus `scripts/devnet-er-test.mjs`. The settle outcome is resolved
off-chain from the public CoinGecko price and passed to the program,
which records and commits it — a production build would verify a
Pyth pull-feed inside the ER. Everything on-chain is devnet test
value. Full detail: `docs/MAGICBLOCK.md`.

## Project layout

```
app/                  Next.js 14 app (page, layout, /api/markets, /api/er-status)
components/           TokenCard, ErSessionPanel, Leaderboard, Sparkline, Nav
lib/                  coingecko, scoring, memo, game, types,
                      markets-client (browser data), er (live devnet reads),
                      er-browser (browser on-chain round)
programs/market-blitz Anchor program — deployed on devnet (see above)
scripts/              devnet-er-test.mjs (full ER lifecycle),
                      build-pages.sh (static site -> docs/),
                      interaction-test.cjs (Playwright: plays a real game)
docs/                 static site output + TEST_RESULTS.md, MAGICBLOCK.md
```

## Run it

```bash
npm install
npm run build        # server build (keeps /api routes)
npm run start        # http://localhost:3000
npm run build:pages  # static export into docs/ (GitHub Pages)
node scripts/devnet-er-test.mjs   # full ER lifecycle on devnet
```

## Tests

```bash
node scripts/interaction-test.cjs   # needs the prod server on :3100
```

See `docs/TEST_RESULTS.md` for the real results (live prices, game-logic
assertions, interaction test, screenshots).

## Credits

Built by DevFaysal (GitHub `ajfaysal`, Superteam `DevFaysal`,
X `@0xFaysalAI`). Pricing/risk code reused from
[Long Tail Lens](../long-tail/) (CoinGecko API × Solana). Data by
[CoinGecko](https://www.coingecko.com) and
[GeckoTerminal](https://www.geckoterminal.com).
