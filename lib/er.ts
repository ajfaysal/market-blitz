/**
 * Market Blitz — live MagicBlock Ephemeral Rollup facts (Solana devnet).
 *
 * The Anchor program in programs/market-blitz is deployed on devnet and
 * a real session lifecycle has been executed against it:
 * initialize -> delegate (base layer) -> place_prediction ->
 * settle_round + commit -> undelegate (Ephemeral Rollup).
 * The signatures below are that proof; the panel reads the session
 * account live from both layers so the numbers on screen are always
 * the chain's, never hardcoded.
 *
 * Everything here is devnet / testnet value only. The browser game
 * itself still uses virtual money locally; this module only reads
 * (and, in lib/er-browser.ts, optionally writes) devnet state.
 */

export const PROGRAM_ID = "5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj";
export const SESSION_PDA = "6T2ecaUnZJ7RRwsjRhf4s2YG8RrQejGSH7cehUqTgyTS";
export const DELEGATION_PROGRAM_ID =
  "DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh";
export const ER_VALIDATOR = "MAS1Dt9qreoRMQ14YQuhg8UTZMMzDdKhmkZMECCzk57";

export const BASE_RPC = "https://rpc.magicblock.app/devnet";
export const BASE_RPC_FALLBACK = "https://api.devnet.solana.com";
export const ER_RPC = "https://devnet.magicblock.app";

export const REPO_URL = "https://github.com/ajfaysal/market-blitz";
export const LIVE_SITE_URL = "https://ajfaysal.github.io/market-blitz/";

export function baseTxUrl(sig: string): string {
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
}

export function erTxUrl(sig: string): string {
  return (
    `https://explorer.solana.com/tx/${sig}` +
    `?cluster=custom&customUrl=${encodeURIComponent(ER_RPC)}`
  );
}

export function baseAddressUrl(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=devnet`;
}

export interface ProofTx {
  step: string;
  layer: "Solana devnet (base)" | "Ephemeral Rollup";
  sig: string;
  url: string;
}

/** The executed lifecycle proof (verified on-chain 2026-12-17). */
export const PROOF_TXS: ProofTx[] = [
  {
    step: "Program deploy",
    layer: "Solana devnet (base)",
    sig: "4rDHCxQVZHPP84jDLvmPRgwccQ43GYozuMJKfdkv9RfTeFCVNFC3i6pWqSptZkGM1tJFFMFXFa6bbWugtqx6N5zH",
    url: baseTxUrl(
      "4rDHCxQVZHPP84jDLvmPRgwccQ43GYozuMJKfdkv9RfTeFCVNFC3i6pWqSptZkGM1tJFFMFXFa6bbWugtqx6N5zH",
    ),
  },
  {
    step: "initialize_session",
    layer: "Solana devnet (base)",
    sig: "5Aojcgtrow68qKq2bvYr9XCB4mi5oZhSpU4vgULbRwq76ghkVpKvcPTUYB8hfLMuTwDhbc7PaaJShz9v9vMgeEFB",
    url: baseTxUrl(
      "5Aojcgtrow68qKq2bvYr9XCB4mi5oZhSpU4vgULbRwq76ghkVpKvcPTUYB8hfLMuTwDhbc7PaaJShz9v9vMgeEFB",
    ),
  },
  {
    step: "delegate_session → ER",
    layer: "Solana devnet (base)",
    sig: "2puj4bPBGWNnbbt6BnEgKE7pemfLGGERszncm1MMSpgjVQ6nbAkWPPeBY8t62h995hTmkiqoQbeDCTZBipLpv1HC",
    url: baseTxUrl(
      "2puj4bPBGWNnbbt6BnEgKE7pemfLGGERszncm1MMSpgjVQ6nbAkWPPeBY8t62h995hTmkiqoQbeDCTZBipLpv1HC",
    ),
  },
  {
    step: "place_prediction",
    layer: "Ephemeral Rollup",
    sig: "WAcGx3Zst2kEWCQ9ptwyPDd4xPnJLwtjxErS22o6HR6NnENFtBo2BsRLwg1ekGoJSExvcopJDKxpCirhDhk41Su",
    url: erTxUrl(
      "WAcGx3Zst2kEWCQ9ptwyPDd4xPnJLwtjxErS22o6HR6NnENFtBo2BsRLwg1ekGoJSExvcopJDKxpCirhDhk41Su",
    ),
  },
  {
    step: "settle_round + commit",
    layer: "Ephemeral Rollup",
    sig: "B6rCtWAPwuyvjqPzSiUyNg74g6oMgFfw1TCt3qtxF9auLgSMZq2e1r94eT1R1KC9d3FbwxfNrPgt85CKDCdbfdH",
    url: erTxUrl(
      "B6rCtWAPwuyvjqPzSiUyNg74g6oMgFfw1TCt3qtxF9auLgSMZq2e1r94eT1R1KC9d3FbwxfNrPgt85CKDCdbfdH",
    ),
  },
  {
    step: "undelegate_session",
    layer: "Ephemeral Rollup",
    sig: "3gJS2NXAFuPnW77hsDYDgJ8Cc39EkXzRvr3G7WprbDMSjRLsuCBey92TET2WsbnhqRr2oBXqemhXB5dJNZfeaHzZ",
    url: erTxUrl(
      "3gJS2NXAFuPnW77hsDYDgJ8Cc39EkXzRvr3G7WprbDMSjRLsuCBey92TET2WsbnhqRr2oBXqemhXB5dJNZfeaHzZ",
    ),
  },
];

/* ------------------------------------------------------------------ */
/* GameSession decoding (Anchor account layout, target/idl)            */
/* ------------------------------------------------------------------ */

export interface GameSessionState {
  player: string;
  bankroll: number;
  score: number;
  roundsPlayed: number;
  roundsWon: number;
  pendingDirectionUp: boolean;
  pendingStake: number;
  hasPendingPrediction: boolean;
}

const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58Encode(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const digits: number[] = [];
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = "1".repeat(zeros);
  for (let i = digits.length - 1; i >= 0; i--) out += BASE58_ALPHABET[digits[i]];
  return out;
}

/**
 * Decode a GameSession account from raw bytes.
 * Layout: 8B discriminator | player pubkey 32B | bankroll u64 |
 * score u64 | rounds_played u8 | rounds_won u8 |
 * pending_direction_up bool | pending_stake u64 |
 * has_pending_prediction bool | bump u8. (69 bytes total.)
 * Returns null when the bytes cannot be a live session (e.g. the
 * zeroed base-layer copy while the account is delegated).
 */
export function decodeGameSession(data: Uint8Array): GameSessionState | null {
  if (data.length < 69) return null;
  let o = 8;
  const player = base58Encode(data.subarray(o, o + 32));
  o += 32;
  const u64 = () => {
    let v = BigInt(0);
    for (let i = 7; i >= 0; i--) v = (v << BigInt(8)) | BigInt(data[o + i]);
    o += 8;
    return Number(v);
  };
  const bankroll = u64();
  const score = u64();
  const roundsPlayed = data[o++];
  const roundsWon = data[o++];
  const pendingDirectionUp = data[o++] !== 0;
  const pendingStake = u64();
  const hasPendingPrediction = data[o++] !== 0;
  // A zeroed/delegated-away copy decodes to an all-zero player; treat
  // that as "no readable state here" rather than showing fake zeros.
  if (/^1+$/.test(player)) return null;
  return {
    player,
    bankroll,
    score,
    roundsPlayed,
    roundsWon,
    pendingDirectionUp,
    pendingStake,
    hasPendingPrediction,
  };
}

/* ------------------------------------------------------------------ */
/* Live RPC reads                                                      */
/* ------------------------------------------------------------------ */

async function rpc<T>(
  url: string,
  method: string,
  params: unknown[] = [],
): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json()) as {
    result?: T;
    error?: { message?: string };
  };
  if (json.error) throw new Error(json.error.message ?? "RPC error");
  return json.result as T;
}

interface AccountInfoResult {
  value: {
    owner: string;
    lamports: number;
    data: [string, string];
  } | null;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export interface LayerSession {
  owner: string | null;
  state: GameSessionState | null;
  error: string | null;
}

export interface EndpointStatus {
  name: string;
  url: string;
  ok: boolean;
  slot: number | null;
  latencyMs: number;
  error?: string;
}

export interface LiveErSnapshot {
  checkedAt: string;
  /** Session as seen on the Solana devnet base layer. */
  base: LayerSession;
  /** Session as seen inside the Ephemeral Rollup. */
  er: LayerSession;
  /** True while the base-layer account is owned by the delegation program. */
  delegated: boolean;
  endpoints: EndpointStatus[];
}

async function readLayerSession(
  rpcUrl: string,
  address: string = SESSION_PDA,
): Promise<LayerSession> {
  try {
    const info = await rpc<AccountInfoResult>(rpcUrl, "getAccountInfo", [
      address,
      { encoding: "base64" },
    ]);
    if (!info.value) {
      return { owner: null, state: null, error: "account not found" };
    }
    return {
      owner: info.value.owner,
      state: decodeGameSession(base64ToBytes(info.value.data[0])),
      error: null,
    };
  } catch (e) {
    return {
      owner: null,
      state: null,
      error: e instanceof Error ? e.message : "RPC unreachable",
    };
  }
}

async function probeEndpoint(
  name: string,
  url: string,
  method: string,
): Promise<EndpointStatus> {
  const started = Date.now();
  try {
    const result = await rpc<number | { context?: { slot?: number } }>(
      url,
      method,
    );
    const slot =
      typeof result === "number" ? result : (result?.context?.slot ?? null);
    return {
      name,
      url,
      ok: slot !== null,
      slot,
      latencyMs: Date.now() - started,
    };
  } catch (e) {
    return {
      name,
      url,
      ok: false,
      slot: null,
      latencyMs: Date.now() - started,
      error: e instanceof Error ? e.message : "unreachable",
    };
  }
}

/**
 * Read the real deployment state: the proof session account on both
 * layers plus live endpoint slots. Pure read-only JSON-RPC from the
 * browser — works on any static host, no server needed.
 */
export async function fetchLiveErSnapshot(
  sessionAddress: string = SESSION_PDA,
): Promise<LiveErSnapshot> {
  const [base, er, erEp, baseEp] = await Promise.all([
    readLayerSession(BASE_RPC, sessionAddress),
    readLayerSession(ER_RPC, sessionAddress),
    probeEndpoint("Ephemeral Rollup (devnet)", ER_RPC, "getLatestBlockhash"),
    probeEndpoint("Solana devnet base layer", BASE_RPC, "getSlot"),
  ]);
  return {
    checkedAt: new Date().toISOString(),
    base,
    er,
    delegated: base.owner === DELEGATION_PROGRAM_ID,
    endpoints: [erEp, baseEp],
  };
}
