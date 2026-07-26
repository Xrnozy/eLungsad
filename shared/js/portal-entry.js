/**
 * Shared portal bootstrap — fast auth gate + optional tab shell.
 */
import { isConfigured } from "./supabase-client.js";
import { hasAnyStoredAuthSession, hasStoredAuthSession } from "./permissions.js";
import { loginUrlFor, requireAuth, revealPortal } from "./auth-guard.js";
import { bootSessionTabs, isEmbeddedSession } from "./session-tabs.js";

/**
 * @param {{
 *   portal: string,
 *   placement: "side" | "top",
 *   initPortal: (guard: Awaited<ReturnType<typeof requireAuth>>) => Promise<void> | void,
 * }} options
 */
export async function runPortalEntry(options) {
  const { portal, placement, initPortal } = options;

  if (isEmbeddedSession()) {
    if (hasStoredAuthSession(portal)) revealPortal();
    const guard = await requireAuth(portal);
    if (!guard.redirecting) await initPortal(guard);
    return;
  }

  // Top-level portal: always show multi-account tab shell (demo or signed-in).
  if (bootSessionTabs({ placement, portalPath: portal })) return;

  const configured = await isConfigured();
  if (configured && !hasAnyStoredAuthSession(portal)) {
    window.location.replace(loginUrlFor(portal));
    return;
  }

  const guard = configured
    ? await requireAuth(portal)
    : { allowed: true, demo: true, session: null, redirecting: false };
  if (!guard.redirecting) await initPortal(guard);
}
