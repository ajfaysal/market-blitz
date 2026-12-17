# Market Blitz — Submission Pack (Solana Blitz v11)

Prepared 2026-12-17. Everything below is verified live. Deadline:
**Tue 22 Dec 2026, 16:00 Asia/Dhaka** (18:00 SGT). Internal cutoff:
22 Dec 12:00 Dhaka. Prizes: $1,000 USDC total (1st $500, 2nd $250,
3rd $150, Wizardio's Choice $100), paid in USDC on Solana to the
connected wallet.

## Submit route

- Luma (free registration, expected/possibly gating):
  https://luma.com/9psgd8hp
- Submission form: https://build.magicblock.app/?event=18&stage=blitz
  (submit anchor: https://build.magicblock.app/?stage=blitz#submit)
- Login: Telegram. First check after login: v11 must appear as an
  open event under Submit / Proof of Work. (Logged-out pages show
  "No open events to submit to right now" — expected pre-login state;
  if it persists after login, escalate in the MagicBlock Builders
  Telegram group the same day.)

## Form fields — copy-paste ready

**Project name**
```
Market Blitz — Play the Market
```

**Tagline / one-liner**
```
Call SOL, BONK & JUP up or down in 60-second rounds, settled on live prices — with game sessions running on MagicBlock Ephemeral Rollups.
```

**Description (short)**
```
Market Blitz is a real-time Solana market prediction game. Pick SOL, BONK or JUP, call UP or DOWN, stake virtual money, and every 60-second round settles on the live CoinGecko price. Riskier tokens pay more points, streaks pay a bonus, and rounds with no fresh price resolve as void — never on guessed data. The game-session account lives on Solana devnet and is delegated to a MagicBlock Ephemeral Rollup: predictions run gasless inside the rollup, settlement commits the score back to Solana, and the session undelegates at game end. The live site lets anyone run a real on-chain round from the browser and inspect every transaction.
```

**Description (long / details)**
```
Market Blitz — Play the Market is an Entertainment Finance game built for real-time Solana.

THE GAME: Five 60-second rounds. Pick a token (SOL, BONK, JUP), call UP or DOWN, stake virtual money ($100-$1,000). Each round settles on the live CoinGecko price at round start vs round end: right call = stake back + points, wrong call = lose the stake, a move under ±0.02% = push (stake returned), no fresh price = void. Points = 100 × stake multiplier × risk multiplier × streak bonus. Every token carries a safety/risk score computed from live market data and a sourced plain-English memo. Virtual money only — no real trades, no funds moved.

THE EPHEMERAL ROLLUP INTEGRATION (live on Solana devnet): An Anchor program (ephemeral-rollups-sdk 0.18) owns one game-session PDA per player. initialize_session creates it on the base layer; delegate_session delegates it to a MagicBlock Ephemeral Rollup; place_prediction runs inside the rollup (gasless, ~10-50ms blocks); settle_round applies the price-resolved outcome and commits the state back to Solana via MagicIntentBundleBuilder; undelegate_session performs the final commit and restores base-layer ownership. Two full lifecycles have been executed and committed on devnet (session state: bankroll 11,000, score 240, 2 rounds played / 2 won), and the live website's "Run a real on-chain round" button executes the same lifecycle from any visitor's browser with a throwaway devnet wallet — every transaction link is shown as it lands.

HONEST LIMITS: Round outcomes are resolved off-chain from CoinGecko prices and passed to settle_round (the production path is a Pyth pull-feed verified inside the rollup, noted in the program docs). The browser game rounds are virtual/local; the on-chain session lifecycle is real and explorer-verifiable. Devnet only; no mainnet funds anywhere.

STACK: Next.js 14 + TypeScript + Tailwind (static GitHub Pages build + server build), Anchor 0.32 program, CoinGecko + GeckoTerminal live data (no API key), MagicBlock devnet ER (base https://rpc.magicblock.app/devnet, ER https://devnet.magicblock.app).
```

**GitHub repo (Proof of Work)**
```
https://github.com/ajfaysal/market-blitz
```

**Live demo URL**
```
https://ajfaysal.github.io/market-blitz/
```

**Demo video**
- GitHub release (stable link): https://github.com/ajfaysal/market-blitz/releases/tag/demo-v1
- Direct file: https://github.com/ajfaysal/market-blitz/releases/download/demo-v1/market-blitz-demo.mp4
- X post: owner uploads with this caption (276 chars):
```
Market Blitz — call SOL, BONK & JUP up or down in 60-second rounds, settled on live prices. Real-time prediction game with risk scores, a leaderboard, and game sessions running on MagicBlock Ephemeral Rollups. Virtual money only. Code: https://github.com/ajfaysal/market-blitz
```
No public demo-platform rule exists; if the form rejects the release/X
link, stop and ask the owner (no other upload route is pre-approved).

**Explorer proof of ER integration (paste as the proof field / links)**

Program: `5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`
https://explorer.solana.com/address/5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj?cluster=devnet

Deploy tx:
https://explorer.solana.com/tx/4rDHCxQVZHPP84jDLvmPRgwccQ43GYozuMJKfdkv9RfTeFCVNFC3i6pWqSptZkGM1tJFFMFXFa6bbWugtqx6N5zH?cluster=devnet

Game-session PDA: `6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS`
https://explorer.solana.com/address/6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS?cluster=devnet

Round 1 lifecycle:
- initialize_session: https://explorer.solana.com/tx/5Aojcgtrow68qKq2bvYr9XCB4mi5oZhSpU4vgULbRwq76ghkVpKvcPTUYB8hfLMuTwDhbc7PaaJShz9v9vMgeEFB?cluster=devnet
- delegate_session: https://explorer.solana.com/tx/2puj4bPBGWNnbbt6BnEgKE7pemfLGGERszncm1MMSpgjVQ6nbAkWPPeBY8t62h995hTmkiqoQbeDCTZBipLpv1HC?cluster=devnet
- place_prediction (ER): https://explorer.solana.com/tx/WAcGx3Zst2kEWCQ9ptwyPDd4xPnJLwtjxErS22o6HR6NnENFtBo2BsRLwg1ekGoJSExvcopJDKxpCirhDhk41Su?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app
- settle_round + commit (ER): https://explorer.solana.com/tx/B6rCtWAPwuyvjqPzSiUyNg74g6oMgFfw1TCt3qtxF9auLgSMZq2e1r94eT1R1KC9d3FbwxfNrPgt85CKDCdbfdH?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app
- undelegate_session (ER): https://explorer.solana.com/tx/3gJS2NXAFuPnW77hsDYDgJ8Cc39EkXzRvr3G7WprbDMSjRLsuCBey92tET2WsbnhqRr2oBXqemhXB5dJNZfeaHzZ?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app

Round 2 lifecycle:
- delegate_session: https://explorer.solana.com/tx/5wKnE63Pv4RxQ5tRFCSHu4VBH2ovX6TcapyhWZvFvGvRrJP8MFaGHXEPV5Ky7fV7eEYtqW77PuNvs2X6bXJ1YYjp?cluster=devnet
- place_prediction (ER): https://explorer.solana.com/tx/4nMY4UtGKMCMfDFJKTBDeGU6NZm248hKGsrYyCvxo5rNxBUkGNim7vsT7LqGcktwNHa66HTsJEULGb7ptkktpRE8?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app
- settle_round + commit (ER): https://explorer.solana.com/tx/3Twz5nzfZcdDs6YqWFUkZvLbcW82G4eSv9L45aJUah37aqP2hnQJXH8WDgv5kUYieqKNShQ5fnM3HNuwcBZtEmew?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app
- undelegate_session (ER): https://explorer.solana.com/tx/3xatUrAdcG4FmLprfGL3s4oHyE6FNovGRXq9EwDXXLP9972r8jeiuqmAQggPrSiPR5eczDgGh9WqxpmX8k3TxUaF?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app

Browser-run round (recorded in the demo video, wallet BQRN7fHS…):
- initialize: https://explorer.solana.com/tx/RheJZ5oYvCzfjRgREaPnJVkCGGYRMteDvNQp7kUXHetKDm5jxQ8G8gi9BjtezTwZ4AGPEPPK4EasvV5Y8JT9n9e?cluster=devnet
- delegate: https://explorer.solana.com/tx/vNxJrpKWsMocBukAUERkdE2dMoo3nafM8YBeEWyYmJLrVZspG7ypu1oyFfSqeuPjCxK8f2ssUb6f1VahK53gwn9?cluster=devnet
- place_prediction (ER): https://explorer.solana.com/tx/9AHZUimMNCJLWtPhwyjFnC8SKphtDPmd5veUF2S5WmjDftCjk9uqaHBDC8vYzx5ukaF3ZkKebv8GqMWWoBRVY3Y?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app
- settle_round + commit (ER): https://explorer.solana.com/tx/57y2UcP5jmyaUrsYoZFCvtyRLBweXgWjr6Dsj2aJ7HxPzZQwi4yFYio7G6jjBXMEAewCRz2P5QtfFCMyie2oPguR?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app
- undelegate (ER): https://explorer.solana.com/tx/63X9Dkf2HiUtiGnWQoztw2P94Sz7hWoMJSzNK187uYz9zYquT3s5C4H1tcTpNfhPVh1XNFyx6wmThJcu6YsRW2Fp?cluster=custom&customUrl=https%3A%2F%2Fdevnet.magicblock.app

Final committed session state (read from chain 2026-12-17):
bankroll 11,000 · score 240 · rounds played 2 · rounds won 2.
Reproduce locally: `node scripts/devnet-er-test.mjs` (wallet funded
via https://rpc.magicblock.app/devnet requestAirdrop).

**Builder profile fields**
- Name / identity: DevFaysal
- Roles: Engineering (add Founder only if multi-select allows both)
- Country: Bangladesh
- Proof-of-work link: https://github.com/ajfaysal/market-blitz
- Team: Solo — DevFaysal
- X: @0xFaysalAI · GitHub: ajfaysal · Telegram: @ajfaysal

**Payout wallet**
Connect the owner's durable Solana wallet when the form asks
(prizes go to the connected address). Owner's Solana address on
record: `8bBUwye3hGiZaJwtvA4rZcGHiT3wg9U64K3SVDckAgWN` — confirm
with the owner at connect time; do not connect the devnet deploy
wallet (9TWw1e89…).

## Submission session — exact steps

1. Owner: register on Luma (free) — https://luma.com/9psgd8hp
2. Owner: Telegram login at https://build.magicblock.app/?event=18&stage=blitz
3. Complete builder profile with the fields above.
4. Confirm v11 appears under Submit / Proof of Work. If not, stop
   and escalate in the Builders Telegram group.
5. Fill the submission form from this pack (name, tagline,
   description, GitHub, live URL, demo video link, explorer proof).
6. Read any attestation/terms text verbatim before agreeing —
   nothing public confirms an in-window-work attestation; the ER
   integration and live site were built inside the 15–22 Dec window,
   and pre-built Long Tail code reuse is expressly welcomed by the
   official page.
7. Connect the payout wallet (owner confirms address).
8. Owner: post the demo video on X with the caption above; paste
   the X post URL into the form if it asks for a social/demo link
   (release link is the fallback demo URL).
9. Submit. Screenshot the confirmation. Winners are announced on X
   roughly 3–6 days after the deadline (past-edition pattern).

## Verification evidence on file

- Route verification: SUBMISSION-ROUTE-VERIFICATION.md
- ER test script (fixed): scripts/devnet-er-test.mjs
- Demo QC: demo/QC-NOTE.md (71.6 s, 0 frozen segments ≥2 s,
  longest silence 1.71 s, −16.03 LUFS)
- Screenshots: public/screenshots/04–09 (live site desktop/mobile,
  on-chain round)
- Interaction test: scripts/interaction-test.cjs (passing)
