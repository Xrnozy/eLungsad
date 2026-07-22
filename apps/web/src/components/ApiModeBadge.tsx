type ApiMode = "live" | "demo_fallback" | "demo_only";

export function apiModeLabel(mode?: string | null): string {
  if (mode === "live") return "Live API";
  if (mode === "demo_fallback") return "Demo fallback";
  return "Demo simulation";
}

export function ApiModeBadge({
  mode,
  className = "",
}: {
  mode?: string | null;
  className?: string;
}) {
  const label = apiModeLabel(mode);
  const variant: ApiMode =
    mode === "live" ? "live" : mode === "demo_fallback" ? "demo_fallback" : "demo_only";

  return (
    <span className={`api-mode-badge api-mode-badge--${variant} ${className}`.trim()}>
      {label}
    </span>
  );
}
