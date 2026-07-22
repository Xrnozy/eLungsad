import { env } from "../env.js";
import { providerFetch } from "../lib/http.js";

export type SsoTokenResponse = {
  access_token: string;
};

export type SsoProfile = {
  status: number;
  message: string;
  data: {
    uniqid: string;
    email: string;
    birth_date: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    suffix: string | null;
    gender: string;
    nationality: string;
    mobile: string;
    barangay?: string;
    municipality?: string;
    province?: string;
    region?: string;
    national_id?: {
      code?: string;
      pcn?: string;
    };
  };
};

export async function exchangeCode(exchangeCode: string): Promise<string> {
  const result = await providerFetch<SsoTokenResponse>(
    `${env.EGOV_SSO_BASE_URL}/api/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        exchange_code: exchangeCode,
        scope: "SSO_AUTHENTICATION",
        partner_code: env.EGOV_PARTNER_CODE,
        partner_secret: env.EGOV_PARTNER_SECRET,
      }),
    },
  );
  return result.access_token;
}

export async function getProfile(accessToken: string): Promise<SsoProfile> {
  return providerFetch<SsoProfile>(
    `${env.EGOV_SSO_BASE_URL}/api/partner/sso_authentication`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
}
