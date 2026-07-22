const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";
const SSO_BRIDGE_URL =
  process.env.EXPO_PUBLIC_SSO_BRIDGE_URL ?? "http://localhost:5173/sso-bridge";

export async function apiGet<T>(path: string, sessionId?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: sessionId ? { "X-Session-Id": sessionId } : undefined,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `Request failed (${response.status})`);
  }
  return body as T;
}

export async function apiPost<T>(
  path: string,
  payload: unknown,
  sessionId?: string,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(sessionId ? { "X-Session-Id": sessionId } : {}),
    },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `Request failed (${response.status})`);
  }
  return body as T;
}

export async function apiDelete<T>(path: string, sessionId?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "DELETE",
    headers: sessionId ? { "X-Session-Id": sessionId } : undefined,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `Request failed (${response.status})`);
  }
  return body as T;
}

export { API_URL, SSO_BRIDGE_URL };
