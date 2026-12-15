# market-blitz Anchor program — compiled, deploy pending faucet funding

> **Status (2026-12-15): the program compiles; deployment is blocked
> on devnet SOL.** `market_blitz.so` (375 KB) builds cleanly with
> Anchor 0.32.1 + ephemeral-rollups-sdk 0.18 and the IDL is
> generated, but every no-login devnet faucet route is closed or
> drained, so the program is not on-chain yet and no account has
> been delegated. Full attempt log: `docs/ER_ATTEMPT_2026-12-15.md`.
>
> - Program ID (keypair in `target/deploy/`, gitignored):
>   `5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj`
> - Devnet wallet (`.devnet/wallet.json`, gitignored):
>   `9TWw1e89jzjLkGyQWNWHM5coohJAV6b5eXshZAmQWtR2` — needs ~2.7 SOL;
>   one 5 SOL request at https://faucet.solana.com (GitHub sign-in)
>   covers deploy + testing.
> - Next commands once funded:
>   `anchor deploy --provider.cluster devnet --provider.wallet .devnet/wallet.json`
>   then `node scripts/devnet-er-test.mjs`.

## Design

One PDA per game session, owned by this program:

- `initialize_session` — creates the session PDA on Solana base layer
  (player, starting bankroll 10,000, score 0).
- `delegate_session` — delegates the session PDA to the Ephemeral
  Rollup via the Delegation Program (`#[delegate]` context; validator
  identity comes from the ER endpoint's `getIdentity`). After this,
  predictions run inside the ER.
- `place_prediction` — sent to the ER endpoint while delegated.
  Records the player's direction / stake for the current round.
  Gasless inside the ER in the current release.
- `settle_round` — `#[commit]` context + `MagicIntentBundleBuilder`
  commit intent: resolves the round against the price the
  (off-chain) feed recorded at round start/end, updates score +
  bankroll, and commits the session state back to Solana. (Price
  settlement itself stays off-chain in the web app; the program only
  records the outcome the app submits. A production version would
  verify the price via a Pyth pull-feed inside the ER — out of scope
  for a 1-week Blitz build.)
- `undelegate_session` — commit-and-undelegate intent; the
  delegation program runs the `process_undelegation` callback
  injected by `#[ephemeral]`, and the session fee (0.003 SOL on
  mainnet) is taken from the delegation deposit.

## Files

- `src/lib.rs` — the program.
- `Cargo.toml` — dependencies (anchor-lang 0.32.1,
  ephemeral-rollups-sdk 0.18 with the `anchor-compat` feature).
- Workspace root `Anchor.toml` / `Cargo.toml` at the repo root;
  build with platform-tools v1.52 (`cargo build-sbf --tools-version
  v1.52`) because the v1.48 tools' cargo 1.84 cannot parse current
  `edition2024` crates. See `docs/ER_ATTEMPT_2026-12-15.md`.
