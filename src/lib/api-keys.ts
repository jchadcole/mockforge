import { randomBytes, createHash } from "crypto";

const KEY_BYTES = 24;

// Generates a new API key and its storable form. The raw key is only ever
// returned to the caller once, at creation time -- only the hash + prefix
// are persisted, per PLAN.md security notes.
export function generateApiKey() {
  const raw = `mf_live_${randomBytes(KEY_BYTES).toString("base64url")}`;
  return { raw, hash: hashApiKey(raw), prefix: raw.slice(0, 14) };
}

export function hashApiKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}
