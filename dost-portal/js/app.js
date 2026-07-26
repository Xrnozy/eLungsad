import { revealPortal } from "../../shared/js/auth-guard.js";
import { applyModulePermissions, initDesktopPortal, initPortalAuth } from "../../shared/js/portal-shell.js";
import { runPortalEntry } from "../../shared/js/portal-entry.js";
import { Role } from "../../shared/js/permissions.js";
import { getDostDashboardStats } from "../../shared/js/dost-evaluation-service.js";
import { initEvaluationQueue, openEvaluationModule, refreshEvaluationQueue } from "./evaluation-queue.js";
import { initMatchingPanel, refreshMatchingPanel, refreshShortlistPanel } from "./matching-panel.js";
import { initScreeningQueue, openScreeningModule, refreshScreeningQueue } from "./screening-queue.js";
import { initCommercializationPanel, refreshCommercializationPanel } from "./commercialization-panel.js";
import { initPortalOperations, refreshOpsDashboard } from "../../shared/js/portal-operations.js";

const PORTAL = "/dost-portal/";

/**
 * @param {HTMLElement} root
 * @param {{ role?: string }} session
 */
function applyDostRoleUI(root, session) {
  const role = session?.role;
  if (!role) return;

  applyModulePermissions(root, role);

  const isAdmin = role === Role.DOST_ADMIN;
  root.querySelectorAll("[data-dost-admin-only]").forEach((el) => {
    el.classList.toggle("hidden", !isAdmin);
  });

  const roleEl = root.querySelector("[data-role-label]");
  if (roleEl) {
    roleEl.textContent = isAdmin
      ? "DOST Administrator · Pipeline oversight"
      : "Technical Evaluator · Screening and scorecard";
  }
}

/**
 * @param {HTMLElement} root
 */
async function refreshDashboard(root) {
  const stats = await getDostDashboardStats();
  const map = {
    screening: stats.screening,
    evaluation: stats.evaluation,
    eligible: stats.eligible,
    matched: stats.matched,
  };

  root.querySelectorAll("[data-dost-stat]").forEach((el) => {
    const key = el.dataset.dostStat;
    if (key && map[key] != null) el.textContent = String(map[key]);
  });
}

/**
 * @param {HTMLElement} root
 */
async function refreshAllDostQueues(root) {
  await Promise.all([
    refreshDashboard(root),
    refreshScreeningQueue(root),
    refreshEvaluationQueue(root),
    refreshMatchingPanel(root),
    refreshShortlistPanel(root),
    refreshCommercializationPanel(root),
  ]);
}

async function initPortal(guard) {
  revealPortal();
  const root = document.getElementById("portal-root");

  if (!guard.demo && guard.session) {
    applyDostRoleUI(root, guard.session);
  }

  initDesktopPortal(root, { session: guard.session });
  if (!guard.demo) {
    await initPortalAuth(root, { session: guard.session });
    if (guard.session) applyDostRoleUI(root, guard.session);
  }

  initScreeningQueue(root, guard);
  initEvaluationQueue(root, guard);
  initMatchingPanel(root, guard);
  initCommercializationPanel(root, guard);
  initPortalOperations(root, guard, { portal: PORTAL });

  if (!guard.demo) {
    await refreshAllDostQueues(root);
    root.addEventListener("dost-queues-changed", () => {
      refreshAllDostQueues(root);
      void refreshOpsDashboard(root, PORTAL, guard.session?.role ?? "");
    });
  }

  root.querySelector('[data-action="open-screening"]')?.addEventListener("click", () => {
    openScreeningModule(root);
  });
  root.querySelector('[data-action="open-evaluation"]')?.addEventListener("click", () => {
    openEvaluationModule(root);
  });
}

await runPortalEntry({ portal: PORTAL, placement: "top", initPortal });
