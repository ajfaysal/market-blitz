/**
 * buildMarketMemo — plain-English market memo for one game token.
 *
 * Adapted from Long Tail Lens lib/agent.ts buildMemo: same hard rule —
 * every figure in the memo is copied from live data and cited to its
 * source URL. Nothing is invented, estimated or rounded into existence.
 * When a figure is missing, the memo says it is unknown instead of
 * guessing. Shorter here (4-5 sentences) because it sits on a game card.
 */

import type { GameToken } from "./types";

function fmtUsd(value: number | null): string | null {
  if (value === null) return null;
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  return `$${value.toFixed(6)}`;
}

function fmtPrice(value: number | null): string | null {
  if (value === null) return null;
  if (value >= 1) return `$${value.toLocaleString("en-US", { maximumFractionDigits: 4 })}`;
  // Small prices: keep 8 decimals, trim trailing zeros (BONK ~$0.00000189).
  return `$${value.toFixed(8).replace(/0+$/, "").replace(/\.$/, "")}`;
}

export function buildMarketMemo(t: GameToken): string {
  const name = t.name || t.symbol.toUpperCase() || "This token";
  const symbol = t.symbol ? `$${t.symbol.toUpperCase()}` : name;
  const src = t.coinGeckoUrl;
  const sentences: string[] = [];

  const price = fmtPrice(t.priceUsd);
  if (price) {
    sentences.push(
      `${name} (${symbol}) is trading at ${price} right now. (Source: ${src})`,
    );
  } else {
    sentences.push(
      `${name} (${symbol}) was found, but no current price was returned, so no price can be quoted here. (Source: ${src})`,
    );
  }

  const mcap = fmtUsd(t.marketCap);
  const vol = fmtUsd(t.volume24h);
  if (mcap && vol) {
    sentences.push(
      `It has a market cap of ${mcap} with ${vol} traded in the last 24 hours. (Source: ${src})`,
    );
  } else if (mcap) {
    sentences.push(
      `It has a market cap of ${mcap}, but 24h trading volume was not reported. (Source: ${src})`,
    );
  } else if (vol) {
    sentences.push(
      `It traded ${vol} in the last 24 hours, but market cap was not reported. (Source: ${src})`,
    );
  } else {
    sentences.push(
      `Neither market cap nor 24h volume was reported, so size and activity are unknown. (Source: ${src})`,
    );
  }

  if (t.priceChange24h !== null && t.priceChange7d !== null) {
    sentences.push(
      `The price moved ${t.priceChange24h.toFixed(2)}% in the last 24h and ${t.priceChange7d.toFixed(2)}% over the last 7 days. (Source: ${src})`,
    );
  } else if (t.priceChange24h !== null) {
    sentences.push(
      `The price moved ${t.priceChange24h.toFixed(2)}% in the last 24h; the 7-day move was not reported. (Source: ${src})`,
    );
  } else {
    sentences.push(`No recent price-change data was reported. (Source: ${src})`);
  }

  if (t.safetyScore !== null && t.riskScore !== null) {
    const verdict =
      t.safetyScore >= 75
        ? "relatively few warning signs in the available data"
        : t.safetyScore >= 50
          ? "some caution warranted"
          : t.safetyScore >= 25
            ? "multiple warning signs"
            : "severe warning signs";
    sentences.push(
      `The safety score is ${t.safetyScore}/100 (risk score ${t.riskScore}/100), meaning ${verdict}. The score is computed only from the figures above — riskier tokens pay more points if your call is right.`,
    );
  } else {
    sentences.push(
      `No safety score could be computed because too little data was returned — an unknown token is not the same as a safe one.`,
    );
  }

  const topFlag =
    t.redFlags.find((f) => f.severity === "high") ??
    t.redFlags.find((f) => f.severity === "medium");
  if (topFlag) {
    sentences.push(`Main concern: ${topFlag.message}`);
  }

  sentences.push(
    `This is an automated summary of public market data, not financial advice.`,
  );
  return sentences.join("\n\n");
}
