import { NextResponse } from "next/server";

/**
 * Read-only MagicBlock devnet status probe (added in the build window).
 *
 * Pings the public devnet endpoints and reports real slots + latency:
 *  - Ephemeral Rollup devnet via `getLatestBlockhash` (its context slot
 *    advances at ER speed, far ahead of base-layer slots).
 *  - Solana devnet base layer via `getSlot`.
 * This proves the ER endpoints are reachable from the deployed app; it
 * does NOT delegate anything. The game session in this build is still
 * simulated locally (see components/ErSessionPanel.tsx) until the
 * Anchor program in programs/market-blitz is compiled and deployed.
 */

export const dynamic = "force-dynamic";

interface ProbeResult {
  ok: boolean;
  slot: number | null;
  latencyMs: number;
  error?: string;
}

async function rpc(url: string, method: string): Promise<ProbeResult> {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    const latencyMs = Date.now() - started;
    const json = (await res.json().catch(() => null)) as
      | {
          result?: number | { context?: { slot?: number } };
          error?: { message?: string };
        }
      | null;
    const slot =
      typeof json?.result === "number"
        ? json.result
        : (json?.result?.context?.slot ?? null);
    if (slot !== null) return { ok: true, slot, latencyMs };
    return {
      ok: false,
      slot: null,
      latencyMs,
      error: json?.error?.message ?? `HTTP ${res.status}`,
    };
  } catch (e) {
    return {
      ok: false,
      slot: null,
      latencyMs: Date.now() - started,
      error: e instanceof Error ? e.message : "unreachable",
    };
  }
}

export async function GET() {
  const [er, base] = await Promise.all([
    rpc("https://devnet.magicblock.app", "getLatestBlockhash"),
    rpc("https://api.devnet.solana.com", "getSlot"),
  ]);
  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    endpoints: [
      {
        name: "Ephemeral Rollup (devnet)",
        url: "https://devnet.magicblock.app",
        ...er,
      },
      {
        name: "Solana devnet base layer",
        url: "https://api.devnet.solana.com",
        ...base,
      },
    ],
    note: "Read-only reachability check. No delegation is performed by this route.",
  });
}
