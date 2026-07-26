/**
 * In-app multi-account tabs (Chrome-style). Side rail on mobile, top bar on desktop portals.
 * Content loads in iframes with ?slot=N&embedded=1 for isolated auth sessions.
 */
import { normalizePortalPath, resolveAuthSlot } from "./permissions.js";
import { revealPortal } from "./auth-guard.js";

const TAB_MSG = "elunsad-tab-session";

/** @type {Record<string, string>} */
const PORTAL_SITE_LABELS = {
  "/school-portal/": "School Portal",
  "/dost-portal/": "DOST Portal",
  "/government-portal/": "Government Portal",
  "/private-company-portal/": "Company Portal",
  "/citizen-report-portal/": "Citizen Reports",
  "/mobile/": "Mobile",
};

/**
 * @param {string} portalPath
 * @param {string} [override]
 * @returns {string}
 */
function portalSiteLabel(portalPath, override) {
  if (override) return override;
  const fromDom = document
    .querySelector("#portal-root .portal-sidebar__brand span")
    ?.textContent?.trim();
  if (fromDom) return fromDom;
  return PORTAL_SITE_LABELS[normalizePortalPath(portalPath)] || "Portal";
}

/**
 * @returns {boolean}
 */
export function isEmbeddedSession() {
  return new URLSearchParams(window.location.search).get("embedded") === "1";
}

/**
 * @param {string} portalPath
 * @returns {string}
 */
function tabsStorageKey(portalPath) {
  const slug = normalizePortalPath(portalPath).slice(1, -1) || "root";
  return `elunsad-tabs-${slug}`;
}

/**
 * @param {string} key
 * @returns {{ id: string, slot: string, label: string }[]}
 */
function loadTabs(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch {
    /* ponytail: ignore corrupt tab state */
  }
  return [{ id: "1", slot: "1", label: "Account 1" }];
}

/**
 * @param {string} key
 * @param {{ id: string, slot: string, label: string }[]} tabs
 */
function saveTabs(key, tabs) {
  localStorage.setItem(key, JSON.stringify(tabs));
}

/**
 * @param {string} portalPath
 * @param {string} slot
 * @returns {string}
 */
function frameSrc(portalPath, slot) {
  const base = normalizePortalPath(portalPath);
  const page = base === "/mobile/" ? `${base}index.html` : `${base}index.html`;
  const url = new URL(page, window.location.origin);
  url.searchParams.set("slot", slot);
  url.searchParams.set("embedded", "1");
  return `${url.pathname}${url.search}`;
}

function tabInitials(label) {
  const text = (label || "A").trim();
  const accountMatch = text.match(/^account\s*(\d+)/i);
  if (accountMatch) return `A${accountMatch[1]}`;
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  return text.slice(0, 2).toUpperCase();
}

function tabButtonHtml(tab, placement, canClose) {
  const initial = tabInitials(tab.label);
  const closeBtn = canClose
    ? `<span class="session-tabs__tab-close" data-close-tab="${tab.id}" aria-label="Close" role="button">×</span>`
    : "";
  if (placement === "side") {
    return `
      <span class="session-tabs__tab-avatar-wrap">
        <span class="session-tabs__tab-avatar" aria-hidden="true">${escapeHtml(initial)}</span>
        ${closeBtn}
      </span>
      <span class="session-tabs__tab-label">${escapeHtml(tab.label)}</span>
    `;
  }
  return `
    <span class="session-tabs__tab-dot" aria-hidden="true"></span>
    <span class="session-tabs__tab-label">${escapeHtml(tab.label)}</span>
    ${closeBtn}
  `;
}

/**
 * @param {{ placement: "side" | "top", portalPath: string, portalLabel?: string }} options
 * @returns {boolean} true when tab shell took over (skip normal portal init)
 */
export function bootSessionTabs(options) {
  if (isEmbeddedSession()) return false;
  if (window.self !== window.top) return false;

  const portalPath = normalizePortalPath(options.portalPath);
  const placement = options.placement;
  const siteLabel = portalSiteLabel(portalPath, options.portalLabel);
  const storageKey = tabsStorageKey(portalPath);
  const activeKey = `${storageKey}-active`;

  /** @type {{ id: string, slot: string, label: string }[]} */
  let tabs = loadTabs(storageKey);
  let activeId = sessionStorage.getItem(activeKey) || tabs[0]?.id || "1";
  if (!tabs.some((t) => t.id === activeId)) activeId = tabs[0].id;

  let nextSlot = Math.max(0, ...tabs.map((t) => Number(t.slot) || 0)) + 1;

  document.body.classList.add("has-session-tabs", `session-tabs-placement--${placement}`);
  document.getElementById("portal-root")?.setAttribute("hidden", "");
  document.querySelector(".simulation-footer")?.setAttribute("hidden", "");

  let shell = document.getElementById("session-tabs-shell");
  if (!shell) {
    shell = document.createElement("div");
    shell.id = "session-tabs-shell";
    shell.className = `session-tabs session-tabs--${placement}`;
    document.body.prepend(shell);
  }

  /** @type {Map<string, HTMLIFrameElement>} */
  const frames = new Map();

  function persist() {
    saveTabs(storageKey, tabs);
    sessionStorage.setItem(activeKey, activeId);
  }

  function syncTabBar() {
    const bar = shell.querySelector(".session-tabs__bar");
    if (!bar) return;
    bar.innerHTML = "";

    const accountsHost =
      placement === "top"
        ? (() => {
            const wrap = document.createElement("div");
            wrap.className = "session-tabs__accounts";
            bar.appendChild(wrap);
            return wrap;
          })()
        : bar;

    const add = document.createElement("button");
    add.type = "button";
    add.className = "session-tabs__add";
    add.title = "New account";
    add.setAttribute("aria-label", "New account");
    add.textContent = "+";
    add.addEventListener("click", addTab);

    tabs.forEach((tab) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `session-tabs__tab${tab.id === activeId ? " session-tabs__tab--active" : ""}`;
      btn.dataset.tabId = tab.id;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(tab.id === activeId));
      if (placement === "top") btn.title = tab.label;
      btn.innerHTML = tabButtonHtml(tab, placement, tabs.length > 1);
      btn.addEventListener("click", (e) => {
        if (e.target.closest("[data-close-tab]")) return;
        activeId = tab.id;
        persist();
        syncTabBar();
        syncFrames();
      });
      accountsHost.appendChild(btn);
    });

    accountsHost.appendChild(add);

    if (placement === "top") {
      const portalLabel = document.createElement("span");
      portalLabel.className = "session-tabs__portal-label";
      portalLabel.textContent = siteLabel;
      portalLabel.title = siteLabel;
      bar.appendChild(portalLabel);
    }
  }

  function ensureFrame(tab) {
    let frame = frames.get(tab.id);
    if (frame) return frame;
    const stage = shell.querySelector(".session-tabs__stage");
    frame = document.createElement("iframe");
    frame.className = "session-tabs__frame";
    frame.title = tab.label;
    frame.src = frameSrc(portalPath, tab.slot);
    frame.dataset.tabId = tab.id;
    frames.set(tab.id, frame);
    stage?.appendChild(frame);
    return frame;
  }

  function syncFrames() {
    tabs.forEach((tab) => ensureFrame(tab));
    frames.forEach((frame, id) => {
      const show = id === activeId;
      frame.classList.toggle("session-tabs__frame--active", show);
      frame.hidden = !show;
    });
  }

  function addTab() {
    const id = String(Date.now());
    const slot = String(nextSlot++);
    tabs.push({ id, slot, label: `Account ${tabs.length + 1}` });
    activeId = id;
    persist();
    syncTabBar();
    syncFrames();
  }

  function closeTab(tabId) {
    if (tabs.length <= 1) return;
    const closedIdx = tabs.findIndex((t) => t.id === tabId);
    tabs = tabs.filter((t) => t.id !== tabId);
    const frame = frames.get(tabId);
    frame?.remove();
    frames.delete(tabId);
    if (activeId === tabId) {
      const nextIdx = closedIdx > 0 ? closedIdx - 1 : 0;
      activeId = tabs[nextIdx]?.id ?? tabs[0].id;
    }
    persist();
    syncTabBar();
    syncFrames();
  }

  shell.innerHTML = `
    <div class="session-tabs__bar" role="tablist" aria-label="Accounts"></div>
    <div class="session-tabs__stage"></div>
  `;

  shell.querySelector(".session-tabs__bar")?.addEventListener("click", (e) => {
    const close = e.target.closest("[data-close-tab]");
    if (close) {
      e.stopPropagation();
      closeTab(close.dataset.closeTab);
    }
  });

  window.addEventListener("message", (e) => {
    if (e.origin !== window.location.origin) return;
    const data = e.data;
    if (!data || data.type !== TAB_MSG) return;
    if (normalizePortalPath(data.portal) !== portalPath) return;
    const tab = tabs.find((t) => t.slot === data.slot);
    if (!tab || !data.label) return;
    tab.label = data.label;
    saveTabs(storageKey, tabs);
    syncTabBar();
  });

  syncTabBar();
  syncFrames();
  revealPortal();
  return true;
}

/**
 * Notify parent tab shell of signed-in user (call from embedded portal).
 * @param {import("./auth.js").Session | null} session
 */
export function notifyTabSession(session) {
  if (!isEmbeddedSession() || window.self === window.top) return;
  const slot = resolveAuthSlot();
  const label = session?.user?.displayName || session?.user?.email?.split("@")[0] || "Account";
  window.parent.postMessage(
    { type: TAB_MSG, portal: normalizePortalPath(window.location.pathname), slot, label },
    window.location.origin
  );
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
