/**
 * Supabase client — CDN ESM import (no npm build step).
 * Credentials come from runtime-env.js (served by npm run dev from .env).
 */
import { createClient as createSupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { getAuthStorageKey, resolveAuthPortal } from "./permissions.js";

/** @type {Map<string, import('@supabase/supabase-js').SupabaseClient>} */
const clients = new Map();

/** @type {{ url: string, anonKey: string } | null} */
let resolvedConfig = null;

const RUNTIME_ENV_URL = new URL("./runtime-env.js", import.meta.url).href;

function isPlaceholder(url, anonKey) {
  return (
    !url ||
    !anonKey ||
    url.includes("YOUR_PROJECT_REF") ||
    anonKey === "YOUR_ANON_KEY" ||
    anonKey === "your-anon-key"
  );
}

/** @param {string} key */
function getJwtRole(key) {
  if (!key?.includes(".")) return null;
  try {
    const b64 = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = JSON.parse(atob(padded));
    return typeof json.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}

/** @param {string} key */
function isSecretSupabaseKey(key) {
  if (!key) return false;
  if (key.startsWith("sb_secret_")) return true;
  return getJwtRole(key) === "service_role";
}

/** @param {string} text @param {string} name */
function readRuntimeExport(text, name) {
  const match = text.match(new RegExp(`export const ${name} = (.+);`));
  if (!match) return "";
  try {
    const value = JSON.parse(match[1]);
    if (value === null) return null;
    return typeof value === "string" ? value.trim() : "";
  } catch {
    return "";
  }
}

/** @param {string} text */
function parseRuntimeEnv(text) {
  const url = readRuntimeExport(text, "SUPABASE_URL");
  const anonKey = readRuntimeExport(text, "SUPABASE_ANON_KEY");
  const configError = readRuntimeExport(text, "SUPABASE_CONFIG_ERROR");
  return { url, anonKey, configError };
}

/** @param {string} text */
function applyRuntimeEnvText(text) {
  const { url, anonKey, configError } = parseRuntimeEnv(text);
  if (configError === "secret-key" || isSecretSupabaseKey(anonKey)) return null;
  if (!isPlaceholder(url, anonKey)) {
    resolvedConfig = { url, anonKey };
    return resolvedConfig;
  }
  return null;
}

/**
 * Load config from runtime-env.js (dev server) if available.
 * Uses fetch (not dynamic import) so config stays fresh and avoids module-cache staleness.
 * @returns {Promise<{ url: string, anonKey: string } | null>}
 */
async function loadConfig() {
  if (resolvedConfig) return resolvedConfig;
  if (window.__elunsadRuntimeEnvText) {
    return applyRuntimeEnvText(window.__elunsadRuntimeEnvText);
  }
  try {
    const pending = window.__elunsadEnvFetch;
    const res = await (pending ?? fetch(RUNTIME_ENV_URL, { cache: "no-store" }));
    window.__elunsadEnvFetch = undefined;
    if (!res.ok) return null;
    const text = await res.text();
    window.__elunsadRuntimeEnvText = text;
    return applyRuntimeEnvText(text);
  } catch {
    // runtime-env.js missing — expected with plain `npx serve` or file://
  }
  return null;
}

/**
 * Why Supabase is not configured (for login notice copy).
 * @returns {Promise<"ok" | "no-runtime-env" | "placeholder" | "secret-key">}
 */
export async function getConfigStatus() {
  if (await isConfigured()) return "ok";
  if (window.__elunsadRuntimeEnvText && applyRuntimeEnvText(window.__elunsadRuntimeEnvText)) {
    return "ok";
  }
  try {
    const pending = window.__elunsadEnvFetch;
    const res = await (pending ?? fetch(RUNTIME_ENV_URL, { cache: "no-store" }));
    window.__elunsadEnvFetch = undefined;
    if (!res.ok) return "no-runtime-env";
    const text = await res.text();
    window.__elunsadRuntimeEnvText = text;
    const { url, anonKey, configError } = parseRuntimeEnv(text);
    if (configError === "secret-key" || isSecretSupabaseKey(anonKey)) return "secret-key";
    if (!isPlaceholder(url, anonKey)) {
      resolvedConfig = { url, anonKey };
      return "ok";
    }
    return "placeholder";
  } catch {
    return "no-runtime-env";
  }
}

/**
 * Whether Supabase is configured (runtime-env.js with real values).
 * @returns {Promise<boolean>}
 */
export async function isConfigured() {
  return (await loadConfig()) !== null;
}

/**
 * Create a new Supabase client for a portal-scoped auth storage key.
 * @param {string} [portalPath]
 * @returns {Promise<import('@supabase/supabase-js').SupabaseClient>}
 */
export async function createClient(portalPath) {
  const cfg = await loadConfig();
  if (!cfg) {
    throw new Error(
      "Supabase not configured — copy .env.example to .env and run npm run dev"
    );
  }
  const portal = portalPath ?? resolveAuthPortal();
  const storageKey = getAuthStorageKey(portal, window.location);
  return createSupabaseClient(cfg.url, cfg.anonKey, {
    auth: {
      storageKey,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

/**
 * Shared Supabase client per portal (isolated localStorage session).
 * @param {string} [portalPath] - e.g. "/mobile/" or inferred from location
 * @returns {Promise<import('@supabase/supabase-js').SupabaseClient>}
 */
export async function getClient(portalPath) {
  const portal = portalPath ?? resolveAuthPortal();
  const storageKey = getAuthStorageKey(portal, window.location);
  let client = clients.get(storageKey);
  if (!client) {
    client = await createClient(portal);
    clients.set(storageKey, client);
  }
  return client;
}
