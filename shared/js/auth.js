/**
 * Supabase authentication helpers (Phase 04).
 */
import { getClient, isConfigured } from "./supabase-client.js";
import { resolveAuthPortal, resolveAuthSlot, normalizePortalPath } from "./permissions.js";

function profileCacheKey(userId, portalPath) {
  const portal = normalizePortalPath(portalPath ?? resolveAuthPortal());
  const slot = resolveAuthSlot();
  return `elunsad-profile-${portal}-${slot || "0"}-${userId}`;
}

function readProfileCache(userId, portalPath) {
  try {
    const raw = sessionStorage.getItem(profileCacheKey(userId, portalPath));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeProfileCache(userId, portalPath, profile) {
  try {
    sessionStorage.setItem(profileCacheKey(userId, portalPath), JSON.stringify(profile));
  } catch {
    /* ponytail: quota/private mode */
  }
}

export function clearProfileCache(portalPath) {
  const prefix = `elunsad-profile-${normalizePortalPath(portalPath ?? resolveAuthPortal())}-`;
  for (let i = sessionStorage.length - 1; i >= 0; i--) {
    const key = sessionStorage.key(i);
    if (key?.startsWith(prefix)) sessionStorage.removeItem(key);
  }
}

/**
 * @typedef {{ user: { id: string, email: string, displayName?: string }, role: string }} Session
 */

/** @type {(() => void) | null} */
let unsubscribeAuth = null;

function notConfiguredError() {
  const err = new Error(
    "Supabase not configured — copy .env.example to .env and run npm run dev"
  );
  err.code = "NOT_CONFIGURED";
  return err;
}

/**
 * @param {string} [portalPath]
 * @returns {Promise<import("@supabase/supabase-js").SupabaseClient>}
 */
async function clientFor(portalPath) {
  return getClient(portalPath ?? resolveAuthPortal());
}

/**
 * Fetch profile row for a user id.
 * @param {string} userId
 * @param {string} [portalPath]
 * @returns {Promise<{ id: string, role: string, display_name?: string, email?: string } | null>}
 */
export async function getProfile(userId, portalPath) {
  if (!(await isConfigured())) return null;
  const cached = readProfileCache(userId, portalPath);
  if (cached?.role) return cached;
  try {
    const client = await clientFor(portalPath);
    const { data, error } = await client
      .from("profiles")
      .select("id, role, display_name, email")
      .eq("id", userId)
      .maybeSingle();
    if (error) {
      console.warn("[auth] getProfile:", error.message);
      return null;
    }
    if (data?.role) writeProfileCache(userId, portalPath, data);
    return data;
  } catch (err) {
    console.warn("[auth] getProfile:", err);
    return null;
  }
}

/**
 * @param {import("@supabase/supabase-js").Session | null} authSession
 * @returns {Promise<Session | null>}
 */
async function sessionFromAuthSession(authSession) {
  if (!authSession?.user) return null;
  const profile = await getProfile(authSession.user.id);
  return {
    user: {
      id: authSession.user.id,
      email: authSession.user.email ?? profile?.email ?? "",
      displayName: profile?.display_name ?? undefined,
    },
    role: profile?.role ?? "",
  };
}

/**
 * Sign in with email and password.
 * @param {string} email
 * @param {string} password
 * @param {string} [portalPath]
 * @returns {Promise<Session>}
 */
export async function signIn(email, password, portalPath) {
  if (!(await isConfigured())) throw notConfiguredError();
  const client = await clientFor(portalPath);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);

  const session = await sessionFromAuthSession(data.session);
  if (!session?.role) {
    throw new Error("Profile not found for this account.");
  }
  return session;
}

/**
 * Sign out the current user.
 * @param {string} [portalPath]
 * @returns {Promise<void>}
 */
export async function signOut(portalPath) {
  if (!(await isConfigured())) throw notConfiguredError();
  clearProfileCache(portalPath);
  const client = await clientFor(portalPath);
  const { error } = await client.auth.signOut();
  if (error) throw new Error(error.message);
}

/**
 * Get the current session with role from profiles.
 * @param {string} [portalPath]
 * @returns {Promise<Session | null>}
 */
export async function getSession(portalPath) {
  if (!(await isConfigured())) return null;
  try {
    const client = await clientFor(portalPath);
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) return null;
    return sessionFromAuthSession(data.session);
  } catch (err) {
    console.warn("[auth] getSession:", err);
    return null;
  }
}

/**
 * Subscribe to auth state changes.
 * @param {(session: Session | null) => void} callback
 * @param {string} [portalPath]
 * @returns {() => void}
 */
export function onAuthStateChange(callback, portalPath) {
  let active = true;
  const portal = portalPath ?? resolveAuthPortal();

  isConfigured().then(async (configured) => {
    if (!active || !configured) return;
    try {
      const client = await clientFor(portal);
      const { data } = client.auth.onAuthStateChange(async (_event, authSession) => {
        const session = authSession ? await sessionFromAuthSession(authSession) : null;
        callback(session);
      });
      unsubscribeAuth = () => data.subscription.unsubscribe();
    } catch (err) {
      console.warn("[auth] onAuthStateChange:", err);
    }
  });

  return () => {
    active = false;
    unsubscribeAuth?.();
    unsubscribeAuth = null;
  };
}
