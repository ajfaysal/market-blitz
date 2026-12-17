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
    // IDL account name is PascalCase ("GameSession"); the Anchor coder
    // keys layouts by exact IDL name, so "gameSession" would throw
    // "Unknown account" and silently decode to null (fixed 2026-12-16).
    decoded = new anchor.BorshCoder(idl).accounts.decode("GameSession", info.data);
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


// Confirmation by HTTP polling: this environment's egress breaks
// websocket subscriptions, so Anchor's .rpc() confirm times out even
// when the transaction lands. Send raw and poll getSignatureStatuses.
async function rpcConfirmed(conn, builder) {
  const tx = await builder.transaction();
  tx.feePayer = wallet.publicKey;
  const { blockhash } = await conn.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.sign(wallet);
  const sig = await conn.sendRawTransaction(tx.serialize(), {
    skipPreflight: false,
    preflightCommitment: "confirmed",
  });
  for (let i = 0; i < 60; i++) {
    const st = await conn.getSignatureStatuses([sig], { searchTransactionHistory: true });
    const v = st.value[0];
    if (v?.err) throw new Error(`tx ${sig} failed: ${JSON.stringify(v.err)}`);
    if (v && (v.confirmationStatus === "confirmed" || v.confirmationStatus === "finalized")) return sig;
    await sleep(1000);
  }
  throw new Error(`tx ${sig} not confirmed within 60s (poll)`);
}

async function main() {
  console.log("program:", programId.toBase58());
  console.log("wallet:", wallet.publicKey.toBase58());
  console.log("session PDA:", sessionPda.toBase58());

  let balance;
  try {
    balance = await base.getBalance(wallet.publicKey);
  } catch (err) {
    console.error(
      `STOP: could not reach base RPC ${BASE_RPC} (${err.message ?? err}). ` +
        "Check network/RPC and re-run; no transaction was sent.",
    );
    process.exit(2);
  }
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

  // Validator identity from the ER endpoint itself. web3.js Connection
  // has no getIdentity(), so call the JSON-RPC method directly.
  const identity = await fetch(ER_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getIdentity", params: [] }),
  })
    .then((r) => r.json())
    .then((j) => j.result ?? null)
    .catch(() => null);
  const validator = identity ? new PublicKey(identity.identity) : null;
  console.log("ER validator:", validator?.toBase58() ?? "(none — delegation program picks)");

  // 1. initialize_session (base layer)
  const existing = await base.getAccountInfo(sessionPda);
  if (!existing) {
    const sig = await rpcConfirmed(base, baseProgram.methods
      .initializeSession()
      .accountsPartial({ session: sessionPda, player: wallet.publicKey }));
    console.log("initialize_session:", sig, explorer(sig));
  } else {
    console.log("initialize_session: session already exists, skipping");
  }
  await sessionState(base, "base after init");

  // 2. delegate_session (base layer)
  const beforeDelegate = await base.getAccountInfo(sessionPda);
  if (!beforeDelegate.owner.equals(DELEGATION_PROGRAM_ID)) {
    const sig = await rpcConfirmed(base, baseProgram.methods
      .delegateSession(30_000, validator)
      .accountsPartial({ payer: wallet.publicKey, session: sessionPda }));
    console.log("delegate_session:", sig, explorer(sig));
  } else {
    console.log("delegate_session: already delegated, skipping");
  }
  await sessionState(base, "base after delegate");

  // 3. place_prediction (ER)
  // The ER clone of the session can take a few seconds to appear after
  // the base-layer delegation confirms, so retry briefly instead of
  // failing the whole run on the first ER transaction.
  let sigPredict = null;
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      sigPredict = await rpcConfirmed(er, erProgram.methods
        .placePrediction(true, new anchor.BN(500))
        .accountsPartial({ session: sessionPda, player: wallet.publicKey }));
      break;
    } catch (err) {
      if (attempt === 10) throw err;
      console.log(
        `place_prediction attempt ${attempt} failed (${err.message ?? err}); ` +
          "waiting for ER delegation to propagate…",
      );
      await sleep(3000);
    }
  }
  console.log("place_prediction (ER):", sigPredict);
  await sessionState(er, "ER after predict");

  // 4. settle_round + commit (ER)
  const sigSettle = await rpcConfirmed(er, erProgram.methods
    .settleRound(true, new anchor.BN(120))
    .accountsPartial({
      payer: wallet.publicKey,
      session: sessionPda,
      magicContext: MAGIC_CONTEXT_ID,
    }));
  console.log("settle_round+commit (ER):", sigSettle);
  await sessionState(er, "ER after settle");

  // Commit lands on base asynchronously; poll for the updated state.
  for (let i = 0; i < 30; i++) {
    const s = await sessionState(base, `base commit poll ${i + 1}`);
    if (s?.decoded && Number(s.decoded.roundsPlayed) >= 1) break;
    await sleep(2000);
  }

  // 5. undelegate_session (ER) — final commit + ownership restore
  const sigUndelegate = await rpcConfirmed(er, erProgram.methods
    .undelegateSession()
    .accountsPartial({
      payer: wallet.publicKey,
      session: sessionPda,
      magicContext: MAGIC_CONTEXT_ID,
    }));
  console.log("undelegate_session (ER):", sigUndelegate);

  let undelegated = false;
  for (let i = 0; i < 30; i++) {
    const info = await base.getAccountInfo(sessionPda);
    if (info && info.owner.equals(programId)) {
      console.log(`undelegation finalized on base after ~${(i + 1) * 2}s`);
      undelegated = true;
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
  if (!undelegated || !final?.decoded) {
    console.error(
      "INCOMPLETE: undelegation did not finalize on base within ~60s " +
        "and/or final state could not be decoded. The transaction " +
        "signatures printed above may still be valid ER evidence — " +
        "check the session account on the explorer before re-running.",
    );
    process.exitCode = 1;
  }
  console.log("session account:", `https://explorer.solana.com/address/${sessionPda.toBase58()}?cluster=devnet`);
}

main().catch((err) => {
  console.error("FAILED:", err.message ?? err);
  if (err.logs) console.error(err.logs.join("\n"));
  process.exit(1);
});
