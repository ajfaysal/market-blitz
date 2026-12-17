# Market Blitz — Submission Package (Solana Blitz v11)

**Status: IN WINDOW — updated 2026-12-17 Dhaka.**
`npm run build` and `npm run build:pages` pass. Rules re-verified
2026-12-16 against the official Luma page: prizes are $1,000 USDC
total (not $15K — corrected below), and live ER explorer proof is
effectively required.

**Devnet ER integration is LIVE (2026-12-17):** the Anchor program
is deployed on Solana devnet
(`5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`, deploy tx
`4rDHCxQV…`) and a full session lifecycle has been executed and
verified on both layers (proof session
`6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS`; tx table in
`README.md`). Funding came from `requestAirdrop` on the MagicBlock
devnet RPC. The static site is published at
**https://ajfaysal.github.io/market-blitz/** — the ER panel shows
live on-chain state, the proof transactions, and a "Run a real
on-chain round" button (verified end-to-end headlessly 2026-12-17).
The 5-round browser game remains local/virtual and is labelled as
such. A demo draft was recorded 2026-12-15 evening; the final demo
should be re-recorded against the live site so the ER panel shows
real transactions.

## Event (re-verified 2026-12-16 on the official Luma page + build.magicblock.app)

- **Event:** Solana Blitz v11 — MagicBlock
- **Theme:** "Play the Market" — Entertainment Finance: real
  ownership with game mechanics on top
- **Build window:** 15 Dec 2026 18:00 – 22 Dec 2026 18:00
  Singapore time (UTC+8) = 15–22 Dec 16:00 Asia/Dhaka (official
  Luma listing)
- **Prizes:** **$1,000 USDC total — 1st $500, 2nd $250, 3rd $150,
  Wizardio's Choice $100** (official Luma page, re-verified
  2026-12-16). ⚠️ An earlier draft of this file said $15K — that was
  wrong (another event's pool); do not use it anywhere.
- **Technical requirement:** the official v11 text says "Build with
  anything in the MagicBlock stack, including … zero-fee
  transactions, VRF and privacy". The Blitz series rule and its
  proof-of-work submission expect a demonstrable Ephemeral Rollup
  integration evidenced by explorer proof (deployed program +
  transaction links); v10 expressly required ER or VRF. Treat live
  devnet ER transactions as effectively required: a simulated-only
  panel risks being judged as not integrated.
- **Build-window rule:** no public rule found requiring commits inside
  the window; the Luma page expressly welcomes CoinGecko Long Tail
  hackathon projects that fit the theme and use the MagicBlock
  stack. Any attestation may sit inside the login-gated form —
  check at submit
- **Format:** submission-only, online ("wherever you are"); no
  Bangladesh restriction found in public sources; no interview found
- **Submit at:** https://build.magicblock.app/?stage=blitz&event=18#submit
  (form is behind Telegram login; its exact fields and demo-video
  platform/length rules are not public — verify X link acceptance
  inside the form at submit time)

## Project

- **Name:** Market Blitz — Play the Market
- **Tagline:** A real-time Solana market prediction game: call SOL,
  BONK & JUP up or down in 60-second rounds, settled on live
  CoinGecko prices, with risk scores and a MagicBlock Ephemeral
  Rollup session design.
- **Builder:** DevFaysal — GitHub `ajfaysal`, Superteam
  `DevFaysal` (https://superteam.fun/earn/t/DevFaysal), X `@0xFaysalAI`
- **Stack:** Next.js 14 + TypeScript + Tailwind; CoinGecko public API
  (no key) + GeckoTerminal; Long Tail Lens pricing/risk code reused
  (`lib/coingecko.ts`, `lib/scoring.ts`, memo adapted from `lib/agent.ts`).
- **Local repo:** `~/workspace/hackathons/solana-blitz/`
  (git repo, main branch, clean tree — see below)

## What's in the package

| Item | Location | Status |
| --- | --- | --- |
| Working app (`npm run build` passes) | `app/`, `components/`, `lib/` | ✅ Done, tested with live data |
| README | `README.md` | ✅ |
| Demo script (≤3 min) | `DEMO_SCRIPT.md` | ✅ |
| Test results (real numbers) | `docs/TEST_RESULTS.md` | ✅ |
| MagicBlock research + ER plan | `docs/MAGICBLOCK.md` | ✅ |
| Screenshots (viewed) | `public/screenshots/01–03` | ✅ |
| Anchor program (SDK 0.18) | `programs/market-blitz/` | ✅ **Deployed on devnet 2026-12-17; lifecycle executed + verified** |
| ER proof transactions | `README.md` proof table + live site ER panel | ✅ Explorer links (base + ER customUrl format) |
| Interaction test | `scripts/interaction-test.cjs` | ✅ Passes |
| Demo video | `scripts/record-demo.cjs` | ✅ Draft recorded 2026-12-15; final re-record against live site pending |
| Public GitHub repo | https://github.com/ajfaysal/market-blitz | ✅ Live since 2026-12-10 |
| Live deployment | https://ajfaysal.github.io/market-blitz/ | ✅ **Published 2026-12-17 (GitHub Pages, static export)** |
| Submission on build.magicblock.app | — | ⏳ **15 Dec, after re-checking the page** |

## Remaining steps (build window, 15–22 Dec)

1. **Re-check the official page** (prizes, theme, rules, eligibility
   for Bangladesh) — the shortlist's figures were verified 2026-12-10
   but aggregators have quoted Blitz prizes differently before.
2. ~~Create the GitHub repo~~ **Done** — https://github.com/ajfaysal/market-blitz is live (2026-12-10).
3. ~~Deploy~~ **Done** — live at https://ajfaysal.github.io/market-blitz/ (GitHub Pages static export, 2026-12-17).
4. **Record the demo video** (≤3 min) following `DEMO_SCRIPT.md`,
   playing at least one full round live. Upload to X (@0xFaysalAI) only,
   never YouTube — standing rule; verify the form accepts an X link on 15 Dec.
5. ~~Land the real devnet ER integration~~ **Done 2026-12-17** —
   program deployed, lifecycle executed and verified on both
   layers, explorer proof in `README.md`, client wired (live panel
   + browser on-chain round). No real money spent (devnet only).
6. **Submit** on https://build.magicblock.app/ with: repo URL, live
   demo URL, demo video URL, short description. Ask **at
   submission time** for anything only the builder can supply (e.g. payout
   wallet address, contact email) — per standing rule.
7. **Do NOT submit early** and do not pay for anything (no paid
   credits, accounts, or deployments).

## Honesty notes for the submission form

- The Anchor program is **deployed on Solana devnet** and a real
  ER lifecycle has been executed — program ID and explorer proof in
  `README.md`. It is devnet test value only; do not describe it as
  mainnet.
- The 5-round browser game is local and virtual, labelled as such;
  the on-chain path is the explicit "Run a real on-chain round"
  button (throwaway devnet keypair). The settle outcome is resolved
  off-chain from the public CoinGecko price and passed to the
  program — a production build would verify a Pyth pull-feed inside
  the ER. Say this plainly if asked.
- All market data is live CoinGecko/GeckoTerminal; no prices are
  invented. Rounds with no fresh price resolve as void.
- Virtual money in the game, test value on devnet: no real trades,
  no real funds moved.

## Prize / odds note (not a promise)

$1,000 USDC total (1st $500; 2nd $250; 3rd $150; Wizardio's Choice
$100), verified on the official Luma page 2026-12-16. No win is
guaranteed. Judging weights creativity, technical depth and how
clearly the project shows real-time Solana — the live devnet ER
integration (with explorer proof) and a strong demo are what move
this entry.
