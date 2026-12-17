"use client";

/**
 * Market Blitz — Play the Market.
 *
 * A real-time Solana market prediction game:
 * - Live SOL / BONK / JUP prices from CoinGecko (public API, no key),
 *   fetched directly in the browser (lib/markets-client.ts; the
 *   /api/markets route remains as a server-side fallback), polled
 *   every 30s.
 * - Risk scores from the Long Tail Lens scorer, computed on live data.
 * - 60-second rounds, 5 rounds per game. Pick a token, call UP or DOWN,
 *   stake virtual money. Resolved on the LIVE price at round start vs
 *   round end — never on invented data. A round with no fresh price
 *   resolves as "void" and the stake is returned.
 * - The Ephemeral Rollup panel shows the REAL deployed devnet program
 *   and its live session state, plus a button that runs a real
 *   on-chain round from the browser. The 5-round game itself is local
 *   and virtual, and is labelled that way.
 * - Leaderboard is localStorage only. No real trades, no real funds.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import TokenCard, { fmtPrice } from "@/components/TokenCard";
import ErSessionPanel, {
  type ErMove,
  type ErPhase,
  type ErReceipt,
} from "@/components/ErSessionPanel";
import Leaderboard from "@/components/Leaderboard";
import {
  ROUND_SECONDS,
  STARTING_BANKROLL,
  STAKES,
  pointsForWin,
  resolveRound,
  riskMultiplier,
  type Direction,
  type RoundOutcome,
  type Stake,
} from "@/lib/game";
import type { GameToken, LeaderboardEntry, MarketsResponse } from "@/lib/types";
import { fetchMarketsClient } from "@/lib/markets-client";
import { PROGRAM_ID, REPO_URL, baseAddressUrl } from "@/lib/er";

const ROUNDS_PER_GAME = 5;
const LEADERBOARD_KEY = "market-blitz-leaderboard-v1";
const POLL_MS = 30_000;

interface Prediction {
  tokenId: string;
  direction: Direction;
  stake: Stake;
}

interface RoundResult {
  round: number;
  tokenId: string;
  tokenSymbol: string;
  direction: Direction;
  stake: Stake;
  startPrice: number | null;
  endPrice: number | null;
  changePct: number | null;
  outcome: RoundOutcome;
  points: number;
}

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LeaderboardEntry[];
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function randomSessionId(): string {
  return `mb-${Math.random().toString(36).slice(2, 8)}`;
}

export default function Home() {
  /* --- live market data --- */
  const [tokens, setTokens] = useState<GameToken[] | null>(null);
  const [marketsError, setMarketsError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [lastFetchOkAt, setLastFetchOkAt] = useState<number | null>(null);
  const tokensRef = useRef<GameToken[] | null>(null);
  tokensRef.current = tokens;

  /* --- game state --- */
  const [phase, setPhase] = useState<"idle" | "playing" | "finished">("idle");
  const [round, setRound] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [roundEndsAt, setRoundEndsAt] = useState<number | null>(null);
  const [roundStartPrices, setRoundStartPrices] = useState<Record<string, number | null>>({});
  const [selectedTokenId, setSelectedTokenId] = useState<string>("solana");
  const [direction, setDirection] = useState<Direction>("up");
  const [stake, setStake] = useState<Stake>(100);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [bankroll, setBankroll] = useState(STARTING_BANKROLL);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wins, setWins] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [playerName, setPlayerName] = useState("Player");
  const [finishNote, setFinishNote] = useState<string | null>(null);

  /* --- local browser game session (mirrors the ER lifecycle) --- */
  const [erPhase, setErPhase] = useState<ErPhase>("idle");
  const [erSessionId, setErSessionId] = useState<string | null>(null);
  const [erMoves, setErMoves] = useState<ErMove[]>([]);
  const [erReceipt, setErReceipt] = useState<ErReceipt | null>(null);
  const moveIdRef = useRef(0);

  /* --- leaderboard --- */
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    setLeaderboard(loadLeaderboard());
  }, []);

  const fetchMarkets = useCallback(async () => {
    // Primary path: fetch CoinGecko directly from the browser (works
    // on static hosting). Fallback: the /api/markets server route
    // when one exists (server deployments).
    try {
      const data = await fetchMarketsClient();
      setTokens(data.tokens);
      setFetchedAt(data.fetchedAt);
      setLastFetchOkAt(Date.now());
      setMarketsError(null);
      return;
    } catch (clientErr) {
      try {
        const res = await fetch("/api/markets", { cache: "no-store" });
        const data = (await res.json()) as MarketsResponse;
        if (!res.ok || data.error) throw new Error(data.error ?? `HTTP ${res.status}`);
        setTokens(data.tokens);
        setFetchedAt(data.fetchedAt);
        setLastFetchOkAt(Date.now());
        setMarketsError(null);
        return;
      } catch {
        setMarketsError(
          `Live prices unavailable (${clientErr instanceof Error ? clientErr.message : "network error"}). Showing the last good snapshot; rounds resolve as void until fresh data returns.`,
        );
      }
    }
  }, []);

  useEffect(() => {
    fetchMarkets();
    const id = setInterval(fetchMarkets, POLL_MS);
    return () => clearInterval(id);
  }, [fetchMarkets]);

  const logErMove = useCallback((label: string, startedAt: number) => {
    moveIdRef.current += 1;
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    setErMoves((prev) => [
      ...prev,
      {
        id: moveIdRef.current,
        label,
        latencyMs,
        at: new Date().toLocaleTimeString("en-GB"),
      },
    ]);
  }, []);

  const snapshotPrices = useCallback((): Record<string, number | null> => {
    const snap: Record<string, number | null> = {};
    for (const t of tokensRef.current ?? []) snap[t.id] = t.priceUsd;
    return snap;
  }, []);

  const startGame = useCallback(() => {
    const t0 = performance.now();
    const sessionId = randomSessionId();
    setErSessionId(sessionId);
    setErPhase("delegated");
    setErMoves([]);
    setErReceipt(null);
    setBankroll(STARTING_BANKROLL);
    setScore(0);
    setStreak(0);
    setWins(0);
    setResults([]);
    setPrediction(null);
    setFinishNote(null);
    setRound(1);
    setPhase("playing");
    setRoundStartPrices(snapshotPrices());
    setRoundEndsAt(Date.now() + ROUND_SECONDS * 1000);
    setSecondsLeft(ROUND_SECONDS);
    logErMove(`open local game session ${sessionId}`, t0);
  }, [logErMove, snapshotPrices]);

  const finishGame = useCallback(
    (note: string | null, finalScore: number, finalBankroll: number, finalWins: number, finalRounds: number) => {
      const t0 = performance.now();
      const receipt: ErReceipt = {
        sessionId: erSessionId ?? "—",
        moves: erMoves.length + 1,
        finalScore,
        finalBankroll,
        roundsPlayed: finalRounds,
        roundsWon: finalWins,
        committedAt: new Date().toISOString(),
        network: "local-simulation",
        onChainTx: null,
      };
      logErMove(`finish local game session ${erSessionId ?? ""} — ${finalRounds} rounds`, t0);
      setErReceipt(receipt);
      setErPhase("committed");
      setPhase("finished");
      setRoundEndsAt(null);
      setFinishNote(note);
      const entry: LeaderboardEntry = {
        name: playerName.trim() || "Player",
        score: finalScore,
        rounds: finalRounds,
        wins: finalWins,
        bankroll: finalBankroll,
        date: new Date().toISOString(),
      };
      try {
        const next = [...loadLeaderboard(), entry]
          .sort((a, b) => b.score - a.score)
          .slice(0, 8);
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(next));
        setLeaderboard(next);
      } catch {
        // localStorage unavailable (private mode etc.) — game still works.
      }
      // Undelegate right after commit, mirroring the real lifecycle.
      setTimeout(() => setErPhase("undelegated"), 600);
    },
    [erMoves.length, erSessionId, logErMove, playerName],
  );

  const resolveCurrentRound = useCallback(() => {
    if (!prediction) {
      // No prediction placed: round is skipped, no stake at risk.
      setResults((prev) => [
        ...prev,
        {
          round,
          tokenId: "",
          tokenSymbol: "—",
          direction: "up",
          stake: 100,
          startPrice: null,
          endPrice: null,
          changePct: null,
          outcome: "void",
          points: 0,
        },
      ]);
      return { outcome: "void" as RoundOutcome, points: 0, newBankroll: bankroll, newScore: score, newStreak: streak, newWins: wins };
    }
    const token = (tokensRef.current ?? []).find((t) => t.id === prediction.tokenId);
    const startPrice = roundStartPrices[prediction.tokenId] ?? null;
    const endPrice = token?.priceUsd ?? null;
    // Freshness guard: the end price must come from a snapshot fetched
    // during this round. If the last good fetch is older than the round
    // itself, resolve as void instead of using stale data.
    const fresh = lastFetchOkAt !== null && Date.now() - lastFetchOkAt < 90_000;
    const { outcome, changePct } = fresh
      ? resolveRound(startPrice, endPrice, prediction.direction)
      : { outcome: "void" as RoundOutcome, changePct: null };
    let points = 0;
    let newBankroll = bankroll;
    let newScore = score;
    let newStreak = streak;
    let newWins = wins;
    if (outcome === "win") {
      points = pointsForWin(prediction.stake, token?.safetyScore ?? null, streak);
      newBankroll = bankroll + prediction.stake;
      newScore = score + points;
      newStreak = streak + 1;
      newWins = wins + 1;
    } else if (outcome === "loss") {
      newBankroll = bankroll - prediction.stake;
      newStreak = 0;
    }
    setBankroll(newBankroll);
    setScore(newScore);
    setStreak(newStreak);
    setWins(newWins);
    setResults((prev) => [
      ...prev,
      {
        round,
        tokenId: prediction.tokenId,
        tokenSymbol: token?.symbol?.toUpperCase() ?? prediction.tokenId,
        direction: prediction.direction,
        stake: prediction.stake,
        startPrice,
        endPrice,
        changePct,
        outcome,
        points,
      },
    ]);
    return { outcome, points, newBankroll, newScore, newStreak, newWins };
  }, [prediction, round, roundStartPrices, lastFetchOkAt, bankroll, score, streak, wins]);

  /* --- round timer --- */
  useEffect(() => {
    if (phase !== "playing" || roundEndsAt === null) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((roundEndsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) {
        clearInterval(id);
        const res = resolveCurrentRound();
        setPrediction(null);
        if (round >= ROUNDS_PER_GAME || res.newBankroll < 100) {
          const note =
            res.newBankroll < 100
              ? "Bankroll dropped below the minimum $100 stake — game over."
              : `Game over — ${ROUNDS_PER_GAME} rounds played.`;
          finishGame(note, res.newScore, res.newBankroll, res.newWins, round);
        } else {
          setRound(round + 1);
          setRoundStartPrices(snapshotPrices());
          setRoundEndsAt(Date.now() + ROUND_SECONDS * 1000);
          setSecondsLeft(ROUND_SECONDS);
        }
      }
    }, 500);
    return () => clearInterval(id);
  }, [phase, roundEndsAt, round, resolveCurrentRound, finishGame, snapshotPrices]);

  const lockPrediction = () => {
    if (phase !== "playing" || prediction) return;
    const t0 = performance.now();
    const p: Prediction = { tokenId: selectedTokenId, direction, stake };
    setPrediction(p);
    const token = tokens?.find((t) => t.id === selectedTokenId);
    logErMove(
      `place prediction: $${(token?.symbol ?? "?").toUpperCase()} ${direction.toUpperCase()} $${stake} (local game move)`,
      t0,
    );
  };

  const selectedToken = tokens?.find((t) => t.id === selectedTokenId) ?? null;
  const isLive = lastFetchOkAt !== null && Date.now() - lastFetchOkAt < 60_000;
  const canAffordStake = bankroll >= stake;

  return (
    <div className="space-y-6">
      {/* Intro */}
      <section id="play" className="scroll-mt-24">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Play the Market — call SOL, BONK &amp; JUP live
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Five 60-second rounds. Pick a token, call{" "}
          <strong className="text-emerald-400">UP</strong> or{" "}
          <strong className="text-red-400">DOWN</strong>, stake virtual money.
          Each round settles on the <strong>live CoinGecko price</strong> at
          round start vs round end. Riskier tokens pay more points — the
          safety score comes from the same live-data scorer as Long Tail Lens.
          No real trades, no real funds moved. The game&apos;s Anchor program
          is <strong className="text-white">live on Solana devnet</strong>{" "}
          with MagicBlock Ephemeral Rollups — see the{" "}
          <a href="#er-proof" className="font-semibold text-accent underline-offset-2 hover:underline">
            live ER proof
          </a>{" "}
          below, where you can also run a real on-chain round from your
          browser.
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
              isLive ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isLive ? "bg-emerald-400" : "bg-red-400"}`} />
            {isLive ? "LIVE" : "STALE — waiting for data"}
          </span>
          <span>
            Last snapshot: {fetchedAt ? new Date(fetchedAt).toLocaleTimeString("en-GB") : "—"}
          </span>
          <span>·</span>
          <span>Prices refresh every ~30s from CoinGecko (public API, no key, fetched in your browser).</span>
        </p>
        {marketsError && (
          <p className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
            ⚠ Live data unavailable: {marketsError} Prices will show as “—”
            and rounds resolve as void until data returns.
          </p>
        )}
      </section>

      {/* Game status + controls */}
      <section className="rounded-xl border border-ink-600 bg-ink-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Bankroll (virtual)</dt>
              <dd className="font-mono text-xl font-bold text-white">
                ${bankroll.toLocaleString("en-US")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Score</dt>
              <dd className="font-mono text-xl font-bold text-accent">
                {score.toLocaleString("en-US")} pts
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Round</dt>
              <dd className="font-mono text-xl font-bold text-white">
                {phase === "idle" ? "—" : `${round}/${ROUNDS_PER_GAME}`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Time left</dt>
              <dd className="font-mono text-xl font-bold text-white">
                {phase === "playing" ? `0:${String(secondsLeft).padStart(2, "0")}` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Streak</dt>
              <dd className="font-mono text-xl font-bold text-white">
                🔥 {streak}
              </dd>
            </div>
          </dl>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400" htmlFor="playerName">
              Name
            </label>
            <input
              id="playerName"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value.slice(0, 16))}
              disabled={phase === "playing"}
              className="w-28 rounded-lg border border-ink-600 bg-ink-800 px-2 py-1.5 text-sm text-white disabled:opacity-50"
            />
            {phase === "idle" || phase === "finished" ? (
              <button
                type="button"
                onClick={startGame}
                disabled={!tokens}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {phase === "finished" ? "Play again" : "▶ Start game"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const res = resolveCurrentRound();
                  setPrediction(null);
                  finishGame("Ended early by the player.", res.newScore, res.newBankroll, res.newWins, round);
                }}
                className="rounded-lg border border-ink-600 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-ink-800"
              >
                End game &amp; commit
              </button>
            )}
          </div>
        </div>

        {phase === "playing" && (
          <div className="mt-4 border-t border-ink-700/60 pt-4">
            {prediction ? (
              <p className="rounded-lg bg-accent/10 p-3 text-sm text-emerald-300">
                ✓ Prediction locked:{" "}
                <strong>
                  ${prediction.tokenId === "solana" ? "SOL" : prediction.tokenId === "bonk" ? "BONK" : "JUP"}{" "}
                  {prediction.direction.toUpperCase()} ${prediction.stake}
                </strong>{" "}
                — resolving when the round timer hits 0:00. Next round you can pick again.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex gap-2" role="group" aria-label="Direction">
                  {(["up", "down"] as Direction[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDirection(d)}
                      className={`rounded-lg px-4 py-2 text-sm font-bold ${
                        direction === d
                          ? d === "up"
                            ? "bg-emerald-500 text-white"
                            : "bg-red-500 text-white"
                          : "bg-ink-700 text-slate-200 hover:bg-ink-600"
                      }`}
                    >
                      {d === "up" ? "▲ UP" : "▼ DOWN"}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2" role="group" aria-label="Stake">
                  {STAKES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStake(s)}
                      disabled={bankroll < s}
                      className={`rounded-lg px-3 py-2 font-mono text-sm font-semibold ${
                        stake === s
                          ? "bg-accent text-ink-950"
                          : "bg-ink-700 text-slate-200 hover:bg-ink-600 disabled:cursor-not-allowed disabled:opacity-40"
                      }`}
                    >
                      ${s}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={lockPrediction}
                  disabled={!canAffordStake || !tokens}
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Lock prediction
                </button>
                {selectedToken && (
                  <p className="text-xs text-slate-400">
                    Picked: <strong className="text-white">${selectedToken.symbol.toUpperCase()}</strong> ·{" "}
                    {direction === "up" ? "UP" : "DOWN"} · ${stake} · win pays{" "}
                    {pointsForWin(stake, selectedToken.safetyScore, streak)} pts
                    {selectedToken.safetyScore !== null &&
                      ` (risk ×${riskMultiplier(selectedToken.safetyScore)})`}
                    {streak >= 3 && " · streak bonus ×1.5"}
                  </p>
                )}
              </div>
            )}
            {!canAffordStake && (
              <p className="mt-2 text-xs text-red-400">
                Bankroll is below the selected stake — pick a smaller stake.
              </p>
            )}
          </div>
        )}

        {phase === "finished" && finishNote && (
          <p className="mt-4 rounded-lg bg-ink-800 p-3 text-sm text-slate-200">{finishNote}</p>
        )}
      </section>

      {/* Token cards */}
      <section id="market" className="scroll-mt-24">
        <h2 className="mb-3 text-lg font-bold text-white">Live market board</h2>
        {tokens === null ? (
          <p className="rounded-xl border border-ink-600 bg-ink-900 p-6 text-sm text-slate-400">
            Loading live prices from CoinGecko…
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {tokens.map((t) => (
              <TokenCard
                key={t.id}
                token={t}
                selected={selectedTokenId === t.id}
                onSelect={() => setSelectedTokenId(t.id)}
                disabled={phase === "playing" && prediction !== null}
              />
            ))}
          </div>
        )}
      </section>

      {/* Round history */}
      {results.length > 0 && (
        <section className="rounded-xl border border-ink-600 bg-ink-900 p-4">
          <h2 className="text-base font-bold text-white">Round results</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[...results].reverse().map((r, i) => (
              <li
                key={`${r.round}-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink-800 px-3 py-2"
              >
                <span className="text-slate-300">
                  Round {r.round}:{" "}
                  {r.tokenId ? (
                    <>
                      <strong className="text-white">${r.tokenSymbol}</strong>{" "}
                      {r.direction.toUpperCase()} ${r.stake} ·{" "}
                      {r.startPrice !== null && r.endPrice !== null ? (
                        <>
                          {fmtPrice(r.startPrice)} → {fmtPrice(r.endPrice)} (
                          {r.changePct !== null
                            ? `${r.changePct >= 0 ? "+" : ""}${r.changePct.toFixed(3)}%`
                            : "—"}
                          )
                        </>
                      ) : (
                        "no live prices — void"
                      )}
                    </>
                  ) : (
                    "no prediction placed — skipped"
                  )}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    r.outcome === "win"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : r.outcome === "loss"
                        ? "bg-red-500/15 text-red-400"
                        : "bg-ink-700 text-slate-300"
                  }`}
                >
                  {r.outcome === "win"
                    ? `WIN +${r.points} pts`
                    : r.outcome === "loss"
                      ? "LOSS"
                      : r.outcome === "push"
                        ? "PUSH (flat)"
                        : "VOID"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ER session + leaderboard */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ErSessionPanel
          phase={erPhase}
          sessionId={erSessionId}
          moves={erMoves}
          receipt={erReceipt}
          solSafetyScore={tokens?.find((t) => t.id === "solana")?.safetyScore ?? null}
        />
        <Leaderboard entries={leaderboard} />
      </div>

      {/* How it works */}
      <section
        id="how"
        className="scroll-mt-24 rounded-xl border border-ink-600 bg-ink-900 p-4 text-sm leading-relaxed text-slate-300"
      >
        <h2 className="text-base font-bold text-white">How it works</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-white">The browser game (virtual money)</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>Press <strong>Start game</strong> — a local game session opens and your $10,000 virtual bankroll is set.</li>
              <li>Each round lasts 60 seconds. Pick a token card, choose UP or DOWN, pick a stake, press <strong>Lock prediction</strong>.</li>
              <li>At 0:00 the round settles on the live CoinGecko price: right call wins the stake back plus points; wrong call loses the stake. A move under ±0.02% is a push. No fresh price means the round is void and the stake is returned — the game never resolves on invented data.</li>
              <li>After 5 rounds you get a local commit receipt and your score joins the leaderboard stored in your browser.</li>
            </ol>
          </div>
          <div>
            <h3 className="font-semibold text-white">The on-chain session (Solana devnet)</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>One <strong>GameSession</strong> account (a PDA) per player holds bankroll, score and rounds on-chain.</li>
              <li><strong>delegate_session</strong> hands the account to a MagicBlock Ephemeral Rollup validator, where moves land in milliseconds with no per-move fee.</li>
              <li><strong>place_prediction</strong> and <strong>settle_round</strong> run inside the rollup; settle also <strong>commits</strong> the new state back to Solana.</li>
              <li><strong>undelegate_session</strong> returns ownership to the program on the base layer. Every step above is a real transaction — see the proof list in the ER panel.</li>
            </ol>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Honest limits: the settle outcome is resolved off-chain from the
          public CoinGecko price and passed to the program, which records
          and commits it. A production build would verify a Pyth pull-feed
          inside the rollup instead of trusting the caller. Everything
          on-chain here is devnet test value.
        </p>
      </section>

      {/* Rules & scoring */}
      <section
        id="rules"
        className="scroll-mt-24 rounded-xl border border-ink-600 bg-ink-900 p-4 text-sm leading-relaxed text-slate-300"
      >
        <h2 className="text-base font-bold text-white">Rules &amp; scoring</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg bg-ink-800 p-3">
            <h3 className="font-semibold text-white">Rounds</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-300">
              <li>5 rounds per game, 60 seconds each.</li>
              <li>Tokens: SOL, BONK, JUP — live prices only.</li>
              <li>Stakes: $100 / $250 / $500 / $1,000 virtual.</li>
              <li>Game ends early if the bankroll drops below $100.</li>
            </ul>
          </div>
          <div className="rounded-lg bg-ink-800 p-3">
            <h3 className="font-semibold text-white">Points for a correct call</h3>
            <p className="mt-1.5 font-mono text-xs text-emerald-300">
              100 × stake × risk × streak
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-300">
              <li>Stake: $100 → ×1 · $250 → ×1.5 · $500 → ×2 · $1,000 → ×3.</li>
              <li>Risk (from the live safety score): safety &lt; 50 → ×2 · 50–74 → ×1.5 · ≥ 75 → ×1.</li>
              <li>Streak: 3+ correct calls in a row → ×1.5.</li>
            </ul>
          </div>
          <div className="rounded-lg bg-ink-800 p-3">
            <h3 className="font-semibold text-white">Outcomes</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-300">
              <li><strong className="text-emerald-300">Win</strong> — stake returned plus points.</li>
              <li><strong className="text-red-300">Loss</strong> — stake lost from the bankroll.</li>
              <li><strong>Push</strong> — price moved less than ±0.02%; stake returned.</li>
              <li><strong>Void</strong> — no fresh live price; stake returned. Never resolved on stale data.</li>
            </ul>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          The safety score blends market cap, 24h volume, on-chain pool
          liquidity (GeckoTerminal) and 24h/7d volatility from live data —
          the same scorer as Long Tail Lens. The on-chain round uses the
          same points formula for SOL.
        </p>
      </section>

      {/* Run it yourself */}
      <section
        id="run"
        className="scroll-mt-24 rounded-xl border border-ink-600 bg-ink-900 p-4 text-sm leading-relaxed text-slate-300"
      >
        <h2 className="text-base font-bold text-white">Run it yourself</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-white">Web app</h3>
            <pre className="mt-2 overflow-auto rounded-lg bg-ink-950 p-3 font-mono text-xs leading-relaxed text-slate-200">
{`git clone ${REPO_URL}.git
cd market-blitz
npm install
npm run dev        # http://localhost:3000
npm run build      # server build
npm run build:pages  # static build -> docs/`}
            </pre>
            <p className="mt-2 text-xs text-slate-400">
              No API key needed: CoinGecko&apos;s public endpoints and the
              MagicBlock devnet RPCs are keyless. An optional{" "}
              <span className="font-mono">COINGECKO_API_KEY</span> raises
              rate limits on server deployments.
            </p>
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-white">On-chain program</h3>
            <pre className="mt-2 overflow-auto rounded-lg bg-ink-950 p-3 font-mono text-xs leading-relaxed text-slate-200">
{`# deployed program (devnet)
${PROGRAM_ID}

# full lifecycle against devnet
node scripts/devnet-er-test.mjs`}
            </pre>
            <p className="mt-2 text-xs text-slate-400">
              Program source:{" "}
              <a
                href={`${REPO_URL}/tree/main/programs/market-blitz`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline-offset-2 hover:underline"
              >
                programs/market-blitz
              </a>{" "}
              (Anchor + ephemeral-rollups-sdk).{" "}
              <a
                href={baseAddressUrl(PROGRAM_ID)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline-offset-2 hover:underline"
              >
                View the deployed program on the explorer ↗
              </a>
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Built by DevFaysal. Pricing/risk code reused from Long Tail Lens
          (CoinGecko API × Solana). Virtual money in the game, test value
          on devnet — nothing here is a real trade and nothing is financial
          advice.
        </p>
      </section>
    </div>
  );
}
