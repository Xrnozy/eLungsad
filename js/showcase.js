/**
 * In-tab multi-account showcase — Chrome-style panes with isolated auth slots.
 */

const PORTALS = [
  { id: "mobile", label: "Mobile", path: "/mobile/index.html" },
  { id: "school", label: "School", path: "/school-portal/index.html" },
  { id: "dost", label: "DOST", path: "/dost-portal/index.html" },
  { id: "government", label: "Government", path: "/government-portal/index.html" },
  { id: "company", label: "Company", path: "/private-company-portal/index.html" },
  { id: "citizen", label: "Citizen", path: "/citizen-report-portal/index.html" },
];

/** @type {{ id: string, portalId: string, label: string, path: string, slot: string }[]} */
const DEFAULT_PANES = [
  { id: "pane-1", portalId: "mobile", label: "Mobile · Student", path: "/mobile/index.html", slot: "1" },
  { id: "pane-2", portalId: "school", label: "School · Research office", path: "/school-portal/index.html", slot: "2" },
  { id: "pane-3", portalId: "dost", label: "DOST · Evaluator", path: "/dost-portal/index.html", slot: "3" },
];

const tabsEl = document.getElementById("showcase-tabs");
const stageEl = document.getElementById("showcase-stage");
const layoutEl = document.getElementById("showcase-layout");
const addBtn = document.getElementById("showcase-add-tab");

/** @type {typeof DEFAULT_PANES} */
let panes = [...DEFAULT_PANES];
let activePaneId = panes[0]?.id ?? "";
let nextSlot = 4;

/** @type {Map<string, HTMLElement>} */
const paneElements = new Map();

function paneSrc(pane) {
  const url = new URL(pane.path, window.location.origin);
  url.searchParams.set("slot", pane.slot);
  return `${url.pathname}${url.search}`;
}

function syncLayoutClass() {
  const layout = layoutEl?.value ?? "split-3";
  stageEl?.classList.forEach((c) => {
    if (c.startsWith("showcase-stage--")) stageEl.classList.remove(c);
  });
  stageEl?.classList.add(`showcase-stage--${layout}`);
}

function syncVisibility() {
  const layout = layoutEl?.value ?? "split-3";
  paneElements.forEach((el, id) => {
    const isActive = id === activePaneId;
    el.classList.toggle("showcase-pane--hidden", layout === "focus" && !isActive);
  });
  tabsEl?.querySelectorAll(".showcase-tab").forEach((tab) => {
    const active = tab.dataset.paneId === activePaneId;
    tab.classList.toggle("showcase-tab--active", active);
    tab.setAttribute("aria-selected", String(active));
  });
}

function ensurePaneElement(pane) {
  let el = paneElements.get(pane.id);
  if (el) return el;

  el = document.createElement("section");
  el.className = "showcase-pane";
  el.dataset.paneId = pane.id;
  el.innerHTML = `
    <header class="showcase-pane__head">
      <span class="showcase-pane__title">${pane.label}</span>
      <span class="showcase-pane__meta">Session slot ${pane.slot}</span>
    </header>
    <iframe
      class="showcase-pane__frame"
      title="${pane.label}"
      src="${paneSrc(pane)}"
      loading="lazy"
    ></iframe>
  `;
  paneElements.set(pane.id, el);
  stageEl?.appendChild(el);
  return el;
}

function renderTabs() {
  if (!tabsEl) return;
  tabsEl.innerHTML = "";
  panes.forEach((pane) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "showcase-tab";
    tab.setAttribute("role", "tab");
    tab.dataset.paneId = pane.id;
    tab.innerHTML = `
      <span class="showcase-tab__label">${pane.label}</span>
      ${panes.length > 1 ? `<span class="showcase-tab__close" data-close-pane="${pane.id}" aria-label="Close pane">×</span>` : ""}
    `;
    tab.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-pane]")) return;
      activePaneId = pane.id;
      syncVisibility();
    });
    tabsEl.appendChild(tab);
  });
}

function render() {
  panes.forEach((pane) => ensurePaneElement(pane));

  paneElements.forEach((el, id) => {
    if (!panes.some((p) => p.id === id)) {
      el.remove();
      paneElements.delete(id);
    }
  });

  renderTabs();
  syncLayoutClass();
  syncVisibility();
}

function addPane() {
  const portal = PORTALS[panes.length % PORTALS.length];
  const slot = String(nextSlot++);
  panes.push({
    id: `pane-${slot}`,
    portalId: portal.id,
    label: portal.label,
    path: portal.path,
    slot,
  });
  activePaneId = panes[panes.length - 1].id;
  render();
}

function closePane(paneId) {
  if (panes.length <= 1) return;
  panes = panes.filter((p) => p.id !== paneId);
  if (activePaneId === paneId) activePaneId = panes[0].id;
  render();
}

layoutEl?.addEventListener("change", () => {
  syncLayoutClass();
  syncVisibility();
});
addBtn?.addEventListener("click", addPane);

tabsEl?.addEventListener("click", (e) => {
  const close = e.target.closest("[data-close-pane]");
  if (close) {
    e.stopPropagation();
    closePane(close.dataset.closePane);
  }
});

render();
