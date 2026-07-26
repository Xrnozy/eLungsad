/**
 * Shared cross-portal operations UI — search, notifications, activity, deadlines, reports.
 */
import { applyIcons } from "./icons.js";
import { showToast } from "./ui.js";
import {
  buildCsv,
  deadlineTone,
  entityTypeLabel,
  filterActivityRows,
  formatActivityAction,
  formatDeadlineLabel,
  isSearchableQuery,
  mergeSearchResults,
  normalizeSearchQuery,
  searchResultModuleHint,
} from "./operations-logic.js";
import {
  canUseLiveOperations,
  getOperationsDashboardStats,
  globalSearch,
  listPortalNotifications,
  listRecentActivity,
  listUpcomingDeadlines,
  markAllNotificationsRead,
  markNotificationRead,
} from "./operations-service.js";

const PAGE_SIZE = 5;

/** @type {WeakMap<HTMLElement, { filter: string, portal: string, role: string, activityPage: number, deadlinesPage: number }>} */
const opsState = new WeakMap();

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function actorInitials(name) {
  const text = (name || "S").trim();
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  return text.slice(0, 2).toUpperCase();
}

/** @param {string} entityType */
function activityIconName(entityType) {
  const map = {
    research_submission: "research",
    government_need: "building",
    citizen_report: "report",
    pilot_project: "queue",
    commercialization_case: "handshake",
    co_author: "authors",
  };
  return map[entityType] ?? "history";
}

/** @param {"ok" | "warn" | "urgent" | "overdue" | "neutral"} tone */
function deadlineIconName(tone) {
  if (tone === "overdue" || tone === "urgent") return "alertTriangle";
  return "queue";
}

function paginationHtml(kind, page, totalPages, totalItems) {
  if (totalPages <= 1) return "";
  const pages = [];
  for (let value = 1; value <= totalPages; value += 1) {
    if (totalPages <= 5 || value === 1 || value === totalPages || Math.abs(value - page) <= 1) {
      pages.push(`<button type="button" class="portal-pagination__page${value === page ? " portal-pagination__page--active" : ""}" data-ops-page-kind="${kind}" data-ops-page="${value}" aria-label="Go to page ${value}" ${value === page ? 'aria-current="page"' : ""}>${value}</button>`);
    } else if (pages[pages.length - 1] !== '<span class="portal-pagination__ellipsis">&hellip;</span>') {
      pages.push('<span class="portal-pagination__ellipsis">&hellip;</span>');
    }
  }
  return `
    <nav class="portal-pagination" aria-label="${kind === "activity" ? "Activity" : "Deadline"} pages">
      <span class="portal-pagination__summary">${totalItems} items</span>
      <div class="portal-pagination__controls">
        <button type="button" class="portal-pagination__arrow" data-ops-page-kind="${kind}" data-ops-page="${page - 1}" aria-label="Previous page" ${page === 1 ? "disabled" : ""}>&lsaquo;</button>
        <div class="portal-pagination__numbers">${pages.join("")}</div>
        <button type="button" class="portal-pagination__arrow" data-ops-page-kind="${kind}" data-ops-page="${page + 1}" aria-label="Next page" ${page === totalPages ? "disabled" : ""}>&rsaquo;</button>
      </div>
      <label class="portal-pagination__jump">Page
        <input type="number" min="1" max="${totalPages}" value="${page}" data-ops-page-input="${kind}" aria-label="Type ${kind} page number">
        <span>of ${totalPages}</span>
      </label>
    </nav>`;
}

/**
 * @param {HTMLElement} root
 * @param {string} portal
 */
function ensurePortalSearch(root) {
  const actions = root.querySelector(".portal-header__actions");
  if (!actions) return null;

  let wrap = root.querySelector("[data-ops-search]");
  if (!wrap) {
    wrap = root.querySelector(".portal-search") ?? document.createElement("div");
    if (!wrap.parentElement) {
      const authSlot = actions.querySelector("[data-auth-slot]");
      if (authSlot) actions.insertBefore(wrap, authSlot);
      else actions.prepend(wrap);
    }
    wrap.className = "portal-search portal-search--live";
    wrap.dataset.opsSearch = "";
    wrap.removeAttribute("aria-hidden");
    wrap.innerHTML = `
      <span class="portal-search__icon" data-icon="search" aria-hidden="true"></span>
      <input type="search" class="portal-search__input" placeholder="Search records…" aria-label="Global search" autocomplete="off" />
      <div class="portal-ops-dropdown hidden" data-ops-search-results role="listbox" aria-label="Search results"></div>
    `;
    applyIcons(wrap);
  }

  return /** @type {HTMLInputElement | null} */ (wrap.querySelector(".portal-search__input"));
}

/**
 * @param {HTMLElement} root
 */
function ensureNotificationsBell(root) {
  const actions = root.querySelector(".portal-header__actions");
  if (!actions || root.querySelector("[data-ops-notifications]")) return;

  const bell = document.createElement("div");
  bell.className = "portal-ops-bell";
  bell.dataset.opsNotifications = "";
  bell.innerHTML = `
    <button type="button" class="portal-ops-bell__btn" aria-label="Notifications" aria-expanded="false" data-ops-notifications-toggle>
      <span data-icon="notifications" aria-hidden="true"></span>
      <span class="portal-ops-bell__badge hidden" data-ops-unread-badge>0</span>
    </button>
    <div class="portal-ops-dropdown portal-ops-dropdown--notifications hidden" data-ops-notifications-panel>
      <div class="portal-ops-dropdown__header">
        <p class="portal-ops-dropdown__title">Notifications</p>
        <button type="button" class="button-text" data-ops-mark-all-read>Mark all read</button>
      </div>
      <div class="portal-ops-dropdown__body" data-ops-notifications-list></div>
    </div>
  `;
  const authSlot = actions.querySelector("[data-auth-slot]");
  if (authSlot) actions.insertBefore(bell, authSlot);
  else actions.appendChild(bell);
  applyIcons(bell);
}

/**
 * @param {HTMLElement} dashboard
 */
function ensureDashboardOpsPanel(dashboard) {
  if (!dashboard || dashboard.querySelector("[data-ops-dashboard]")) return;

  const panel = document.createElement("section");
  panel.className = "portal-ops-panel";
  panel.dataset.opsDashboard = "";
  panel.innerHTML = `
    <div class="portal-ops-panel__header">
      <div>
        <h2 class="portal-ops-panel__title">Operations overview</h2>
        <p class="portal-ops-panel__subtitle">Deadlines, activity, and cross-portal signals for your workspace</p>
      </div>
      <button type="button" class="button-soft portal-ops-panel__export" data-ops-export-activity>
        <span data-icon="upload" aria-hidden="true"></span>
        Export activity CSV
      </button>
    </div>
    <div class="portal-ops-stats">
      <article class="portal-ops-stat portal-ops-stat--notifications">
        <span class="portal-ops-stat__icon" data-icon="notifications" aria-hidden="true"></span>
        <div>
          <p class="portal-ops-stat__label">Unread notifications</p>
          <p class="portal-ops-stat__value" data-ops-stat="unread">—</p>
        </div>
      </article>
      <article class="portal-ops-stat portal-ops-stat--deadlines">
        <span class="portal-ops-stat__icon" data-icon="alertTriangle" aria-hidden="true"></span>
        <div>
          <p class="portal-ops-stat__label">Upcoming deadlines</p>
          <p class="portal-ops-stat__value" data-ops-stat="deadlines">—</p>
        </div>
      </article>
      <article class="portal-ops-stat portal-ops-stat--activity">
        <span class="portal-ops-stat__icon" data-icon="history" aria-hidden="true"></span>
        <div>
          <p class="portal-ops-stat__label">Recent activity</p>
          <p class="portal-ops-stat__value" data-ops-stat="activity">—</p>
        </div>
      </article>
    </div>
    <div class="portal-ops-split">
      <section class="portal-ops-card">
        <div class="portal-ops-card__header">
          <div class="portal-ops-card__heading">
            <span class="portal-ops-card__icon" data-icon="queue" aria-hidden="true"></span>
            <h3 class="portal-ops-card__title">Upcoming deadlines</h3>
          </div>
        </div>
        <div class="portal-ops-card__body portal-ops-deadline-list" data-ops-deadlines-list>
          <p class="portal-ops-empty text-body-soft">Sign in to load deadlines.</p>
        </div>
      </section>
      <section class="portal-ops-card">
        <div class="portal-ops-card__header">
          <div class="portal-ops-card__heading">
            <span class="portal-ops-card__icon" data-icon="history" aria-hidden="true"></span>
            <h3 class="portal-ops-card__title">Activity log</h3>
          </div>
          <nav class="portal-ops-tabs" aria-label="Activity filters" data-ops-activity-filters>
            <button type="button" class="portal-ops-tabs__item portal-ops-tabs__item--active" data-ops-activity-filter="all">All</button>
            <button type="button" class="portal-ops-tabs__item" data-ops-activity-filter="submission">Submissions</button>
            <button type="button" class="portal-ops-tabs__item" data-ops-activity-filter="pilot">Pilots</button>
            <button type="button" class="portal-ops-tabs__item" data-ops-activity-filter="commercialization">Commercial</button>
            <button type="button" class="portal-ops-tabs__item" data-ops-activity-filter="government">Government</button>
          </nav>
        </div>
        <div class="portal-ops-card__body portal-ops-activity-list" data-ops-activity-list>
          <p class="portal-ops-empty text-body-soft">Sign in to load activity.</p>
        </div>
      </section>
    </div>
  `;
  dashboard.appendChild(panel);
  applyIcons(panel);
}

/**
 * @param {HTMLElement} root
 * @param {string} portal
 * @param {string} role
 */
async function refreshNotifications(root, portal, role) {
  const badge = root.querySelector("[data-ops-unread-badge]");
  const list = root.querySelector("[data-ops-notifications-list]");
  if (!list) return;

  const notes = await listPortalNotifications(portal);
  const unread = notes.filter((n) => !n.read_at).length;

  if (badge) {
    badge.textContent = String(unread);
    badge.classList.toggle("hidden", unread === 0);
  }

  if (!notes.length) {
    list.innerHTML = `<p class="text-body-soft p-md">No notifications yet.</p>`;
    return;
  }

  list.innerHTML = notes
    .slice(0, 12)
    .map(
      (n) => `
    <button type="button" class="portal-ops-note ${n.read_at ? "" : "portal-ops-note--unread"}" data-ops-note-id="${escapeHtml(n.id)}">
      <p class="portal-ops-note__title">${escapeHtml(n.title)}</p>
      <p class="portal-ops-note__body">${escapeHtml(n.body ?? "")}</p>
      <p class="portal-ops-note__meta">${escapeHtml(n.created_at?.slice(0, 16).replace("T", " ") ?? "")}</p>
    </button>
  `
    )
    .join("");

  list.querySelectorAll("[data-ops-note-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-ops-note-id");
      if (id) await markNotificationRead(portal, id);
      await refreshNotifications(root, portal, role);
      await refreshOpsDashboard(root, portal, role);
    });
  });
}

/**
 * @param {HTMLElement} root
 * @param {string} portal
 * @param {string} role
 */
async function refreshDeadlinesList(root, portal, role) {
  const list = root.querySelector("[data-ops-deadlines-list]");
  if (!list) return;

  const deadlines = await listUpcomingDeadlines(portal, role);
  if (!deadlines.length) {
    list.innerHTML = `<p class="portal-ops-empty">No upcoming deadlines in your queues.</p>`;
    return;
  }

  const state = opsState.get(root) ?? { filter: "all", portal, role, activityPage: 1, deadlinesPage: 1 };
  const totalPages = Math.ceil(deadlines.length / PAGE_SIZE);
  state.deadlinesPage = Math.min(Math.max(1, state.deadlinesPage), totalPages);
  opsState.set(root, state);
  const visibleDeadlines = deadlines.slice((state.deadlinesPage - 1) * PAGE_SIZE, state.deadlinesPage * PAGE_SIZE);

  list.innerHTML = visibleDeadlines
    .map((d) => {
      const tone = deadlineTone(d.days_remaining);
      return `
      <article class="portal-ops-deadline portal-ops-deadline--${tone}">
        <span class="portal-ops-deadline__icon" data-icon="${deadlineIconName(tone)}" aria-hidden="true"></span>
        <div class="portal-ops-deadline__content">
          <p class="portal-ops-deadline__title">${escapeHtml(d.title)}</p>
          <p class="portal-ops-deadline__subtitle">${escapeHtml(d.subtitle)}</p>
        </div>
        <span class="portal-ops-deadline__badge portal-ops-deadline__badge--${tone}">${escapeHtml(formatDeadlineLabel(d.days_remaining, d.due_at))}</span>
      </article>
    `;
    })
    .join("") + paginationHtml("deadlines", state.deadlinesPage, totalPages, deadlines.length);
  applyIcons(list);
}

/**
 * @param {HTMLElement} root
 * @param {string} portal
 * @param {string} role
 */
async function refreshActivityList(root, portal, role) {
  const list = root.querySelector("[data-ops-activity-list]");
  if (!list) return;

  const state = opsState.get(root) ?? { filter: "all", portal, role, activityPage: 1, deadlinesPage: 1 };
  const rows = await listRecentActivity(portal, { limit: 30 });
  const filtered = filterActivityRows(rows, /** @type {import("./operations-logic.js").ActivityFilter} */ (state.filter));

  if (!filtered.length) {
    list.innerHTML = `<p class="portal-ops-empty">No activity entries for this filter.</p>`;
    return;
  }

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  state.activityPage = Math.min(Math.max(1, state.activityPage), totalPages);
  opsState.set(root, state);
  const visibleRows = filtered.slice((state.activityPage - 1) * PAGE_SIZE, state.activityPage * PAGE_SIZE);

  list.innerHTML = visibleRows
    .map(
      (row) => `
    <article class="portal-ops-activity">
      <span class="portal-ops-activity__avatar" aria-hidden="true">${escapeHtml(actorInitials(row.actor_name ?? "System"))}</span>
      <div class="portal-ops-activity__body">
        <div class="portal-ops-activity__head">
          <span class="portal-ops-activity__type">
            <span class="portal-ops-activity__type-icon" data-icon="${activityIconName(row.entity_type)}" aria-hidden="true"></span>
            ${escapeHtml(entityTypeLabel(row.entity_type))}
          </span>
          <time class="portal-ops-activity__time">${escapeHtml(row.created_at?.slice(0, 16).replace("T", " ") ?? "")}</time>
        </div>
        <p class="portal-ops-activity__action">${escapeHtml(formatActivityAction(row.action, row.details))}</p>
        <p class="portal-ops-activity__actor">${escapeHtml(row.actor_name ?? "System")}</p>
      </div>
    </article>
  `
    )
    .join("") + paginationHtml("activity", state.activityPage, totalPages, filtered.length);
  applyIcons(list);
}

/**
 * @param {HTMLElement} root
 * @param {string} portal
 * @param {string} role
 */
export async function refreshOpsDashboard(root, portal, role) {
  if (!(await canUseLiveOperations(portal))) return;

  const stats = await getOperationsDashboardStats(portal, role);
  root.querySelector('[data-ops-stat="unread"]')?.replaceChildren(document.createTextNode(String(stats.unread)));
  root.querySelector('[data-ops-stat="deadlines"]')?.replaceChildren(
    document.createTextNode(String(stats.deadlines))
  );
  root.querySelector('[data-ops-stat="activity"]')?.replaceChildren(
    document.createTextNode(String(stats.activity))
  );

  await Promise.all([
    refreshNotifications(root, portal, role),
    refreshDeadlinesList(root, portal, role),
    refreshActivityList(root, portal, role),
  ]);
}

/**
 * @param {HTMLElement} root
 * @param {string} portal
 * @param {string} role
 */
async function runSearch(root, portal, role, query) {
  const resultsEl = root.querySelector("[data-ops-search-results]");
  if (!resultsEl) return;

  const q = normalizeSearchQuery(query);
  if (!isSearchableQuery(q)) {
    resultsEl.classList.add("hidden");
    resultsEl.innerHTML = "";
    return;
  }

  const results = await globalSearch(portal, q, role);
  if (!results.length) {
    resultsEl.classList.remove("hidden");
    resultsEl.innerHTML = `<p class="text-body-soft p-sm">No results for “${escapeHtml(q)}”.</p>`;
    return;
  }

  resultsEl.classList.remove("hidden");
  resultsEl.innerHTML = mergeSearchResults([results])
    .map(
      (r) => `
    <button type="button" class="portal-ops-search-hit" data-ops-search-hit data-entity-type="${escapeHtml(r.entity_type)}" data-entity-id="${escapeHtml(r.entity_id)}">
      <span class="portal-ops-search-hit__type">${escapeHtml(entityTypeLabel(r.entity_type))}</span>
      <span class="portal-ops-search-hit__title">${escapeHtml(r.title)}</span>
      <span class="portal-ops-search-hit__subtitle">${escapeHtml(r.subtitle ?? "")}</span>
    </button>
  `
    )
    .join("");

  resultsEl.querySelectorAll("[data-ops-search-hit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const entityType = btn.getAttribute("data-entity-type") ?? "";
      const moduleId = searchResultModuleHint(role, entityType);
      if (moduleId) {
        root.querySelector(`.sidebar-nav-item[data-module="${moduleId}"]`)?.click();
      }
      const title = btn.querySelector(".portal-ops-search-hit__title")?.textContent ?? "Record";
      showToast(`Found: ${title}`);
      resultsEl.classList.add("hidden");
    });
  });
}

/**
 * @param {HTMLElement} root
 * @param {string} portal
 */
async function exportActivityCsv(root, portal) {
  const rows = await listRecentActivity(portal, { limit: 100 });
  if (!rows.length) {
    showToast("No activity to export");
    return;
  }

  const csv = buildCsv(
    [
      { label: "When", value: (r) => r.created_at ?? "" },
      { label: "Actor", value: (r) => r.actor_name ?? "" },
      { label: "Entity", value: (r) => r.entity_type },
      { label: "Action", value: (r) => formatActivityAction(r.action, r.details) },
      { label: "Entity ID", value: (r) => r.entity_id },
    ],
    rows
  );

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `elunsad-activity-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Activity report downloaded");
}

/**
 * @param {HTMLElement} root
 * @param {{ demo?: boolean, session?: { role?: string } | null }} guard
 * @param {{ portal: string }} options
 */
export function initPortalOperations(root, guard, options) {
  const portal = options.portal;
  const role = guard.session?.role ?? "";

  opsState.set(root, { filter: "all", portal, role, activityPage: 1, deadlinesPage: 1 });

  const dashboard = root.querySelector('[data-module-panel="dashboard"]');
  ensureDashboardOpsPanel(dashboard);
  ensureNotificationsBell(root);
  const searchInput = ensurePortalSearch(root);

  if (guard.demo) return;

  let searchTimer = 0;
  searchInput?.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      void runSearch(root, portal, role, searchInput.value);
    }, 250);
  });

  searchInput?.addEventListener("focus", () => {
    if (isSearchableQuery(searchInput.value)) void runSearch(root, portal, role, searchInput.value);
  });

  document.addEventListener("click", (e) => {
    if (!root.contains(/** @type {Node} */ (e.target))) return;
    const target = /** @type {HTMLElement} */ (e.target);
    if (!target.closest("[data-ops-search]")) {
      root.querySelector("[data-ops-search-results]")?.classList.add("hidden");
    }
    if (!target.closest("[data-ops-notifications]")) {
      root.querySelector("[data-ops-notifications-panel]")?.classList.add("hidden");
      root.querySelector("[data-ops-notifications-toggle]")?.setAttribute("aria-expanded", "false");
    }
  });

  root.querySelector("[data-ops-notifications-toggle]")?.addEventListener("click", () => {
    const panel = root.querySelector("[data-ops-notifications-panel]");
    const btn = root.querySelector("[data-ops-notifications-toggle]");
    const open = panel?.classList.toggle("hidden") === false;
    btn?.setAttribute("aria-expanded", String(open));
    if (open) void refreshNotifications(root, portal, role);
  });

  root.querySelector("[data-ops-mark-all-read]")?.addEventListener("click", async () => {
    const count = await markAllNotificationsRead(portal);
    showToast(count ? `Marked ${count} notification(s) read` : "No unread notifications");
    await refreshOpsDashboard(root, portal, role);
  });

  root.querySelector("[data-ops-export-activity]")?.addEventListener("click", () => {
    void exportActivityCsv(root, portal);
  });

  root.querySelectorAll("[data-ops-activity-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const filter = chip.getAttribute("data-ops-activity-filter") ?? "all";
      const state = opsState.get(root) ?? { filter: "all", portal, role, activityPage: 1, deadlinesPage: 1 };
      state.filter = filter;
      state.activityPage = 1;
      opsState.set(root, state);
      chip.parentElement?.querySelectorAll("[data-ops-activity-filter]").forEach((c) => {
        c.classList.toggle("portal-ops-tabs__item--active", c === chip);
      });
      void refreshActivityList(root, portal, role);
    });
  });

  root.addEventListener("click", (event) => {
    const pageButton = event.target.closest("[data-ops-page-kind][data-ops-page]");
    if (!pageButton || pageButton.disabled) return;
    const kind = pageButton.dataset.opsPageKind;
    const nextPage = Number(pageButton.dataset.opsPage);
    const state = opsState.get(root);
    if (!state || !Number.isInteger(nextPage) || nextPage < 1) return;
    if (kind === "activity") {
      state.activityPage = nextPage;
      void refreshActivityList(root, portal, role);
    } else if (kind === "deadlines") {
      state.deadlinesPage = nextPage;
      void refreshDeadlinesList(root, portal, role);
    }
  });

  root.addEventListener("keydown", (event) => {
    const input = event.target.closest("[data-ops-page-input]");
    if (!input || event.key !== "Enter") return;
    event.preventDefault();
    const max = Number(input.max);
    const requested = Math.min(Math.max(1, Number(input.value) || 1), max);
    const state = opsState.get(root);
    if (!state) return;
    input.value = String(requested);
    if (input.dataset.opsPageInput === "activity") {
      state.activityPage = requested;
      void refreshActivityList(root, portal, role);
    } else {
      state.deadlinesPage = requested;
      void refreshDeadlinesList(root, portal, role);
    }
  });

  if (guard.session) {
    void refreshOpsDashboard(root, portal, role);
  }
}
