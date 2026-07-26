/**
 * Simulated "today" for deadline testing — school portal only.
 * ponytail: localStorage sim date; no server clock sync; reset clears key.
 */
import { resolveAuthSlot } from "./permissions.js";

const SIM_DATE_KEY = "elunsad-sim-date";

function storageKey() {
  const slot = resolveAuthSlot();
  return slot ? `${SIM_DATE_KEY}-slot-${slot}` : SIM_DATE_KEY;
}

/**
 * @returns {Date}
 */
export function getNow() {
  const sim = getSimDate();
  return sim ?? new Date();
}

/**
 * @returns {Date | null}
 */
export function getSimDate() {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(storageKey());
  if (!raw) return null;
  const parsed = new Date(`${raw}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * @param {string} isoDate YYYY-MM-DD
 */
export function setSimDate(isoDate) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(storageKey(), isoDate);
}

export function clearSimDate() {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(storageKey());
}

export function isSimulating() {
  return getSimDate() !== null;
}

/**
 * @param {Date} [date]
 * @returns {string}
 */
export function formatSimBannerDate(date = getSimDate()) {
  if (!date) return "";
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * @param {Date | string} date
 * @returns {string} YYYY-MM-DD
 */
export function toDateOnlyIso(date) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().slice(0, 10);
}
