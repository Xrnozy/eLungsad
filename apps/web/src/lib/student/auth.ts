import { apiPost, isNetworkFetchError } from "./api";
import {
  createLocalDemoSession,
  markDemoSession,
  saveSessionId,
} from "./session";

export function studentSsoReturnUrl(): string {
  return `${window.location.origin}/student`;
}

export async function demoSignIn(): Promise<void> {
  try {
    const result = await apiPost<{ session: { sessionId: string } }>(
      "/demo/auth/sign-in",
      {},
    );
    await saveSessionId(result.session.sessionId);
    await markDemoSession();
  } catch (err) {
    if (isNetworkFetchError(err) || (err instanceof Error && err.message.includes("Cannot reach the API"))) {
      await createLocalDemoSession();
      return;
    }
    throw err;
  }
}

export async function exchangeEgovCode(code: string, state?: string | null): Promise<void> {
  const result = await apiPost<{ session: { sessionId: string } }>("/auth/egov/exchange", {
    code: code.trim(),
    state: state ?? undefined,
  });
  await saveSessionId(result.session.sessionId);
}

export function redirectToEgovSso(returnUrl = studentSsoReturnUrl()): void {
  window.location.href = `/sso-bridge?redirect=${encodeURIComponent(returnUrl)}`;
}
