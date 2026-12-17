/**
 * Client-side market snapshot — the same data pipeline as
 * /api/markets, run directly in the browser so the static
 * (GitHub Pages) build needs no server:
 *  - one CoinGecko /coins/markets call for SOL, BONK, JUP
 *  - one market_chart call per token for the 24h sparkline
 *    (cached 2 minutes client-side to stay inside free API limits)
 *  - GeckoTerminal on-chain liquidity per token (best-effort)
 *  - risk scores + memos from the same lib/scoring + lib/memo code
 *
 * Never invents prices: a failed upstream call throws, the caller
 * keeps the last good snapshot on screen and labels it stale.
 */

import {
  coinPageUrl,
  geckoTerminalTokenUrl,
  getCoinPlatforms,
  getMarkets,
  getOnchainToken,
  getPriceHistory,
  type OnchainToken,
} from "./coingecko";
import { computeScore } from "./scoring";
import { buildMarketMemo } from "./memo";
import type { GameToken, MarketsResponse } from "./types";

const TOKEN_IDS = ["solana", "bonk", "jupiter-exchange-solana"] as const;
const WSOL_MINT = "So11111111111111111111111111111111111111112";
const HISTORY_TTL_MS = 120_000;
const MINT_TTL_MS = 3_600_000;

const mintCache = new Map<string, { at: number; mint: string | null }>();
const historyCache = new Map<
  string,
  { at: number; prices: number[] }
>();

async function getMintAddress(id: string): Promise<string | null> {
  const hit = mintCache.get(id);
  if (hit && Date.now() - hit.at < MINT_TTL_MS) return hit.mint;
  let mint: string | null = null;
  try {
    const platforms = await getCoinPlatforms(id);
    mint = platforms.solana ?? null;
  } catch {
    mint = null;
  }
  if (!mint && id === "solana") mint = WSOL_MINT;
  mintCache.set(id, { at: Date.now(), mint });
  return mint;
}

function downsample(values: number[], maxPoints: number): number[] {
  if (values.length <= maxPoints) return values;
  const step = values.length / maxPoints;
  const out: number[] = [];
  for (let i = 0; i < maxPoints; i++) {
    out.push(values[Math.floor(i * step)]);
  }
  return out;
}

async function getSparkline(id: string): Promise<number[]> {
  const hit = historyCache.get(id);
  if (hit && Date.now() - hit.at < HISTORY_TTL_MS) return hit.prices;
  try {
    const history = await getPriceHistory(id, 1);
    const prices = downsample(
      history.map((p) => p.price),
      48,
    );
    historyCache.set(id, { at: Date.now(), prices });
    return prices;
  } catch {
    return hit?.prices ?? [];
  }
}

export async function fetchMarketsClient(): Promise<MarketsResponse> {
  const rows = await getMarkets([...TOKEN_IDS]);
  const [sparklines, mints] = await Promise.all([
    Promise.all(TOKEN_IDS.map((id) => getSparkline(id))),
    Promise.all(TOKEN_IDS.map((id) => getMintAddress(id))),
  ]);
  const onchain: Array<OnchainToken | null> = await Promise.all(
    mints.map((mint) =>
      mint ? getOnchainToken(mint).catch(() => null) : Promise.resolve(null),
    ),
  );

  const tokens: GameToken[] = rows.map((row, i) => {
    const oc = onchain[i];
    const { safetyScore, riskScore, redFlags } = computeScore({
      priceUsd: row.priceUsd,
      priceChange24h: row.priceChange24hPct,
      priceChange7d: row.priceChange7dPct,
      marketCap: row.marketCapUsd,
      volume24h: row.volume24hUsd ?? oc?.volume24hUsd ?? null,
      liquidityUsd: oc?.totalReserveUsd ?? null,
      poolCount: oc?.pools.length ?? 0,
      mintAuthorityKnown: false,
      freezeAuthorityKnown: false,
    });
    const token: GameToken = {
      id: row.id,
      symbol: row.symbol,
      name: row.name,
      priceUsd: row.priceUsd,
      priceChange24h: row.priceChange24hPct,
      priceChange7d: row.priceChange7dPct,
      marketCap: row.marketCapUsd,
      volume24h: row.volume24hUsd,
      safetyScore,
      riskScore,
      redFlags,
      memo: null,
      sparkline: sparklines[i],
      coinGeckoUrl: coinPageUrl(row.id),
      geckoTerminalUrl: mints[i]
        ? geckoTerminalTokenUrl(mints[i] as string)
        : null,
    };
    token.memo = buildMarketMemo(token);
    return token;
  });

  return { fetchedAt: new Date().toISOString(), tokens };
}
