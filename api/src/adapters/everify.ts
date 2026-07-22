import { env } from "../env.js";
import { providerFetch } from "../lib/http.js";

type EverifyAuthResponse = {
  data: {
    access_token: string;
    token_type: string;
    expires_at: string;
  };
};

export type EverifyQueryResponse = {
  data: {
    code: string;
    reference: string;
    full_name: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    suffix: string | null;
    birth_date: string;
    face_url?: string;
  };
  meta: {
    tier_level: string;
    result_grade: number;
  };
};

export async function getAccessToken(): Promise<string> {
  const result = await providerFetch<EverifyAuthResponse>(
    `${env.EVERIFY_BASE_URL}/api/auth`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: env.EVERIFY_CLIENT_ID,
        client_secret: env.EVERIFY_CLIENT_SECRET,
      }),
    },
  );
  return result.data.access_token;
}

export async function verifyPersonalInfo(input: {
  firstName: string;
  middleName?: string | null;
  lastName: string;
  suffix?: string | null;
  birthDate: string;
  faceLivenessSessionId: string;
}): Promise<EverifyQueryResponse> {
  const accessToken = await getAccessToken();
  return providerFetch<EverifyQueryResponse>(
    `${env.EVERIFY_BASE_URL}/api/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        first_name: input.firstName,
        middle_name: input.middleName ?? undefined,
        last_name: input.lastName,
        suffix: input.suffix ?? undefined,
        birth_date: input.birthDate,
        face_liveness_session_id: input.faceLivenessSessionId,
      }),
    },
  );
}
