# Ephemeral Rollup integration attempt — 2026-12-15

Outcome: **program compiled and IDL generated; deployment blocked on
devnet SOL.** No account has been delegated and no transaction has
been sent. The web app's ER panel remains honestly labelled
SIMULATED. This note is the precise continuation point.

## Toolchain (installed this run)

- Rust 1.85.0 (rustup, minimal profile) — `rustc 1.85.0 (4d91de4e4)`
- Solana CLI 2.3.13 (Agave release tarball; the `release.anza.xyz`
  installer failed once on a GitHub fetch, direct tarball worked)
- Anchor CLI 0.32.1 (prebuilt `anchor-0.32.1-x86_64-unknown-linux-gnu`
  from the official GitHub release — no source build needed)
- SBF platform-tools **v1.52** (rustc 1.89.0-dev), downloaded to
  `~/.cache/solana/v1.52/`. Required: Solana 2.3.13's default
  platform-tools v1.48 ship cargo 1.84, which fails to parse current
  crates requiring `edition2024` (first hit: `base16ct 1.0.0`, then
  `block-buffer 0.12.2`). Pinning individual crates only moved the
  failure; v1.52 fixed it systemically.
- `devnet-pow` 0.1.4 (built with rust 1.75.0 — its locked `time`
  0.3.21 does not compile on rustc 1.85; `/tmp` is a 512 MB tmpfs,
  so `CARGO_TARGET_DIR` must live under `$HOME`).

## Workspace restructure

Anchor needs the workspace root to contain `programs/<name>`, so the
workspace files moved to the repo root: `Anchor.toml`, `Cargo.toml`
(workspace), `programs/market-blitz/{Cargo.toml,src/lib.rs}`. The old
`programs/market-blitz/Anchor.toml` was replaced by the root one.
`.gitignore` now excludes `target/`, `.devnet/`, `*.keypair.json`,
`.anchor/`.

## Program changes (draft → SDK 0.18 reality)

The draft used non-existent helpers (`delegate_account(payer,
session, validator, …)`, `commit_accounts`, `undelegate_account`,
per-function `#[ephemeral]`). Rewritten against the actual
ephemeral-rollups-sdk 0.18.2 source (verified in the cargo registry):

- `#[ephemeral]` on the program module (injects
  `process_undelegation`), not on individual functions.
- `#[delegate]` on the delegation context: the delegated account
  must be `UncheckedAccount` with the `del` marker; the macro
  injects `buffer_session`, `delegation_record_session`,
  `delegation_metadata_session`, `owner_program`,
  `delegation_program`, `system_program` and generates
  `delegate_session(payer, seeds, DelegateConfig)`.
- `#[commit]` on commit contexts injects `magic_program` +
  `magic_context`; commits use
  `MagicIntentBundleBuilder::new(payer, magic_context,
  magic_program).commit(&[…]).build_and_invoke()` and
  `.commit_and_undelegate(&[…])` for undelegation.
- `ephemeral-rollups-sdk = { version = "0.18", features =
  ["anchor-compat"] }` (the Anchor ≥0.28,<1.0 integration).
- Added the `idl-build` feature Anchor 0.32 requires for IDL
  generation. Game logic (bankroll/score/stake rules) unchanged.

## Build result

- `CARGO_BUILD_JOBS=1 cargo build-sbf --tools-version v1.52
  --manifest-path programs/market-blitz/Cargo.toml` → **success in
  9m 16s**, `target/deploy/market_blitz.so` = 375 KB (16 warnings,
  no errors).
- `anchor idl build -o target/idl/market_blitz.json` → success.
  Instructions: `initialize_session`, `delegate_session`,
  `place_prediction`, `settle_round`, `undelegate_session`,
  `process_undelegation`.
- Program ID: `5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`
  (keypair `target/deploy/market_blitz-keypair.json`, gitignored).
- ER endpoint checks: `https://devnet.magicblock.app` getHealth ok,
  getIdentity = `MAS1Dt9qreoRMQ14YQuhg8UTZMMzDdKhmkZMECCzk57` (Asia
  validator); base `https://rpc.magicblock.app/devnet` getHealth ok.

## Faucet — the stopping point

Devnet wallet (new, `.devnet/wallet.json`, mode 600, gitignored):
`9TWw1e89jzjLkGyQWNWHM5coohJAV6b5eXshZAmQWtR2`, balance **0 SOL**.

Routes tried, all blocked without a browser/GitHub login:

1. `solana airdrop` (2 / 1 / 0.5 / 0.1 SOL, api.devnet + MagicBlock
   RPC): the public RPC faucet closed 2026-12-01 — RPC returns
   HTTP 410 "The RPC faucet is closed on this cluster"; the CLI
   reports it as a rate limit.
2. `https://faucet.solana.com/api/request`: API works but returns
   "GitHub authentication is required. Please sign in with GitHub
   to use the faucet." (5 SOL/request, 2 requests/8h signed out
   historically; GitHub sign-in raises limits.)
3. `devnet-pow`: installed and ran; `get-all-faucets` shows every
   usable faucet drained (0 SOL; the only funded one pays
   0.0000001 SOL/claim).
4. devnetfaucet.org: requires auth sign-in. QuickNode / Alchemy /
   Chainstack faucets require a mainnet balance or an account.

Deploy attempted anyway for evidence:
`solana program deploy …` → `Error: Account
9TWw1e89jzjLkGyQWNWHM5coohJAV6b5eXshZAmQWtR2 has insufficient funds
for spend (0.988009475 SOL) + fee (0.001915 SOL)`. Total needed:
~2.7 SOL (375 KB program rent + fees); one 5 SOL faucet request
covers deploy + the full ER test.

## Client test script (ready, not yet run live)

`scripts/devnet-er-test.mjs` (deps added as devDependencies:
`@solana/web3.js@1`, `@coral-xyz/anchor@0.32.1`,
`@magicblock-labs/ephemeral-rollups-sdk@0.18`) implements:
balance/program preflight → `initialize_session` (base) →
`delegate_session` (base, validator from ER `getIdentity`) →
`place_prediction` (ER) → `settle_round` + commit (ER) → poll base
for committed state → `undelegate_session` (ER) → poll base for
ownership restore → print explorer links. Run today it stops
cleanly at the preflight: "STOP: wallet underfunded" (exit 2).
The web app was **not** wired to the program in this run — wiring
follows a verified live flow, and the simulated panel stays
labelled as simulated until then.

## Exact continuation (next run, ~15 minutes once funded)

1. Fund `9TWw1e89jzjLkGyQWNWHM5coohJAV6b5eXshZAmQWtR2` with 5 SOL at
   https://faucet.solana.com (devnet; GitHub sign-in as ajfaysal).
2. Deploy:
   `anchor deploy --provider.cluster devnet --provider.wallet .devnet/wallet.json`
   (fallback: `solana program deploy target/deploy/market_blitz.so
   --program-id target/deploy/market_blitz-keypair.json --url
   https://api.devnet.solana.com --keypair .devnet/wallet.json`).
   If `target/` was cleaned, rebuild first:
   `CARGO_BUILD_JOBS=1 cargo build-sbf --tools-version v1.52
   --manifest-path programs/market-blitz/Cargo.toml` and
   `anchor idl build -o target/idl/market_blitz.json`.
3. Run `node scripts/devnet-er-test.mjs`; capture tx signatures +
   explorer links per step and the session state before/after.
4. If the flow lands: wire `components/ErSessionPanel.tsx` to the
   program (base `https://rpc.magicblock.app/devnet`, ER
   `https://devnet.magicblock.app`) behind the existing simulated
   fallback, honestly labelled; update `docs/MAGICBLOCK.md` §4,
   `programs/market-blitz/README.md`, and `SUBMISSION.md` with the
   program ID + explorer evidence.
5. If a step fails on-chain, record the exact error/logs here
   before changing code.

## Resolution (2026-12-17)

The funding blocker is resolved and the full flow has run live:

- The MagicBlock devnet RPC (`https://rpc.magicblock.app/devnet`)
  serves `requestAirdrop` (1 SOL per request), which funded the
  deploy without the closed public faucets.
- Program deployed on Solana devnet (sbpf v3):
  `5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`, deploy tx
  `4rDHCxQVZHPP84jDLvmPRgwccQ43GYozuMJKfdkv9RfTeFCVNFC3i6pWqSptZkGM1tJFFMFXFa6bbWugtqx6N5zH`.
- Lifecycle executed and verified on both layers (proof session
  `6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS`):
  initialize `5Aojcgtrow68qKq2bvYr9XCB4mi5oZhSpU4vgULbRwq76ghkVpKvcPTUYB8hfLMuTwDhbc7PaaJShz9v9vMgeEFB`,
  delegate `2puj4bPBGWNnbbt6BnEgKE7pemfLGGERszncm1MMSpgjVQ6nbAkWPPeBY8t62h995hTmkiqoQbeDCTZBipLpv1HC`,
  place_prediction (ER) `WAcGx3Zst2kEWCQ9ptwyPDd4xPnJLwtjxErS22o6HR6NnENFtBo2BsRLwg1ekGoJSExvcopJDKxpCirhDhk41Su`,
  settle+commit (ER) `B6rCtWAPwuyvjqPzSiUyNg74g6oMgFfw1TCt3qtxF9auLgSMZq2e1r94eT1R1KC9d3FbwxfNrPgt85CKDCdbfdH`,
  undelegate (ER) `3gJS2NXAFuPnW77hsDYDgJ8Cc39EkXzRvr3G7WprbDMSjRLsuCBey92TET2WsbnhqRr2oBXqemhXB5dJNZfeaHzZ`.
  A second round has since run and committed (bankroll $11,000,
  score 240, 2 rounds won at last check).
- The web app is wired to the program: the ER panel reads live
  session state from both layers and can run a real on-chain round
  from the browser. Static site published at
  https://ajfaysal.github.io/market-blitz/. ER transactions are
  linked with the explorer `cluster=custom&customUrl=` format
  pointing at `https://devnet.magicblock.app`.
