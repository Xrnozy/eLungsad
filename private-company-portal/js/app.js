import { revealPortal } from "../../shared/js/auth-guard.js";
import { initDesktopPortal, initPortalAuth } from "../../shared/js/portal-shell.js";
import { runPortalEntry } from "../../shared/js/portal-entry.js";
import { initCommercializationWorkflow, refreshAllCompanyModules } from "./commercialization-workflow.js";
import { initPortalOperations, refreshOpsDashboard } from "../../shared/js/portal-operations.js";

const PORTAL = "/private-company-portal/";

async function initPortal(guard) {
  revealPortal();
  const root = document.getElementById("portal-root");
  initDesktopPortal(root);
  if (!guard.demo) await initPortalAuth(root, { session: guard.session });

  initCommercializationWorkflow(root, guard);
  initPortalOperations(root, guard, { portal: PORTAL });
  if (!guard.demo) {
    await refreshAllCompanyModules(root);
    root.addEventListener("click", (e) => {
      const nav = e.target.closest(".sidebar-nav-item[data-module]");
      if (nav) {
        setTimeout(() => {
          refreshAllCompanyModules(root);
          void refreshOpsDashboard(root, PORTAL, guard.session?.role ?? "");
        }, 0);
      }

      const jump = e.target.closest("[data-module-jump]");
      if (jump) {
        const moduleId = jump.getAttribute("data-module-jump");
        root.querySelector(`.sidebar-nav-item[data-module="${moduleId}"]`)?.click();
      }
    });
  }
}

await runPortalEntry({ portal: PORTAL, placement: "top", initPortal });
