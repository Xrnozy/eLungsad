import { env } from "../env.js";
import { providerFetch } from "../lib/http.js";

type EgovAiTokenResponse = {
  access_token: string;
  expires_in_seconds: number;
  credits_total: number;
  credits_remaining: number;
};

type EgovAiGenerateResponse = {
  data: string;
  session_id: string;
};

type EgovAiCreditsResponse = {
  credits_total: number;
  credits_used: number;
  credits_remaining: number;
  expires_at: string;
};

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getHackathonToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const result = await providerFetch<EgovAiTokenResponse>(
    `${env.EGOVAI_BASE_URL}/api/v1/egov/integration/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_code: env.EGOVAI_ACCESS_CODE }),
    },
  );

  cachedToken = {
    token: result.access_token,
    expiresAt: Date.now() + result.expires_in_seconds * 1000,
  };
  return result.access_token;
}

export async function generateAssistantResponse(
  prompt: string,
  category = "PH",
): Promise<EgovAiGenerateResponse> {
  const token = await getHackathonToken();
  return providerFetch<EgovAiGenerateResponse>(
    `${env.EGOVAI_BASE_URL}/api/v1/egov/integration/ai_assistant/generate`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt, category }),
    },
  );
}

export async function getCredits(): Promise<EgovAiCreditsResponse> {
  const token = await getHackathonToken();
  return providerFetch<EgovAiCreditsResponse>(
    `${env.EGOVAI_BASE_URL}/api/v1/egov/integration/credits`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
}
