import { Hono } from "hono";
import * as adapters from "../adapters/index.js";
import { env } from "../env.js";
import {
  sanitizeEreportDetail,
  sanitizeEreportListItem,
} from "../lib/ereport-sanitize.js";
import { requireReviewer } from "../lib/reviewers.js";
import * as store from "../lib/submissions.js";

const matching = new Hono();

matching.get("/ereport/report-types", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost", "lgu"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const types = await adapters.ereport.listReportTypes();
  if (types.data.length === 0) {
    return c.json({
      demoData: true,
      types: [
        { code: "FLOOD", name: "Flood / Water (fixture)" },
        { code: "HEALTH", name: "Health (fixture)" },
      ],
    });
  }

  return c.json({
    types: types.data.map((t) => ({
      code: t.attributes.code,
      name: t.attributes.name,
    })),
  });
});

matching.get("/ereport/reports", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost", "lgu"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const reports = await adapters.ereport.listReports();
  if (reports.data.length === 0) {
    return c.json({
      demoData: true,
      reports: [
        {
          caseNumber: env.HARNESS_EREPORT_CASE_NUMBER ?? "PFM-DEMO-0001",
          subject: "Community flood monitoring (fixture)",
          status: "open",
          formattedStatus: "Open",
          piiStripped: true,
        },
      ],
    });
  }

  return c.json({
    reports: reports.data.map(sanitizeEreportListItem),
    advisory: "Complainant PII stripped before display.",
  });
});

matching.get("/ereport/reports/:caseNumber", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost", "lgu"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const caseNumber = c.req.param("caseNumber");

  try {
    const detail = await adapters.ereport.getReportByCaseNumber(caseNumber);
    return c.json({ report: sanitizeEreportDetail(detail) });
  } catch {
    return c.json({
      demoData: true,
      report: {
        caseNumber,
        subject: "Fixture report for matching",
        message: "Sanitized case narrative without complainant identifiers.",
        status: "open",
        formattedStatus: "Open",
        piiStripped: true,
      },
    });
  }
});

matching.get("/candidates", (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost", "lgu"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const sector = c.req.query("sector");
  const region = c.req.query("region");

  let candidates = store.listEndorsedSubmissions().filter((s) =>
    ["ENDORSED", "MATCH_CANDIDATE"].includes(s.status),
  );

  if (sector) {
    candidates = candidates.filter((s) =>
      s.sectorTags.some((t) => t.toLowerCase().includes(sector.toLowerCase())),
    );
  }
  if (region) {
    candidates = candidates.filter((s) =>
      s.region.toLowerCase().includes(region.toLowerCase()),
    );
  }

  return c.json({
    candidates: candidates.map((r) => ({
      id: r.id,
      title: r.title,
      abstract: r.abstract,
      institution: r.institution,
      region: r.region,
      sectorTags: r.sectorTags,
      status: r.status,
      demoData: r.demoData ?? false,
    })),
  });
});

matching.post("/:submissionId/explain", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost", "lgu"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const submissionId = c.req.param("submissionId");
  const body = await c.req.json<{ caseNumber?: string; caseSummary?: string }>();
  const record = store.getSubmission(submissionId);
  if (!record) return c.json({ error: "Submission not found." }, 404);

  const prompt = `Advisory only: explain why this endorsed student research might relate to a sanitized public report.
Research title: ${record.title}
Research abstract: ${record.abstract}
Report case: ${body.caseNumber ?? "unknown"}
Sanitized report summary: ${body.caseSummary ?? "not provided"}
Keep response brief and label uncertainty.`;

  try {
    const response = await adapters.egovai.generateAssistantResponse(prompt, "PH");
    return c.json({
      advisory: true,
      explanation: response.data,
      sessionId: response.session_id,
      note: "AI output is advisory only; human must approve any match.",
    });
  } catch (err) {
    return c.json({
      advisory: false,
      explanation: null,
      error: err instanceof Error ? err.message : "AI unavailable",
      note: "Deterministic filters remain usable without AI.",
    });
  }
});

matching.post("/:submissionId/approve", async (c) => {
  const reviewer = requireReviewer(c.req.raw.headers, ["dost"]);
  if ("error" in reviewer) return c.json({ error: reviewer.error }, reviewer.status);

  const submissionId = c.req.param("submissionId");
  const body = await c.req.json<{ caseNumber?: string; advisoryExplanation?: string }>();
  if (!body.caseNumber?.trim()) {
    return c.json({ error: "caseNumber is required." }, 400);
  }

  const result = store.approveMatch(submissionId, {
    caseNumber: body.caseNumber,
    approvedBy: reviewer.reviewerRef,
    advisoryExplanation: body.advisoryExplanation,
  });
  if ("error" in result) return c.json({ error: result.error }, 400);

  return c.json({
    status: result.status,
    match: result.match,
    note: "Only case number reference stored; eReport remains source of truth.",
  });
});

export default matching;
