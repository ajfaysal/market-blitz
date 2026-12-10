"use client";

/**
 * Ephemeral Rollup session panel — SIMULATED, local only.
 *
 * This panel mirrors the real MagicBlock ER lifecycle
 * (delegate -> fast moves -> commit -> undelegate) so the game can show
 * what a rollup session looks like, but it performs NO on-chain
 * delegation: there is no Anchor program deployed and no wallet
 * connected in this build. Every label in the UI says so.
 * The real on-chain path is documented in docs/MAGICBLOCK.md.
 */

export type ErPhase = "idle" | "delegated" | "committed" | "undelegated";

export interface ErMove {
  id: number;
  label: string;
  latencyMs: number;
  at: string;
}

export interface ErReceipt {
  sessionId: string;
  moves: number;
  finalScore: number;
  finalBankroll: number;
  roundsPlayed: number;
  roundsWon: number;
  committedAt: string;
  network: "local-simulation";
  onChainTx: null;
}

const PHASE_LABEL: Record<ErPhase, string> = {
  idle: "Idle — no session",
  delegated: "Delegated — session live",
  committed: "Committed — receipt ready",
  undelegated: "Undelegated — session closed",
};

export default function ErSessionPanel({
  phase,
  sessionId,
  moves,
  receipt,
}: {
  phase: ErPhase;
  sessionId: string | null;
  moves: ErMove[];
  receipt: ErReceipt | null;
}) {
  const avgLatency =
    moves.length > 0
      ? Math.round(moves.reduce((s, m) => s + m.latencyMs, 0) / moves.length)
      : null;
  return (
    <section className="rounded-xl border border-ink-600 bg-ink-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-white">
          ⚡ Ephemeral Rollup session
        </h2>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            phase === "delegated"
              ? "bg-accent/15 text-accent"
              : "bg-ink-700 text-slate-300"
          }`}
        >
          {PHASE_LABEL[phase]}
        </span>
      </div>

      <p className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs leading-relaxed text-amber-200">
        SIMULATED session — runs locally in your browser. No account is
        delegated on Solana and no transaction is sent in this build. A real
        MagicBlock Ephemeral Rollup would delegate the game-session account
        to an ER validator, run each move in ~10–50&nbsp;ms, then commit the
        final score back to Solana. See{" "}
        <span className="font-mono">docs/MAGICBLOCK.md</span> for the devnet
        path (public endpoint, no key, devnet SOL only).
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded-lg bg-ink-800 px-2 py-2">
          <dt className="text-slate-500">Session</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-200">
            {sessionId ?? "—"}
          </dd>
        </div>
        <div className="rounded-lg bg-ink-800 px-2 py-2">
          <dt className="text-slate-500">Moves in session</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-200">
            {moves.length}
          </dd>
        </div>
        <div className="rounded-lg bg-ink-800 px-2 py-2">
          <dt className="text-slate-500">Avg move latency</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-200">
            {avgLatency === null ? "—" : `${avgLatency} ms (local)`}
          </dd>
        </div>
        <div className="rounded-lg bg-ink-800 px-2 py-2">
          <dt className="text-slate-500">On-chain tx</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-200">
            none (simulated)
          </dd>
        </div>
      </dl>

      {moves.length > 0 && (
        <ul className="mt-3 max-h-32 space-y-1 overflow-y-auto text-xs">
          {moves.slice(-6).map((m) => (
            <li key={m.id} className="flex justify-between gap-2 font-mono text-slate-300">
              <span className="truncate">{m.label}</span>
              <span className="shrink-0 text-slate-500">
                {m.latencyMs} ms · {m.at}
              </span>
            </li>
          ))}
        </ul>
      )}

      {receipt && (
        <div className="mt-3">
          <h3 className="text-sm font-semibold text-white">Commit receipt (local)</h3>
          <pre className="mt-1 max-h-44 overflow-auto rounded-lg bg-ink-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
            {JSON.stringify(receipt, null, 2)}
          </pre>
          <p className="mt-1 text-[11px] text-slate-500">
            In the on-chain build this receipt is what gets committed to
            Solana at session end; here it is only a local record.
          </p>
        </div>
      )}
    </section>
  );
}
