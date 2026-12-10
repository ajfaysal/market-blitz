"use client";

import { useState } from "react";
import type { GameToken } from "@/lib/types";
import Sparkline from "./Sparkline";

export function fmtPrice(value: number | null): string {
  if (value === null) return "—";
  if (value >= 1) return `$${value.toLocaleString("en-US", { maximumFractionDigits: 4 })}`;
  // Small prices: keep 8 decimals, trim trailing zeros (BONK ~$0.00000189).
  return `$${value.toFixed(8).replace(/0+$/, "").replace(/\.$/, "")}`;
}

export function fmtUsd(value: number | null): string {
  if (value === null) return "—";
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  return `$${value.toFixed(6)}`;
}

function fmtPct(value: number | null): string {
  if (value === null) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

function scoreColor(score: number | null): string {
  if (score === null) return "text-slate-400";
  if (score >= 75) return "text-accent";
  if (score >= 50) return "text-yellow-400";
  return "text-red-400";
}

export default function TokenCard({
  token,
  selected,
  onSelect,
  disabled,
}: {
  token: GameToken;
  selected: boolean;
  onSelect: () => void;
  disabled: boolean;
}) {
  const [showMemo, setShowMemo] = useState(false);
  const change = token.priceChange24h;
  return (
    <article
      className={`flex flex-col rounded-xl border p-4 transition-colors ${
        selected
          ? "border-accent bg-ink-800 shadow-[0_0_0_1px_#14f195]"
          : "border-ink-600 bg-ink-900 hover:border-ink-600/80"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-white">
            {token.name || token.id}{" "}
            <span className="text-sm font-medium text-slate-400">
              ${token.symbol ? token.symbol.toUpperCase() : "?"}
            </span>
          </h3>
          <p className="font-mono text-2xl font-bold text-white">
            {fmtPrice(token.priceUsd)}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
            change === null
              ? "bg-ink-700 text-slate-300"
              : change >= 0
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-red-500/15 text-red-400"
          }`}
        >
          {fmtPct(change)} / 24h
        </span>
      </div>

      <div className="mt-3">
        <Sparkline values={token.sparkline} />
        <p className="mt-1 text-[11px] text-slate-500">24h price chart — CoinGecko</p>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg bg-ink-800 px-1 py-2">
          <dt className="text-slate-500">Market cap</dt>
          <dd className="mt-0.5 font-semibold text-slate-200">{fmtUsd(token.marketCap)}</dd>
        </div>
        <div className="rounded-lg bg-ink-800 px-1 py-2">
          <dt className="text-slate-500">24h volume</dt>
          <dd className="mt-0.5 font-semibold text-slate-200">{fmtUsd(token.volume24h)}</dd>
        </div>
        <div className="rounded-lg bg-ink-800 px-1 py-2">
          <dt className="text-slate-500">7d change</dt>
          <dd className="mt-0.5 font-semibold text-slate-200">{fmtPct(token.priceChange7d)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-sm">
          Safety score:{" "}
          <span className={`font-mono text-base font-bold ${scoreColor(token.safetyScore)}`}>
            {token.safetyScore === null ? "—" : `${token.safetyScore}/100`}
          </span>
          <span className="ml-2 text-xs text-slate-400">
            {token.safetyScore === null
              ? "unknown"
              : token.safetyScore < 50
                ? "risky — pays 2× points"
                : token.safetyScore < 75
                  ? "medium risk — pays 1.5× points"
                  : "safer — pays 1× points"}
          </span>
        </p>
      </div>
      {token.redFlags.length > 0 && (
        <p className="mt-1 text-xs leading-snug text-amber-300/90">
          ⚠ {token.redFlags[0].message}
          {token.redFlags.length > 1 ? ` (+${token.redFlags.length - 1} more)` : ""}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onSelect}
          disabled={disabled}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            selected
              ? "bg-accent text-ink-950"
              : "bg-ink-700 text-slate-100 hover:bg-ink-600 disabled:cursor-not-allowed disabled:opacity-50"
          }`}
        >
          {selected ? "✓ Picked for this round" : "Pick this token"}
        </button>
        <button
          type="button"
          onClick={() => setShowMemo((v) => !v)}
          className="rounded-lg border border-ink-600 px-3 py-2 text-sm font-medium text-slate-300 hover:bg-ink-800"
        >
          {showMemo ? "Hide memo" : "Memo"}
        </button>
      </div>

      {showMemo && token.memo && (
        <div className="mt-3 whitespace-pre-line rounded-lg bg-ink-800 p-3 text-xs leading-relaxed text-slate-300">
          {token.memo}
        </div>
      )}

      <p className="mt-3 text-[11px] text-slate-500">
        Sources:{" "}
        <a
          href={token.coinGeckoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline-offset-2 hover:underline"
        >
          CoinGecko
        </a>
        {token.geckoTerminalUrl && (
          <>
            {" · "}
            <a
              href={token.geckoTerminalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline-offset-2 hover:underline"
            >
              GeckoTerminal
            </a>
          </>
        )}
      </p>
    </article>
  );
}
