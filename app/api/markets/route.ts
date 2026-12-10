/**
 * GET /api/markets
 *
 * Live market snapshot for the three game tokens (SOL, BONK, JUP).
 * One upstream CoinGecko /coins/markets call for all three tokens plus
 * one market_chart call per token for the 24h sparkline. Server-side
 * in-memory cache (30s) keeps upstream calls at most ~4 per 30s no
 * matter how often the client polls — well inside the free public
 * CoinGecko limits, and no API key is required.
 *
 * Success (200): MarketsResponse JSON (see lib/types.ts).
 * Failure (502): CoinGecko unreachable / rate-limited / 5xx. The
 * message says which. The client renders the error and never invents
 * prices; a round with no fresh price resolves as "void".
 */

import { NextResponse } from "next/server";
import {
  CoinGeckoError,
  coinPageUrl,
  geckoTerminalTokenUrl,
  getCoinPlatforms,
  getMarkets,
  getOnchainToken,
  getPriceHistory,
  type OnchainToken,
} from "@/lib/coingecko";
import { computeScore } from "@/lib/scoring";
import { buildMarketMemo } from "@/lib/memo";
import type { GameToken, MarketsResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TOKEN_IDS = ["solana", "bonk", "jupiter-exchange-solana"] as const;
const CACHE_TTL_MS = 30_000;
/** Wrapped SOL mint — the on-chain identity of native SOL. */
const WSOL_MINT = "So11111111111111111111111111111111111111112";

let cached: { at: number; body: MarketsResponse } | null = null;
/** Mint addresses never change; resolve once from CoinGecko, cache forever. */
const mintCache = new Map<string, string | null>();

async function getMintAddress(id: string): Promise<string | null> {
  if (mintCache.has(id)) return mintCache.get(id) ?? null;
  let mint: string | null = null;
  try {
    const platforms = await getCoinPlatforms(id);
    mint = platforms.solana ?? null;
  } catch {
    mint = null; // non-fatal: liquidity just stays unknown
  }
  if (!mint && id === "solana") mint = WSOL_MINT;
  mintCache.set(id, mint);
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

export async function GET() {
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(cached.body, { status: 200 });
  }

  try {
    const rows = await getMarkets([...TOKEN_IDS]);

    // Sparklines + on-chain liquidity are best-effort: a failed call
    // leaves that field empty instead of failing the whole snapshot.
    const histories = await Promise.all(
      TOKEN_IDS.map((id) =>
        getPriceHistory(id, 1).catch(() => [] as Array<{ t: number; price: number }>),
      ),
    );
    const mints = await Promise.all(TOKEN_IDS.map((id) => getMintAddress(id)));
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
        // Real on-chain liquidity from GeckoTerminal when available;
        // null (flagged "unknown") when GeckoTerminal returns nothing.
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
        sparkline: downsample(
          histories[i].map((p) => p.price),
          48,
        ),
        coinGeckoUrl: coinPageUrl(row.id),
        geckoTerminalUrl: mints[i] ? geckoTerminalTokenUrl(mints[i] as string) : null,
      };
      token.memo = buildMarketMemo(token);
      return token;
    });

    const body: MarketsResponse = {
      fetchedAt: new Date().toISOString(),
      tokens,
    };
    cached = { at: Date.now(), body };
    return NextResponse.json(body, { status: 200 });
  } catch (e) {
    const message =
      e instanceof CoinGeckoError
        ? `Upstream data source unavailable: ${e.message} (HTTP ${e.status || "network"}).`
        : `Upstream data source unavailable: ${e instanceof Error ? e.message : "unknown error"}.`;
    return NextResponse.json(
      { fetchedAt: new Date().toISOString(), tokens: [], error: message } satisfies MarketsResponse,
      { status: 502 },
    );
  }
}
