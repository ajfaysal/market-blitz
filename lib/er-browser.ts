/**
 * Run one REAL Ephemeral Rollup round from the browser (Solana devnet).
 *
 * A throwaway devnet keypair is generated in the browser and kept in
 * localStorage (devnet only — never send it real SOL). The runner:
 *   1. airdrops devnet SOL from the MagicBlock RPC if the balance is low
 *   2. initialize_session on the base layer (first run only)
 *   3. delegate_session on the base layer
 *   4. place_prediction inside the Ephemeral Rollup
 *   5. waits ~12s, resolves the call on the live CoinGecko SOL price
 *   6. settle_round + commit inside the ER
 *   7. undelegate_session inside the ER, then reads the final
 *      base-layer state back
 *
 * Instructions are built by hand from the Anchor IDL discriminators
 * (target/idl/market_blitz.json) so the browser bundle needs only
 * @solana/web3.js. Confirmation is HTTP polling
 * (getSignatureStatuses), the same approach as
 * scripts/devnet-er-test.mjs.
 *
 * Honest limits: the settle outcome is resolved off-chain from the
 * public price feed and passed to the program (the program records
 * and commits it; a production build would verify a Pyth pull-feed
 * inside the ER). All value here is devnet test value.
 */

import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  BASE_RPC,
  DELEGATION_PROGRAM_ID,
  ER_RPC,
  PROGRAM_ID,
  decodeGameSession,
  type GameSessionState,
} from "./er";
import { pointsForWin, type Direction, type Stake } from "./game";

const KEY_STORAGE = "market-blitz-devnet-keypair-v1";
const MAGIC_PROGRAM_ID = new PublicKey(
  "Magic11111111111111111111111111111111111111",
);
const MAGIC_CONTEXT_ID = new PublicKey(
  "MagicContext1111111111111111111111111111111",
);

const DISC = {
  initializeSession: [69, 130, 92, 236, 107, 231, 159, 129],
  delegateSession: [82, 83, 119, 119, 196, 219, 5, 197],
  placePrediction: [79, 46, 195, 197, 50, 91, 88, 229],
  settleRound: [40, 101, 18, 1, 31, 129, 52, 77],
  undelegateSession: [110, 234, 80, 245, 77, 79, 58, 116],
} as const;

export interface OnChainStep {
  label: string;
  sig?: string;
  layer?: "base" | "er";
  note?: string;
}

export interface OnChainRoundResult {
  player: string;
  sessionPda: string;
  steps: OnChainStep[];
  startPrice: number | null;
  endPrice: number | null;
  won: boolean;
  points: number;
  finalState: GameSessionState | null;
}

function u64le(value: number): number[] {
  const out: number[] = [];
  let v = BigInt(value);
  for (let i = 0; i < 8; i++) {
    out.push(Number(v & BigInt(0xff)));
    v >>= BigInt(8);
  }
  return out;
}

function u32le(value: number): number[] {
  return [
    value & 0xff,
    (value >> 8) & 0xff,
    (value >> 16) & 0xff,
    (value >> 24) & 0xff,
  ];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function loadOrCreateKeypair(): Keypair {
  try {
    const raw = localStorage.getItem(KEY_STORAGE);
    if (raw) {
      const secret = Uint8Array.from(JSON.parse(raw) as number[]);
      if (secret.length === 64) return Keypair.fromSecretKey(secret);
    }
  } catch {
    /* storage unavailable — fall through to a fresh keypair */
  }
  const kp = Keypair.generate();
  try {
    localStorage.setItem(KEY_STORAGE, JSON.stringify(Array.from(kp.secretKey)));
  } catch {
    /* non-fatal: the round still runs with an ephemeral key */
  }
  return kp;
}

export function sessionPdaFor(player: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("session"), player.toBuffer()],
    new PublicKey(PROGRAM_ID),
  )[0];
}

async function sendConfirmed(
  conn: Connection,
  ix: TransactionInstruction,
  payer: Keypair,
): Promise<string> {
  const tx = new Transaction().add(ix);
  tx.feePayer = payer.publicKey;
  const { blockhash } = await conn.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.sign(payer);
  const sig = await conn.sendRawTransaction(tx.serialize(), {
    skipPreflight: false,
    preflightCommitment: "confirmed",
  });
  for (let i = 0; i < 60; i++) {
    const st = await conn.getSignatureStatuses([sig], {
      searchTransactionHistory: true,
    });
    const v = st.value[0];
    if (v?.err) throw new Error(`tx ${sig} failed: ${JSON.stringify(v.err)}`);
    if (
      v &&
      (v.confirmationStatus === "confirmed" ||
        v.confirmationStatus === "finalized")
    ) {
      return sig;
    }
    await sleep(1000);
  }
  throw new Error(`tx ${sig} not confirmed within 60s`);
}

async function fetchSolPrice(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd",
      { signal: AbortSignal.timeout(15_000) },
    );
    const json = (await res.json()) as { solana?: { usd?: number } };
    return typeof json.solana?.usd === "number" ? json.solana.usd : null;
  } catch {
    return null;
  }
}

async function readSession(
  conn: Connection,
  pda: PublicKey,
): Promise<{ owner: string; state: GameSessionState | null } | null> {
  const info = await conn.getAccountInfo(pda);
  if (!info) return null;
  return {
    owner: info.owner.toBase58(),
    state: decodeGameSession(new Uint8Array(info.data)),
  };
}

export async function runOnChainRound(
  direction: Direction,
  stake: number,
  safetyScore: number | null,
  onStep: (step: OnChainStep) => void,
): Promise<OnChainRoundResult> {
  const programId = new PublicKey(PROGRAM_ID);
  const delegationProgram = new PublicKey(DELEGATION_PROGRAM_ID);
  const wallet = loadOrCreateKeypair();
  const player = wallet.publicKey;
  const session = sessionPdaFor(player);
  const base = new Connection(BASE_RPC, "confirmed");
  const er = new Connection(ER_RPC, "confirmed");
  const steps: OnChainStep[] = [];
  const push = (s: OnChainStep) => {
    steps.push(s);
    onStep(s);
  };

  push({
    label: `Throwaway devnet wallet ${player.toBase58().slice(0, 8)}…`,
    note: "generated in your browser, stored only in this browser",
  });

  // 1. Fund from the MagicBlock devnet faucet (requestAirdrop, 1 SOL).
  let balance = await base.getBalance(player);
  if (balance < 0.05 * LAMPORTS_PER_SOL) {
    const sig = await base.requestAirdrop(player, LAMPORTS_PER_SOL);
    for (let i = 0; i < 30; i++) {
      const st = await base.getSignatureStatuses([sig]);
      const v = st.value[0];
      if (
        v &&
        (v.confirmationStatus === "confirmed" ||
          v.confirmationStatus === "finalized")
      )
        break;
      await sleep(1000);
    }
    balance = await base.getBalance(player);
    push({
      label: "Airdrop 1 devnet SOL (MagicBlock RPC faucet)",
      sig,
      layer: "base",
    });
    if (balance < 0.02 * LAMPORTS_PER_SOL) {
      throw new Error(
        "Devnet airdrop did not land (faucet rate limit?). Wait a minute and try again.",
      );
    }
  }

  // 2. initialize_session (base), first run only.
  const existing = await readSession(base, session);
  if (!existing) {
    const ix = new TransactionInstruction({
      programId,
      keys: [
        { pubkey: session, isSigner: false, isWritable: true },
        { pubkey: player, isSigner: true, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      data: Buffer.from(DISC.initializeSession),
    });
    const sig = await sendConfirmed(base, ix, wallet);
    push({ label: "initialize_session", sig, layer: "base" });
  } else {
    push({ label: "Session already initialized — reusing it", layer: "base" });
  }

  // 3. delegate_session (base).
  const beforeDelegate = await readSession(base, session);
  if (beforeDelegate?.owner !== DELEGATION_PROGRAM_ID) {
    const bufferPda = PublicKey.findProgramAddressSync(
      [Buffer.from("buffer"), session.toBuffer()],
      programId,
    )[0];
    const recordPda = PublicKey.findProgramAddressSync(
      [Buffer.from("delegation"), session.toBuffer()],
      delegationProgram,
    )[0];
    const metadataPda = PublicKey.findProgramAddressSync(
      [Buffer.from("delegation-metadata"), session.toBuffer()],
      delegationProgram,
    )[0];
    // validator: None -> the delegation program picks the ER validator.
    const data = Buffer.from([
      ...DISC.delegateSession,
      ...u32le(30_000),
      0, // Option<Pubkey> = None
    ]);
    const ix = new TransactionInstruction({
      programId,
      keys: [
        { pubkey: player, isSigner: true, isWritable: true },
        { pubkey: bufferPda, isSigner: false, isWritable: true },
        { pubkey: recordPda, isSigner: false, isWritable: true },
        { pubkey: metadataPda, isSigner: false, isWritable: true },
        { pubkey: session, isSigner: false, isWritable: true },
        { pubkey: programId, isSigner: false, isWritable: false },
        { pubkey: delegationProgram, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      data,
    });
    const sig = await sendConfirmed(base, ix, wallet);
    push({ label: "delegate_session → Ephemeral Rollup", sig, layer: "base" });
  } else {
    push({ label: "Session already delegated", layer: "base" });
  }

  // 4. place_prediction (ER). The ER clone can take a few seconds to
  // appear after delegation confirms — retry briefly.
  const startPrice = await fetchSolPrice();
  let predictSig: string | null = null;
  let lastErr: Error | null = null;
  for (let attempt = 1; attempt <= 10 && !predictSig; attempt++) {
    try {
      const ix = new TransactionInstruction({
        programId,
        keys: [
          { pubkey: session, isSigner: false, isWritable: true },
          { pubkey: player, isSigner: true, isWritable: false },
        ],
        data: Buffer.from([
          ...DISC.placePrediction,
          direction === "up" ? 1 : 0,
          ...u64le(stake),
        ]),
      });
      predictSig = await sendConfirmed(er, ix, wallet);
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
      if (attempt < 10) await sleep(3000);
    }
  }
  if (!predictSig) {
    throw new Error(
      `place_prediction failed on the ER: ${lastErr?.message ?? "unknown error"}`,
    );
  }
  push({
    label: `place_prediction: SOL ${direction.toUpperCase()} $${stake} (virtual)`,
    sig: predictSig,
    layer: "er",
  });

  // 5. Resolve on the live price over a short window, then settle.
  push({
    label: "Watching the live SOL price for 12s…",
    note:
      startPrice !== null
        ? `start $${startPrice.toLocaleString("en-US")}`
        : "start price unavailable",
  });
  await sleep(12_000);
  const endPrice = await fetchSolPrice();
  let won = false;
  let flat = false;
  if (startPrice !== null && endPrice !== null) {
    const changePct = ((endPrice - startPrice) / startPrice) * 100;
    flat = Math.abs(changePct) < 0.02;
    won = !flat && (direction === "up" ? changePct > 0 : changePct < 0);
  }
  const points = won ? pointsForWin(stake as Stake, safetyScore, 0) : 0;

  const settleIx = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: player, isSigner: true, isWritable: true },
      { pubkey: session, isSigner: false, isWritable: true },
      { pubkey: MAGIC_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: MAGIC_CONTEXT_ID, isSigner: false, isWritable: true },
    ],
    data: Buffer.from([...DISC.settleRound, won ? 1 : 0, ...u64le(points)]),
  });
  const settleSig = await sendConfirmed(er, settleIx, wallet);
  push({
    label: `settle_round + commit — ${won ? `WIN +${points} pts` : flat ? "flat move, settled as a loss (the program has no push)" : "LOSS"}`,
    sig: settleSig,
    layer: "er",
    note:
      endPrice !== null
        ? `end $${endPrice.toLocaleString("en-US")}`
        : "end price unavailable — settled as a loss",
  });

  // 6. undelegate_session (ER) — final commit + ownership restore.
  const undelegateIx = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: player, isSigner: true, isWritable: true },
      { pubkey: session, isSigner: false, isWritable: true },
      { pubkey: MAGIC_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: MAGIC_CONTEXT_ID, isSigner: false, isWritable: true },
    ],
    data: Buffer.from(DISC.undelegateSession),
  });
  const undelegateSig = await sendConfirmed(er, undelegateIx, wallet);
  push({ label: "undelegate_session", sig: undelegateSig, layer: "er" });

  // 7. Wait for undelegation to finalize on base, read final state.
  let finalState: GameSessionState | null = null;
  for (let i = 0; i < 30; i++) {
    const s = await readSession(base, session);
    if (s && s.owner === PROGRAM_ID && s.state) {
      finalState = s.state;
      break;
    }
    await sleep(2000);
  }
  push({
    label: finalState
      ? `Final base-layer state: bankroll $${finalState.bankroll.toLocaleString("en-US")}, score ${finalState.score} pts, rounds ${finalState.roundsPlayed} (won ${finalState.roundsWon})`
      : "Undelegation still finalizing — check the session account on the explorer in a minute",
    layer: "base",
  });

  return {
    player: player.toBase58(),
    sessionPda: session.toBase58(),
    steps,
    startPrice,
    endPrice,
    won,
    points,
    finalState,
  };
}
