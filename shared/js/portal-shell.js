import { signOut, getSession, onAuthStateChange } from "./auth.js";
import { canAccess, normalizePortalPath } from "./permissions.js";
import { isConfigured } from "./supabase-client.js";
import { notifyTabSession } from "./session-tabs.js";
import { icons, applyIcons } from "./icons.js";
import { initSidebarNav, toggleMobileSidebar, showToast } from "./ui.js";

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function initialsFromUser(user) {
  const source = user.displayName || user.email || "?";
  const parts = source.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function loginQuery(loginPath, returnTo) {
  const portal = encodeURIComponent(normalizePortalPath(window.location.pathname));
  return `${loginPath}?redirect=${returnTo}&portal=${portal}`;
}

/**
 * Render desktop portal header auth controls.
 * @param {HTMLElement} root
 * @param {import("./auth.js").Session | null} session
 * @param {{ loginPath?: string, portalPath?: string }} [options]
 */
function renderDesktopAuthHeader(root, session, options = {}) {
  const slot = root.querySelector("[data-auth-slot]");
  if (!slot) return;

  const loginPath = options.loginPath || "../login.html";
  const returnTo = encodeURIComponent(window.location.pathname + window.location.search);
  const portalPath = options.portalPath ?? normalizePortalPath(window.location.pathname);

  if (session) {
    const name = session.user.displayName || session.user.email.split("@")[0];
    slot.innerHTML = `
      <div class="portal-user-block">
        <div class="portal-user-chip">
          <span class="portal-user-chip__avatar">${escapeHtml(initialsFromUser(session.user))}</span>
          <span class="portal-user-chip__name">${escapeHtml(name)}</span>
        </div>
        <span class="portal-user-block__divider" aria-hidden="true"></span>
        <button type="button" class="portal-user-block__sign-out" data-auth-sign-out>Sign out</button>
      </div>
    `;
    slot.querySelector("[data-auth-sign-out]")?.addEventListener("click", async () => {
      try {
        await signOut(portalPath);
      } catch (err) {
        console.warn("[auth] signOut:", err);
      }
      window.location.href = loginPath;
    });
    return;
  }

  slot.innerHTML = `<a href="${loginQuery(loginPath, returnTo)}" class="button-secondary">Sign in</a>`;
}

/**
 * Hide sidebar modules the role cannot access.
 * @param {HTMLElement} root
 * @param {string | null} role
 */
export function applyModulePermissions(root, role) {
  if (!role) return;
  root.querySelectorAll(".sidebar-nav-item[data-module]").forEach((item) => {
    const allowed = canAccess(item.dataset.module, role);
    item.classList.toggle("hidden", !allowed);
    item.setAttribute("aria-hidden", String(!allowed));
  });
}

/**
 * Wire header sign-in / user chip for desktop portals.
 * @param {HTMLElement} root
 * @param {{ loginPath?: string, session?: import("./auth.js").Session | null }} [options]
 */
export async function initPortalAuth(root, options = {}) {
  const portalPath = options.portalPath ?? normalizePortalPath(window.location.pathname);
  const configured = await isConfigured();
  const session = options.session ?? (configured ? await getSession(portalPath) : null);

  if (configured) {
    const authOptions = { ...options, portalPath };
    renderDesktopAuthHeader(root, session, authOptions);
    applyModulePermissions(root, session?.role ?? null);
    notifyTabSession(session);
    onAuthStateChange((next) => {
      renderDesktopAuthHeader(root, next, authOptions);
      applyModulePermissions(root, next?.role ?? null);
      notifyTabSession(next);
    }, portalPath);
  } else {
    const slot = root.querySelector("[data-auth-slot]");
    if (slot) {
      slot.innerHTML = `<a href="${options.loginPath || "../login.html"}" class="button-text">Sign in</a>`;
    }
  }
}

/**
 * Mobile student auth UI (profile + greeting).
 * @param {HTMLElement} root
 * @param {{ loginPath?: string, session?: import("./auth.js").Session | null }} [options]
 */
export async function initMobileAuth(root, options = {}) {
  const portalPath = options.portalPath ?? normalizePortalPath(window.location.pathname);
  const configured = await isConfigured();
  const session = options.session ?? (configured ? await getSession(portalPath) : null);
  const loginPath = options.loginPath || "../login.html";
  const returnTo = encodeURIComponent(window.location.pathname + window.location.search);
  const greeting = root.querySelector("[data-auth-greeting]");
  const homeName = root.querySelector("[data-auth-home-name]");
  const homeAvatar = root.querySelector("[data-auth-home-avatar]");
  const profileName = root.querySelector("[data-auth-profile-name]");
  const profileEmail = root.querySelector("[data-auth-profile-email]");
  const profileAvatar = root.querySelector("[data-auth-profile-avatar]");
  const accountSlot = root.querySelector("[data-auth-account-slot]");

  function render(sess) {
    if (sess) {
      const name = sess.user.displayName || sess.user.email.split("@")[0];
      const initial = name.trim().charAt(0).toUpperCase() || "?";
      if (greeting) greeting.textContent = "Mabuhay,";
      if (homeName) homeName.textContent = name;
      if (homeAvatar) homeAvatar.textContent = initial;
      if (profileName) profileName.textContent = name;
      if (profileEmail) profileEmail.textContent = sess.user.email;
      if (profileAvatar) profileAvatar.textContent = initialsFromUser(sess.user);
      if (accountSlot) {
        accountSlot.innerHTML = `<button type="button" class="button-secondary" data-auth-sign-out style="width:100%">Sign out</button>`;
        accountSlot.querySelector("[data-auth-sign-out]")?.addEventListener("click", async () => {
          try {
            await signOut(portalPath);
          } catch (err) {
            console.warn("[auth] signOut:", err);
          }
          window.location.href = loginPath;
        });
      }
      return;
    }

    if (configured && accountSlot) {
      accountSlot.innerHTML = `<a href="${loginQuery(loginPath, returnTo)}" class="button-primary" style="width:100%;display:flex">Sign in</a>`;
    }
  }

  render(session);
  if (configured) {
    notifyTabSession(session);
    onAuthStateChange((next) => {
      render(next);
      notifyTabSession(next);
    }, portalPath);
  }
}

function renderSidebarIcons(root) {
  root.querySelectorAll(".sidebar-nav-item[data-icon]").forEach((el) => {
    const name = el.dataset.icon;
    if (!icons[name]) return;

    let wrap = el.querySelector(".sidebar-nav-item__icon");
    if (!wrap) {
      wrap = document.createElement("span");
      wrap.className = "sidebar-nav-item__icon";
      wrap.setAttribute("aria-hidden", "true");
      el.prepend(wrap);
    }
    wrap.innerHTML = icons[name];
  });
}
/**
 * Initialize a desktop portal shell.
 * @param {HTMLElement} root
 * @param {{ modules: Array<{ id: string, label: string, title: string, subtitle: string, icon: string }> }} config
 */
export function initDesktopPortal(root, config) {
  void config;
  if (config?.session?.role) {
    applyModulePermissions(root, config.session.role);
  }
  renderSidebarIcons(root);
  applyIcons(root);

  initSidebarNav(root);

  root.querySelector("[data-mobile-nav-toggle]")?.addEventListener("click", () => {
    toggleMobileSidebar(root);
  });

  root.querySelectorAll("[data-placeholder-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showToast(`${btn.textContent.trim()} — coming in a later phase`);
    });
  });

  root.querySelectorAll(".filter-bar").forEach((bar) => {
    bar.querySelectorAll(".category-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        bar.querySelectorAll(".category-chip").forEach((c) => {
          c.classList.toggle("category-chip--selected", c === chip);
        });
      });
    });
  });
}
