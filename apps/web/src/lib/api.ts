import { isSimulationMode } from "../simulation/config";
import * as sim from "../simulation/api";

const API_URL = import.meta.env.VITE_API_URL?.trim() || "http://localhost:3001";
const REVIEWER_SECRET = import.meta.env.VITE_REVIEWER_SECRET ?? "demo-reviewer";

export type ApiHeaders = Record<string, string>;

export function isNetworkFetchError(err: unknown): boolean {
  if (isSimulationMode()) return false;
  return (
    err instanceof TypeError &&
    (err.message === "Failed to fetch" ||
      err.message === "NetworkError when attempting to fetch resource.")
  );
}

export function apiUnreachableMessage(): string {
  return "Cannot reach the API. Start it with: npm run dev:api";
}

export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  if (isSimulationMode()) {
    return sim.simulationFetch(input, init);
  }
  try {
    return await fetch(input, init);
  } catch (err) {
    if (isNetworkFetchError(err)) {
      throw new Error(apiUnreachableMessage());
    }
    throw err;
  }
}

export function reviewerHeaders(
  role: "school" | "dost" | "lgu",
  institution: string,
  reviewerRef = "web-reviewer",
): ApiHeaders {
  return {
    "X-Reviewer-Role": role,
    "X-Reviewer-Institution": institution,
    "X-Reviewer-Secret": REVIEWER_SECRET,
    "X-Reviewer-Ref": reviewerRef,
  };
}

export async function apiGet<T>(
  path: string,
  sessionId?: string,
  extraHeaders?: ApiHeaders,
): Promise<T> {
  if (isSimulationMode()) {
    return sim.simulationGet<T>(path, sessionId, extraHeaders);
  }
  const response = await apiFetch(`${API_URL}${path}`, {
    headers: {
      ...(sessionId ? { "X-Session-Id": sessionId } : {}),
      ...extraHeaders,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function apiPost<T>(
  path: string,
  body: unknown,
  sessionId?: string,
  extraHeaders?: ApiHeaders,
): Promise<T> {
  if (isSimulationMode()) {
    return sim.simulationPost<T>(path, body, sessionId, extraHeaders);
  }
  const response = await apiFetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(sessionId ? { "X-Session-Id": sessionId } : {}),
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export { API_URL, REVIEWER_SECRET };
