# Market Blitz — Demo Script (≤ 3 minutes)

Target: under 3 minutes, ~400 words of narration. Record the screen
at 1920×1080 while playing one game (or the first round + the commit
flow). No face cam needed; voiceover only.

## 0:00–0:20 — Hook + what it is

> "This is Market Blitz — Play the Market. It's a real-time prediction
> game on Solana: you call SOL, BONK and JUP up or down in sixty-second rounds, and every round settles
> on the live market price. No wallet, no real money — virtual
> bankroll, real data."

On screen: the live market board (SOL, BONK, JUP with prices,
sparklines and safety scores). Point at the LIVE badge.

## 0:20–0:50 — Live data, no fakes

> "Everything here is live from CoinGecko — price, market cap,
> volume, 24-hour chart. Each token also gets a safety score from the
> same risk scorer I built for Long Tail Lens, and a sourced memo.
> Nothing is invented: if the API doesn't return a figure, the app
> says it's unknown instead of guessing."

On screen: open a token Memo; show the CoinGecko / GeckoTerminal
source links.

## 0:50–1:40 — Play one round

> "I start a game — that opens an Ephemeral Rollup session — pick
> Jupiter, call DOWN, stake five hundred virtual dollars, and lock it
> in. The round runs sixty seconds against the live price. Riskier
> tokens pay more points, and a three-win streak pays a bonus."

On screen: click Start game, pick JUP, DOWN, $500, Lock prediction.
Show the ER session panel: "Delegated — session live", moves with
latency. Cut or speed up the 60-second wait in editing; show the
timer hitting 0:00 and the round result (win/loss/push with the
start → end price).

## 1:40–2:30 — Settle + commit

> "When the game ends, the session commits: a receipt with the final
> score and bankroll, and the score lands on the local leaderboard.
> The on-chain half is real: an Anchor program on Solana devnet
> delegates the game-session account to a MagicBlock Ephemeral
> Rollup, runs predictions gasless inside it, and commits the final
> score back to Solana — here are the live transactions."
>
> [Fallback narration if the devnet deploy did not land — use
> instead, honestly: "In this build the rollup session is simulated
> locally — the panel says so. The Anchor program is compiled
> against the MagicBlock SDK and sits in the repo; its devnet
> deployment is pending faucet funding."]

On screen: End game & commit → commit receipt JSON → leaderboard.
Briefly show `docs/MAGICBLOCK.md` and `programs/market-blitz/`.

## 2:30–2:55 — Close

> "Market Blitz: live Solana market data, sixty-second rounds, and a
> real-time session design built for MagicBlock Ephemeral Rollups.
> Code, tests and screenshots are in the repo. Thanks for watching."

On screen: repo README / final board.

## Recording notes

- Record against the production build (`npm run build && npm run start`).
- Play at least one full round live so the resolution is real, not staged.
- If a round resolves as PUSH (flat price), say so on camera — it proves
  the settlement is honest.
- Keep the ER "SIMULATED" label visible whenever the session panel is
  on screen; do not crop it out.
