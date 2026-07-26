import { applyIcons } from "../../shared/js/icons.js";
import { initMobileNav, switchMobileView, openSheet } from "../../shared/js/ui.js";
import { revealPortal } from "../../shared/js/auth-guard.js";
import { initMobileAuth } from "../../shared/js/portal-shell.js";
import { runPortalEntry } from "../../shared/js/portal-entry.js";
import { initStudentApp } from "./student-app.js";

const PORTAL = "/mobile/";

async function initPortal(guard) {
  revealPortal();

  const root = document.getElementById("portal-root");
  const frame = document.querySelector(".mobile-frame");

  applyIcons(root);
  initMobileNav(frame || root);

  document.querySelectorAll("[data-view-jump]").forEach((el) => {
    el.addEventListener("click", () => switchMobileView(el.dataset.viewJump, frame || root));
  });

  document.querySelectorAll("[data-sheet]").forEach((el) => {
    el.addEventListener("click", () => {
      openSheet({
        title: "More services",
        content: "<p class='text-body-soft'>Escalation, disputes, and match actions arrive in later phases.</p>",
      });
    });
  });

  await initStudentApp(root, guard);

  if (!guard.demo) {
    await initMobileAuth(root, { session: guard.session });
  }
}

await runPortalEntry({ portal: PORTAL, placement: "side", initPortal });
