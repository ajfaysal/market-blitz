# Market Blitz — MagicBlock Ephemeral Rollups research

Research date: **2026-12-10**. Sources are linked; figures below are
quoted from those sources as found on that date. Re-check before
submitting — MagicBlock's docs move fast.

## 1. What an Ephemeral Rollup is

From the official docs
([docs.magicblock.gg — Ephemeral Rollup](https://docs.magicblock.gg/pages/get-started/introduction/ephemeral-rollup)):

> MagicBlock leverages the Solana Virtual Machine's account-based
> structure and parallel execution. Users **lock one or multiple
> accounts** and temporarily shift state execution to a dedicated
> auxiliary layer — the **"ephemeral rollup" (ER)**.

Lifecycle (docs):

1. **State Delegation** — accounts are locked to an ER via the
   Delegation Program, specifying the ER validator.
2. **Sequencer Control** — the sequencer modifies state in the rollup;
   if constraints are violated, state is **forcefully reverted** and
   unlocked on L1.
3. **Parallel Read Access** — base-layer transactions can still read
   delegated accounts.
4. **State Commitment** — the operator commits ER state to the base
   layer when the program schedules a commit (validators do NOT commit
   automatically).
5. **Final Commitment and Undelegation** — state is committed and
   accounts undelegated via the Delegation Program.

Capabilities claimed by the docs: gasless transactions, faster block
times (~10ms in the rollup vs ~400ms on base Solana), scheduled
execution, no fragmentation (programs/assets stay on the base layer),
horizontal scaling, familiar tooling (Rust / Anchor / TypeScript).

## 2. Endpoints (public, no key, no account)

From the official Anchor guide
([docs.magicblock.gg — Ephemeral Rollups with Anchor](https://docs.magicblock.gg/pages/ephemeral-rollups-ers/how-to-guide/anchor))
and the MagicBlock dev skill:

| Use | Endpoint |
| --- | --- |
| Base layer (devnet) | `https://rpc.magicblock.app/devnet` (or `https://api.devnet.solana.com`) |
| ER (devnet) | `https://devnet.magicblock.app` |
| Magic Router (devnet, auto-selects validator) | `https://devnet-router.magicblock.app` |
| ER (mainnet) | `https://as.magicblock.app`, `https://eu.magicblock.app`, `https://us.magicblock.app`, router `https://router.magicblock.app` |
| Devnet validators | Asia `MAS1Dt9qreoRMQ14YQuhg8UTZMMzDdKhmkZMECCzk57`, EU `MEUGGrYPxKk17hCr7wpT6s8dtNokZj5U2L57vjYMS8e`, US `MUS3hc9TCw4cGC12vHNoYcCGzJG1txjgQLZWVoeNHNd`, TEE `FnE6VJT5QNZdedZPnCoLsARgBwoE6DeJNjBs2H1gySXA` |

No API key or account signup was found to be required for the devnet
ER endpoint. Status source of truth:
`https://status.magicblock.app/api/services`.

## 3. Fees — what an integration actually costs

From the official fees page
([docs.magicblock.gg — Ephemeral Rollup Fees, Commits, and Refunds](https://docs.magicblock.gg/pages/ephemeral-rollups-ers/introduction/fees-and-commit-economics))
and pricing page
([docs.magicblock.gg — Pricing](https://docs.magicblock.gg/pages/get-started/introduction/pricing)):

| What | Price | When |
| --- | --- | --- |
| Normal ER transaction | 0 SOL (current release) | — |
| One delegation session | 0.003 SOL | Taken from the Solana deposit at undelegation |
| Commits after the first | 0.001 SOL each | Taken from the deposit at undelegation |
| Live commits from commit 26 | 0.001 SOL per account | Taken immediately from the delegated fee payer |
| Without a delegated fee payer | commits 1–10 accepted; commit 11 fails | — |

**For this project:** a game = 1 session + 1 commit (at game end)
→ 0.003 SOL on mainnet. On **devnet that is free test SOL from the
faucet** — no real money is needed to build or demo the integration.
No paid credits, no paid account, no API key are required for devnet.

## 4. What this build does — and does NOT do

**Done (working, tested — updated 2026-12-17):**

- Full market game on live CoinGecko + GeckoTerminal data (see
  `docs/TEST_RESULTS.md` for real numbers).
- The Anchor program (`programs/market-blitz/`) is **deployed on
  Solana devnet**: `5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`
  (deploy tx
  [`4rDHCxQV…`](https://explorer.solana.com/tx/4rDHCxQVZHPP84jDLvmPRgwccQ43GYozuMJKfdkv9RfTeFCVNFC3i6pWqSptZkGM1tJFFMFXFa6bbWugtqx6N5zH?cluster=devnet)).
- A real session lifecycle has been executed end-to-end on the ER
  (proof session
  `6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS`):
  `initialize_session` → `delegate_session` (base) →
  `place_prediction` → `settle_round` + commit →
  `undelegate_session` (ER), then verified back on the base layer.
  Transaction links are in the README proof table and on the live
  site. A second round has since run and committed (bankroll
  $11,000, score 240, 2 rounds won at last check — the site reads
  the live values).
- The web panel reads the deployed program's session state live from
  both layers (`lib/er.ts`) and can run a real on-chain round from
  the browser (`lib/er-browser.ts`): throwaway devnet keypair →
  MagicBlock RPC airdrop → initialize → delegate → predict →
  settle on the live SOL price → commit → undelegate. Verified
  end-to-end in a headless browser on 2026-12-17.
- `scripts/devnet-er-test.mjs` runs the same lifecycle from Node
  with the Anchor client.

**Honest limits:**

- The 5-round browser game is local and virtual; it mirrors the ER
  lifecycle in the browser and is labelled that way. Browser game
  rounds do not write on-chain — the on-chain path is the explicit
  button above.
- `settle_round` receives the outcome (`won`, `points`) from the
  caller, resolved off-chain from the public CoinGecko price. The
  program records and commits it; it does not verify the price. A
  production build would verify a Pyth pull-feed inside the ER.
- Everything on-chain is devnet test value. No mainnet deployment,
  no real funds anywhere in this project.

## 5. How it got deployed (15–17 Dec)

Full log: `docs/ER_ATTEMPT_2026-12-15.md`.

1. ✅ Toolchain: Rust 1.85.0 + Solana 2.3.13 + Anchor 0.32.1; SBF
   builds use platform-tools v1.52 (rustc 1.89) because the bundled
   v1.48 cargo 1.84 cannot parse `edition2024` crates.
2. ✅ Program built against ephemeral-rollups-sdk 0.18
   (`#[ephemeral]`, `#[delegate]` / `#[commit]` contexts,
   `MagicIntentBundleBuilder`); IDL generated.
3. ✅ Funding unblocked: the MagicBlock devnet RPC
   (`https://rpc.magicblock.app/devnet`) serves `requestAirdrop`
   (1 SOL per request) even though the public Solana faucet routes
   were closed/drained.
4. ✅ Deployed to devnet (sbpf v3) and the full lifecycle executed
   and verified on both layers (see §4).
5. ✅ Frontend wired to the real program; static site published at
   https://ajfaysal.github.io/market-blitz/ — the ER panel shows
   live state, proof transactions, and the browser on-chain round.

Cost: **0 SOL real money** (devnet only).
