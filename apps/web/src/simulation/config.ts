/** Client-only simulation — default on unless explicitly disabled. */
export function isSimulationMode(): boolean {
  return import.meta.env.VITE_SIMULATION_MODE !== "false";
}

export const SIMULATION_DELAY_MS = 500;

export const DEMO_BANNER_TEXT =
  "Demo mode — all data is local simulation, not live eGov";
