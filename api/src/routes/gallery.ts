import { Hono } from "hono";
import { getSession } from "../lib/sessions.js";
import * as store from "../lib/submissions.js";

const gallery = new Hono();

gallery.get("/", (c) => {
  const sector = c.req.query("sector") ?? undefined;
  const region = c.req.query("region") ?? undefined;
  const institution = c.req.query("institution") ?? undefined;
  const q = c.req.query("q")?.toLowerCase();

  let entries = store.listGalleryEntries({ sector, region, institution });
  if (q) {
    entries = entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.approvedSummary.toLowerCase().includes(q) ||
        e.sectorTags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  return c.json({
    entries,
    note: "Metadata only — no PDFs or complainant data.",
  });
});

gallery.get("/:id", (c) => {
  const id = c.req.param("id");
  const entry = store.listGalleryEntries().find((e) => e.id === id);
  if (!entry) return c.json({ error: "Published entry not found." }, 404);
  return c.json({ entry });
});

gallery.post("/:submissionId/consent", async (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (!sessionId) return c.json({ error: "Missing session." }, 401);
  const session = getSession(sessionId);
  if (!session?.verified) return c.json({ error: "Verified session required." }, 403);

  const submissionId = c.req.param("submissionId");
  const body = await c.req.json<{
    authorPublicationConsent?: boolean;
    schoolNameDisplayConsent?: boolean;
    lguConfirmation?: boolean;
    approvedSummary?: string;
    displayAuthors?: string[];
  }>();

  const record = store.getSubmission(submissionId);
  if (!record) return c.json({ error: "Submission not found." }, 404);

  const result = store.setPublicationConsent(submissionId, session.userRef, {
    authorPublicationConsent: Boolean(body.authorPublicationConsent),
    schoolNameDisplayConsent: Boolean(body.schoolNameDisplayConsent),
    lguConfirmation: Boolean(body.lguConfirmation),
    approvedSummary: body.approvedSummary ?? record.abstract,
    displayAuthors: body.displayAuthors ?? record.authorNames,
  });
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({ publication: result.publication });
});

gallery.post("/:submissionId/publish", async (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (!sessionId) return c.json({ error: "Missing session." }, 401);
  const session = getSession(sessionId);
  if (!session) return c.json({ error: "Invalid session." }, 401);

  const submissionId = c.req.param("submissionId");
  const record = store.getSubmission(submissionId);
  if (!record || record.leadAuthorRef !== session.userRef) {
    return c.json({ error: "Only lead author may publish." }, 403);
  }

  const result = store.publishSubmission(submissionId);
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({ status: result.status, publishedAt: result.publication?.publishedAt });
});

gallery.post("/:submissionId/withdraw", async (c) => {
  const sessionId = c.req.header("X-Session-Id");
  if (!sessionId) return c.json({ error: "Missing session." }, 401);
  const session = getSession(sessionId);
  if (!session) return c.json({ error: "Invalid session." }, 401);

  const submissionId = c.req.param("submissionId");
  const result = store.withdrawPublication(submissionId, session.userRef);
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({
    status: result.status,
    withdrawnAt: result.publication?.withdrawnAt,
    note: "Audit trail preserved; public visibility removed.",
  });
});

export default gallery;
