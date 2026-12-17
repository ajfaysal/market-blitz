import { NextResponse } from "next/server";
import { fetchLiveErSnapshot, PROGRAM_ID, SESSION_PDA } from "@/lib/er";

/**
 * Live MagicBlock devnet status (server deployments).
 *
 * Returns the deployed program's proof session state read from both
 * layers (Solana devnet base + Ephemeral Rollup) and endpoint slots.
 * The static GitHub Pages build does the same reads directly from
 * the browser (lib/er.ts); this route exists so server deployments
 * can proxy the same snapshot.
 */

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await fetchLiveErSnapshot();
  return NextResponse.json({
    programId: PROGRAM_ID,
    sessionPda: SESSION_PDA,
    ...snapshot,
    note: "Live read-only snapshot of the deployed devnet program. The browser game uses virtual money locally; on-chain rounds run on devnet test value.",
  });
}
