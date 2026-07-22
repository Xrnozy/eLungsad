import { config } from "dotenv";
import { z } from "zod";
import { hydrateEnvFromPortalFormat } from "./portal-credentials.js";

config();
hydrateEnvFromPortalFormat(process.env);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3001),
  API_PUBLIC_URL: z.string().url().default("http://localhost:3001"),
  WEB_PUBLIC_URL: z.string().url().default("http://localhost:5173"),
  MOBILE_DEEP_LINK_SCHEME: z.string().default("einnovation"),

  HACKATHON_API_BASE_URL: z.string().url().optional(),

  EGOV_SSO_BASE_URL: z.string().url().optional(),
  EGOV_PARTNER_CODE: z.string().optional(),
  EGOV_PARTNER_SECRET: z.string().optional(),
  EGOV_CLIENT_ID: z.string().optional(),

  EVERIFY_BASE_URL: z.string().url().optional(),
  EVERIFY_CLIENT_ID: z.string().optional(),
  EVERIFY_CLIENT_SECRET: z.string().optional(),
  EVERIFY_PUBLIC_API_KEY: z.string().optional(),

  LIVENESS_BASE_URL: z.string().url().optional(),
  LIVENESS_API_KEY: z.string().optional(),

  EMESSAGE_BASE_URL: z.string().url().optional(),
  EMESSAGE_API_TOKEN: z.string().optional(),

  EGOVAI_BASE_URL: z.string().url().optional(),
  EGOVAI_ACCESS_CODE: z.string().optional(),

  EREPORT_BASE_URL: z.string().url().optional(),
  EREPORT_ACCESS_CODE: z.string().optional(),
  EREPORT_VIEW_TOKEN: z.string().optional(),

  EGOVPAY_API_KEY: z.string().optional(),
  EGOVPAY_SETTLEMENT_TEMPLATE_UUID: z.string().optional(),
  COMPASS_API_KEY: z.string().optional(),

  HARNESS_EXCHANGE_CODE: z.string().optional(),
  HARNESS_SMS_TEST_NUMBER: z.string().optional(),
  HARNESS_EREPORT_CASE_NUMBER: z.string().optional(),

  MOCK_REVIEWER_SECRET: z.string().optional(),

  DEMO_MODE: z
    .preprocess(
      (val) => val === "true" || val === "1" || val === true,
      z.boolean(),
    )
    .default(false),

  LIVE_API: z
    .preprocess(
      (val) => val === "true" || val === "1" || val === true,
      z.boolean(),
    )
    .default(false),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

export function hasSsoCredentials(): boolean {
  return Boolean(
    env.EGOV_SSO_BASE_URL &&
      env.EGOV_PARTNER_CODE &&
      env.EGOV_PARTNER_SECRET,
  );
}

export function hasEverifyCredentials(): boolean {
  return Boolean(
    env.EVERIFY_BASE_URL &&
      env.EVERIFY_CLIENT_ID &&
      env.EVERIFY_CLIENT_SECRET,
  );
}

export function hasLivenessCredentials(): boolean {
  return Boolean(env.LIVENESS_BASE_URL && env.LIVENESS_API_KEY);
}

export function hasEmessageCredentials(): boolean {
  return Boolean(env.EMESSAGE_BASE_URL && env.EMESSAGE_API_TOKEN);
}

export function hasEgovAiCredentials(): boolean {
  return Boolean(env.EGOVAI_BASE_URL && env.EGOVAI_ACCESS_CODE);
}

export function hasEreportCredentials(): boolean {
  return Boolean(env.EREPORT_BASE_URL && env.EREPORT_ACCESS_CODE);
}

export function isDemoMode(): boolean {
  return env.DEMO_MODE;
}

export function isLiveApiEnabled(): boolean {
  if (isDemoMode()) return false;
  if (env.LIVE_API) return true;
  return (
    hasSsoCredentials() ||
    hasEverifyCredentials() ||
    hasLivenessCredentials() ||
    hasEmessageCredentials() ||
    hasEgovAiCredentials() ||
    hasEreportCredentials()
  );
}
