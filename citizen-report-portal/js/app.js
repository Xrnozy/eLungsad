import { revealPortal } from "../../shared/js/auth-guard.js";
import { initDesktopPortal, initPortalAuth } from "../../shared/js/portal-shell.js";
import { runPortalEntry } from "../../shared/js/portal-entry.js";
import { initReportForm } from "./report-form.js";
import { initStatusTracker } from "./status-tracker.js";

const PORTAL = "/citizen-report-portal/";

async function initPortal(guard) {
  revealPortal();
  const root = document.getElementById("portal-root");
  initDesktopPortal(root);
  if (!guard.demo) await initPortalAuth(root, { session: guard.session });

  initReportForm(root, guard);
  initStatusTracker(root, guard);
}

await runPortalEntry({ portal: PORTAL, placement: "top", initPortal });
