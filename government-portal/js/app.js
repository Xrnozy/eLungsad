import { revealPortal } from "../../shared/js/auth-guard.js";
import { applyModulePermissions, initDesktopPortal, initPortalAuth } from "../../shared/js/portal-shell.js";
import { runPortalEntry } from "../../shared/js/portal-entry.js";
import { getGovernmentDashboardStats } from "../../shared/js/government-needs-service.js";
import { initCitizenValidation } from "./citizen-validation.js";
import { initMatchedResearch, refreshMatchedResearch } from "./matched-research.js";
import { initNeedsIntake } from "./needs-intake.js";
import { initPilotDashboard, refreshPilotDashboard } from "./pilot-dashboard.js";
import { initAdoptionWorkflow, refreshAdoptionWorkflow } from "./adoption-workflow.js";
import { initPortalOperations, refreshOpsDashboard } from "../../shared/js/portal-operations.js";

const PORTAL = "/government-portal/";

/**
 * @param {HTMLElement} root
 */
async function refreshDashboard(root) {
  const stats = await getGovernmentDashboardStats();
  const map = {
    "open-needs": stats.openNeeds,
    matches: stats.matchedNeeds,
    pilots: stats.activePilots,
    reports: stats.pendingReports,
  };

  root.querySelectorAll("[data-gov-stat]").forEach((el) => {
    const key = el.dataset.govStat;
    if (key && map[key] != null) el.textContent = String(map[key]);
  });
}

async function refreshAllGovernmentModules(root) {
  await Promise.all([
    refreshDashboard(root),
    refreshMatchedResearch(root),
    refreshPilotDashboard(root),
    refreshAdoptionWorkflow(root),
  ]);
}

async function initPortal(guard) {
  revealPortal();
  const root = document.getElementById("portal-root");

  if (!guard.demo && guard.session) {
    applyModulePermissions(root, guard.session.role);
  }

  initDesktopPortal(root, { session: guard.session });
  if (!guard.demo) {
    await initPortalAuth(root, { session: guard.session });
    if (guard.session) applyModulePermissions(root, guard.session.role);
  }

  initNeedsIntake(root, guard);
  initCitizenValidation(root, guard);
  initMatchedResearch(root, guard);
  initPilotDashboard(root, guard);
  initAdoptionWorkflow(root, guard);
  initPortalOperations(root, guard, { portal: PORTAL });

  if (!guard.demo) {
    await refreshAllGovernmentModules(root);
    root.addEventListener("government-needs-changed", () => {
      refreshAllGovernmentModules(root);
      void refreshOpsDashboard(root, PORTAL, guard.session?.role ?? "");
    });
  }

  root.querySelector('[data-action="open-needs"]')?.addEventListener("click", () => {
    root.querySelector('.sidebar-nav-item[data-module="needs"]')?.click();
  });
  root.querySelector('[data-action="open-citizen-reports"]')?.addEventListener("click", () => {
    root.querySelector('.sidebar-nav-item[data-module="citizen-reports"]')?.click();
  });

  root.addEventListener("click", (e) => {
    const jump = /** @type {HTMLElement} */ (e.target).closest("[data-module-jump]");
    if (!jump) return;
    const moduleId = jump.getAttribute("data-module-jump");
    root.querySelector(`.sidebar-nav-item[data-module="${moduleId}"]`)?.click();
  });
}

await runPortalEntry({ portal: PORTAL, placement: "top", initPortal });
