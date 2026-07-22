import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type PortalCredentials = Record<string, string>;

const DEFAULT_BASE_URLS = {
  EGOV_SSO_BASE_URL: "https://stg-superapp-sso.oueg.info",
  EVERIFY_BASE_URL: "https://hackathon-nidas-everify.e.gov.ph",
  LIVENESS_BASE_URL: "https://hackathon-face-liveness.e.gov.ph",
  HACKATHON_API_BASE_URL: "https://hackathon-api.e.gov.ph",
} as const;

function normalizeSection(line: string): string {
  return line.trim().toLowerCase();
}

function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/\s+/g, "-");
}

export function parsePortalCredentials(content: string): PortalCredentials {
  const result: PortalCredentials = {};
  let section = "";

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    if (!line.includes(":")) {
      section = normalizeSection(line);
      continue;
    }

    const separator = line.indexOf(":");
    const key = normalizeKey(line.slice(0, separator));
    const value = line.slice(separator + 1).trim();
    if (!value) continue;

    const scopedKey = section ? `${section}::${key}` : key;
    result[scopedKey] = value;
    result[key] = value;
  }

  return result;
}

function pick(credentials: PortalCredentials, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = credentials[key];
    if (value) return value;
  }
  return undefined;
}

export function applyPortalCredentialsToEnv(
  target: NodeJS.ProcessEnv,
  credentials: PortalCredentials,
): void {
  const set = (name: string, value: string | undefined) => {
    if (value && !target[name]) target[name] = value;
  };

  set("EGOV_PARTNER_CODE", pick(credentials, "egov sso::partner-code", "partner-code"));
  set("EGOV_PARTNER_SECRET", pick(credentials, "egov sso::partner-secret", "partner-secret"));
  set("EGOV_CLIENT_ID", pick(credentials, "egov sso::client-id", "client-id"));
  set("EGOV_SSO_BASE_URL", pick(credentials, "egov sso::base-url", "egov sso::base_url"));

  set("EVERIFY_CLIENT_ID", pick(credentials, "everify::client-id"));
  set("EVERIFY_CLIENT_SECRET", pick(credentials, "everify::client-secret"));
  set(
    "EVERIFY_PUBLIC_API_KEY",
    pick(credentials, "everify::pubkey", "everify::public-api-key"),
  );
  set("EVERIFY_BASE_URL", pick(credentials, "everify::base-url", "everify::base_url"));

  set("EMESSAGE_API_TOKEN", pick(credentials, "emessage::access-token", "emessage::api-token"));
  set("EMESSAGE_BASE_URL", pick(credentials, "emessage::base-url", "emessage::base_url"));

  set("EGOVAI_ACCESS_CODE", pick(credentials, "egov ai::access-code", "egov ai::access-token"));
  set("EGOVAI_BASE_URL", pick(credentials, "egov ai::base-url", "egov ai::base_url"));

  set(
    "EREPORT_ACCESS_CODE",
    pick(credentials, "ereport::access-code", "ereport::access-token"),
  );
  set(
    "EREPORT_VIEW_TOKEN",
    pick(credentials, "ereport::view-token", "ereport::access-token"),
  );
  set("EREPORT_BASE_URL", pick(credentials, "ereport::base-url", "ereport::base_url"));

  set("LIVENESS_API_KEY", pick(credentials, "face liveness::api-key"));
  set("LIVENESS_BASE_URL", pick(credentials, "face liveness::base-url", "face liveness::base_url"));
  set("EGOVPAY_API_KEY", pick(credentials, "egovpay::api-key"));
  set("EGOVPAY_SETTLEMENT_TEMPLATE_UUID", pick(credentials, "egovpay::settlement-template-uuid"));
  set("COMPASS_API_KEY", pick(credentials, "compass::api-key"));

  const sharedApiBase =
    target.HACKATHON_API_BASE_URL ?? DEFAULT_BASE_URLS.HACKATHON_API_BASE_URL;

  set("EGOV_SSO_BASE_URL", target.EGOV_SSO_BASE_URL ?? DEFAULT_BASE_URLS.EGOV_SSO_BASE_URL);
  set("EVERIFY_BASE_URL", target.EVERIFY_BASE_URL ?? DEFAULT_BASE_URLS.EVERIFY_BASE_URL);
  set("LIVENESS_BASE_URL", target.LIVENESS_BASE_URL ?? DEFAULT_BASE_URLS.LIVENESS_BASE_URL);
  set("EMESSAGE_BASE_URL", target.EMESSAGE_BASE_URL ?? sharedApiBase);
  set("EGOVAI_BASE_URL", target.EGOVAI_BASE_URL ?? sharedApiBase);
  set("EREPORT_BASE_URL", target.EREPORT_BASE_URL ?? sharedApiBase);

  if (!target.EGOV_CLIENT_ID && target.EGOV_PARTNER_CODE) {
    target.EGOV_CLIENT_ID = target.EGOV_PARTNER_CODE;
  }
}

export function loadPortalCredentialsFile(): PortalCredentials {
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(process.cwd(), ".env"),
    join(process.cwd(), "api", ".env"),
    join(moduleDir, "..", ".env"),
  ];

  for (const path of candidates) {
    if (!existsSync(path)) continue;
    const content = readFileSync(path, "utf8");
    if (content.includes("partner-code:") || content.includes("partner-secret:")) {
      return parsePortalCredentials(content);
    }
  }

  return {};
}

export function hydrateEnvFromPortalFormat(target: NodeJS.ProcessEnv): void {
  const credentials = loadPortalCredentialsFile();
  if (Object.keys(credentials).length > 0) {
    applyPortalCredentialsToEnv(target, credentials);
  }
}

export { DEFAULT_BASE_URLS };
