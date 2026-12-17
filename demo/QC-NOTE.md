# Market Blitz demo video — QC note

Final file: `market-blitz-demo.mp4` — 71.58 s, 1920×1080, H.264 + AAC, 49.87 MB, 30 fps.

## How it was recorded

- Real screen capture (Playwright/Chromium video) of the **live site**
  https://ajfaysal.github.io/market-blitz/ — no slideshow, no mock UI.
- Sandbox egress workaround: Chromium's direct proxy tunnel fails in this
  environment, so all non-localhost browser requests were forwarded through a
  Node transport shim (`demo/work/shim.cjs`, Node fetch via the env proxy).
  The page, CoinGecko prices, MagicBlock devnet/ER RPC reads and the
  on-chain round's transactions are all real network traffic to the real
  endpoints; only the transport was shimmed.
- A visible cursor ring + click ripple were injected for legibility
  (Playwright video has no native cursor).
- Narration: Piper `en_US-ryan-high` (natural male voice), one clip per
  segment, silence-trimmed, loudness-normalised (two-pass loudnorm).
- Waits are speed-ramped with an on-screen caption strip ("60-second round —
  sped up ×9", "Real on-chain round — sped up ×4.7", smaller "Sped up ×N"
  strips where a segment was tightened). No burned-in subtitles elsewhere.
- A gentle Ken Burns push-in (8% zoom + slow pan) is applied in the edit so
  no frame is ever static; text remains legible (verified on extracted
  frames).
- No event/hackathon/prize/deadline wording anywhere in video, narration or
  caption. Identity shown: DevFaysal only. Title/end-card text is centred
  (centre safe zone).

## Flow shown (with final-video timestamps)

| Time | Segment |
|---|---|
| 0:00–0:05 | Title card (narration starts at 0.15 s) |
| 0:05–0:13 | Live market board: SOL/BONK/JUP prices, sparklines, safety scores, LIVE badge |
| 0:13–0:20 | Play: start game → pick BONK → DOWN → $500 → lock prediction |
| 0:20–0:25 | 60-second round, sped up ×9 (captioned) |
| 0:25–0:32 | Honest settlement: Round 1 BONK DOWN $500, $0.00000189 → $0.00000189 (+0.000%) = PUSH (flat); End game & commit → local commit receipt |
| 0:32–0:40 | Live ER proof panel: program ID, base-layer + ER session state read live, proof transactions |
| 0:40–0:53 | Real on-chain round from the browser (sped up ×4.7, final seconds real-time): airdrop → initialize → delegate → place_prediction (ER) → settle+commit (ER) → undelegate; tx links appear as they land |
| 0:53–1:01 | ER settle transaction on an explorer pointed at the ER RPC: Finalized, "Instruction: SettleRound", "Program returned success" |
| 1:01–1:05 | Leaderboard (#1 Player, 0 pts from the push round) |
| 1:05–1:12 | End card with repo URL |

## On-chain transactions in the video (real devnet, recorded 2026-12-17)

New browser round (throwaway devnet wallet `BQRN7fHS…`):

- Airdrop 1 devnet SOL: `3P4M5U5MNzrxLF1Yp3tK53PncRhw6bQRDqFLAmXPBmhmCFtXGwK9s8a8jqYZxjxwHSmJWc6TJGycE5X7rqWPSqe4`
- initialize_session: `RheJZ5oYvCzfjRgREaPnJVkCGGYRMteDvNQp7kUXHetKDm5jxQ8G8gi9BjtezTwZ4AGPEPPK4EasvV5Y8JT9n9e`
- delegate_session → ER: `vNxJrpKWsMocBukAUERkdE2dMoo3nafM8YBeEWyYmJLrVZspG7ypu1oyFfSqeuPjCxK8f2ssUb6f1VahK53gwn9`
- place_prediction (ER): `9AHZUimMNCJLWtPhwyjFnC8SKphtDPmd5veUF2S5WmjDftCjk9uqaHBDC8vYzx5ukaF3ZkKebv8GqMWWoBRVY3Y`
- settle_round + commit (ER, WIN +200 pts): `57y2UcP5jmyaUrsYoZFCvtyRLBweXgWjr6Dsj2aJ7HxPzZQwi4yFYio7G6jjBXMEAewCRz2P5QtfFCMyie2oPguR`
- undelegate_session (ER): `63X9Dkf2HiUtiGnWQoztw2P94Sz7hWoMJSzNK187uYz9zYquT3s5C4H1tcTpNfhPVh1XNFyx6wmThJcu6YsRW2Fp`

Final on-chain state shown: bankroll $10,500, score 200 pts, 1 round played (1 won).
The explorer segment opens the settle tx `57y2Uc…2oPguR`.

## QC evidence (tool-verified on the final file)

- **Freezedetect** (`freezedetect=n=-50dB:d=2`): **0 frozen segments ≥ 2 s**.
  (An earlier edit without the push-in failed this check; the final edit
  passes.)
- **Silencedetect** (`silencedetect=n=-45dB:d=0.4`): longest silent gap
  **1.71 s** (at 51.49–53.20 s, segment boundary); all other gaps ≤ 1.00 s.
  Title-card silence before narration: 0.15 s.
- **Loudness**: integrated **−16.03 LUFS**, true peak −3.19 dBTP
  (loudnorm measurement on the final file).
- **Frames**: extracted every 4 s (18 frames) and inspected — title/end
  cards legible and centred; live prices/sparklines/safety scores readable;
  prediction-locked banner, PUSH settlement line, ER panel live state,
  on-chain step list with tx links, explorer "Finalized / Program returned
  success", leaderboard and end-card repo URL all visible and readable.
- **Narration/visual sync**: narration is segmented to the visuals (each
  clip starts 0.25 s into its segment; spot-checked at the BONK pick, the
  on-chain click, the explorer RPC switch and the leaderboard).

## Known deviations / defects

- **Explorer host**: explorer.solana.com returns a Vercel "Failed to verify
  your browser" checkpoint from this sandbox's egress IP, so the ER
  transaction is shown on **solana.fm** with the same custom ER RPC
  (`https://devnet.magicblock.app`) entered in its Networks panel — the
  same custom-cluster view, showing Finalized + "Program returned success"
  for `57y2Uc…2oPguR`. The site's own tx links still point to
  explorer.solana.com custom-cluster URLs for judges.
- The virtual round settled as a **PUSH** (BONK price unchanged to 6
  decimals over the round) — shown honestly as "PUSH (flat)"; the on-chain
  round settled as a WIN (+200 pts).
- File size is 49.87 MB (CRF 17 + push-in resampling). Fine for X and
  GitHub release limits.
