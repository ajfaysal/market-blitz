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

**Done (working, tested):**

- Full market game on live CoinGecko + GeckoTerminal data (see
  `docs/TEST_RESULTS.md` for real numbers).
- An ER session panel that mirrors the real lifecycle locally and
  labels itself **SIMULATED** everywhere: delegate → moves with
  measured latency → commit receipt (JSON, `network:
  "local-simulation"`, `onChainTx: null`) → undelegate.
- A draft Anchor program (`programs/market-blitz/`) showing the
  intended on-chain design: `initialize_session`,
  `delegate_session`, `place_prediction` (`#[ephemeral]`),
  `settle_round` (commit), `undelegate_session`.

**NOT done (honestly):**

- No Anchor program is compiled or deployed. There is no Rust /
  Anchor toolchain on the prep machine (`rustc`/`cargo` not found),
  so the program is a draft, marked as such in its README and in
  `lib.rs`.
- No account is delegated on Solana, no transaction is sent, no
  wallet is connected. The game settles rounds off-chain on live
  CoinGecko prices (the same data the UI shows).
- The `place_prediction` / `settle_round` flow is therefore a
  simulation of the ER UX, not an ER integration. Nothing in the UI
  or docs claims otherwise.

## 5. Build-window plan (15–22 Dec) to make it real

1. Install Rust 1.85.0 + Solana 2.3.13 + Anchor 0.32.1 (versions from
   the MagicBlock docs/skill).
2. `anchor build` the draft program; fix compile errors (the draft
   was written from docs, not compiled — expect a few).
3. Fund a devnet wallet from the faucet (free test SOL).
4. `anchor deploy --provider.cluster devnet`.
5. Wire the frontend: replace the simulated session with real calls
   — base connection `https://rpc.magicblock.app/devnet`, ER
   connection `https://devnet.magicblock.app` (or the router), using
   `@magicblock-labs/ephemeral-rollups-sdk` in the client.
6. Test a full game on devnet: delegate → predict → settle/commit →
   undelegate; verify the session account on Solana Explorer (devnet).
7. Keep the simulated mode as a fallback when the ER endpoint is
   unreachable (the panel already labels it as simulated).
8. Record the demo video against the devnet build.

Estimated cost: **0 SOL real money** (devnet only). Time: the Anchor
program is the long pole — budget a day for toolchain + compile fixes.
