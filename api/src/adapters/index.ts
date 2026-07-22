import { isDemoMode } from "../env.js";
import { withHybrid } from "../lib/api-mode.js";
import * as realSso from "./sso.js";
import * as realEverify from "./everify.js";
import * as realLiveness from "./liveness.js";
import * as realEgovai from "./egovai.js";
import * as realEmessage from "./emessage.js";
import * as realEreport from "./ereport.js";
import * as demo from "../demo/mocks.js";

function hybrid<T extends (...args: never[]) => Promise<unknown>>(
  service: string,
  live: T,
  fallback: T,
): T {
  return (async (...args: Parameters<T>) => {
    return withHybrid(service, () => live(...args), () => fallback(...args));
  }) as T;
}

// ponytail: thin wrappers — one hybrid guard per service surface
export const sso = isDemoMode()
  ? { exchangeCode: demo.exchangeCode, getProfile: demo.getProfile }
  : {
      exchangeCode: hybrid("sso", realSso.exchangeCode, demo.exchangeCode),
      getProfile: hybrid("sso", realSso.getProfile, demo.getProfile),
    };

export const liveness = isDemoMode()
  ? {
      createSession: demo.createLivenessSession,
      getResult: demo.getLivenessResult,
      isLivenessSuccessful: demo.isLivenessSuccessful,
      LIVENESS_CONFIDENCE_THRESHOLD: realLiveness.LIVENESS_CONFIDENCE_THRESHOLD,
    }
  : {
      createSession: hybrid(
        "liveness",
        realLiveness.createSession,
        demo.createLivenessSession,
      ),
      getResult: hybrid("liveness", realLiveness.getResult, demo.getLivenessResult),
      isLivenessSuccessful: realLiveness.isLivenessSuccessful,
      LIVENESS_CONFIDENCE_THRESHOLD: realLiveness.LIVENESS_CONFIDENCE_THRESHOLD,
    };

export const everify = isDemoMode()
  ? { verifyPersonalInfo: demo.verifyPersonalInfo, getAccessToken: async () => "demo" }
  : {
      verifyPersonalInfo: hybrid(
        "everify",
        realEverify.verifyPersonalInfo,
        demo.verifyPersonalInfo,
      ),
      getAccessToken: hybrid(
        "everify",
        realEverify.getAccessToken,
        async () => "demo-everify-token",
      ),
    };

export const egovai = isDemoMode()
  ? {
      generateAssistantResponse: demo.generateAssistantResponse,
      getHackathonToken: async () => "demo",
      getCredits: async () => ({
        credits_total: 999,
        credits_used: 0,
        credits_remaining: 999,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
      }),
    }
  : {
      generateAssistantResponse: hybrid(
        "egovai",
        realEgovai.generateAssistantResponse,
        demo.generateAssistantResponse,
      ),
      getHackathonToken: hybrid(
        "egovai",
        realEgovai.getHackathonToken,
        async () => "demo",
      ),
      getCredits: hybrid("egovai", realEgovai.getCredits, async () => ({
        credits_total: 999,
        credits_used: 0,
        credits_remaining: 999,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
      })),
    };

export const emessage = isDemoMode()
  ? { pushSms: demo.pushSms }
  : {
      pushSms: hybrid("emessage", realEmessage.pushSms, demo.pushSms),
    };

export const ereport = isDemoMode()
  ? {
      getIntegrationToken: async () => "demo",
      getViewToken: async () => "demo",
      listReportTypes: async () => ({ data: [] }),
      listReports: async () => ({ data: [] }),
      getReportByCaseNumber: demo.getReportByCaseNumber,
    }
  : {
      getIntegrationToken: hybrid(
        "ereport",
        realEreport.getIntegrationToken,
        async () => "demo",
      ),
      getViewToken: hybrid("ereport", realEreport.getViewToken, async () => "demo"),
      listReportTypes: hybrid("ereport", realEreport.listReportTypes, async () => ({
        data: [],
      })),
      listReports: hybrid("ereport", realEreport.listReports, async () => ({ data: [] })),
      getReportByCaseNumber: hybrid(
        "ereport",
        realEreport.getReportByCaseNumber,
        demo.getReportByCaseNumber,
      ),
    };
