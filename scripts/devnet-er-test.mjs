// Market Blitz — real devnet Ephemeral Rollup flow test.
//
// Runs the full session lifecycle against live MagicBlock devnet:
//   initialize_session (base) -> delegate_session (base)
//   -> place_prediction (ER) -> settle_round + commit (ER)
//   -> undelegate_session (ER) -> verify base-layer state.
//
// Prerequisites: program deployed to devnet and .devnet/wallet.json
// funded (deploy needs ~2.7 SOL; this script itself needs ~0.05 SOL
// for session rent + delegation deposit + fees). Devnet SOL comes
// from https://faucet.solana.com (GitHub sign-in) — the public RPC
// airdrop faucet is closed.
//
// Usage: node scripts/devnet-er-test.mjs

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import anchor from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import {
  DELEGATION_PROGRAM_ID,
  MAGIC_CONTEXT_ID,
} from "@magicblock-labs/ephemeral-rollups-sdk";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE_RPC = "https://rpc.magicblock.app/devnet";
const ER_RPC = "https://devnet.magicblock.app";
const explorer = (sig) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const idl = JSON.parse(readFileSync(join(root, "target/idl/market_blitz.json"), "utf8"));
const wallet = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(readFileSync(join(root, ".devnet/wallet.json"), "utf8"))),
);
const programId = new PublicKey(idl.address);

const base = new Connection(BASE_RPC, "confirmed");
const er = new Connection(ER_RPC, "confirmed");
const baseProgram = new anchor.Program(
  idl,
  new anchor.AnchorProvider(base, new anchor.Wallet(wallet), { commitment: "confirmed" }),
);
const erProgram = new anchor.Program(
  idl,
  new anchor.AnchorProvider(er, new anchor.Wallet(wallet), { commitment: "confirmed" }),
);

const [sessionPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("session"), wallet.publicKey.toBuffer()],
  programId,
);

async function sessionState(conn, label) {
  const info = await conn.getAccountInfo(sessionPda);
  if (!info) {
    console.log(`[${label}] session account not found`);
    return null;
  }
  let decoded = null;
  try {
    decoded = baseProgram.coder.accounts.decode("gameSession", info.data);
  } catch {
    /* delegated on base layer: data is zeroed by the delegation program */
  }
  console.log(
    `[${label}] owner=${info.owner.toBase58()} lamports=${info.lamports}` +
      (decoded
        ? ` bankroll=${decoded.bankroll} score=${decoded.score} rounds=${decoded.roundsPlayed} won=${decoded.roundsWon}`
        : " (state not decodable here — expected on base layer while delegated)"),
  );
  return { info, decoded };
}

async function main() {
  console.log("program:", programId.toBase58());
  console.log("wallet:", wallet.publicKey.toBase58());
  console.log("session PDA:", sessionPda.toBase58());

  const balance = await base.getBalance(wallet.publicKey);
  console.log("wallet balance:", balance / LAMPORTS_PER_SOL, "SOL");
  if (balance < 0.05 * LAMPORTS_PER_SOL) {
    console.error(
      "STOP: wallet underfunded. Fund it at https://faucet.solana.com " +
        "(GitHub sign-in, devnet, 5 SOL), then deploy and re-run.",
    );
    process.exit(2);
  }
  const programInfo = await base.getAccountInfo(programId);
  if (!programInfo?.executable) {
    console.error(
      "STOP: program not deployed on devnet. Deploy first:\n" +
        "  anchor deploy --provider.cluster devnet --provider.wallet .devnet/wallet.json\n" +
        "  (or: solana program deploy target/deploy/market_blitz.so " +
        "--program-id target/deploy/market_blitz-keypair.json --url devnet)",
    );
    process.exit(2);
  }

  // Validator identity from the ER endpoint itself.
  const identity = await er.getIdentity().catch(() => null);
  const validator = identity ? new PublicKey(identity.identity) : null;
  console.log("ER validator:", validator?.toBase58() ?? "(none — delegation program picks)");

  // 1. initialize_session (base layer)
  const existing = await base.getAccountInfo(sessionPda);
  if (!existing) {
    const sig = await baseProgram.methods
      .initializeSession()
      .accountsPartial({ session: sessionPda, player: wallet.publicKey })
      .rpc();
    console.log("initialize_session:", sig, explorer(sig));
  } else {
    console.log("initialize_session: session already exists, skipping");
  }
  await sessionState(base, "base after init");

  // 2. delegate_session (base layer)
  const beforeDelegate = await base.getAccountInfo(sessionPda);
  if (!beforeDelegate.owner.equals(DELEGATION_PROGRAM_ID)) {
    const sig = await baseProgram.methods
      .delegateSession(30_000, validator)
      .accountsPartial({ payer: wallet.publicKey, session: sessionPda })
      .rpc();
    console.log("delegate_session:", sig, explorer(sig));
  } else {
    console.log("delegate_session: already delegated, skipping");
  }
  await sessionState(base, "base after delegate");

  // 3. place_prediction (ER)
  const sigPredict = await erProgram.methods
    .placePrediction(true, new anchor.BN(500))
    .accountsPartial({ session: sessionPda, player: wallet.publicKey })
    .rpc();
  console.log("place_prediction (ER):", sigPredict);
  await sessionState(er, "ER after predict");

  // 4. settle_round + commit (ER)
  const sigSettle = await erProgram.methods
    .settleRound(true, new anchor.BN(120))
    .accountsPartial({
      payer: wallet.publicKey,
      session: sessionPda,
      magicContext: MAGIC_CONTEXT_ID,
    })
    .rpc();
  console.log("settle_round+commit (ER):", sigSettle);
  await sessionState(er, "ER after settle");

  // Commit lands on base asynchronously; poll for the updated state.
  for (let i = 0; i < 30; i++) {
    const s = await sessionState(base, `base commit poll ${i + 1}`);
    if (s?.decoded && Number(s.decoded.roundsPlayed) >= 1) break;
    await sleep(2000);
  }

  // 5. undelegate_session (ER) — final commit + ownership restore
  const sigUndelegate = await erProgram.methods
    .undelegateSession()
    .accountsPartial({
      payer: wallet.publicKey,
      session: sessionPda,
      magicContext: MAGIC_CONTEXT_ID,
    })
    .rpc();
  console.log("undelegate_session (ER):", sigUndelegate);

  for (let i = 0; i < 30; i++) {
    const info = await base.getAccountInfo(sessionPda);
    if (info && info.owner.equals(programId)) {
      console.log(`undelegation finalized on base after ~${(i + 1) * 2}s`);
      break;
    }
    await sleep(2000);
  }
  const final = await sessionState(base, "base final");
  if (final?.decoded) {
    console.log(
      `RESULT: bankroll=${final.decoded.bankroll} score=${final.decoded.score} ` +
        `rounds=${final.decoded.roundsPlayed} won=${final.decoded.roundsWon}`,
    );
  }
  console.log("session account:", `https://explorer.solana.com/address/${sessionPda.toBase58()}?cluster=devnet`);
}

main().catch((err) => {
  console.error("FAILED:", err.message ?? err);
  if (err.logs) console.error(err.logs.join("\n"));
  process.exit(1);
});
