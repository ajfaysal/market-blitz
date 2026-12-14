# Market Blitz — Submission Package (Solana Blitz v11)

**Status: PREPARED 2026-12-10 — DO NOT SUBMIT BEFORE 15 DEC 2026.**
Evening check 2026-12-14 (~20:16–20:18 Dhaka): `npm run build` passes;
event page still shows "No open events to submit to right now" (window
opens 15 Dec as expected); display-name credits fixed to DevFaysal in
README, this file and the app footer (push pack:
`~/workspace/proactivity/name-fix-2026-12-14/`).
The build window opens 15 Dec 2026 and submissions close 22 Dec 2026.
The official page (https://build.magicblock.app/) showed
"No open events to submit to right now" when checked on 2026-12-10 —
consistent with the window not being open yet. **Re-check the page on
15 Dec before submitting.**

## Event (re-verified 2026-12-10)

- **Event:** Solana Blitz v11 — MagicBlock
- **Theme:** "Play the Market"
- **Build window:** 15–22 Dec 2026
- **Prizes:** $1,000 USDC total — 1st $500, 2nd $250, 3rd $150,
  Wizardio's Choice $100 (4 winners)
- **Format:** submission-only, solo/small teams, online. No interview
  found in the rules.
- **Submit at:** https://build.magicblock.app/ (re-check on 15 Dec)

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
| Anchor program draft (uncompiled) | `programs/market-blitz/` | ✅ Draft, labelled as such |
| Interaction test | `scripts/interaction-test.cjs` | ✅ Passes |
| Demo video | — | ⏳ **To record in the build window** (script ready) |
| Public GitHub repo | https://github.com/ajfaysal/market-blitz | ✅ Live since 2026-12-10 |
| Live deployment (Vercel free tier) | — | ⏳ **To deploy in the build window** |
| Submission on build.magicblock.app | — | ⏳ **15 Dec, after re-checking the page** |

## Remaining steps (build window, 15–22 Dec)

1. **Re-check the official page** (prizes, theme, rules, eligibility
   for Bangladesh) — the shortlist's figures were verified 2026-12-10
   but aggregators have quoted Blitz prizes differently before.
2. ~~Create the GitHub repo~~ **Done** — https://github.com/ajfaysal/market-blitz is live (2026-12-10).
3. **Deploy** to Vercel free tier (or equivalent free host) and add the
   live URL here.
4. **Record the demo video** (≤3 min) following `DEMO_SCRIPT.md`,
   playing at least one full round live. Upload to X (@0xFaysalAI) only,
   never YouTube — standing rule; verify the form accepts an X link on 15 Dec.
5. **Optional, high-value:** implement the real devnet ER integration
   per `docs/MAGICBLOCK.md` §5 (Anchor program compile + devnet
   deploy + client wiring). Only devnet SOL (free faucet) is needed —
   no real money. If it doesn't compile in time, submit the current
   build honestly as-is; the simulated panel is already labelled.
6. **Submit** on https://build.magicblock.app/ with: repo URL, live
   demo URL, demo video URL, short description. Ask **at
   submission time** for anything only the builder can supply (e.g. payout
   wallet address, contact email) — per standing rule.
7. **Do NOT submit early** and do not pay for anything (no paid
   credits, accounts, or deployments).

## Honesty notes for the submission form

- The Ephemeral Rollup session in this build is **simulated locally**
  and labelled as such in the UI, README and `docs/MAGICBLOCK.md`.
  Do not describe it as a live on-chain integration.
- The Anchor program is a **draft, uncompiled** — say so if asked.
- All market data is live CoinGecko/GeckoTerminal; no prices are
  invented. Rounds with no fresh price resolve as void.
- Virtual money only: no wallet connection, no real trades, no funds
  moved.

## Prize / odds note (not a promise)

$1,000 USDC total, 4 winners. No win is guaranteed. This is a
one-week build with a small, focused scope — the realistic target is
a placed finish or Wizardio's Choice.
