import { applyPortalCredentialsToEnv, parsePortalCredentials } from "./portal-credentials.js";

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const sample = `
eGov SSO
partner-code: HACKATHON_SSO
partner-secret: secret-value

eVerify
client-id: everify-client
client-secret: everify-secret
pubkey: everify-pub

eMessage
access-token: emessage-token

eGov AI
access-code: ai-code

eReport
access-token: ereport-token

Face Liveness
api-key: liveness-key
`;

const parsed = parsePortalCredentials(sample);
const env: NodeJS.ProcessEnv = {};
applyPortalCredentialsToEnv(env, parsed);

assert(env.EGOV_PARTNER_CODE === "HACKATHON_SSO", "SSO partner code");
assert(env.EVERIFY_CLIENT_ID === "everify-client", "eVerify client id");
assert(env.EMESSAGE_API_TOKEN === "emessage-token", "eMessage token");
assert(env.EGOVAI_ACCESS_CODE === "ai-code", "eGovAI access code");
assert(env.EREPORT_ACCESS_CODE === "ereport-token", "eReport access code");
assert(env.LIVENESS_API_KEY === "liveness-key", "Liveness api key");
assert(Boolean(env.EGOV_SSO_BASE_URL), "SSO base URL default");

console.log("portal-credentials self-check passed");
