# Market Blitz — Deployment State

Prepared 2026-12-15 ~16:12 Asia/Dhaka (build window day 1).
Builder: DevFaysal — GitHub `ajfaysal`, X `@0xFaysalAI`.
Repo: https://github.com/ajfaysal/market-blitz (public, `main`).

**Status: deploy-ready, not yet deployed.** The production build and
a local production smoke test pass with live data (evidence below).
The only missing piece is a Vercel account connection, which only
the account owner can grant — the single step is at the end of this
document. No account was created and no login was attempted by the
agent. Cost so far: $0; the planned route is Vercel's free Hobby
tier.

## Build + smoke evidence (2026-12-15, this run)

- `npm run build` — **PASS** (Next.js 14.2.5, ~43s). Routes:
  `/` static (7.73 kB, 94.8 kB first load), `/api/er-status` and
  `/api/markets` dynamic server routes, `/icon.svg` static.
- Production server smoke test (`npm run start`, local ports
  3107/3108, stopped afterwards):
  - `GET /` → **200**, 14,533 bytes, title
    "Market Blitz — Play the Market".
  - `GET /api/markets` → **200**, live CoinGecko data at
    `2026-12-15T10:12:10Z`: SOL $59.90, BONK $0.00000189,
    JUP $0.200885. No error field.
  - `GET /api/er-status` → **200** at `2026-12-15T10:12:11Z`:
    Ephemeral Rollup devnet OK (slot 1335311696, 973 ms),
    Solana devnet base layer OK (slot 533307987, 362 ms).
    Honesty note: the first probe minutes earlier
    (`10:09:08Z`) timed out on the ER endpoint at 15 s while the
    base layer answered — transient; the repeat probe above
    succeeded. This route is a read-only reachability check; it
    delegates nothing, and the game session remains simulated and
    labelled as such. A live deployment does not change that.

## Deploy-readiness assessment

- `package.json`: Next.js 14.2.5, standard `next build` /
  `next start` scripts. Nothing custom for the host to learn.
- `next.config.mjs`: only `reactStrictMode: true`. No rewrites,
  no output overrides.
- **`vercel.json` is not needed.** Vercel auto-detects Next.js:
  framework preset Next.js, build command `next build`, root
  directory = repo root, and the two `app/api/*/route.ts` files
  become serverless functions automatically (`/api/markets`
  already pins the Node.js runtime). Adding a config file would
  only risk overriding correct defaults, so none was added.
- **No environment variables or secrets are required.** Market
  data comes from the public CoinGecko API. `lib/coingecko.ts`
  sends `COINGECKO_API_KEY` as a header only if that variable is
  set; unset, the public endpoints are used and the app works
  (verified in the smoke test above with no key present).
- `.gitignore` already covers `node_modules/`, `.next/`, `out/`
  and `.env*`. On 2026-12-15 two lines were added: `target/`
  (Anchor/Rust build artifacts) and `.vercel/` (local link
  metadata), so in-window commits stay clean.
- GitHub side is ready: `gh` is authenticated as `ajfaysal`
  (scopes: gist, read:org, repo), the repo is public on branch
  `main`, and pushes from this machine work.

## Vercel tooling state (checked, nothing changed)

- `/opt/hatch/bin/vercel` is Muse's Vercel **connector** CLI
  (`status`, `authorize-url`, `call-tool`, …), not the npm
  Vercel CLI — it has no `whoami` or direct deploy command.
- Connector status: **`not_connected`** ("no vercel config
  found"). No Vercel config directory or token exists on this
  machine. Until the owner connects, the agent cannot create a
  project or deployment.
- Why a user step is unavoidable: every free host that can run
  Next.js server routes (Vercel, Netlify, Render, …) requires
  the owner's own account. GitHub Pages cannot run this app —
  `/api/markets` and `/api/er-status` are `force-dynamic`
  server routes, not static files.

## The one user step (fewest taps, ~1–2 minutes)

Open this link and approve the connection:

**https://agent.meta.ai/connectors/connect/vercel**

Sign in to Vercel with GitHub (`ajfaysal`) when asked — this
creates a free Hobby account if none exists yet — and approve.
That is the entire user step. Afterwards the agent will:

1. Create the Vercel project linked to `ajfaysal/market-blitz`
   and deploy production (free tier, no env vars).
2. Verify the live `*.vercel.app` URL: `GET /` (200 + title),
   `GET /api/markets` (200 + live prices), `GET /api/er-status`
   (200), all without cookies, so the URL is confirmed public.
3. Record the live URL and evidence in `SUBMISSION.md` and the
   ready pack.

Because the project is Git-linked, every later push to `main`
(including any in-window Ephemeral Rollup integration commits)
auto-redeploys to the same production URL — no further manual
deploys, and the agent re-verifies the URL after each push.

### Fallback (only if the connector route fails)

1. Go to https://vercel.com/new and choose **Continue with
   GitHub**.
2. Under "Import Git Repository", import
   **`ajfaysal/market-blitz`**.
3. Leave every setting at its default (Framework Preset:
   Next.js; Root Directory: `./`; no environment variables).
4. Click **Deploy**, wait for the build, and copy the
   `*.vercel.app` production URL.
5. Send the URL to the agent for verification and recording.
   Auto-redeploy on push works the same way.

## Contingency: CoinGecko rate limits on Vercel

Vercel functions run on shared IPs, so the public CoinGecko API
may rate-limit (HTTP 429) more often than from a home
connection. The app already mitigates this: `/api/markets`
caches for 30 s server-side, and on upstream failure it returns
an honest 502 while rounds without a fresh price resolve as
void — prices are never invented. If the live URL shows
persistent 429s, the fix is to add `COINGECKO_API_KEY` in the
Vercel project's environment-variable settings (never in the
repo). It is optional and not needed to launch.

## Honesty notes

- The live URL, once deployed, hosts the current build: live
  market game + read-only ER status probe + **simulated** ER
  session, labelled as such in the UI. It must not be described
  as a live on-chain Ephemeral Rollup integration unless the
  Anchor program is actually deployed and wired in.
- Virtual money only: no wallet, no real trades, no funds
  moved, on any deployment.
