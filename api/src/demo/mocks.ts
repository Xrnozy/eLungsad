/**
 * ponytail: in-memory mocks only — swap adapters/index.ts for live eGov in production.
 */
import type { SsoProfile } from "../adapters/sso.js";
import type { LivenessResultResponse } from "../adapters/liveness.js";
import type { EverifyQueryResponse } from "../adapters/everify.js";
import { LIVENESS_CONFIDENCE_THRESHOLD } from "../adapters/liveness.js";

const DEMO_SSO_PROFILE: SsoProfile["data"] = {
  uniqid: "demo-maria-santos-001",
  email: "maria.santos.demo@example.edu.ph",
  birth_date: "2002-03-15",
  first_name: "Maria",
  middle_name: "Cruz",
  last_name: "Santos",
  suffix: null,
  gender: "F",
  nationality: "Filipino",
  mobile: "+639171234567",
  barangay: "UP Campus",
  municipality: "Quezon City",
  province: "Metro Manila",
  region: "NCR",
};

const COAUTHOR_PROFILE = {
  uniqid: "demo-juan-dela-cruz-002",
  first_name: "Juan",
  middle_name: null as string | null,
  last_name: "Dela Cruz",
  suffix: null as string | null,
  birth_date: "2001-07-22",
  mobile: "+639189876543",
};

export const DEMO_LABEL = "DEMO SIMULATION — not live eGov data";

export async function exchangeCode(_exchangeCode: string): Promise<string> {
  return "demo-access-token-maria-santos";
}

export async function getProfile(_accessToken: string): Promise<SsoProfile> {
  return {
    status: 200,
    message: DEMO_LABEL,
    data: DEMO_SSO_PROFILE,
  };
}

export async function createLivenessSession(input: {
  callbackUrl: string;
}): Promise<{ token: string; url: string }> {
  const token = `demo-liveness-${Date.now()}`;
  return {
    token,
    url: `${input.callbackUrl}?token=${token}&demo=1`,
  };
}

export async function getLivenessResult(
  _sessionToken: string,
): Promise<LivenessResultResponse> {
  return {
    status: "SUCCEEDED",
    confidence_score: 99.2,
    reference_image_url: undefined,
  };
}

export function isLivenessSuccessful(result: LivenessResultResponse): boolean {
  return (
    result.status === "SUCCEEDED" &&
    result.confidence_score >= LIVENESS_CONFIDENCE_THRESHOLD
  );
}

export async function verifyPersonalInfo(input: {
  firstName: string;
  lastName: string;
}): Promise<EverifyQueryResponse> {
  return {
    data: {
      code: "DEMO-EVERIFY-OK",
      reference: `demo-everify-${input.firstName.toLowerCase()}-${Date.now()}`,
      full_name: `${input.firstName} ${input.lastName}`,
      first_name: input.firstName,
      middle_name: null,
      last_name: input.lastName,
      suffix: null,
      birth_date: DEMO_SSO_PROFILE.birth_date,
    },
    meta: { tier_level: "demo", result_grade: 1 },
  };
}

export async function generateAssistantResponse(
  _prompt: string,
  _category = "PH",
): Promise<{ data: string; session_id: string }> {
  return {
    data: "IoT, Flood Monitoring, Disaster Risk Reduction, CALABARZON, Community Resilience, Barangay Innovation",
    session_id: `demo-ai-${Date.now()}`,
  };
}

export async function pushSms(
  number: string,
  message: string,
): Promise<{ data: { message: string } }> {
  return {
    data: {
      message: `${DEMO_LABEL}: SMS simulated to ${number} — "${message.slice(0, 60)}…"`,
    },
  };
}

export async function getReportByCaseNumber(caseNumber: string) {
  return {
    data: {
      id: "demo-report-001",
      case_number: caseNumber,
      subject: "Flooding near public market — CALABARZON",
      message:
        "Sanitized demo report: knee-deep flood near barangay market after heavy rain. Residents request drainage improvement.",
      status: "open",
      formatted_status: "Open (Demo)",
    },
  };
}

export { COAUTHOR_PROFILE, DEMO_SSO_PROFILE };
