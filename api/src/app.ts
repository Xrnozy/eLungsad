import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  env,
  hasEgovAiCredentials,
  hasEmessageCredentials,
  hasEreportCredentials,
  hasEverifyCredentials,
  hasLivenessCredentials,
  hasSsoCredentials,
  isDemoMode,
  isLiveApiEnabled,
} from "./env.js";
import * as adapters from "./adapters/index.js";
import { runHarness } from "./harness/run.js";
import {
  createAppSession,
  deleteSession,
  getSession,
  getSessionProfile,
  hasGuardianConsent,
  isMinor,
  markGuardianConsent,
  markSessionVerified,
} from "./lib/sessions.js";
import { sanitizeShape } from "./lib/http.js";
import { getOperationalSummary, getServiceModes } from "./lib/api-mode.js";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { demoRoutes } from "./demo/index.js";
import { DEMO_LABEL } from "./demo/mocks.js";
import galleryRoutes from "./routes/gallery.js";
import matchingRoutes from "./routes/matching.js";
import outreachRoutes from "./routes/outreach.js";
import schoolRoutes from "./routes/school.js";
import submissionRoutes from "./routes/submissions.js";

const app = new Hono();

if (isDemoMode()) {
  app.route("/demo", demoRoutes);
  console.log("[DEMO_MODE] Simulation active — no live eGov calls required.");
}

app.use(
  "*",
  cors({
    origin: [env.WEB_PUBLIC_URL, "http://localhost:5173", "http://localhost:8081"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Session-Id",
      "X-Reviewer-Role",
      "X-Reviewer-Institution",
      "X-Reviewer-Secret",
      "X-Reviewer-Ref",
      "X-EReport-View-Token",
    ],
    exposeHeaders: ["X-Session-Id"],
  }),
);

app.get("/health", (c) =>
  c.json({
    ok: true,
    service: "e-innovation-api",
    demoMode: isDemoMode(),
    liveApiEnabled: isLiveApiEnabled(),
    timestamp: new Date().toISOString(),
  }),
);

app.post("/auth/egov/exchange", async (c) => {
  const body = await c.req.json<{ code?: string; state?: string }>();
  if (!body.code) {
    return c.json({ error: "Missing exchange code." }, 400);
  }

  const accessToken = await adapters.sso.exchangeCode(body.code);
  const profile = await adapters.sso.getProfile(accessToken);
  const session = createAppSession({
    egovUniqid: profile.data.uniqid,
    birthDate: profile.data.birth_date,
    firstName: profile.data.first_name,
    middleName: profile.data.middle_name,
    lastName: profile.data.last_name,
    suffix: profile.data.suffix,
  });

  return c.json({
    session,
    profile: {
      firstName: profile.data.first_name,
      middleName: profile.data.middle_name,
      lastName: profile.data.last_name,
      suffix: profile.data.suffix,
      birthDate: profile.data.birth_date,
      isMinor: isMinor(profile.data.birth_date),
      guardianConsentGranted: false,
    },
    apiMode: getServiceModes().sso ?? (isDemoMode() ? "demo_only" : "live"),
    ...(isDemoMode() ? { demoMode: true, demoLabel: DEMO_LABEL } : {}),
  });
});

app.post("/auth/guardian-consent", async (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (!sessionId) return c.json({ error: "Missing session." }, 401);

  const session = getSession(sessionId);
  if (!session) return c.json({ error: "Session expired or invalid." }, 401);
  if (!isMinor(session.birthDate)) {
    return c.json({ error: "Guardian consent is only required for minors." }, 400);
  }

  const body = await c.req.json<{ acknowledged?: boolean }>();
  if (!body.acknowledged) {
    return c.json({ error: "Guardian consent acknowledgement is required." }, 400);
  }

  markGuardianConsent(sessionId);
  return c.json({
    guardianConsentGranted: true,
    guardianConsentAt: new Date().toISOString(),
  });
});

app.get("/auth/session", (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (!sessionId) return c.json({ error: "Missing session." }, 401);
  const profile = getSessionProfile(sessionId);
  if (!profile) return c.json({ error: "Session expired or invalid." }, 401);
  return c.json({ profile });
});

app.delete("/auth/session", (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (sessionId) deleteSession(sessionId);
  return c.json({ ok: true });
});

app.post("/liveness/session", async (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (sessionId) {
    const session = getSession(sessionId);
    if (session?.birthDate && isMinor(session.birthDate) && !hasGuardianConsent(sessionId)) {
      return c.json(
        { error: "Guardian consent is required before biometric capture for minors." },
        403,
      );
    }
  }

  const body = await c.req.json<{ callbackUrl?: string }>();
  const callbackUrl =
    body.callbackUrl ??
    `${env.MOBILE_DEEP_LINK_SCHEME}://liveness/callback`;

  const session = await adapters.liveness.createSession({ callbackUrl });
  return c.json({
    ...session,
    apiMode: getServiceModes().liveness ?? (isDemoMode() ? "demo_only" : "live"),
  });
});

app.get("/liveness/callback", (c) => {
  const token = c.req.query("token");
  if (!token) return c.text("Missing liveness token.", 400);
  return c.html(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Returning to app</title></head>
<body><p>Liveness complete. Returning to e-Innovation…</p>
<script>window.location.href = "${env.MOBILE_DEEP_LINK_SCHEME}://liveness/callback?token=${encodeURIComponent(token)}";</script>
</body></html>`);
});

app.get("/liveness/result/:token", async (c) => {
  const token = c.req.param("token");
  const result = await adapters.liveness.getResult(token);
  return c.json({
    status: result.status,
    confidenceScore: result.confidence_score,
    successful: adapters.liveness.isLivenessSuccessful(result),
  });
});

app.post("/identity/verify", async (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (!sessionId) return c.json({ error: "Missing session." }, 401);

  const session = getSession(sessionId);
  if (!session) return c.json({ error: "Session expired or invalid." }, 401);
  if (isMinor(session.birthDate) && !hasGuardianConsent(sessionId)) {
    return c.json(
      {
        error:
          "Guardian consent is required before biometric verification for minors.",
      },
      403,
    );
  }

  const body = await c.req.json<{ livenessSessionId?: string }>();
  if (!body.livenessSessionId) {
    return c.json({ error: "Missing liveness session id." }, 400);
  }

  const livenessResult = await adapters.liveness.getResult(body.livenessSessionId);
  if (!adapters.liveness.isLivenessSuccessful(livenessResult)) {
    return c.json(
      {
        verified: false,
        verificationRef: null,
        verifiedAt: null,
        reason: "Liveness did not meet required threshold.",
      },
      422,
    );
  }

  const everifyResult = await adapters.everify.verifyPersonalInfo({
    firstName: session.firstName,
    middleName: session.middleName,
    lastName: session.lastName,
    suffix: session.suffix,
    birthDate: session.birthDate,
    faceLivenessSessionId: body.livenessSessionId,
  });

  markSessionVerified(sessionId, everifyResult.data.reference);

  return c.json({
    verified: true,
    verificationRef: everifyResult.data.reference,
    verifiedAt: new Date().toISOString(),
    apiMode: getServiceModes().everify ?? (isDemoMode() ? "demo_only" : "live"),
  });
});

app.post("/ai/suggest-tags", async (c) => {
  const body = await c.req.json<{
    title?: string;
    abstract?: string;
  }>();
  if (!body.title && !body.abstract) {
    return c.json({ error: "Provide title or abstract." }, 400);
  }

  const prompt = `Suggest 3-5 sector and project-type tags for this student research.
Title: ${body.title ?? ""}
Abstract: ${body.abstract ?? ""}
Return comma-separated tags only.`;

  const response = await adapters.egovai.generateAssistantResponse(prompt, "PH");
  return c.json({
    advisory: true,
    suggestions: response.data
      .split(/[,\n]/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 8),
    sessionId: response.session_id,
    apiMode: getServiceModes().egovai ?? (isDemoMode() ? "demo_only" : "live"),
    ...(isDemoMode() ? { demoMode: true, demoLabel: DEMO_LABEL } : {}),
  });
});

app.post("/ai/check-duplicates", async (c) => {
  const body = await c.req.json<{
    title?: string;
    abstract?: string;
  }>();
  if (!body.title && !body.abstract) {
    return c.json({ error: "Provide title or abstract." }, 400);
  }

  const prompt = `Advisory only: flag if this student research abstract might be a near-duplicate of common hackathon demo topics or prior flood/IoT templates. Do NOT claim plagiarism — only note similarity risk.
Title: ${body.title ?? ""}
Abstract: ${body.abstract ?? ""}
Respond with: RISK_LEVEL (low|medium|high) then one sentence why.`;

  try {
    const response = await adapters.egovai.generateAssistantResponse(prompt, "PH");
    const text = response.data.trim();
    const riskMatch = text.match(/\b(low|medium|high)\b/i);
    return c.json({
      advisory: true,
      riskLevel: (riskMatch?.[1] ?? "low").toLowerCase(),
      note: text,
      sessionId: response.session_id,
      apiMode: getServiceModes().egovai ?? (isDemoMode() ? "demo_only" : "live"),
    });
  } catch (err) {
    return c.json({
      advisory: true,
      riskLevel: "low",
      note: "AI unavailable — proceed with human review.",
      error: err instanceof Error ? err.message : "AI unavailable",
      apiMode: "demo_fallback",
    });
  }
});

app.get("/harness/run", async (c) => {
  const report = await runHarness();
  const resultsDir = join(process.cwd(), "harness", "results");
  await mkdir(resultsDir, { recursive: true });
  await writeFile(
    join(resultsDir, "latest.json"),
    JSON.stringify(report, null, 2),
    "utf8",
  );
  return c.json(report);
});

app.get("/harness/status", async (c) => {
  try {
    const file = await import("node:fs/promises").then((fs) =>
      fs.readFile(join(process.cwd(), "harness", "results", "latest.json"), "utf8"),
    );
    return c.json(JSON.parse(file));
  } catch {
    return c.json({ message: "No harness report yet. Run GET /harness/run first." }, 404);
  }
});

app.route("/submissions", submissionRoutes);
app.route("/school", schoolRoutes);
app.route("/matching", matchingRoutes);
app.route("/outreach", outreachRoutes);
app.route("/gallery", galleryRoutes);

app.get("/config/credentials", (c) =>
  c.json({
    loaded: {
      sso: hasSsoCredentials(),
      everify: hasEverifyCredentials(),
      liveness: hasLivenessCredentials(),
      egovai: hasEgovAiCredentials(),
      emessage: hasEmessageCredentials(),
      ereport: hasEreportCredentials(),
    },
    bases: {
      sso: env.EGOV_SSO_BASE_URL ?? null,
      everify: env.EVERIFY_BASE_URL ?? null,
      liveness: env.LIVENESS_BASE_URL ?? null,
      egovai: env.EGOVAI_BASE_URL ?? null,
      emessage: env.EMESSAGE_BASE_URL ?? null,
      ereport: env.EREPORT_BASE_URL ?? null,
    },
    harness: {
      exchangeCode: Boolean(env.HARNESS_EXCHANGE_CODE),
      smsTestNumber: Boolean(env.HARNESS_SMS_TEST_NUMBER),
    },
  }),
);

app.get("/config/public", (c) =>
  c.json({
    ssoClientId: env.EGOV_CLIENT_ID ?? null,
    ssoEnvironment: isDemoMode() ? "DEMO_SIMULATION" : "STAGING",
    apiPublicUrl: env.API_PUBLIC_URL,
    webPublicUrl: env.WEB_PUBLIC_URL,
    mobileDeepLinkScheme: env.MOBILE_DEEP_LINK_SCHEME,
    demoMode: isDemoMode(),
    liveApiEnabled: isLiveApiEnabled(),
    demoLabel: isDemoMode() ? DEMO_LABEL : null,
    serviceModes: getServiceModes(),
    operational: getOperationalSummary(),
    credentialReadiness: sanitizeShape({
      sso: isDemoMode() || Boolean(env.EGOV_PARTNER_CODE),
      everify: isDemoMode() || Boolean(env.EVERIFY_CLIENT_ID),
      liveness: isDemoMode() || Boolean(env.LIVENESS_API_KEY),
      egovai: isDemoMode() || Boolean(env.EGOVAI_ACCESS_CODE),
      emessage: isDemoMode() || Boolean(env.EMESSAGE_API_TOKEN),
      ereport: isDemoMode() || Boolean(env.EREPORT_ACCESS_CODE),
    }),
  }),
);

export default app;
