# Market Blitz — Submission Package (Solana Blitz v11)

**Status: IN WINDOW — updated 2026-12-15 evening Dhaka.**
`npm run build` passes (re-verified 2026-12-15 evening). In-window
commits: `0bfd726` added a live read-only MagicBlock devnet ER status
probe; `7d5ad3b` compiled the Anchor program against
ephemeral-rollups-sdk 0.18 (`market_blitz.so` 375 KB, IDL generated,
program `5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`) — deployment
is blocked only on devnet faucet funding (see
`docs/ER_ATTEMPT_2026-12-15.md` for the exact continuation). A demo
draft was recorded 2026-12-15 evening (real 60-second round, PUSH
flat, honest settlement; 62 s narrated edit); the final demo is
re-recorded after the devnet deploy so the ER panel shows live
endpoints and real transactions. The game session remains simulated
and labelled as such until the program is deployed and wired.

## Event (re-verified 2026-12-15 on build.magicblock.app + Luma)

- **Event:** Solana Blitz v11 — MagicBlock
- **Theme:** "Play the Market" — real-time onchain market experience;
  every project should use the MagicBlock stack
- **Build window:** 15 Dec 2026 16:00 – 22 Dec 2026 16:00 (GMT+6)
- **Prizes:** $15K total — Best Overall $7,500, Honorable Mentions
  $2,500 × 2, Community Award $2,500
- **Technical requirement:** every submission must integrate
  MagicBlock's Ephemeral Rollup **or VRF**; no public devnet/mainnet
  deployment requirement stated
- **Build-window rule:** no public rule found requiring commits inside
  the window; the page expressly welcomes Long Tail hackathon
  projects that fit the theme and use the MagicBlock stack. Any
  attestation may sit inside the login-gated form — check at submit
- **Format:** submission-only, online ("wherever you are"); no
  Bangladesh restriction stated; no interview found
- **Submit at:** https://build.magicblock.app/?stage=blitz&event=18#submit
  (form is behind Telegram login; demo-video platform not stated
  publicly — verify X link acceptance inside the form)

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
| Anchor program (compiled, SDK 0.18) | `programs/market-blitz/` | ✅ Compiled 2026-12-15; devnet deploy pending faucet |
| Interaction test | `scripts/interaction-test.cjs` | ✅ Passes |
| Demo video | `scripts/record-demo.cjs` | ✅ Draft recorded 2026-12-15; final re-record after devnet deploy |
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
- The Anchor program **compiles** (SDK 0.18, IDL generated) but is
  **not yet deployed** — say so if asked; update this line with the
  program ID and explorer links once the devnet deploy lands.
- All market data is live CoinGecko/GeckoTerminal; no prices are
  invented. Rounds with no fresh price resolve as void.
- Virtual money only: no wallet connection, no real trades, no funds
  moved.

## Prize / odds note (not a promise)

$15K total (Best Overall $7,500; two Honorable Mentions $2,500 each;
Community Award $2,500), verified 2026-12-15. No win is guaranteed.
Selection looks at idea originality, technical execution, demo
quality and community engagement — the real devnet ER integration
and a strong demo are what move this entry.
