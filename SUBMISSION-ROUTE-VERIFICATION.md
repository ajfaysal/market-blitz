# MagicBlock Solana Blitz v11 — Submission Route Verification

Verified: 2026-12-17 (~11:58 Asia/Dhaka) by independent web search + page
fetches. No login was performed. Prior checklist read first:
`~/workspace/proactivity/market-blitz-session-2026-12-17.md` (findings as of
2026-12-16). This file confirms/updates it.

## Sources actually read

- Official Luma event page: https://luma.com/9psgd8hp (fetched 2026-12-17)
- MagicBlock Build v11 page: https://build.magicblock.app/?event=18&stage=blitz
- MagicBlock Build submit anchor: https://build.magicblock.app/?stage=blitz#submit
- Builders directory: https://build.magicblock.app/builders
- CoinLaunch Blitz series review: https://coinlaunch.space/events-contests/magicblock-solana-blitz-hackathons/
- Devrels MagicBlock Builders review (24 Jul 2026): https://devrels-dk9.pages.dev/articles/magicblock-builders-review
- Solana Daily v11/v10 roundups: https://solanadaily.news/article/solana/solanas-upcoming-week-major-events-hackathons-token and https://solanadaily.news/article/solana/solana-weekly-calendar-developer-hackathons-five-token
- Solana Compass MagicBlock profile + v6 winners: https://solanacompass.com/projects/magicblock , https://solanacompass.com/news/magicblock-solana-blitz-v6-41-mobile-apps-three-winners-one-weekend
- Prior-edition Luma pages (v7–v10) and the historical v3 submission page https://luma.com/4mtbd35n for payout mechanics.

## 1. Exact submission route / form

- **Submit at:** https://build.magicblock.app/?stage=blitz#submit
  (Luma's exact words: "Submit your project before the deadline at
  https://build.magicblock.app/?stage=blitz#submit"). The v11 event-scoped
  URL shared on X is https://build.magicblock.app/?event=18&stage=blitz .
- **Login required: yes — Telegram.** The Builders page states: "Log in with
  Telegram to join the builder directory — that's all it takes" and "Log in
  with Telegram and complete your profile to join the directory". Devrels:
  "Open build.magicblock.app/builders, log in with Telegram, finish your
  profile"; "Register with Telegram (connect a wallet when you submit for
  prizes or events)".
- **Luma registration:** the event is free ("General Admission: 0 usd").
  CoinLaunch describes the flow as "register via Luma events … Submissions
  are made through the official build dashboard". Whether the build form
  hard-requires a Luma registration could not be verified without logging
  in. Treat Luma registration as expected/possibly gating; it is free.
- **Important public-fetch anomaly:** unauthenticated fetches of both the
  submit anchor and the event=18 page render "Submit / Proof of Work /
  Submitting for / No open events to submit to right now" — even though the
  v11 window is open (15–22 Dec) and Luma/X link to event 18. This is most
  likely the logged-out/JS-rendered state (event selection and the form
  appear after Telegram login), but it is **not proven** that the form is
  open to a logged-in user right now. First action in the live session:
  log in with Telegram and confirm v11 appears as an open event to submit
  to; if it does not, that is a blocker to raise with the MagicBlock
  Builders Telegram group immediately, not at the deadline.
- Completing the builder profile also "unlocks the Telegram Builders group,
  where MagicBlock engineers are active all week" (Luma) — the support
  channel if the form misbehaves.

## 2. Required fields

**Publicly established (named in official/secondary sources):**

- Builder profile (prerequisite identity): Telegram login; multi-select
  roles (founder, engineering, ops, product, community); country; a
  proof-of-work link. (Builders page + Devrels.)
- Submission "Proof of Work" trio: **GitHub repo + demo + explorer proof of
  ER integration** (Devrels, describing build.magicblock.app's Submit PoW).
  Devrels also summarises Blitz logistics as "submit GitHub + demo".
- **Wallet connection when submitting for prizes** (Builders page: "a wallet
  is only needed for prizes"; Devrels: "connect a wallet when you submit
  for prizes or events").

**Not publicly visible (behind Telegram login — exact v11 form unverified):**

- Project name / tagline / description fields and any length limits.
- Whether a live URL (deployed site) is a distinct required field, or just
  part of the demo/PoW links.
- Demo video rules: **no public platform rule and no public length rule
  found** (no YouTube-only requirement, no X prohibition, no max duration
  in any source read). X-link acceptance therefore cannot be confirmed in
  advance; keep the video file ready so any accepted upload route is one
  tap. A ≤3-minute demo fits every plausible limit.
- Team fields (how teammates are added; solo submission is explicitly
  supported — see §6).
- Any attestation/terms checkbox text (originality, in-window work, etc.).
  Read it verbatim at submit time before agreeing; nothing public confirms
  or rules out an in-window-work attestation.

## 3. Ephemeral Rollup explorer proof — required or effectively required?

**Effectively required for prizes. Treat live ER transactions as mandatory.**

Evidence, strongest first:

- Series rule (Devrels): "The rule that makes Blitz special: **every
  submission must integrate Ephemeral Rollups**. No sticker on a fork."
- The submission's named proof is literally "**explorer proof of ER
  integration**" (Devrels on the Submit PoW flow).
- v8/v9 Luma wording: "Prizes go to projects using Ephemeral Rollups or
  Private ERs, but anything built with MagicBlock is welcome to submit" —
  i.e. non-ER projects may submit but are not prize-eligible.
- v10 reporting (Solana Daily): "requiring participating projects to
  integrate either Ephemeral Rollups or Verifiable Random Functions (VRF)";
  Web3Voyager: "Projects using Ephemeral Rollups, Private Ephemeral
  Rollups or MagicBlock VRFs are eligible for prizes".
- v11 Luma wording is softer — "Build with anything in the MagicBlock
  stack, including what Entertainment Finance needs: zero-fee transactions,
  VRF and privacy" — but does not retract the ER/VRF prize expectation, and
  the PoW proof standard is unchanged. CoinLaunch: "Eligibility favors
  projects that integrate … Ephemeral Rollups, Private Ephemeral Rollups,
  VRF … Prioritize clear integration of Ephemeral Rollups or Private ERs
  in your demo, as these score highest."

Practical consequence: a deployed devnet program + real ER transaction
links (delegate → ER txs → commit/undelegate) on a Solana explorer is the
evidence judges expect. A compiled-but-undeployed program with a simulated
panel risks being judged "not integrated". Devnet (not mainnet) proof is
the norm for Blitz PoW; no source requires mainnet deployment.

## 4. Deadline, judging, winner announcement

- **Window (confirmed on Luma):** 2026-12-15T18:00+08:00 →
  2026-12-22T18:00+08:00. Deadline = **Tuesday 22 Dec 2026, 18:00 SGT =
  16:00 Asia/Dhaka** (weekday/conversion verified with `date`). Kickoff
  livestream was Tue 15 Dec, 18:00 SGT (10:00 UTC).
- **Theme:** "Play the Market: Entertainment Finance" — real ownership with
  game mechanics; v10 reference winners PNL Royale, Mid-Rip, ripStokx.
- **Prizes (confirmed):** $1,000 USDC total — 1st $500, 2nd $250, 3rd $150,
  Wizardio's Choice $100.
- **Judging criteria (no v11-specific rubric published):** Devrels:
  "Judging weights creativity, technical depth, and how clearly the project
  shows what only real-time Solana can do." CoinLaunch: ER/Private-ER
  integration clarity scores highest. No numeric weights are public.
- **Wizardio's Choice caveat:** in v7 it was "reserved for teams formed
  during Blitz". The v11 Luma page does **not** state that restriction, so
  whether a solo pre-existing project can win the $100 is unknown; the
  top-3 prizes carry no such stated restriction.
- **Winner announcement timing (no v11 date published; pattern from past
  editions):** v6 ran 10–12 Jul, winners named 17 Jul (~5 days); v8 ended
  11 Sep, results 17 Sep (~6 days); v9 ended 12 Oct, results 15 Oct
  (~3 days); v10 winners were announced in an X thread referenced by the
  v11 page. CoinLaunch: "Winners are announced shortly after the submission
  deadline." Expect an X announcement roughly 3–6 days after 22 Dec
  (i.e. ~25–28 Dec), but treat this as an estimate, not a commitment.

## 5. Payout method

- Prizes are **USDC**. The wallet is connected at submission "for prizes"
  (Builders page; Devrels). Historical Blitz submission mechanics (v3 Luma
  submission page): "The Solana address you connect will be the address we
  send funds to if you receive a prize. Do not connect a wallet you will
  lose access to." So: **USDC on Solana to the connected Solana wallet
  address** is the established pattern; the exact v11 payout step sits
  behind login and should be confirmed on the form (which address is
  captured, and that it is the owner's durable wallet).
- **KYC:** no KYC, identity-verification, tax-form, or payout-eligibility
  requirement is mentioned in any public source read. Unknown until the
  form/terms are seen; nothing public suggests a KYC wall.
- Only submit once per team (historical rule, v0/v1/v3 submission pages).

## 6. Eligibility gates

- **Bangladesh:** no country restriction found anywhere. Luma: "online,
  wherever you are"; free General Admission. Past editions were broadly
  international (v7: 65 projects, 25 countries; v8: 36 apps, 11 countries).
  The builder profile asks for country as a directory field, not as a gate.
  Final confirmation is the form's own terms at submit time.
- **Solo:** explicitly supported. CoinLaunch: "open to solo builders or
  small teams"; Luma: "Show up solo, leave with a team" (team formation is
  optional socialising, not a requirement).
- **Pre-built code:** eligible on public rules. Luma v11 expressly invites
  cross-submission: "Building for CoinGecko's Long Tail hackathon? If your
  project fits the theme and uses the MagicBlock stack, you're welcome to
  submit it to Blitz v11 too." No public in-window-commit rule, no
  "built entirely during the window" requirement, and no originality
  attestation text is publicly visible. Residual risk: an attestation
  inside the login-gated form could add conditions — read before agreeing.
  In-window work (ER integration done during 15–22 Dec) is both the
  strongest compliance posture and what the ER-proof standard demands
  anyway.
- **Account age / fees:** none found. Luma registration is $0; no entry
  fee, no account-age rule, no minimum-activity rule in any source.
- **Stack eligibility:** must use the MagicBlock stack; ER/Private-ER/VRF
  integration is the prize-eligibility core (§3). Next.js frontend +
  Anchor program is a standard, supported shape (MagicBlock ships Anchor/
  TypeScript SDKs and engine examples).

## 7. What could block a solo dev from Bangladesh (Next.js + Anchor/ER)

Nothing structural found. The real blockers are executional:

1. **Login-gated form unknowns** — exact fields, demo-platform acceptance
   (X link vs other), live-URL requirement, and any attestation text are
   only visible after Telegram login. Mitigation: log in early (not on
   deadline day), screenshot every field, keep the demo file + all links
   ready.
2. **"No open events" logged-out state** — confirm v11 is selectable after
   login in the first session; if not, escalate via the Builders Telegram
   group the same day.
3. **ER proof** — without landed devnet ER transactions + explorer links,
   prize eligibility is at risk even if the form accepts the submission.
   This is the single highest-value technical step.
4. **Payout wallet capture** — ensure the connected Solana address is the
   owner's durable wallet (historical rule: prizes go to the connected
   address). No KYC wall is publicly indicated.
5. **Theme fit** — v11 is Entertainment Finance ("Play the Market"); the
   submission text/demo should make the market-game mechanics and real
   ownership angle explicit.
6. **Deadline discipline** — hard close Tue 22 Dec 2026 16:00 Asia/Dhaka;
   internal cutoff 22 Dec 12:00 Dhaka remains prudent.

## Owner's taps (unchanged in substance from the 2026-12-16 checklist)

1. Luma: register for Solana Blitz v11 (free General Admission) —
   https://luma.com/9psgd8hp
2. Telegram login on https://build.magicblock.app/?event=18&stage=blitz ;
   complete builder profile (roles, country = Bangladesh, proof-of-work
   link = GitHub repo).
3. Confirm v11 shows as an open event under Submit/Proof of Work; report
   every field + any attestation text before submitting.
4. Connect the durable Solana payout wallet when the form asks (prizes go
   to the connected address).
5. Post the final demo video on X with the prepared caption (repo link
   included); if the form rejects an X link, stop and decide — no other
   upload route is pre-approved.
6. Faucet + Vercel taps per the session checklist (devnet SOL for deploy;
   free Hobby import).

## Deltas vs the 2026-12-16 checklist

- Confirmed: deadline/timezones, $1,000 split, Telegram login, PoW trio,
  pre-built/Long Tail eligibility, no public demo platform/length rule,
  no Bangladesh restriction, ER proof effectively required.
- New: the logged-out "No open events to submit to right now" state on the
  official submit pages (verify post-login early); v7's Wizardio's-Choice
  team-formation restriction is absent from v11 text (solo eligibility for
  the $100 unknown); winner-announcement pattern quantified (~3–6 days
  post-deadline via X); payout-to-connected-Solana-address mechanics
  evidenced from the v3 submission page; judging weights stated only
  qualitatively (creativity, technical depth, real-time-Solana clarity).
