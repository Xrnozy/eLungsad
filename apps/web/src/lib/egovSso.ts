export function deliverEgovExchangeCode(
  exchangeCode: string,
  redirectTarget: string,
): void {
  const params = new URLSearchParams({
    code: exchangeCode,
    state: "sso-bridge",
  });

  if (window.opener && !window.opener.closed) {
    try {
      window.opener.postMessage(
        { type: "egov-sso-success", code: exchangeCode, state: "sso-bridge" },
        window.location.origin,
      );
      window.close();
      return;
    } catch {
      // fall through to redirect
    }
  }

  if (
    redirectTarget.startsWith("http://") ||
    redirectTarget.startsWith("https://")
  ) {
    const url = new URL(redirectTarget);
    url.searchParams.set("code", exchangeCode);
    url.searchParams.set("state", "sso-bridge");
    window.location.href = url.toString();
    return;
  }

  if (redirectTarget.includes("://")) {
    const separator = redirectTarget.includes("?") ? "&" : "?";
    window.location.href = `${redirectTarget}${separator}${params.toString()}`;
    return;
  }

  const path = redirectTarget.startsWith("/")
    ? redirectTarget
    : `/${redirectTarget}`;
  window.location.href = `${path}?${params.toString()}`;
}

export function resolveSsoRedirectTarget(redirectParam: string | null): string {
  return (
    redirectParam ??
    import.meta.env.VITE_SSO_REDIRECT_TARGET ??
    `${window.location.origin}/student`
  );
}
