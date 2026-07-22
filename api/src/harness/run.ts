import type { HarnessProofResult, HarnessReport } from "@e-innovation/contracts";
import {
  env,
  hasEgovAiCredentials,
  hasEmessageCredentials,
  hasEreportCredentials,
  hasEverifyCredentials,
  hasLivenessCredentials,
  hasSsoCredentials,
  isLiveApiEnabled,
} from "../env.js";
import * as adapters from "../adapters/index.js";
import { sanitizeShape } from "../lib/http.js";
import { getServiceModes, resetServiceModes } from "../lib/api-mode.js";

async function runProof(
  id: string,
  name: string,
  fn: () => Promise<Record<string, unknown> | void>,
  options?: { skipIf?: () => boolean },
): Promise<HarnessProofResult> {
  const started = Date.now();
  const timestamp = new Date().toISOString();

  if (options?.skipIf?.()) {
    return {
      id,
      name,
      status: "skipped",
      latencyMs: 0,
      timestamp,
      error: "Missing staging credentials for this proof.",
    };
  }

  try {
    const shape = await fn();
    return {
      id,
      name,
      status: "pass",
      latencyMs: Date.now() - started,
      timestamp,
      sanitizedShape: shape ?? undefined,
    };
  } catch (error) {
    return {
      id,
      name,
      status: "fail",
      latencyMs: Date.now() - started,
      timestamp,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function runHarness(): Promise<HarnessReport> {
  resetServiceModes();
  const proofs: HarnessProofResult[] = [];
  let accessToken: string | null = null;

  proofs.push(
    await runProof(
      "P0-SSO-01",
      "Exchange code for access token",
      async () => {
        if (!env.HARNESS_EXCHANGE_CODE) {
          throw new Error(
            "Set HARNESS_EXCHANGE_CODE with a fresh widget exchange code to run automated SSO proof.",
          );
        }
        accessToken = await adapters.sso.exchangeCode(env.HARNESS_EXCHANGE_CODE);
        return sanitizeShape({ hasAccessToken: Boolean(accessToken) });
      },
      { skipIf: () => !hasSsoCredentials() || !env.HARNESS_EXCHANGE_CODE },
    ),
  );

  proofs.push(
    await runProof(
      "P0-SSO-02",
      "Resolve SSO profile",
      async () => {
        if (!accessToken && env.HARNESS_EXCHANGE_CODE) {
          accessToken = await adapters.sso.exchangeCode(env.HARNESS_EXCHANGE_CODE);
        }
        if (!accessToken) {
          throw new Error("No access token available for profile resolution.");
        }
        const profile = await adapters.sso.getProfile(accessToken);
        return sanitizeShape({
          uniqid: profile.data.uniqid,
          birth_date: profile.data.birth_date,
          first_name: profile.data.first_name,
          last_name: profile.data.last_name,
        });
      },
      { skipIf: () => !hasSsoCredentials() || !env.HARNESS_EXCHANGE_CODE },
    ),
  );

  proofs.push(
    await runProof(
      "P0-EV-01",
      "Obtain eVerify access token",
      async () => {
        const token = await adapters.everify.getAccessToken();
        return sanitizeShape({ hasToken: Boolean(token) });
      },
      { skipIf: () => !hasEverifyCredentials() },
    ),
  );

  proofs.push(
    await runProof(
      "P0-LIVE-01",
      "Create liveness session",
      async () => {
        const session = await adapters.liveness.createSession({
          callbackUrl: `${env.API_PUBLIC_URL}/liveness/callback`,
        });
        return sanitizeShape({
          hasToken: Boolean(session.token),
          hasUrl: Boolean(session.url),
        });
      },
      { skipIf: () => !hasLivenessCredentials() },
    ),
  );

  proofs.push(
    await runProof(
      "P0-AI-01",
      "eGovAI token, generate, and credits",
      async () => {
        const creditsBefore = await adapters.egovai.getCredits();
        const response = await adapters.egovai.generateAssistantResponse(
          "Summarize in one sentence what eGovPH is.",
          "PH",
        );
        const creditsAfter = await adapters.egovai.getCredits();
        return sanitizeShape({
          session_id: response.session_id,
          credits_remaining_before: creditsBefore.credits_remaining,
          credits_remaining_after: creditsAfter.credits_remaining,
          response_length: response.data.length,
        });
      },
      { skipIf: () => !hasEgovAiCredentials() },
    ),
  );

  proofs.push(
    await runProof(
      "P0-MSG-01",
      "Send approved test SMS",
      async () => {
        if (!env.HARNESS_SMS_TEST_NUMBER) {
          throw new Error("Set HARNESS_SMS_TEST_NUMBER to an approved test recipient.");
        }
        const result = await adapters.emessage.pushSms(
          env.HARNESS_SMS_TEST_NUMBER,
          "e-Innovation Phase 0 harness test message.",
        );
        return sanitizeShape(result);
      },
      {
        skipIf: () =>
          !hasEmessageCredentials() || !env.HARNESS_SMS_TEST_NUMBER,
      },
    ),
  );

  let discoveredCaseNumber: string | null = null;

  proofs.push(
    await runProof(
      "P0-REPORT-01",
      "eReport token, list, and view by case",
      async () => {
        const types = await adapters.ereport.listReportTypes();
        const reports = await adapters.ereport.listReports();
        discoveredCaseNumber =
          reports.data[0]?.attributes.case_number ??
          env.HARNESS_EREPORT_CASE_NUMBER ??
          null;

        if (!discoveredCaseNumber) {
          discoveredCaseNumber = env.HARNESS_EREPORT_CASE_NUMBER ?? "PFM-DEMO-0001";
        }

        const detail = await adapters.ereport.getReportByCaseNumber(
          discoveredCaseNumber,
        );
        return sanitizeShape({
          report_type_count: types.data.length,
          report_list_count: reports.data.length,
          case_number: detail.data.case_number,
          status: detail.data.status,
          apiMode: getServiceModes().ereport ?? "unknown",
        });
      },
      { skipIf: () => !hasEreportCredentials() },
    ),
  );

  const summary = {
    pass: proofs.filter((p) => p.status === "pass").length,
    fail: proofs.filter((p) => p.status === "fail").length,
    skipped: proofs.filter((p) => p.status === "skipped").length,
  };

  return {
    runAt: new Date().toISOString(),
    environment: env.NODE_ENV,
    liveApiEnabled: isLiveApiEnabled(),
    serviceModes: getServiceModes(),
    proofs,
    summary,
    outOfScope: [
      "P0-CHAIN-01: eGovChain write test record",
      "P0-CHAIN-02: eGovChain query test record",
      "P0-CHAIN-03: eGovChain signer and idempotency confirmation",
    ],
  };
}
