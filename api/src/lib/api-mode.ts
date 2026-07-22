import {
  hasEgovAiCredentials,
  hasEmessageCredentials,
  hasEreportCredentials,
  hasEverifyCredentials,
  hasLivenessCredentials,
  hasSsoCredentials,
  isDemoMode,
  isLiveApiEnabled,
} from "../env.js";

export type ServiceApiMode = "live" | "demo_fallback" | "demo_only";

const serviceModes = new Map<string, ServiceApiMode>();

export function recordServiceMode(service: string, mode: ServiceApiMode): void {
  serviceModes.set(service, mode);
}

export function getServiceModes(): Record<string, ServiceApiMode> {
  return Object.fromEntries(serviceModes.entries());
}

export function resetServiceModes(): void {
  serviceModes.clear();
}

export async function withHybrid<T>(
  service: string,
  liveFn: () => Promise<T>,
  demoFn: () => Promise<T>,
): Promise<T> {
  if (isDemoMode()) {
    recordServiceMode(service, "demo_only");
    return demoFn();
  }

  if (!isLiveApiEnabled()) {
    recordServiceMode(service, "demo_fallback");
    return demoFn();
  }

  try {
    const result = await liveFn();
    recordServiceMode(service, "live");
    return result;
  } catch (error) {
    console.warn(
      `[hybrid] ${service} live call failed, using demo fallback:`,
      error instanceof Error ? error.message : error,
    );
    recordServiceMode(service, "demo_fallback");
    return demoFn();
  }
}

export function getOperationalSummary(): {
  demoMode: boolean;
  liveApiEnabled: boolean;
  credentials: Record<string, boolean>;
  serviceModes: Record<string, ServiceApiMode>;
} {
  return {
    demoMode: isDemoMode(),
    liveApiEnabled: isLiveApiEnabled(),
    credentials: {
      sso: hasSsoCredentials(),
      everify: hasEverifyCredentials(),
      liveness: hasLivenessCredentials(),
      egovai: hasEgovAiCredentials(),
      emessage: hasEmessageCredentials(),
      ereport: hasEreportCredentials(),
    },
    serviceModes: getServiceModes(),
  };
}
