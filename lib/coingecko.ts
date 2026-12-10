/**
 * CoinGecko public REST client for Market Blitz.
 *
 * Reused from Long Tail Lens (~/workspace/hackathons/long-tail/lib/coingecko.ts):
 * same fetchJson / CoinGeckoError contract, same "never invent data" rule.
 * New here: getMarkets() (one call for all game tokens) and a short
 * 24h sparkline via getPriceHistory().
 *
 * - Base: https://api.coingecko.com/api/v3
 * - No API key required: the public endpoints used here work without one.
 *   If COINGECKO_API_KEY is set it is sent as `x-cg-demo-api-key`,
 *   exactly like Long Tail Lens. Never hardcoded, never logged.
 * - Rate limits (HTTP 429) surface as a clear CoinGeckoError.
 * - No prices are ever invented: a failed or missing field comes back
 *   as null / throws, it is never replaced with a guess.
 */

export class CoinGeckoError extends Error {
  status: number;
  retryAfterSeconds: number | null;

  constructor(message: string, status: number, retryAfterSeconds: number | null = null) {
    super(message);
    this.name = "CoinGeckoError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

function apiKeyHeader(): Record<string, string> {
  const key = process.env.COINGECKO_API_KEY;
  return key ? { "x-cg-demo-api-key": key } : {};
}

async function fetchJson(url: string, source: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", ...apiKeyHeader() },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    throw new CoinGeckoError(
      `${source} is unreachable (${err instanceof Error ? err.message : "network error"}). Check your connection and try again.`,
      0,
    );
  }
  if (res.status === 429) {
    const retryAfter = res.headers.get("retry-after");
    throw new CoinGeckoError(
      "CoinGecko rate limit reached (HTTP 429). The free public API allows only a few calls per minute — please wait a minute and try again.",
      429,
      retryAfter ? Number(retryAfter) : null,
    );
  }
  if (!res.ok) {
    throw new CoinGeckoError(
      `${source} returned HTTP ${res.status}. The upstream API may be down.`,
      res.status,
    );
  }
  return res.json() as Promise<unknown>;
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface MarketRow {
  id: string;
  symbol: string;
  name: string;
  priceUsd: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
  priceChange7dPct: number | null;
}

/* ------------------------------------------------------------------ */
/* CoinGecko                                                           */
/* ------------------------------------------------------------------ */

/**
 * One call for all game tokens: price, market cap, 24h volume,
 * 24h and 7d change. Returns rows in the order requested; a token
 * missing from the response is returned with null fields (never dropped
 * silently — the caller renders it as "data unavailable").
 */
export async function getMarkets(ids: string[]): Promise<MarketRow[]> {
  const url =
    `${COINGECKO_BASE}/coins/markets` +
    `?vs_currency=usd&ids=${ids.map(encodeURIComponent).join("%2C")}` +
    `&price_change_percentage=24h%2C7d&sparkline=false`;
  const data = (await fetchJson(url, "CoinGecko")) as Array<Record<string, unknown>>;
  const byId = new Map<string, Record<string, unknown>>();
  for (const row of data ?? []) {
    const id = str(row.id);
    if (id) byId.set(id, row);
  }
  return ids.map((id) => {
    const row = byId.get(id);
    if (!row) {
      return {
        id,
        symbol: "",
        name: "",
        priceUsd: null,
        marketCapUsd: null,
        volume24hUsd: null,
        priceChange24hPct: null,
        priceChange7dPct: null,
      };
    }
    return {
      id,
      symbol: str(row.symbol) ?? "",
      name: str(row.name) ?? "",
      priceUsd: num(row.current_price),
      marketCapUsd: num(row.market_cap),
      volume24hUsd: num(row.total_volume),
      priceChange24hPct: num(row.price_change_percentage_24h),
      priceChange7dPct: num(row.price_change_percentage_7d_in_currency),
    };
  });
}

/** 24h price history (downsampled by the caller); returns [{t, price}]. */
export async function getPriceHistory(
  id: string,
  days = 1,
): Promise<Array<{ t: number; price: number }>> {
  const url =
    `${COINGECKO_BASE}/coins/${encodeURIComponent(id)}/market_chart` +
    `?vs_currency=usd&days=${days}`;
  const data = (await fetchJson(url, "CoinGecko")) as {
    prices?: Array<[number, number]>;
  };
  return (data.prices ?? [])
    .filter((p) => Array.isArray(p) && p.length === 2)
    .map(([t, price]) => ({ t, price }));
}

/**
 * Fetch a coin by id (market data + platforms). Used once per token to
 * resolve its Solana mint address from CoinGecko itself — the address
 * is never hardcoded, so it cannot go stale or be mistyped.
 */
export async function getCoinPlatforms(id: string): Promise<Record<string, string>> {
  const url =
    `${COINGECKO_BASE}/coins/${encodeURIComponent(id)}` +
    `?localization=false&tickers=false&market_data=false` +
    `&community_data=false&developer_data=false&sparkline=false`;
  const data = (await fetchJson(url, "CoinGecko")) as Record<string, unknown>;
  const platforms = (data.platforms ?? {}) as Record<string, unknown>;
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(platforms)) {
    if (typeof v === "string") clean[k] = v;
  }
  return clean;
}

/* ------------------------------------------------------------------ */
/* GeckoTerminal (on-chain pools / liquidity for a Solana mint)        */
/* Copied from Long Tail Lens lib/coingecko.ts — same parsing, same    */
/* "never invent data" rule.                                           */
/* ------------------------------------------------------------------ */

const GECKOTERMINAL_BASE = "https://api.geckoterminal.com/api/v2";

export interface OnchainPool {
  name: string | null;
  dex: string | null;
  liquidityUsd: number | null;
  priceUsd: number | null;
  url: string | null;
}

export interface OnchainToken {
  name: string | null;
  symbol: string | null;
  priceUsd: number | null;
  /** Sum of top-pool reserves in USD, if GeckoTerminal reports it. */
  totalReserveUsd: number | null;
  volume24hUsd: number | null;
  pools: OnchainPool[];
}

export async function getOnchainToken(address: string): Promise<OnchainToken> {
  const url =
    `${GECKOTERMINAL_BASE}/networks/solana/tokens/${encodeURIComponent(address)}` +
    `?include=top_pools`;
  const data = (await fetchJson(url, "GeckoTerminal")) as {
    data?: { attributes?: Record<string, unknown> };
    included?: Array<{
      type?: string;
      attributes?: Record<string, unknown>;
      relationships?: { dex?: { data?: { id?: string } } };
    }>;
  };
  const attrs = data.data?.attributes ?? {};
  const pools: OnchainPool[] = (data.included ?? [])
    .filter((item) => item.type === "pool")
    .map((item) => {
      const a = item.attributes ?? {};
      const dexId = item.relationships?.dex?.data?.id;
      const poolAddress = str(a.address);
      return {
        name: str(a.name),
        dex: dexId ? String(dexId) : null,
        liquidityUsd: num(a.reserve_in_usd),
        priceUsd: num(a.base_token_price_usd),
        url: poolAddress
          ? `https://www.geckoterminal.com/solana/pools/${poolAddress}`
          : null,
      };
    })
    .sort((a, b) => (b.liquidityUsd ?? 0) - (a.liquidityUsd ?? 0))
    .slice(0, 10);

  const totalReserve = num(attrs.total_reserve_in_usd);
  const volumeUsd = attrs.volume_usd as { h24?: unknown } | undefined;
  const pooledReserve = pools.reduce((sum, p) => sum + (p.liquidityUsd ?? 0), 0);
  return {
    name: str(attrs.name),
    symbol: str(attrs.symbol),
    priceUsd: num(attrs.price_usd),
    totalReserveUsd: totalReserve ?? (pooledReserve > 0 ? pooledReserve : null),
    volume24hUsd: num(volumeUsd?.h24),
    pools,
  };
}

/** GeckoTerminal token page URL for citations. */
export function geckoTerminalTokenUrl(address: string): string {
  return `https://www.geckoterminal.com/solana/tokens/${encodeURIComponent(address)}`;
}

/** CoinGecko coin page URL for citations. */
export function coinPageUrl(id: string): string {
  return `https://www.coingecko.com/en/coins/${encodeURIComponent(id)}`;
}
