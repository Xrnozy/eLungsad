/**
 * Portal auth guards — redirect unauthenticated or wrong-role users.
 */
import { getSession } from "./auth.js";
import {
  canAccessPortal,
  getAuthStorageKey,
  getPortalForRole,
  hasStoredAuthSession,
  normalizePortalPath,
  portalReturnPath,
  resolveAuthSlot,
} from "./permissions.js";
import { isConfigured } from "./supabase-client.js";
import { isEmbeddedSession } from "./session-tabs.js";

/**
 * ponytail: copy JWT between portal storage keys so role-based redirects keep the session.
 * @param {string} fromPortal
 * @param {string} toPortal
 */
function copyAuthSessionBetweenPortals(fromPortal, toPortal) {
  const loc = window.location;
  const fromKey = getAuthStorageKey(fromPortal, loc);
  const toKey = getAuthStorageKey(toPortal, loc);
  if (fromKey === toKey) return;
  const raw = localStorage.getItem(fromKey);
  if (raw) localStorage.setItem(toKey, raw);
}

/**
 * Build login URL preserving return path, portal, and showcase slot.
 * @param {string} portal
 * @returns {string}
 */
export function loginUrlFor(portal) {
  const normalized = normalizePortalPath(portal);
  const returnTo = encodeURIComponent(portalReturnPath(normalized));
  const portalParam = encodeURIComponent(normalized);
  return `/login.html?redirect=${returnTo}&portal=${portalParam}`;
}

/**
 * Require authentication for a portal entry point.
 * @param {string} expectedPortal - e.g. "/school-portal/" or "school-portal"
 * @returns {Promise<{ allowed: boolean, demo?: boolean, session?: import("./auth.js").Session | null, redirecting?: boolean }>}
 */
export async function requireAuth(expectedPortal) {
  const portal = normalizePortalPath(expectedPortal);
  const configured = await isConfigured();

  if (!configured) {
    console.warn(
      `[auth-guard] Supabase not configured — static demo mode for ${portal}`
    );
    return { allowed: true, demo: true, session: null };
  }

  if (!hasStoredAuthSession(portal)) {
    window.location.replace(loginUrlFor(portal));
    return { allowed: false, redirecting: true };
  }

  const session = await getSession(portal);
  if (!session) {
    window.location.replace(loginUrlFor(portal));
    return { allowed: false, redirecting: true };
  }

  if (!canAccessPortal(portal, session.role)) {
    const targetPortal = getPortalForRole(session.role);
    copyAuthSessionBetweenPortals(portal, targetPortal);
    const slot = resolveAuthSlot();
    const targetUrl = new URL(
      targetPortal === "/" ? "/index.html" : `${targetPortal}index.html`,
      window.location.origin
    );
    if (slot) targetUrl.searchParams.set("slot", slot);
    if (isEmbeddedSession()) targetUrl.searchParams.set("embedded", "1");
    console.warn(
      `[auth-guard] Role "${session.role}" cannot access ${portal} — redirecting to ${targetUrl.pathname}`
    );
    window.location.replace(`${targetUrl.pathname}${targetUrl.search}`);
    return { allowed: false, redirecting: true, session };
  }

  return { allowed: true, session };
}

/** Show portal UI after auth check (removes pre-auth hide). */
export function revealPortal() {
  document.documentElement.classList.remove("auth-pending");
  document.documentElement.classList.add("auth-ready");
}
