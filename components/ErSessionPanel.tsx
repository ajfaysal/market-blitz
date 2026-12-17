"use client";

/**
 * Ephemeral Rollup panel — real devnet deployment, read live.
 *
 * Three honest layers, labelled as such:
 *  1. LIVE ON-CHAIN PROOF: the deployed Anchor program and its proof
 *     session account, read from Solana devnet + the MagicBlock ER
 *     every 15s (lib/er.ts). Bankroll/score/rounds are decoded from
 *     the chain, never hardcoded.
 *  2. RUN A REAL ON-CHAIN ROUND: a throwaway devnet keypair in this
 *     browser executes initialize -> delegate -> predict -> settle +
 *     commit -> undelegate against the deployed program
 *     (lib/er-browser.ts). Devnet test value only.
 *  3. YOUR BROWSER GAME SESSION: the local 5-round game mirrors the
 *     same lifecycle in your browser with virtual money. Browser
 *     game rounds do NOT write on-chain — layer 2 is the on-chain
 *     path, and it says so.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  PROGRAM_ID,
  PROOF_TXS,
  SESSION_PDA,
  baseAddressUrl,
  baseTxUrl,
  erTxUrl,
  fetchLiveErSnapshot,
  type GameSessionState,
  type LiveErSnapshot,
} from "@/lib/er";
import { STAKES, type Direction, type Stake } from "@/lib/game";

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
  idle: "Idle — no game running",
  delegated: "Game session open (local)",
  committed: "Game finished — local receipt ready",
  undelegated: "Game session closed (local)",
};

function short(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-6)}`;
}

function StateGrid({
  title,
  state,
  emptyNote,
}: {
  title: string;
  state: GameSessionState | null;
  emptyNote: string;
}) {
  return (
    <div className="rounded-lg bg-ink-800 p-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </p>
      {state ? (
        <dl className="mt-1.5 grid grid-cols-2 gap-1.5 font-mono text-xs">
          <div>
            <dt className="text-slate-500">bankroll</dt>
            <dd className="font-bold text-white">
              ${state.bankroll.toLocaleString("en-US")}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">score</dt>
            <dd className="font-bold text-accent">{state.score} pts</dd>
          </div>
          <div>
            <dt className="text-slate-500">rounds</dt>
            <dd className="font-bold text-white">
              {state.roundsPlayed} played · {state.roundsWon} won
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">pending</dt>
            <dd className="font-bold text-white">
              {state.hasPendingPrediction
                ? `${state.pendingDirectionUp ? "UP" : "DOWN"} $${state.pendingStake}`
                : "none"}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="mt-1.5 text-xs text-slate-400">{emptyNote}</p>
      )}
    </div>
  );
}

interface BrowserStep {
  label: string;
  sig?: string;
  layer?: "base" | "er";
  note?: string;
}

export default function ErSessionPanel({
  phase,
  sessionId,
  moves,
  receipt,
  solSafetyScore,
}: {
  phase: ErPhase;
  sessionId: string | null;
  moves: ErMove[];
  receipt: ErReceipt | null;
  solSafetyScore: number | null;
}) {
  const avgLatency =
    moves.length > 0
      ? Math.round(moves.reduce((s, m) => s + m.latencyMs, 0) / moves.length)
      : null;

  /* --- live on-chain snapshot --- */
  const [snapshot, setSnapshot] = useState<LiveErSnapshot | null>(null);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      const snap = await fetchLiveErSnapshot();
      setSnapshot(snap);
      setSnapshotError(null);
    } catch (e) {
      setSnapshotError(
        e instanceof Error ? e.message : "devnet RPC unreachable",
      );
    }
  }, []);
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15_000);
    return () => clearInterval(id);
  }, [refresh]);

  /* --- browser on-chain round --- */
  const [ocDirection, setOcDirection] = useState<Direction>("up");
  const [ocStake, setOcStake] = useState<Stake>(500);
  const [ocRunning, setOcRunning] = useState(false);
  const [ocSteps, setOcSteps] = useState<BrowserStep[]>([]);
  const [ocError, setOcError] = useState<string | null>(null);
  const [ocDone, setOcDone] = useState<string | null>(null);
  const runningRef = useRef(false);

  const runOnChain = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setOcRunning(true);
    setOcSteps([]);
    setOcError(null);
    setOcDone(null);
    try {
      const { runOnChainRound } = await import("@/lib/er-browser");
      const result = await runOnChainRound(
        ocDirection,
        ocStake,
        solSafetyScore,
        (step) => setOcSteps((prev) => [...prev, step]),
      );
      setOcDone(
        result.finalState
          ? `Round complete on-chain: ${result.won ? `WIN +${result.points} pts` : "LOSS"} — session ${short(result.sessionPda)} now shows bankroll $${result.finalState.bankroll.toLocaleString("en-US")}, score ${result.finalState.score} pts, ${result.finalState.roundsPlayed} round(s) played.`
          : "Round transactions landed; final state is still finalizing on the base layer — refresh in a minute.",
      );
      refresh();
    } catch (e) {
      setOcError(
        e instanceof Error
          ? e.message
          : "On-chain round failed — see the steps above.",
      );
    } finally {
      runningRef.current = false;
      setOcRunning(false);
    }
  }, [ocDirection, ocStake, solSafetyScore, refresh]);

  return (
    <section
      id="er-proof"
      className="scroll-mt-24 rounded-xl border border-ink-600 bg-ink-900 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-white">
          ⚡ Ephemeral Rollup — live on Solana devnet
        </h2>
        <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
          Program deployed · state read live
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        The Anchor program below is deployed on Solana devnet and a real
        session lifecycle (delegate → predict → settle + commit →
        undelegate) has been executed on the MagicBlock Ephemeral Rollup.
        The numbers here are decoded from the chain in your browser every
        15 seconds. Your 5-round browser game (virtual money) stays local
        — use the on-chain round button to write a real devnet round.
      </p>

      <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <div className="rounded-lg bg-ink-800 px-2.5 py-2">
          <dt className="text-slate-500">Program (devnet)</dt>
          <dd className="mt-0.5 break-all font-mono font-semibold text-slate-200">
            <a
              href={baseAddressUrl(PROGRAM_ID)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline-offset-2 hover:underline"
            >
              {short(PROGRAM_ID)}
            </a>{" "}
            <span className="text-slate-500">{PROGRAM_ID}</span>
          </dd>
        </div>
        <div className="rounded-lg bg-ink-800 px-2.5 py-2">
          <dt className="text-slate-500">
            Proof session account{" "}
            {snapshot && (
              <span className={snapshot.delegated ? "text-amber-300" : "text-emerald-300"}>
                · {snapshot.delegated ? "currently delegated to the ER" : "on base layer"}
              </span>
            )}
          </dt>
          <dd className="mt-0.5 break-all font-mono font-semibold text-slate-200">
            <a
              href={baseAddressUrl(SESSION_PDA)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline-offset-2 hover:underline"
            >
              {short(SESSION_PDA)}
            </a>{" "}
            <span className="text-slate-500">{SESSION_PDA}</span>
          </dd>
        </div>
      </dl>

      {snapshotError && !snapshot && (
        <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-300">
          Could not read devnet state ({snapshotError}). The proof
          transactions below are permanent; live numbers will appear when
          the RPC answers.
        </p>
      )}

      {snapshot && (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <StateGrid
              title="Base layer — last committed state"
              state={snapshot.base.state}
              emptyNote={
                snapshot.base.error
                  ? `unreachable (${snapshot.base.error})`
                  : "state is inside the ER right now (delegated)"
              }
            />
            <StateGrid
              title="Inside the Ephemeral Rollup"
              state={snapshot.er.state}
              emptyNote={
                snapshot.er.error
                  ? `unreachable (${snapshot.er.error})`
                  : "not delegated right now — the ER copy appears while a session is delegated"
              }
            />
          </div>
          <ul className="mt-2 space-y-1 font-mono text-[11px] text-slate-300">
            {snapshot.endpoints.map((ep) => (
              <li key={ep.url} className="flex flex-wrap justify-between gap-2">
                <span>{ep.name}</span>
                <span className={ep.ok ? "text-emerald-300" : "text-amber-300"}>
                  {ep.ok
                    ? `live · slot ${ep.slot?.toLocaleString()} · ${ep.latencyMs} ms`
                    : `unreachable (${ep.error ?? "error"})`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11px] text-slate-500">
            Checked {new Date(snapshot.checkedAt).toLocaleTimeString("en-GB")}{" "}
            · auto-refreshes every 15s · read-only JSON-RPC from your browser.
          </p>
        </>
      )}

      {/* Proof transactions */}
      <h3 className="mt-4 text-sm font-semibold text-white">
        Proof transactions (executed lifecycle)
      </h3>
      <ul className="mt-2 space-y-1.5 text-xs">
        {PROOF_TXS.map((tx, i) => (
          <li
            key={tx.sig}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink-800 px-2.5 py-2"
          >
            <span className="text-slate-200">
              <span className="font-mono text-slate-500">{i + 1}.</span>{" "}
              <span className="font-mono font-semibold">{tx.step}</span>{" "}
              <span className="text-slate-500">· {tx.layer}</span>
            </span>
            <a
              href={tx.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-accent underline-offset-2 hover:underline"
            >
              {short(tx.sig)} ↗
            </a>
          </li>
        ))}
      </ul>

      {/* Browser on-chain round */}
      <div className="mt-4 rounded-lg border border-accent/30 bg-accent/5 p-3">
        <h3 className="text-sm font-semibold text-white">
          Run a real on-chain round (devnet)
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          Your browser generates a throwaway devnet keypair (kept only in
          this browser — never send it real SOL), airdrops free devnet SOL,
          then runs the full lifecycle against the deployed program:
          initialize → delegate → place_prediction in the ER → settle on
          the live SOL price after 12s → commit → undelegate. Takes about
          a minute. All value is testnet value.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5" role="group" aria-label="On-chain direction">
            {(["up", "down"] as Direction[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setOcDirection(d)}
                disabled={ocRunning}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${
                  ocDirection === d
                    ? d === "up"
                      ? "bg-emerald-500 text-white"
                      : "bg-red-500 text-white"
                    : "bg-ink-700 text-slate-200 hover:bg-ink-600"
                }`}
              >
                {d === "up" ? "▲ SOL UP" : "▼ SOL DOWN"}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5" role="group" aria-label="On-chain stake">
            {STAKES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setOcStake(s)}
                disabled={ocRunning}
                className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold disabled:opacity-50 ${
                  ocStake === s
                    ? "bg-accent text-ink-950"
                    : "bg-ink-700 text-slate-200 hover:bg-ink-600"
                }`}
              >
                ${s}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={runOnChain}
            disabled={ocRunning}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {ocRunning ? "Running on-chain round…" : "▶ Run on-chain round"}
          </button>
        </div>
        {ocSteps.length > 0 && (
          <ol className="mt-3 space-y-1.5 text-xs">
            {ocSteps.map((s, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 rounded-lg bg-ink-800 px-2.5 py-1.5">
                <span className="text-slate-200">
                  {s.label}
                  {s.note && <span className="text-slate-500"> · {s.note}</span>}
                </span>
                {s.sig && (
                  <a
                    href={s.layer === "er" ? erTxUrl(s.sig) : baseTxUrl(s.sig)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-accent underline-offset-2 hover:underline"
                  >
                    {short(s.sig)} ↗
                  </a>
                )}
              </li>
            ))}
          </ol>
        )}
        {ocDone && (
          <p className="mt-2 rounded-lg bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
            ✓ {ocDone}
          </p>
        )}
        {ocError && (
          <p className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-300">
            On-chain round stopped: {ocError}
          </p>
        )}
      </div>

      {/* Local browser game session */}
      <div className="mt-4 border-t border-ink-700/60 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">
            Your browser game session (local, virtual money)
          </h3>
          <span className="rounded-full bg-ink-700 px-2.5 py-1 text-xs font-semibold text-slate-300">
            {PHASE_LABEL[phase]}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          The 5-round game above mirrors the same lifecycle locally so you
          can play instantly. These moves are <strong>not</strong> sent
          on-chain; the on-chain path is the button above.
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div className="rounded-lg bg-ink-800 px-2 py-2">
            <dt className="text-slate-500">Game session</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-200">
              {sessionId ?? "—"}
            </dd>
          </div>
          <div className="rounded-lg bg-ink-800 px-2 py-2">
            <dt className="text-slate-500">Moves</dt>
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
              none (local game)
            </dd>
          </div>
        </dl>
        {moves.length > 0 && (
          <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs">
            {moves.slice(-6).map((m) => (
              <li
                key={m.id}
                className="flex justify-between gap-2 font-mono text-slate-300"
              >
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
            <h4 className="text-sm font-semibold text-white">
              Commit receipt (local game)
            </h4>
            <pre className="mt-1 max-h-44 overflow-auto rounded-lg bg-ink-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
              {JSON.stringify(receipt, null, 2)}
            </pre>
            <p className="mt-1 text-[11px] text-slate-500">
              This is the local game's record. On-chain, the same fields
              live in the GameSession account and are committed back to
              Solana by settle_round — see the proof above.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
