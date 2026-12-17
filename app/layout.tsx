import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "Market Blitz — Play the Market",
  description:
    "A real-time Solana market prediction game: live CoinGecko prices for SOL, BONK and JUP, risk scores, 60-second rounds, virtual money only — no real trades, no funds moved. Anchor program live on Solana devnet with MagicBlock Ephemeral Rollups.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink-950 font-sans text-slate-200 antialiased">
        <div className="flex min-h-screen flex-col">
          <header className="sticky top-0 z-40 border-b border-ink-700/60 bg-ink-900/90 backdrop-blur">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <a href="#play" className="flex items-center gap-3">
                <div
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent font-mono text-lg font-bold text-ink-950"
                >
                  ⚡
                </div>
                <div>
                  <p className="text-base font-bold leading-tight tracking-tight text-white sm:text-lg">
                    Market Blitz
                  </p>
                  <p className="text-xs leading-tight text-slate-400">
                    Play the Market — live Solana prices · MagicBlock Ephemeral Rollups
                  </p>
                </div>
              </a>
              <div className="flex items-center gap-3">
                <span className="hidden rounded-full border border-ink-600 bg-ink-800 px-3 py-1 text-xs font-medium text-slate-300 xl:inline-block">
                  Live CoinGecko data · Virtual money only · Devnet program live
                </span>
                <Nav />
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>

          <footer className="border-t border-ink-700/60 bg-ink-900/60">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p>
                Market Blitz by{" "}
                <span className="font-semibold text-slate-200">DevFaysal</span>{" "}
                — a real-time Solana market prediction game. Virtual money
                only: no real trades, no funds moved. On-chain parts run on
                Solana devnet (test value only). Not financial advice.
              </p>
              <p className="flex flex-wrap gap-x-3 gap-y-1">
                <a
                  href="https://github.com/ajfaysal/market-blitz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  GitHub repo
                </a>
                <a
                  href="https://www.coingecko.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  CoinGecko
                </a>
                <a
                  href="https://www.geckoterminal.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  GeckoTerminal
                </a>
                <a
                  href="https://www.magicblock.gg"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  MagicBlock
                </a>
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
