/**
 * Shared .env parsing for dev-server (no dotenv dep).
 */
import { readFileSync, existsSync } from "node:fs";

export function parseEnv(text) {
  const vars = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

export function isPlaceholder(url, anonKey) {
  return (
    !url ||
    !anonKey ||
    url.includes("YOUR_PROJECT_REF") ||
    anonKey === "YOUR_ANON_KEY" ||
    anonKey === "your-anon-key"
  );
}

/** @param {string} key */
export function getJwtRole(key) {
  if (!key?.includes(".")) return null;
  try {
    const b64 = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
    return typeof json.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}

/** @param {string} key */
export function isSecretSupabaseKey(key) {
  if (!key) return false;
  if (key.startsWith("sb_secret_")) return true;
  return getJwtRole(key) === "service_role";
}

/**
 * Read Supabase URL + anon key from a .env file path.
 * Returns empty strings when missing, placeholder, or secret key used as anon.
 * @param {string} envPath
 * @returns {{ url: string, anonKey: string, error: "missing" | "placeholder" | "secret-key" | null }}
 */
export function readSupabaseEnv(envPath) {
  if (!existsSync(envPath)) {
    return { url: "", anonKey: "", error: "missing" };
  }
  const env = parseEnv(readFileSync(envPath, "utf8"));
  const url = env.SUPABASE_URL?.trim() ?? "";
  const anonKey = env.SUPABASE_ANON_KEY?.trim() ?? "";
  if (isPlaceholder(url, anonKey)) {
    return { url: "", anonKey: "", error: "placeholder" };
  }
  if (isSecretSupabaseKey(anonKey)) {
    return { url: "", anonKey: "", error: "secret-key" };
  }
  return { url, anonKey, error: null };
}
