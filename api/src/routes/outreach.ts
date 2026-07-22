import { Hono } from "hono";
import * as adapters from "../adapters/index.js";
import { env } from "../env.js";
import { getSession } from "../lib/sessions.js";
import { requireReviewer } from "../lib/reviewers.js";
import * as store from "../lib/submissions.js";

const outreach = new Hono();

function requireVerifiedSession(sessionId: string | undefined) {
  if (!sessionId) return { error: "Missing session.", status: 401 as const };
  const session = getSession(sessionId);
  if (!session) return { error: "Session expired or invalid.", status: 401 as const };
  if (!session.verified) return { error: "Verified identity required.", status: 403 as const };
  return { session };
}

outreach.post("/:submissionId/notify", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const submissionId = c.req.param("submissionId");
  const record = store.getSubmission(submissionId);
  if (!record || !record.outreach) {
    return c.json({ error: "Submission not in outreach stage." }, 400);
  }

  const body = await c.req.json<{ phoneNumber?: string }>();
  const smsMessage =
    "e-Innovation: A government reviewer shared a pilot opportunity. Open the app to respond. No case details are included in this SMS.";

  let smsResult = { sent: false, demoFallback: true as boolean };
  try {
    if (env.EMESSAGE_API_TOKEN && body.phoneNumber) {
      const number = env.HARNESS_SMS_TEST_NUMBER ?? body.phoneNumber;
      const result = await adapters.emessage.pushSms(number, smsMessage);
      smsResult = { sent: true, demoFallback: false };
      void result;
    }
  } catch {
    smsResult = { sent: false, demoFallback: true };
  }

  record.outreach.notifiedAt = new Date().toISOString();
  return c.json({ ok: true, sms: smsResult });
});

outreach.post("/:submissionId/author-response", async (c) => {
  const auth = requireVerifiedSession(c.req.header("X-Session-Id"));
  if ("error" in auth) return c.json({ error: auth.error }, auth.status);

  const submissionId = c.req.param("submissionId");
  const body = await c.req.json<{ response?: "accept" | "decline" | "clarify" }>();
  if (!body.response) return c.json({ error: "response is required." }, 400);

  const result = store.recordAuthorOutreachResponse(
    submissionId,
    auth.session.userRef,
    body.response,
  );
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({ status: result.status, outreach: result.outreach });
});

outreach.post("/:submissionId/stakeholder-confirm", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["school", "lgu"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const submissionId = c.req.param("submissionId");
  const result = store.confirmStakeholder(
    submissionId,
    reviewer.role === "school" ? "school" : "lgu",
    reviewer.reviewerRef,
    reviewer.reviewerRef,
  );
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({ status: result.status, outreach: result.outreach });
});

outreach.post("/:submissionId/prototype", async (c) => {
  const auth = requireVerifiedSession(c.req.header("X-Session-Id"));
  if ("error" in auth) return c.json({ error: auth.error }, auth.status);

  const submissionId = c.req.param("submissionId");
  const body = await c.req.json<{ prototypeLink?: string; technicalSummary?: string }>();
  if (!body.prototypeLink?.trim() || !body.technicalSummary?.trim()) {
    return c.json({ error: "prototypeLink and technicalSummary are required." }, 400);
  }

  const result = store.submitPrototype(submissionId, auth.session.userRef, {
    prototypeLink: body.prototypeLink,
    technicalSummary: body.technicalSummary,
  });
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({ status: result.status, outreach: result.outreach });
});

outreach.post("/:submissionId/evaluate", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const submissionId = c.req.param("submissionId");
  const body = await c.req.json<{
    scores?: Record<string, number>;
    findings?: string;
    recommendation?: "PILOT_RECOMMENDED" | "NOT_RECOMMENDED" | "NEEDS_REVISION";
  }>();

  if (!body.scores || !body.findings?.trim() || !body.recommendation) {
    return c.json({ error: "scores, findings, and recommendation are required." }, 400);
  }

  const result = store.recordEvaluation(submissionId, {
    reviewerRef: reviewer.reviewerRef,
    rubricVersion: "2026.1-demo",
    scores: body.scores,
    findings: body.findings,
    recommendation: body.recommendation,
    timestamp: new Date().toISOString(),
  });
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({
    status: result.status,
    evaluation: result.evaluation,
    disclaimer: "Scores are human reviewer decisions; not funding approval.",
  });
});

outreach.post("/:submissionId/publish-gallery", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const submissionId = c.req.param("submissionId");
  const body = (await c.req.json<{ approvedSummary?: string }>().catch(() => ({}))) as {
    approvedSummary?: string;
  };
  const record = store.getSubmission(submissionId);
  if (!record) return c.json({ error: "Submission not found." }, 404);

  const result = store.reviewerPublishToGallery(
    submissionId,
    reviewer.reviewerRef,
    body.approvedSummary ?? record.abstract,
  );
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({
    status: result.status,
    publishedAt: result.publication?.publishedAt,
    note: "Agency gallery approval for hackathon demo.",
  });
});

export default outreach;
