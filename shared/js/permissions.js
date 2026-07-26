/** @enum {string} */
export const Role = {
  STUDENT: "student",
  CO_AUTHOR: "co_author",
  ADVISER: "adviser",
  RESEARCH_OFFICE: "research_office",
  DOST_EVALUATOR: "dost_evaluator",
  DOST_ADMIN: "dost_admin",
  GOVERNMENT: "government",
  PRIVATE_COMPANY: "private_company",
  CITIZEN: "citizen",
};

/** @type {Set<string>} */
const KNOWN_PORTAL_PATHS = new Set([
  "/mobile/",
  "/school-portal/",
  "/dost-portal/",
  "/government-portal/",
  "/private-company-portal/",
  "/citizen-report-portal/",
]);

/** @type {Record<string, string>} */
const ROLE_PORTAL = {
  [Role.STUDENT]: "/mobile/",
  [Role.CO_AUTHOR]: "/mobile/",
  [Role.ADVISER]: "/school-portal/",
  [Role.RESEARCH_OFFICE]: "/school-portal/",
  [Role.DOST_EVALUATOR]: "/dost-portal/",
  [Role.DOST_ADMIN]: "/dost-portal/",
  [Role.GOVERNMENT]: "/government-portal/",
  [Role.PRIVATE_COMPANY]: "/private-company-portal/",
  [Role.CITIZEN]: "/citizen-report-portal/",
};

/** @type {Record<string, string[]>} */
const ROLE_MODULES = {
  [Role.STUDENT]: ["home", "research", "opportunities", "notifications", "profile"],
  [Role.CO_AUTHOR]: ["home", "research", "notifications", "profile"],
  [Role.ADVISER]: ["dashboard", "verification", "compliance"],
  [Role.RESEARCH_OFFICE]: [
    "dashboard",
    "verification",
    "compliance",
    "endorsement",
    "independent",
    "escalation",
  ],
  [Role.DOST_EVALUATOR]: [
    "dashboard",
    "screening",
    "evaluation",
    "similarity",
    "matching",
    "shortlist",
  ],
  [Role.DOST_ADMIN]: [
    "dashboard",
    "screening",
    "evaluation",
    "similarity",
    "matching",
    "shortlist",
  ],
  [Role.GOVERNMENT]: ["dashboard", "needs", "citizen-reports", "matches", "pilots", "adoption"],
  [Role.PRIVATE_COMPANY]: ["dashboard", "discovery", "access", "interest", "agreements"],
  [Role.CITIZEN]: ["report", "status"],
};

/**
 * Normalize a portal path for comparison.
 * @param {string} path
 * @returns {string}
 */
export function normalizePortalPath(path) {
  let normalized = String(path || "").trim();
  if (!normalized.startsWith("/")) normalized = `/${normalized}`;
  const segments = normalized.split("/").filter(Boolean);
  if (!segments.length) return "/";
  return `/${segments[0]}/`;
}

/**
 * Resolve which portal's auth session applies (pathname, ?portal=, or ?redirect=).
 * @param {Pick<Location, "pathname" | "search">} [loc]
 * @returns {string}
 */
export function resolveAuthPortal(loc = window.location) {
  const params = new URLSearchParams(loc.search);
  const portalParam = params.get("portal");
  if (portalParam) return normalizePortalPath(portalParam);

  const redirect = params.get("redirect");
  if (redirect?.startsWith("/")) return normalizePortalPath(redirect);

  const fromPath = normalizePortalPath(loc.pathname);
  if (KNOWN_PORTAL_PATHS.has(fromPath)) return fromPath;

  return "/";
}

/**
 * Auth slot from ?slot= or from ?redirect= (login page) for isolated sessions in showcase iframes.
 * @param {Pick<Location, "search">} [loc]
 * @returns {string}
 */
export function resolveAuthSlot(loc = window.location) {
  const params = new URLSearchParams(loc.search);
  const direct = params.get("slot");
  if (direct && /^[a-zA-Z0-9_-]{1,32}$/.test(direct)) return direct;

  const redirect = params.get("redirect");
  if (redirect?.startsWith("/")) {
    const slot = new URLSearchParams(redirect.split("?")[1] ?? "").get("slot");
    if (slot && /^[a-zA-Z0-9_-]{1,32}$/.test(slot)) return slot;
  }
  return "";
}

/**
 * localStorage key for an isolated Supabase auth session per portal (+ optional showcase slot).
 * @param {string} portalPath
 * @param {Pick<Location, "search">} [loc]
 * @returns {string}
 */
export function getAuthStorageKey(portalPath, loc = window.location) {
  const normalized = normalizePortalPath(portalPath);
  if (!KNOWN_PORTAL_PATHS.has(normalized)) return "elunsad-auth-default";
  const slug = normalized.slice(1, -1);
  const base = `elunsad-auth-${slug}`;
  const slot = resolveAuthSlot(loc);
  return slot ? `${base}-slot-${slot}` : base;
}

/**
 * Sync check for a persisted Supabase session in localStorage (no network).
 * @param {string} portalPath
 * @param {Pick<Location, "search">} [loc]
 * @returns {boolean}
 */
export function hasStoredAuthSession(portalPath, loc = window.location) {
  try {
    const key = getAuthStorageKey(portalPath, loc);
    const raw = localStorage.getItem(key);
    if (raw) {
      const data = JSON.parse(raw);
      if (data?.access_token) return true;
    }
    const slot = resolveAuthSlot(loc);
    if (slot) {
      const baseKey = getAuthStorageKey(portalPath, { search: "" });
      if (baseKey !== key) {
        const fallback = localStorage.getItem(baseKey);
        if (fallback) {
          const data = JSON.parse(fallback);
          if (data?.access_token) return true;
        }
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Any tab slot signed in for this portal (top-level tab shell check).
 * @param {string} portalPath
 * @returns {boolean}
 */
export function hasAnyStoredAuthSession(portalPath) {
  const normalized = normalizePortalPath(portalPath);
  const slug = normalized.slice(1, -1);
  const prefix = `elunsad-auth-${slug}`;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data?.access_token) return true;
    } catch {
      /* ignore */
    }
  }
  return false;
}

/**
 * Portal index path preserving auth slot + embedded flag from the current page.
 * @param {string} portalPath
 * @param {Pick<Location, "search" | "origin">} [loc]
 * @returns {string}
 */
export function portalReturnPath(portalPath, loc = window.location) {
  const portal = normalizePortalPath(portalPath);
  const path = portal === "/" ? "/index.html" : `${portal}index.html`;
  const url = new URL(path, loc.origin);
  const slot = resolveAuthSlot(loc);
  if (slot) url.searchParams.set("slot", slot);
  if (new URLSearchParams(loc.search).get("embedded") === "1") {
    url.searchParams.set("embedded", "1");
  }
  return `${url.pathname}${url.search}`;
}

/**
 * Return path after login for the tab shell (slot 1, not embedded).
 * @param {string} portalPath
 * @returns {string}
 */
export function portalTabReturnPath(portalPath) {
  const portal = normalizePortalPath(portalPath);
  const path = portal === "/" ? "/index.html" : `${portal}index.html`;
  const url = new URL(path, window.location.origin);
  url.searchParams.set("slot", "1");
  url.searchParams.delete("embedded");
  return `${url.pathname}${url.search}`;
}

/**
 * Portal home path for a role.
 * @param {string} role
 * @returns {string}
 */
export function getPortalForRole(role) {
  return ROLE_PORTAL[role] ?? "/";
}

/**
 * Portal entry URL (index.html) for a role.
 * @param {string} role
 * @returns {string}
 */
export function getPortalEntryForRole(role) {
  const base = getPortalForRole(role);
  return base === "/" ? "/index.html" : `${base}index.html`;
}

/**
 * Allowed sidebar / mobile module ids for a role.
 * @param {string} role
 * @returns {string[]}
 */
export function getModulesForRole(role) {
  return ROLE_MODULES[role] ? [...ROLE_MODULES[role]] : [];
}

/**
 * Whether a role may use a module id in its portal.
 * @param {string} moduleId
 * @param {string} [role]
 * @returns {boolean}
 */
export function canAccess(moduleId, role) {
  if (!role) return false;
  return getModulesForRole(role).includes(moduleId);
}

/**
 * Whether a role may enter a portal path.
 * @param {string} portalPath
 * @param {string} role
 * @returns {boolean}
 */
export function canAccessPortal(portalPath, role) {
  if (!role) return false;
  return normalizePortalPath(portalPath) === normalizePortalPath(getPortalForRole(role));
}
