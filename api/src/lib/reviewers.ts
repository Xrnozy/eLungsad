import { env } from "../env.js";

export type ReviewerRole = "school" | "dost" | "lgu";

export type ReviewerContext = {
  role: ReviewerRole;
  institution: string;
  reviewerRef: string;
};

const DEFAULT_SECRET = "demo-reviewer";

export function parseReviewerContext(headers: Headers): ReviewerContext | null {
  const role = headers.get("X-Reviewer-Role") as ReviewerRole | null;
  const institution = headers.get("X-Reviewer-Institution");
  const secret = headers.get("X-Reviewer-Secret");
  const reviewerRef = headers.get("X-Reviewer-Ref") ?? "reviewer-demo";

  if (!role || !institution) return null;
  if (!["school", "dost", "lgu"].includes(role)) return null;

  const expected = env.MOCK_REVIEWER_SECRET ?? DEFAULT_SECRET;
  if (secret !== expected) return null;

  return { role, institution, reviewerRef };
}

export function requireReviewer(
  headers: Headers,
  allowed: ReviewerRole[],
): ReviewerContext | { error: string; status: 401 | 403 } {
  const ctx = parseReviewerContext(headers);
  if (!ctx) {
    return { error: "Invalid or missing reviewer credentials.", status: 401 };
  }
  if (!allowed.includes(ctx.role)) {
    return { error: "Reviewer role not permitted for this action.", status: 403 };
  }
  return ctx;
}
