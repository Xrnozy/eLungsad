/**
 * UI helpers for eLunsad portals.
 */

/**
 * Show a toast message.
 * @param {string} message
 * @param {number} [duration=3000]
 */
export function showToast(message, duration = 3000) {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    container.setAttribute("role", "status");
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
    if (!container.children.length) container.remove();
  }, duration);
}

/**
 * Open a confirmation modal.
 * @param {{ title: string, message: string, confirmLabel?: string, cancelLabel?: string, onConfirm?: () => void }} options
 */
export function openModal(options) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay modal-overlay--open";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "modal-title");

  overlay.innerHTML = `
    <div class="confirmation-modal">
      <h2 id="modal-title" class="confirmation-modal__title">${escapeHtml(options.title)}</h2>
      <p>${escapeHtml(options.message)}</p>
      <div class="confirmation-modal__actions">
        <button type="button" class="button-secondary" data-action="cancel">${escapeHtml(options.cancelLabel || "Cancel")}</button>
        <button type="button" class="button-primary" data-action="confirm">${escapeHtml(options.confirmLabel || "Confirm")}</button>
      </div>
    </div>
  `;

  const close = () => overlay.remove();

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  overlay.querySelector("[data-action=cancel]")?.addEventListener("click", close);
  overlay.querySelector("[data-action=confirm]")?.addEventListener("click", () => {
    options.onConfirm?.();
    close();
  });

  document.body.appendChild(overlay);
  overlay.querySelector("[data-action=confirm]")?.focus();
}

/**
 * Portal host for overlays — mobile frame when simulating a phone, else body.
 * @returns {HTMLElement}
 */
function getOverlayHost() {
  return document.querySelector(".mobile-frame") || document.body;
}

/**
 * Open a bottom sheet.
 * @param {{ title: string, content: string }} options
 * @returns {HTMLElement}
 */
export function openSheet(options) {
  const host = getOverlayHost();
  const stackDepth = host.querySelectorAll(":scope > .bottom-sheet").length;
  const overlayZIndex = 200 + stackDepth * 2;

  const overlay = document.createElement("div");
  overlay.className = "bottom-sheet-overlay bottom-sheet-overlay--open";
  overlay.style.zIndex = String(overlayZIndex);

  const sheet = document.createElement("div");
  sheet.className = "bottom-sheet bottom-sheet--open";
  sheet.style.zIndex = String(overlayZIndex + 1);
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.innerHTML = `
    <div class="bottom-sheet__handle" aria-hidden="true"></div>
    <div class="bottom-sheet__header">
      <h2 class="bottom-sheet__title section-title">${escapeHtml(options.title)}</h2>
      <button type="button" class="bottom-sheet__close" aria-label="Close ${escapeHtml(options.title)}">&times;</button>
    </div>
    <div class="bottom-sheet__body">${options.content}</div>
  `;

  const close = () => {
    overlay.classList.remove("bottom-sheet-overlay--open");
    sheet.classList.remove("bottom-sheet--open");
    setTimeout(() => {
      overlay.remove();
      sheet.remove();
    }, 200);
  };

  overlay.addEventListener("click", close);
  sheet.addEventListener("click", (e) => e.stopPropagation());
  sheet.querySelector(".bottom-sheet__close")?.addEventListener("click", close);

  host.appendChild(overlay);
  host.appendChild(sheet);
  return sheet;
}

/**
 * Switch active tab in a segmented tab bar.
 * @param {HTMLElement} container - Element with .segmented-tab-bar
 * @param {string} tabId - data-tab value to activate
 */
export function switchTab(container, tabId) {
  container.querySelectorAll(".segmented-tab").forEach((tab) => {
    const isActive = tab.dataset.tab === tabId;
    tab.classList.toggle("segmented-tab--active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  const panelContainer = container.closest("[data-tab-panels]") || document;
  panelContainer.querySelectorAll("[data-tab-panel]").forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.tabPanel !== tabId);
  });
}

/**
 * Initialize segmented tab bars within a root element.
 * @param {HTMLElement} [root=document]
 */
export function initTabs(root = document) {
  root.querySelectorAll(".segmented-tab-bar").forEach((bar) => {
    bar.querySelectorAll(".segmented-tab").forEach((tab) => {
      tab.addEventListener("click", () => switchTab(bar, tab.dataset.tab));
    });
  });
}

/**
 * Switch mobile views by data-view attribute.
 * @param {string} viewId
 * @param {HTMLElement} [root=document]
 */
export function switchMobileView(viewId, root = document) {
  root.querySelectorAll(".mobile-view").forEach((view) => {
    view.classList.toggle("mobile-view--active", view.dataset.view === viewId);
  });

  root.querySelectorAll(".bottom-nav-item[data-view]").forEach((item) => {
    const isActive = item.dataset.view === viewId;
    item.classList.toggle("bottom-nav-item--active", isActive);
    item.setAttribute("aria-current", isActive ? "page" : "false");
  });
}

/**
 * Initialize bottom navigation view switching.
 * @param {HTMLElement} [root=document]
 */
export function initMobileNav(root = document) {
  root.querySelectorAll(".bottom-nav-item[data-view]").forEach((item) => {
    item.addEventListener("click", () => switchMobileView(item.dataset.view, root));
  });
}

/**
 * Initialize desktop sidebar module switching.
 * @param {HTMLElement} root - Portal root element
 * @param {{ onSwitch?: (moduleId: string) => void }} [options]
 */
export function initSidebarNav(root, options = {}) {
  const items = root.querySelectorAll(".sidebar-nav-item[data-module]");
  const titleEl = root.querySelector(".portal-header [data-module-title]");
  const subtitleEl = root.querySelector(".portal-header [data-module-subtitle]");

  items.forEach((item) => {
    item.addEventListener("click", () => {
      const moduleId = item.dataset.module;
      items.forEach((i) => i.classList.toggle("sidebar-nav-item--active", i === item));
      root.querySelectorAll("[data-module-panel]").forEach((panel) => {
        panel.classList.toggle("hidden", panel.dataset.modulePanel !== moduleId);
      });
      if (titleEl) titleEl.textContent = item.dataset.moduleTitle || item.textContent.trim();
      if (subtitleEl) subtitleEl.textContent = item.dataset.moduleSubtitle || "";
      options.onSwitch?.(moduleId);
      root.querySelector(".portal-sidebar")?.classList.remove("portal-sidebar--open");
    });
  });
}

/**
 * Toggle mobile sidebar drawer.
 * @param {HTMLElement} root
 */
export function toggleMobileSidebar(root) {
  root.querySelector(".portal-sidebar")?.classList.toggle("portal-sidebar--open");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
