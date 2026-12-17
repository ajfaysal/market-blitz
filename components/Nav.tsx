"use client";

import { useState } from "react";

const LINKS = [
  { href: "#play", label: "Play" },
  { href: "#market", label: "Live market" },
  { href: "#er-proof", label: "Live ER proof" },
  { href: "#how", label: "How it works" },
  { href: "#rules", label: "Rules & scoring" },
  { href: "#run", label: "Run it yourself" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="Sections" className="relative">
      <ul className="hidden items-center gap-1 lg:flex">
        {LINKS.map((l) => (
          <li key={l.href}>
            <a
              href={l.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 hover:bg-ink-800 hover:text-white"
            >
              {l.label}
            </a>
          </li>
        ))}
        <li>
          <a
            href="https://github.com/ajfaysal/market-blitz"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-accent hover:bg-ink-800"
          >
            GitHub ↗
          </a>
        </li>
      </ul>
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-600 bg-ink-800 text-slate-200 lg:hidden"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden
        >
          {open ? (
            <>
              <path d="M6 6l12 12M18 6L6 18" />
            </>
          ) : (
            <>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </>
          )}
        </svg>
      </button>
      {open && (
        <ul className="absolute right-0 top-11 z-50 w-56 rounded-xl border border-ink-600 bg-ink-900 p-2 shadow-xl lg:hidden">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-ink-800"
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href="https://github.com/ajfaysal/market-blitz"
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-ink-800"
            >
              GitHub ↗
            </a>
          </li>
        </ul>
      )}
    </nav>
  );
}
