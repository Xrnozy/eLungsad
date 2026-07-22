import { env } from "../env.js";
import { providerFetch } from "../lib/http.js";

type EreportTokenResponse = {
  access_token: string;
  expires_at?: string;
};

type JsonApiList<T> = {
  data: T[];
  meta?: {
    pagination?: {
      total: number;
      per_page: number;
      current_page: number;
      total_pages: number;
    };
  };
};

type ReportType = {
  type: string;
  id: string;
  attributes: {
    code: string;
    name: string;
  };
};

type ReportListItem = {
  type: string;
  id: string;
  attributes: {
    case_number: string;
    subject: string;
    status: string;
    formatted_status: string;
  };
};

type ReportDetail = {
  data: {
    id: string;
    case_number: string;
    subject: string;
    message: string;
    status: string;
    formatted_status: string;
  };
};

let cachedToken: { token: string; expiresAt: number } | null = null;
let cachedViewToken: { token: string; expiresAt: number } | null = null;

export async function getIntegrationToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const result = await providerFetch<EreportTokenResponse>(
    `${env.EREPORT_BASE_URL}/api/integration/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_code: env.EREPORT_ACCESS_CODE }),
    },
  );

  cachedToken = {
    token: result.access_token,
    expiresAt: result.expires_at
      ? new Date(result.expires_at).getTime()
      : Date.now() + 3_600_000,
  };
  return result.access_token;
}

/** ponytail: view token = portal view-token, else exchanged integration token */
export async function getViewToken(): Promise<string> {
  if (env.EREPORT_VIEW_TOKEN) return env.EREPORT_VIEW_TOKEN;

  if (cachedViewToken && cachedViewToken.expiresAt > Date.now() + 60_000) {
    return cachedViewToken.token;
  }

  const token = await getIntegrationToken();
  cachedViewToken = {
    token,
    expiresAt: cachedToken?.expiresAt ?? Date.now() + 3_600_000,
  };
  return token;
}

export async function listReportTypes(): Promise<JsonApiList<ReportType>> {
  const token = await getIntegrationToken();
  return providerFetch<JsonApiList<ReportType>>(
    `${env.EREPORT_BASE_URL}/api/integration/datasets/report_types`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
}

export async function listReports(): Promise<JsonApiList<ReportListItem>> {
  const viewToken = await getViewToken();
  return providerFetch<JsonApiList<ReportListItem>>(
    `${env.EREPORT_BASE_URL}/api/integration/reports`,
    {
      headers: {
        "X-EReport-View-Token": viewToken,
      },
    },
  );
}

export async function getReportByCaseNumber(
  caseNumber: string,
): Promise<ReportDetail> {
  const viewToken = await getViewToken();
  return providerFetch<ReportDetail>(
    `${env.EREPORT_BASE_URL}/api/integration/reports/${encodeURIComponent(caseNumber)}`,
    {
      headers: {
        "X-EReport-View-Token": viewToken,
      },
    },
  );
}
