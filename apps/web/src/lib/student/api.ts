import { apiFetch, apiGet, apiPost, API_URL, isNetworkFetchError } from "../api";
import { isSimulationMode } from "../../simulation/config";
import * as sim from "../../simulation/api";

export async function apiDelete<T>(path: string, sessionId?: string): Promise<T> {
  if (isSimulationMode()) {
    return sim.simulationDelete<T>(path, sessionId);
  }
  const response = await apiFetch(`${API_URL}${path}`, {
    method: "DELETE",
    headers: sessionId ? { "X-Session-Id": sessionId } : undefined,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `Request failed (${response.status})`);
  }
  return body as T;
}

export { apiGet, apiPost, API_URL, isNetworkFetchError };
