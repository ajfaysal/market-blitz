"use client";

import type { LeaderboardEntry } from "@/lib/types";

/** Local-only leaderboard (localStorage). No server, no accounts. */
export default function Leaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <section className="rounded-xl border border-ink-600 bg-ink-900 p-4">
      <h2 className="text-base font-bold text-white">🏆 Local leaderboard</h2>
      <p className="mt-1 text-xs text-slate-400">
        Stored only in this browser (localStorage). No account, no server.
      </p>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-slate-400">
          No finished games yet — finish a game to claim a spot.
        </p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {entries.map((e, i) => (
            <li
              key={`${e.date}-${i}`}
              className="flex items-center justify-between gap-2 rounded-lg bg-ink-800 px-3 py-2 text-sm"
            >
              <span className="flex items-center gap-2">
                <span className="w-6 font-mono font-bold text-accent">#{i + 1}</span>
                <span className="font-semibold text-white">{e.name}</span>
                <span className="text-xs text-slate-400">
                  {e.wins}/{e.rounds} won · ${e.bankroll.toLocaleString("en-US")}
                </span>
              </span>
              <span className="font-mono font-bold text-white">
                {e.score.toLocaleString("en-US")} pts
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
