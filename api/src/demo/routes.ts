import { Hono } from "hono";
import { env, isDemoMode } from "../env.js";
import { stripComplainantPii } from "../lib/ereport-sanitize.js";
import {
  createAppSession,
  getSession,
  markSessionVerified,
} from "../lib/sessions.js";
import * as adapters from "../adapters/index.js";
import { DEMO_LABEL } from "./mocks.js";
import {
  demoState,
  demoSubmission,
  ereportCaseRaw,
  galleryEntry,
  MARIA_SANTOS,
} from "./data.js";

const demo = new Hono();

function withDemo<T extends Record<string, unknown>>(payload: T) {
  return {
    demoData: true as const,
    demoLabel: DEMO_LABEL,
    ...payload,
  };
}

demo.get("/status", (c) =>
  c.json(
    withDemo({
      demoMode: isDemoMode(),
      submissionId: demoSubmission.id,
      walkthroughUrl: `${env.WEB_PUBLIC_URL}/demo/walkthrough`,
    }),
  ),
);

demo.post("/auth/sign-in", (c) => {
  const session = createAppSession(MARIA_SANTOS);
  return c.json(
    withDemo({
      session,
      profile: {
        firstName: MARIA_SANTOS.firstName,
        middleName: MARIA_SANTOS.middleName,
        lastName: MARIA_SANTOS.lastName,
        suffix: MARIA_SANTOS.suffix,
        birthDate: MARIA_SANTOS.birthDate,
        isMinor: false,
      },
    }),
  );
});

demo.post("/verify", (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (!sessionId) return c.json(withDemo({ error: "Missing session." }), 401);

  const session = getSession(sessionId);
  if (!session) return c.json(withDemo({ error: "Session expired or invalid." }), 401);

  markSessionVerified(sessionId, "DEMO-EVERIFY-REF-001");
  demoState.verified = true;
  demoSubmission.status = "IDENTITY_VERIFIED";

  return c.json(
    withDemo({
      verified: true,
      verificationRef: "DEMO-EVERIFY-REF-001",
      verifiedAt: new Date().toISOString(),
    }),
  );
});

demo.get("/submission", (c) => {
  const submission = {
    ...demoSubmission,
    status: demoState.consentAccepted
      ? "FULLY_SIGNED"
      : demoState.verified
        ? "CONSENT_PENDING"
        : demoSubmission.status,
    coAuthors: [
      {
        name: "Juan Dela Cruz",
        institution: "University of the Philippines Diliman",
        consentStatus: demoState.consentAccepted ? "accepted" : "pending",
      },
    ],
  };
  return c.json(withDemo({ submission }));
});

demo.post("/coauthor/invite", async (c) => {
  const body = (await c.req.json<{ phoneNumber?: string }>().catch(() => null)) ?? {};
  const phone = body.phoneNumber ?? "+639189876543";
  const sms = await adapters.emessage.pushSms(
    phone,
    `e-Innovation: Juan Dela Cruz, you are invited to co-author "${demoSubmission.title}". Open the app to consent. (Demo)`,
  );
  return c.json(
    withDemo({
      invited: { name: "Juan Dela Cruz", phoneNumber: phone },
      sms,
      inviteToken: "demo-invite-juan",
    }),
  );
});

demo.post("/consent", (c) => {
  demoState.consentAccepted = true;
  demoSubmission.status = "FULLY_SIGNED";
  demoSubmission.consentEvents.push({
    id: "consent-demo-juan-001",
    actorRef: "juan-dela-cruz-ref",
    packageDigest: demoSubmission.packageDigest,
    agreementVersion: demoSubmission.agreementVersion,
    decision: "accept",
    verificationRef: "DEMO-EVERIFY-REF-COAUTHOR",
    timestamp: new Date().toISOString(),
    previousEventHash: null,
    eventHash: "demo-consent-event-hash",
  });

  return c.json(
    withDemo({
      accepted: true,
      coAuthor: "Juan Dela Cruz",
      status: "FULLY_SIGNED",
      message: "Co-author consent recorded (local demo — no blockchain).",
    }),
  );
});

demo.post("/school/endorse", (c) => {
  demoState.schoolEndorsed = true;
  demoSubmission.status = "ENDORSED";
  demoSubmission.schoolReviews.push({
    id: "school-review-demo-001",
    institution: "University of the Philippines Diliman",
    reviewerRef: "up-diliman-reviewer-ref",
    outcome: "endorse",
    reason: "Strong community impact potential; methodology sound.",
    timestamp: new Date().toISOString(),
  });

  return c.json(
    withDemo({
      endorsed: true,
      institution: "University of the Philippines Diliman",
      status: "ENDORSED",
      message: "School endorsement recorded.",
    }),
  );
});

demo.get("/ereport/case", (c) => {
  const sanitized = stripComplainantPii(ereportCaseRaw);
  return c.json(
    withDemo({
      case: sanitized,
      region: "CALABARZON",
      matchHint:
        "Advisory-only match candidate for flood monitoring IoT research.",
    }),
  );
});

demo.post("/match", (c) => {
  demoState.matchApproved = true;
  demoSubmission.status = "MATCH_CANDIDATE";
  demoSubmission.match = {
    caseNumber: ereportCaseRaw.case_number,
    approvedBy: "dost-reviewer-ref",
    approvedAt: new Date().toISOString(),
    advisoryExplanation:
      "Research topic aligns with open flooding case in CALABARZON (complainant PII stripped).",
  };

  return c.json(
    withDemo({
      approved: true,
      caseNumber: ereportCaseRaw.case_number,
      status: "MATCH_CANDIDATE",
      message: "Match approved for outreach (advisory only).",
    }),
  );
});

demo.post("/outreach/respond", (c) => {
  demoState.outreachConfirmed = true;
  demoSubmission.status = "PUBLISHED";
  demoSubmission.outreach = {
    notifiedAt: new Date().toISOString(),
    authorResponse: "accept",
    authorRespondedAt: new Date().toISOString(),
    schoolConfirmed: true,
    schoolConfirmedAt: new Date().toISOString(),
    lguConfirmed: true,
    lguContactRef: "lgu-calabarzon-demo",
    lguConfirmedAt: new Date().toISOString(),
    prototypeLink: demoSubmission.demoUrl,
    technicalSummary:
      "Deployable sensor kit with barangay training module; estimated PHP 3,500 per node.",
    outreachOptIn: true,
  };
  demoSubmission.publication = {
    publishedAt: new Date().toISOString(),
    withdrawnAt: null,
    authorPublicationConsent: true,
    schoolNameDisplayConsent: true,
    lguConfirmation: true,
    approvedSummary: galleryEntry.approvedSummary,
    displayAuthors: galleryEntry.displayAuthors,
    integrityReceiptRef: galleryEntry.integrityReceiptRef,
  };

  return c.json(
    withDemo({
      authorResponse: "accept",
      schoolConfirmed: true,
      lguConfirmed: true,
      status: "PUBLISHED",
      message: "Stakeholders confirmed interest in pilot deployment (demo).",
    }),
  );
});

demo.get("/gallery", (c) =>
  c.json(
    withDemo({
      entries: [galleryEntry],
      entry: galleryEntry,
      message: "Published gallery entry (local demo).",
    }),
  ),
);

demo.get("/consent/package", (c) =>
  c.json(
    withDemo({
      localOnly: true,
      message: "Fixture-backed consent package (local-only demo, no blockchain).",
      packageDigest: demoSubmission.packageDigest,
      authors: [
        { ref: "maria-santos-ref", name: "Maria Santos", role: "lead" },
        { ref: "juan-dela-cruz-ref", name: "Juan Dela Cruz", role: "co-author" },
      ],
      title: demoSubmission.title,
      institution: demoSubmission.institution,
      status: demoState.consentAccepted ? "FULLY_SIGNED" : "CONSENT_PENDING",
    }),
  ),
);

demo.get("/ereport/matches", (c) =>
  c.json(
    withDemo({
      localOnly: true,
      message: "Fixture-backed eReport match candidates (local-only demo, no blockchain).",
      candidates: [
        {
          caseNumber: ereportCaseRaw.case_number,
          subject: ereportCaseRaw.subject,
          region: "CALABARZON",
          matchScore: "advisory-only",
        },
      ],
    }),
  ),
);

export default demo;
