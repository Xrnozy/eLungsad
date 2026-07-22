import { env } from "../env.js";
import { providerFetch } from "../lib/http.js";

export const LIVENESS_CONFIDENCE_THRESHOLD = 95.0;

export type LivenessSessionResponse = {
  token: string;
  url: string;
};

export type LivenessResultResponse = {
  status: string;
  confidence_score: number;
  reference_image_url?: string;
};

export async function createSession(input: {
  callbackUrl: string;
  action?: "redirect" | "post" | "close";
  delay?: number;
}): Promise<LivenessSessionResponse> {
  return providerFetch<LivenessSessionResponse>(
    `${env.LIVENESS_BASE_URL}/v1/liveness/session`,
    {
      method: "POST",
      headers: {
        "x-api-key": env.LIVENESS_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: input.action ?? "redirect",
        callback_url: input.callbackUrl,
        delay: input.delay ?? 3000,
      }),
    },
  );
}

export async function getResult(
  sessionToken: string,
): Promise<LivenessResultResponse> {
  return providerFetch<LivenessResultResponse>(
    `${env.LIVENESS_BASE_URL}/v1/liveness/result/${sessionToken}`,
    {
      headers: {
        "x-api-key": env.LIVENESS_API_KEY!,
      },
    },
  );
}

export function isLivenessSuccessful(result: LivenessResultResponse): boolean {
  return (
    result.status === "SUCCEEDED" &&
    result.confidence_score >= LIVENESS_CONFIDENCE_THRESHOLD
  );
}
