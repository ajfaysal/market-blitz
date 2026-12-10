/**
 * Shared types for Market Blitz.
 *
 * Every market figure is nullable by design: the UI must never invent
 * data, so missing values render as "—" / "unknown".
 */

export type RiskSeverity = "high" | "medium" | "low" | "unknown";

export interface RiskFlag {
  severity: RiskSeverity;
  message: string;
  detail?: string | null;
}

export interface GameToken {
  id: string;
  symbol: string;
  name: string;
  priceUsd: number | null;
  priceChange24h: number | null;
  priceChange7d: number | null;
  marketCap: number | null;
  volume24h: number | null;
  /** 0-100, 100 = safest. Null when there is no usable data to score. */
  safetyScore: number | null;
  /** 0-100, higher = riskier. Always `100 - safetyScore` when scored. */
  riskScore: number | null;
  redFlags: RiskFlag[];
  /** Plain-English memo, every figure cited to its source. */
  memo: string | null;
  /** 24h sparkline, downsampled to at most 48 points. */
  sparkline: number[];
  coinGeckoUrl: string;
  /** GeckoTerminal token page, or null when no mint was resolved. */
  geckoTerminalUrl: string | null;
}

export interface MarketsResponse {
  fetchedAt: string;
  tokens: GameToken[];
  error?: string | null;
}

/** One completed round, as stored in the local leaderboard. */
export interface LeaderboardEntry {
  name: string;
  score: number;
  rounds: number;
  wins: number;
  bankroll: number;
  date: string;
}
