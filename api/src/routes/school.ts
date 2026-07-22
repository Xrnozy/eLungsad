import { Hono } from "hono";
import { requireReviewer } from "../lib/reviewers.js";
import * as store from "../lib/submissions.js";

const school = new Hono();

school.get("/submissions", (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["school"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const records = store
    .listSubmissionsByInstitution(reviewer.institution)
    .filter((r) =>
      ["SCHOOL_REVIEW", "FULLY_SIGNED", "ENDORSED", "RETURNED", "REJECTED"].includes(r.status),
    );

  return c.json({
    institution: reviewer.institution,
    submissions: records.map((r) => ({
      ...store.toPublicView(r),
      consentEvents: r.consentEvents.map((e) => ({
        actorRef: e.actorRef,
        decision: e.decision,
        timestamp: e.timestamp,
      })),
      demoUrl: r.demoUrl,
      integrityReceiptRef: r.packageDigest.slice(0, 16),
    })),
  });
});

school.post("/submissions/:id/review", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["school"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const id = c.req.param("id");
  const body = await c.req.json<{
    outcome?: "endorse" | "return" | "reject" | "dispute_affiliation";
    reason?: string;
  }>();

  if (!body.outcome || !body.reason?.trim()) {
    return c.json({ error: "outcome and reason are required." }, 400);
  }

  const result = store.addSchoolReview(id, {
    institution: reviewer.institution,
    reviewerRef: reviewer.reviewerRef,
    outcome: body.outcome,
    reason: body.reason,
  });
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({
    status: result.status,
    schoolReviews: result.schoolReviews,
  });
});

export default school;
