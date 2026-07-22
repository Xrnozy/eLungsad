import type { ApiHeaders } from "../lib/api";
import { SIMULATION_DELAY_MS } from "./config";
import { ereportCase } from "./seed";
import * as store from "./store";

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, SIMULATION_DELAY_MS));
}

function parsePath(path: string): { pathname: string; search: URLSearchParams } {
  const url = path.startsWith("http") ? new URL(path) : new URL(path, "http://sim.local");
  return { pathname: url.pathname, search: url.searchParams };
}

function parseReviewer(headers?: ApiHeaders) {
  return {
    role: headers?.["X-Reviewer-Role"] ?? "school",
    institution: headers?.["X-Reviewer-Institution"] ?? "Demo State University",
    reviewerRef: headers?.["X-Reviewer-Ref"] ?? "sim-reviewer",
  };
}

async function routeGet(
  pathname: string,
  search: URLSearchParams,
  sessionId?: string,
  headers?: ApiHeaders,
): Promise<unknown> {
  if (pathname === "/config/public") {
    return { liveApiEnabled: false, demoMode: true, simulationMode: true };
  }

  if (pathname === "/health") {
    return { ok: true, service: "simulation", demoMode: true, timestamp: new Date().toISOString() };
  }

  if (pathname === "/auth/session") {
    const session = store.getSession(sessionId);
    if (!session) throw new Error("Session expired or invalid.");
    return { profile: store.sessionProfile(session) };
  }

  if (pathname === "/school/submissions") {
    const { institution } = parseReviewer(headers);
    const submissions = store.listByInstitution(institution).map((r) => ({
      ...store.toPublicView(r),
      demoUrl: r.demoUrl,
    }));
    return { institution, submissions };
  }

  if (pathname === "/matching/candidates") {
    return {
      candidates: store.listEndorsed().map((r) => ({
        id: r.id,
        title: r.title,
        abstract: r.abstract,
        institution: r.institution,
        region: r.region,
        sectorTags: r.sectorTags,
        status: r.status,
        demoData: true,
      })),
    };
  }

  if (pathname === "/matching/ereport/reports") {
    return {
      demoData: true,
      reports: [
        {
          caseNumber: ereportCase.caseNumber,
          subject: ereportCase.subject,
          status: ereportCase.status,
          formattedStatus: ereportCase.formattedStatus,
          message: ereportCase.message,
          piiStripped: true,
        },
      ],
      advisory: "Complainant PII stripped before display.",
    };
  }

  if (pathname === "/gallery") {
    return {
      entries: store.listGallery({
        sector: search.get("sector") ?? undefined,
        region: search.get("region") ?? undefined,
        q: search.get("q") ?? undefined,
      }),
      note: "Metadata only — simulation store.",
    };
  }

  const livenessMatch = pathname.match(/^\/liveness\/result\/(.+)$/);
  if (livenessMatch) {
    return { successful: true, status: "passed", confidenceScore: 0.99 };
  }

  throw new Error(`Simulation: unknown GET ${pathname}`);
}

async function routePost(
  pathname: string,
  body: unknown,
  sessionId?: string,
  headers?: ApiHeaders,
): Promise<unknown> {
  const data = (body ?? {}) as Record<string, unknown>;

  if (pathname === "/demo/auth/sign-in" || pathname === "/auth/egov/exchange") {
    const session = store.createSession();
    return {
      session: { sessionId: session.sessionId, userRef: session.userRef, role: session.role, expiresAt: session.expiresAt },
      profile: {
        firstName: session.firstName,
        middleName: session.middleName,
        lastName: session.lastName,
        suffix: session.suffix,
        birthDate: session.birthDate,
        isMinor: session.isMinor,
        guardianConsentGranted: session.guardianConsentGranted,
      },
      demoMode: true,
    };
  }

  if (pathname === "/demo/verify" || pathname === "/identity/verify") {
    const session = store.getSession(sessionId);
    if (!session) throw new Error("Session expired or invalid.");
    store.markVerified(sessionId!, "SIM-EVERIFY-001");
    return { verified: true, verificationRef: "SIM-EVERIFY-001", verifiedAt: new Date().toISOString() };
  }

  if (pathname === "/auth/guardian-consent") {
    store.markGuardianConsent(sessionId!);
    return { guardianConsentGranted: true, guardianConsentAt: new Date().toISOString() };
  }

  if (pathname === "/liveness/session") {
    const token = store.createLivenessToken(sessionId);
    return {
      url: `${window.location.origin}/student/liveness/callback?token=${token}`,
      token,
      apiMode: "simulation",
    };
  }

  if (pathname === "/ai/suggest-tags") {
    const title = String(data.title ?? "");
    const abstract = String(data.abstract ?? "");
    const suggestions = ["disaster", "urban", "iot"].filter(
      (t) => title.toLowerCase().includes(t) || abstract.toLowerCase().includes(t),
    );
    return {
      suggestions: suggestions.length ? suggestions : ["disaster", "urban", "iot"],
      apiMode: "simulation",
    };
  }

  if (pathname === "/submissions/freeze") {
    const session = store.getSession(sessionId);
    if (!session?.verified) throw new Error("Complete identity verification first.");
    const record = store.freezeSubmission(session, {
      title: String(data.title ?? ""),
      abstract: String(data.abstract ?? ""),
      authorNames: (data.authorNames as string[]) ?? [],
      institution: String(data.institution ?? ""),
      region: data.region as string | undefined,
      sectorTags: data.sectorTags as string[] | undefined,
      projectTypeTags: data.projectTypeTags as string[] | undefined,
      demoUrl: data.demoUrl as string | null | undefined,
      pdfDigest: String(data.pdfDigest ?? ""),
      pdfFileName: data.pdfFileName as string | null | undefined,
    });
    return {
      packageId: record.id,
      packageDigest: record.packageDigest,
      version: record.version,
      status: record.status,
      schoolSms: { sent: false, demoFallback: true },
    };
  }

  const inviteMatch = pathname.match(/^\/submissions\/([^/]+)\/invite$/);
  if (inviteMatch) {
    const session = store.getSession(sessionId);
    if (!session) throw new Error("Sign in first.");
    const { inviteToken, deepLink } = store.inviteCoAuthor(
      inviteMatch[1]!,
      String(data.label ?? ""),
      String(data.phoneNumber ?? ""),
    );
    return {
      invitationId: inviteToken,
      inviteToken,
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      deepLink,
      sms: { sent: false, demoFallback: true },
      message: "Neutral SMS simulated. Share deep link manually.",
    };
  }

  const schoolReviewMatch = pathname.match(/^\/school\/submissions\/([^/]+)\/review$/);
  if (schoolReviewMatch) {
    const { institution, reviewerRef } = parseReviewer(headers);
    const record = store.addSchoolReview(schoolReviewMatch[1]!, {
      institution,
      reviewerRef,
      outcome: String(data.outcome ?? ""),
      reason: String(data.reason ?? ""),
    });
    return { status: record.status, schoolReviews: record.schoolReviews };
  }

  const explainMatch = pathname.match(/^\/matching\/([^/]+)\/explain$/);
  if (explainMatch) {
    const record = store.getState().submissions[explainMatch[1]!];
    return {
      advisory: true,
      explanation: `Advisory (simulated): "${record?.title ?? "Research"}" aligns with eReport case ${data.caseNumber} — both address flood monitoring near public infrastructure in CALABARZON. Human reviewer must approve.`,
      apiMode: "simulation",
      note: "AI output is advisory only.",
    };
  }

  const approveMatch = pathname.match(/^\/matching\/([^/]+)\/approve$/);
  if (approveMatch) {
    const { reviewerRef } = parseReviewer(headers);
    const record = store.approveMatch(
      approveMatch[1]!,
      String(data.caseNumber ?? ""),
      reviewerRef,
      data.advisoryExplanation as string | undefined,
    );
    return { status: record.status, match: record.match };
  }

  const notifyMatch = pathname.match(/^\/outreach\/([^/]+)\/notify$/);
  if (notifyMatch) {
    store.notifyOutreach(notifyMatch[1]!);
    return { ok: true, sms: { sent: false, demoFallback: true } };
  }

  const contactSchoolMatch = pathname.match(/^\/outreach\/([^/]+)\/contact-school$/);
  if (contactSchoolMatch) {
    const record = store.contactSchoolAboutImplementation(contactSchoolMatch[1]!);
    return { status: record.status, outreach: record.outreach };
  }

  const stakeholderMatch = pathname.match(/^\/outreach\/([^/]+)\/stakeholder-confirm$/);
  if (stakeholderMatch) {
    const { role, reviewerRef } = parseReviewer(headers);
    const record = store.confirmStakeholder(
      stakeholderMatch[1]!,
      role === "school" ? "school" : "lgu",
      reviewerRef,
    );
    return { status: record.status, outreach: record.outreach };
  }

  const evaluateMatch = pathname.match(/^\/outreach\/([^/]+)\/evaluate$/);
  if (evaluateMatch) {
    const { reviewerRef } = parseReviewer(headers);
    const record = store.recordEvaluation(
      evaluateMatch[1]!,
      reviewerRef,
      (data.scores as Record<string, number>) ?? {},
      String(data.findings ?? ""),
    );
    return { status: record.status, evaluation: record.evaluation };
  }

  const publishMatch = pathname.match(/^\/outreach\/([^/]+)\/publish-gallery$/);
  if (publishMatch) {
    const { record } = store.publishToGallery(
      publishMatch[1]!,
      String(data.approvedSummary ?? ""),
    );
    return {
      status: record.status,
      publishedAt: record.publication?.publishedAt,
      note: "Agency gallery approval (simulation).",
    };
  }

  throw new Error(`Simulation: unknown POST ${pathname}`);
}

async function routeDelete(pathname: string, sessionId?: string): Promise<unknown> {
  if (pathname === "/auth/session") {
    if (sessionId) store.deleteSession(sessionId);
    return { ok: true };
  }
  throw new Error(`Simulation: unknown DELETE ${pathname}`);
}

export async function simulationGet<T>(
  path: string,
  sessionId?: string,
  extraHeaders?: ApiHeaders,
): Promise<T> {
  await delay();
  const { pathname, search } = parsePath(path);
  return routeGet(pathname, search, sessionId, extraHeaders) as Promise<T>;
}

export async function simulationPost<T>(
  path: string,
  body: unknown,
  sessionId?: string,
  extraHeaders?: ApiHeaders,
): Promise<T> {
  await delay();
  const { pathname } = parsePath(path);
  return routePost(pathname, body, sessionId, extraHeaders) as Promise<T>;
}

export async function simulationDelete<T>(path: string, sessionId?: string): Promise<T> {
  await delay();
  const { pathname } = parsePath(path);
  return routeDelete(pathname, sessionId) as Promise<T>;
}

export async function simulationFetch(input: string, init?: RequestInit): Promise<Response> {
  await delay();
  const method = (init?.method ?? "GET").toUpperCase();
  const headers = init?.headers as Record<string, string> | undefined;
  const sessionId = headers?.["X-Session-Id"];
  const extraHeaders = headers as ApiHeaders | undefined;
  const { pathname } = parsePath(input);

  try {
    let data: unknown;
    if (method === "GET") {
      const { search } = parsePath(input);
      data = await routeGet(pathname, search, sessionId, extraHeaders);
    } else if (method === "POST") {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      data = await routePost(pathname, body, sessionId, extraHeaders);
    } else if (method === "DELETE") {
      data = await routeDelete(pathname, sessionId);
    } else {
      return new Response(JSON.stringify({ error: `Unsupported method ${method}` }), { status: 405 });
    }
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Simulation error";
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
