/**
 * Pure game logic for Market Blitz — no React, no I/O, so it is
 * unit-testable from the command line (see docs/TEST_RESULTS.md).
 *
 * Rules:
 * - Each round lasts ROUND_SECONDS. The player picks one token, a
 *   direction (UP / DOWN) and a virtual stake before the round ends.
 * - Resolution compares the LIVE price at round start vs round end.
 *   |change| < FLAT_THRESHOLD_PCT counts as flat -> push, stake returned.
 * - Points (correct call only):
 *     base 100 x stake multiplier x risk multiplier x streak bonus
 *   - stake multiplier: $100 -> 1, $250 -> 1.5, $500 -> 2, $1000 -> 3
 *   - risk multiplier from the token's live safety score:
 *     safety < 50 -> x2 ("high risk, high reward"),
 *     50-74 -> x1.5, >= 75 -> x1, unknown (null) -> x1.5
 *   - streak bonus: 3+ correct calls in a row -> x1.5
 * - Wrong call: lose the stake from the virtual bankroll, no points.
 * - All money is virtual. No real trades, no funds moved, no wallet.
 */

export const ROUND_SECONDS = 60;
export const STARTING_BANKROLL = 10_000;
export const STAKES = [100, 250, 500, 1000] as const;
export type Stake = (typeof STAKES)[number];
/** Price moves smaller than this count as flat (a push). */
export const FLAT_THRESHOLD_PCT = 0.02;

export type Direction = "up" | "down";
export type RoundOutcome = "win" | "loss" | "push" | "void";

export function stakeMultiplier(stake: Stake): number {
  switch (stake) {
    case 100:
      return 1;
    case 250:
      return 1.5;
    case 500:
      return 2;
    case 1000:
      return 3;
  }
}

export function riskMultiplier(safetyScore: number | null): number {
  if (safetyScore === null) return 1.5;
  if (safetyScore < 50) return 2;
  if (safetyScore < 75) return 1.5;
  return 1;
}

export function streakMultiplier(streak: number): number {
  return streak >= 3 ? 1.5 : 1;
}

/** Points for a correct call. `streak` is the streak BEFORE this round. */
export function pointsForWin(
  stake: Stake,
  safetyScore: number | null,
  streak: number,
): number {
  return Math.round(
    100 * stakeMultiplier(stake) * riskMultiplier(safetyScore) * streakMultiplier(streak),
  );
}

/**
 * Resolve a round from live start/end prices.
 * Returns "void" when either price is missing — the round is cancelled
 * and the stake is returned, never resolved on stale or guessed data.
 */
export function resolveRound(
  startPrice: number | null,
  endPrice: number | null,
  direction: Direction,
): { outcome: RoundOutcome; changePct: number | null } {
  if (startPrice === null || endPrice === null || startPrice <= 0) {
    return { outcome: "void", changePct: null };
  }
  const changePct = ((endPrice - startPrice) / startPrice) * 100;
  if (Math.abs(changePct) < FLAT_THRESHOLD_PCT) {
    return { outcome: "push", changePct };
  }
  const wentUp = changePct > 0;
  return {
    outcome: (wentUp && direction === "up") || (!wentUp && direction === "down") ? "win" : "loss",
    changePct,
  };
}
