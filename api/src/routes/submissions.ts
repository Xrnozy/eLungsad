import { Hono } from "hono";
import { AGREEMENT_VERSION } from "@e-innovation/contracts";
import * as adapters from "../adapters/index.js";
import { env } from "../env.js";
import { getSession } from "../lib/sessions.js";
import * as store from "../lib/submissions.js";

const submissions = new Hono();

function requireVerifiedSession(sessionId: string | undefined) {
  if (!sessionId) return { error: "Missing session.", status: 401 as const };
  const session = getSession(sessionId);
  if (!session) return { error: "Session expired or invalid.", status: 401 as const };
  if (!session.verified || !session.verificationRef) {
    return { error: "Verified identity required.", status: 403 as const };
  }
  return { session };
}

submissions.post("/freeze", async (c) => {
  const auth = requireVerifiedSession(c.req.header("X-Session-Id"));
  if ("error" in auth) return c.json({ error: auth.error }, auth.status);

  const body = await c.req.json<{
    title?: string;
    abstract?: string;
    authorNames?: string[];
    institution?: string;
    region?: string;
    sectorTags?: string[];
    projectTypeTags?: string[];
    demoUrl?: string | null;
    pdfDigest?: string;
    pdfFileName?: string | null;
    agreementVersion?: string;
  }>();

  if (!body.title?.trim() || !body.abstract?.trim() || !body.institution?.trim()) {
    return c.json({ error: "title, abstract, and institution are required." }, 400);
  }
  if (!body.pdfDigest?.trim()) {
    return c.json({ error: "pdfDigest is required (PDF stays device-local)." }, 400);
  }
  if (!body.authorNames?.length) {
    return c.json({ error: "authorNames must include at least the lead author." }, 400);
  }

  const record = store.createSubmission({
    leadAuthorRef: auth.session.userRef,
    verificationRef: auth.session.verificationRef!,
    title: body.title,
    abstract: body.abstract,
    authorNames: body.authorNames,
    institution: body.institution,
    region: body.region ?? "Unspecified",
    sectorTags: body.sectorTags ?? [],
    projectTypeTags: body.projectTypeTags ?? [],
    demoUrl: body.demoUrl ?? null,
    pdfDigest: body.pdfDigest,
    pdfFileName: body.pdfFileName ?? null,
    agreementVersion: body.agreementVersion ?? AGREEMENT_VERSION,
  });

  let schoolSms: { sent: boolean; demoFallback?: boolean } = { sent: false };
  const schoolPhone =
    (body as { schoolNotifyPhone?: string }).schoolNotifyPhone ??
    env.HARNESS_SMS_TEST_NUMBER;
  if (schoolPhone) {
    try {
      await adapters.emessage.pushSms(
        schoolPhone,
        `e-Innovation: A new research submission names ${body.institution}. Review in the school portal.`,
      );
      schoolSms = { sent: true };
    } catch {
      schoolSms = { sent: false, demoFallback: true };
    }
  }

  return c.json({
    packageId: record.id,
    packageDigest: record.packageDigest,
    version: record.version,
    status: record.status,
    schoolSms,
  });
});

submissions.post("/:id/invite", async (c) => {
  const auth = requireVerifiedSession(c.req.header("X-Session-Id"));
  if ("error" in auth) return c.json({ error: auth.error }, auth.status);

  const id = c.req.param("id");
  const record = store.getSubmission(id);
  if (!record) return c.json({ error: "Submission not found." }, 404);
  if (record.leadAuthorRef !== auth.session.userRef) {
    return c.json({ error: "Only the lead author may invite co-authors." }, 403);
  }

  const body = await c.req.json<{ label?: string; phoneNumber?: string }>();
  if (!body.label?.trim() || !body.phoneNumber?.trim()) {
    return c.json({ error: "label and phoneNumber are required." }, 400);
  }

  const invitation = store.createInvitation(id, {
    label: body.label,
    phoneNumber: body.phoneNumber,
  });
  if ("error" in invitation) return c.json({ error: invitation.error }, 400);

  const deepLink = `${env.MOBILE_DEEP_LINK_SCHEME}://consent?token=${invitation.inviteToken}`;
  const smsMessage =
    "e-Innovation: You have a co-authorship consent request. Open the app to review. No research content is included in this SMS.";

  let smsResult: { sent: boolean; providerMessage?: string; demoFallback?: boolean } = {
    sent: false,
  };
  try {
    if (env.EMESSAGE_API_TOKEN && env.EMESSAGE_BASE_URL) {
      const number = env.HARNESS_SMS_TEST_NUMBER ?? body.phoneNumber;
      const result = await adapters.emessage.pushSms(number, smsMessage);
      smsResult = { sent: true, providerMessage: result.data.message };
    } else {
      smsResult = { sent: false, demoFallback: true };
    }
  } catch {
    smsResult = { sent: false, demoFallback: true };
  }

  return c.json({
    invitationId: invitation.id,
    inviteToken: invitation.inviteToken,
    expiresAt: invitation.expiresAt,
    deepLink,
    sms: smsResult,
    message: "Neutral SMS queued. Share deep link manually if SMS unavailable.",
  });
});

submissions.get("/invites/:token", async (c) => {
  const auth = requireVerifiedSession(c.req.header("X-Session-Id"));
  if ("error" in auth) return c.json({ error: auth.error }, auth.status);

  const token = c.req.param("token");
  const found = store.getInvitationByToken(token);
  if (!found) return c.json({ error: "Invitation invalid or expired." }, 404);

  const bind = store.bindInvitationUser(found.invitation, auth.session.userRef);
  if ("error" in bind) return c.json({ error: bind.error }, 403);

  return c.json({
    submission: store.toPublicView(found.submission),
    invitation: {
      label: found.invitation.label,
      expiresAt: found.invitation.expiresAt,
      inviteToken: found.invitation.inviteToken,
      submissionId: found.submission.id,
    },
  });
});

submissions.get("/mine/list", async (c) => {
  const auth = requireVerifiedSession(c.req.header("X-Session-Id"));
  if ("error" in auth) return c.json({ error: auth.error }, auth.status);

  const records = store.listSubmissionsForUser(auth.session.userRef);
  return c.json({
    submissions: records.map((r) => store.toPublicView(r)),
  });
});

submissions.get("/:id", async (c) => {
  const sessionId = c.req.header("X-Session-Id");
  const id = c.req.param("id");
  const record = store.getSubmission(id);
  if (!record) return c.json({ error: "Submission not found." }, 404);

  if (sessionId) {
    const session = getSession(sessionId);
    if (
      session &&
      (session.userRef === record.leadAuthorRef ||
        record.invitations.some((i) => i.invitedUserRef === session.userRef))
    ) {
      return c.json({ submission: store.toPublicView(record) });
    }
  }

  const reviewerInstitution = c.req.header("X-Reviewer-Institution");
  if (
    reviewerInstitution &&
    record.institution.trim().toLowerCase() === reviewerInstitution.trim().toLowerCase()
  ) {
    return c.json({
      submission: {
        ...store.toPublicView(record),
        consentEvents: record.consentEvents.map((e) => ({
          actorRef: e.actorRef,
          decision: e.decision,
          timestamp: e.timestamp,
        })),
        demoUrl: record.demoUrl,
        schoolReviews: record.schoolReviews,
      },
    });
  }

  return c.json({ error: "Not authorized to view this submission." }, 403);
});

submissions.post("/:id/consent", async (c) => {
  const auth = requireVerifiedSession(c.req.header("X-Session-Id"));
  if ("error" in auth) return c.json({ error: auth.error }, auth.status);

  const id = c.req.param("id");
  const body = await c.req.json<{
    decision?: "accept" | "dispute";
    livenessSessionId?: string;
    inviteToken?: string;
  }>();

  if (!body.decision || !body.livenessSessionId || !body.inviteToken) {
    return c.json({ error: "decision, livenessSessionId, and inviteToken are required." }, 400);
  }

  const livenessResult = await adapters.liveness.getResult(body.livenessSessionId);
  if (!adapters.liveness.isLivenessSuccessful(livenessResult)) {
    return c.json({ error: "Liveness did not meet required threshold." }, 422);
  }

  const verify = await adapters.everify.verifyPersonalInfo({
    firstName: auth.session.firstName,
    middleName: auth.session.middleName,
    lastName: auth.session.lastName,
    suffix: auth.session.suffix,
    birthDate: auth.session.birthDate,
    faceLivenessSessionId: body.livenessSessionId,
  });

  const result = store.recordCoAuthorConsent({
    submissionId: id,
    actorRef: auth.session.userRef,
    decision: body.decision,
    verificationRef: verify.data.reference,
    inviteToken: body.inviteToken,
  });
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({
    event: result.event,
    status: result.record.status,
    packageDigest: result.record.packageDigest,
  });
});

export default submissions;
