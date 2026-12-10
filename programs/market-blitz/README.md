# market-blitz Anchor program — DRAFT, NOT compiled, NOT deployed

> **Status: design draft only.** This program was written from the
> MagicBlock documentation and the public `ephemeral-rollups-sdk`
> usage patterns, but it has **never been compiled or deployed**:
> there is no Rust / Anchor toolchain on the machine this was prepared
> on (`rustc` / `cargo` not installed). It is included so the
> submission shows the intended on-chain design honestly — it is not
> presented as working on-chain code.
>
> Build-window work (15–22 Dec 2026): install Rust 1.85.0 + Anchor
> 0.32.1 (versions from the MagicBlock docs), `anchor build`,
> `anchor deploy --provider.cluster devnet`, then wire the frontend's
> simulated ER panel to the real devnet endpoints
> (`https://devnet.magicblock.app`, router
> `https://devnet-router.magicblock.app`). Devnet SOL comes from the
> free faucet — no real money. See `docs/MAGICBLOCK.md` for the full
> plan and the fee schedule (0.003 SOL/session, 0.001 SOL/commit
> after the first, on mainnet; devnet is free test SOL).

## Design

One PDA per game session, owned by this program:

- `initialize_session` — creates the session PDA on Solana base layer
  (player, starting bankroll 10,000, score 0).
- `delegate_session` — delegates the session PDA to the Ephemeral
  Rollup via the Delegation Program (validator picked by the Magic
  Router). After this, predictions run inside the ER.
- `place_prediction` — `#[ephemeral]`: runs inside the rollup only.
  Records the player's token / direction / stake for the current round.
  Gasless inside the ER in the current release.
- `settle_round` — `#[ephemeral]` + `commit_accounts`: resolves the
  round against the price the (off-chain) oracle feed recorded at
  round start/end, updates score + bankroll, and commits the session
  state back to Solana. (Price settlement itself stays off-chain in
  the web app; the program only records the outcome the app submits.
  A production version would verify the price via a Pyth pull-feed
  inside the ER — out of scope for a 1-week Blitz build.)
- `undelegate_session` — final commit + undelegate; the session fee
  (0.003 SOL on mainnet) is taken from the delegation deposit.

## Files

- `src/lib.rs` — the program (draft).
- `Cargo.toml` — dependencies (draft versions from the MagicBlock docs).
- `Anchor.toml` — devnet provider config (draft).
