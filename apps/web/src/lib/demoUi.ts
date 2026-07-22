import { isWebDemoMode } from "./demo";

/** In simulation mode, swallow API errors and return a fallback instead of surfacing raw messages. */
export function withDemoFallback<T>(err: unknown, fallback: T): T {
  if (isWebDemoMode()) return fallback;
  throw err;
}

export function userFacingError(err: unknown, fallback: string): string {
  if (isWebDemoMode()) return fallback;
  return err instanceof Error ? err.message : fallback;
}
