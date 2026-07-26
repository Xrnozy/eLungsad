import { revealPortal } from "../../shared/js/auth-guard.js";
import { applyModulePermissions, initDesktopPortal, initPortalAuth } from "../../shared/js/portal-shell.js";
import { runPortalEntry } from "../../shared/js/portal-entry.js";
import { canAccess, Role } from "../../shared/js/permissions.js";
import { initEscalationQueue, refreshEscalationQueue } from "./escalation-queue.js";
import { bootstrapDeadlineEngine } from "./sim-date-picker.js";
import { initEndorsementQueue, openEndorsementModule } from "./endorsement-queue.js";
import { initVerificationQueue, openVerificationModule, refreshVerificationQueue } from "./verification-queue.js";
import {
  canUseLiveSchoolVerification,
  listSchoolEscalationQueue,
  listSchoolVerificationQueue,
} from "../../shared/js/school-verification-service.js";
import { initPortalOperations, refreshOpsDashboard } from "../../shared/js/portal-operations.js";

function initComplianceProjectSwitcher(root) {
  const compliancePanel = root.querySelector('[data-module-panel="compliance"]');
  if (!compliancePanel) return;

  const triggers = compliancePanel.querySelectorAll("[data-compliance-select]");
  const projects = compliancePanel.querySelectorAll("[data-compliance-project]");

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const projectId = trigger.dataset.complianceSelect;
      triggers.forEach((t) => {
        const isActive = t === trigger;
        t.classList.toggle("queue-row--selected", isActive);
        t.setAttribute("aria-pressed", String(isActive));
      });
      projects.forEach((panel) => {
        panel.classList.toggle("hidden", panel.dataset.complianceProject !== projectId);
      });
    });
  });
}

/**
 * Hide school-head UI and tailor copy for adviser vs research office.
 * @param {HTMLElement} root
 * @param {import("../../shared/js/auth.js").Session | null} session
 */
function applySchoolPortalRoleUI(root, session) {
  const role = session?.role;
  if (!role) return;

  applyModulePermissions(root, role);

  const isOffice = role === Role.RESEARCH_OFFICE;
  const isAdviser = role === Role.ADVISER;

  root.querySelectorAll("[data-research-office-only]").forEach((el) => {
    el.classList.toggle("hidden", !isOffice);
  });
  root.querySelectorAll("[data-adviser-only]").forEach((el) => {
    el.classList.toggle("hidden", !isAdviser);
  });

  root.querySelectorAll("[data-module-panel]").forEach((panel) => {
    if (!canAccess(panel.dataset.modulePanel, role)) {
      panel.classList.add("hidden");
    }
  });

  const activeItem = root.querySelector(".sidebar-nav-item--active[data-module]");
  if (activeItem?.classList.contains("hidden")) {
    root.querySelector(".sidebar-nav-item[data-module]:not(.hidden)")?.click();
  }

  const roleEl = root.querySelector("[data-role-label]");
  if (roleEl) {
    roleEl.textContent = isAdviser
      ? "Adviser · Student research verification"
      : "Research Office · Institutional verification";
  }

  const greeting = root.querySelector("[data-role-greeting]");
  if (greeting && session.user) {
    const name = session.user.displayName || session.user.email.split("@")[0];
    greeting.textContent = `Good morning, ${name}`;
  }

  const meta = root.querySelector("[data-role-welcome-meta]");
  if (meta) {
    meta.textContent = isAdviser
      ? "Review submissions assigned to you. Affirm verified work or return items that need student corrections."
      : "You have institutional verification duties for the College of Engineering. Review adviser responses before research office endorsement.";
  }
}

async function refreshDashboardStats(root, role) {
  const dashboard = root.querySelector('[data-module-panel="dashboard"]');
  if (!dashboard || !(await canUseLiveSchoolVerification())) return;

  const verifications = await listSchoolVerificationQueue();
  dashboard.querySelector('[data-stat="pending-verifications"]')?.replaceChildren(
    document.createTextNode(String(verifications.length))
  );

  const adviserBanner = dashboard.querySelector('[data-dashboard-banner="adviser"]');
  const adviserText = adviserBanner?.querySelector("[data-dashboard-banner-text]");
  if (role === Role.ADVISER && adviserBanner && adviserText) {
    if (verifications.length) {
      adviserText.innerHTML = `<strong>${verifications.length} submission${
        verifications.length === 1 ? "" : "s"
      }</strong> assigned to you need review before the deadline.`;
      adviserBanner.classList.remove("hidden");
    } else {
      adviserBanner.classList.add("hidden");
    }
  }

  if (role !== Role.RESEARCH_OFFICE) return;

  const escalations = await listSchoolEscalationQueue();
  dashboard.querySelector('[data-stat="escalations"]')?.replaceChildren(
    document.createTextNode(String(escalations.length))
  );

  const officeBanner = dashboard.querySelector('[data-dashboard-banner="office"]');
  const officeText = officeBanner?.querySelector("[data-dashboard-banner-text]");
  if (officeBanner && officeText) {
    const parts = [];
    if (verifications.length) {
      parts.push(
        `<strong>${verifications.length} submission${verifications.length === 1 ? "" : "s"}</strong> in the verification queue`
      );
    }
    if (escalations.length) {
      parts.push(
        `<strong>${escalations.length} escalation${escalations.length === 1 ? "" : "s"}</strong> await research office decision`
      );
    }
    if (parts.length) {
      officeText.innerHTML = parts.join(". ") + ".";
      officeBanner.classList.remove("hidden");
    } else {
      officeBanner.classList.add("hidden");
    }
  }
}

async function refreshSchoolQueues(root, role) {
  await refreshVerificationQueue(root);
  await refreshDashboardStats(root, role);
  if (role === Role.RESEARCH_OFFICE) {
    await refreshEscalationQueue(root);
  }
}

const PORTAL = "/school-portal/";

async function initPortal(guard) {
  revealPortal();
  const root = document.getElementById("portal-root");
  const role = guard.session?.role ?? null;

  if (!guard.demo && guard.session) {
    applySchoolPortalRoleUI(root, guard.session);
  }

  initDesktopPortal(root, { session: guard.session });
  if (!guard.demo) {
    await initPortalAuth(root, { session: guard.session });
    if (guard.session) applySchoolPortalRoleUI(root, guard.session);
  }

  initComplianceProjectSwitcher(root);
  initVerificationQueue(root, guard);
  initPortalOperations(root, guard, { portal: PORTAL });

  if (!guard.demo && role === Role.RESEARCH_OFFICE) {
    initEscalationQueue(root, guard);
    initEndorsementQueue(root, guard);
  }

  if (!guard.demo) {
    await bootstrapDeadlineEngine(root, {
      onProcessed: () => {
        refreshSchoolQueues(root, role);
        void refreshOpsDashboard(root, PORTAL, role ?? "");
      },
    });
    if (guard.session) {
      await refreshDashboardStats(root, role);
    }
  }

  root.querySelector('[data-action="open-verification"]')?.addEventListener("click", () => {
    openVerificationModule(root);
  });

  root.querySelector('[data-action="open-endorsement"]')?.addEventListener("click", () => {
    openEndorsementModule(root);
  });
}

await runPortalEntry({ portal: PORTAL, placement: "top", initPortal });
