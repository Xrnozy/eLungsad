import type {
  GalleryEntry,
  SubmissionPublicView,
  SubmissionRecord,
  SubmissionStatus,
} from "@e-innovation/contracts";
import {
  createGalleryEntryFromSubmission,
  createPreseededSubmission,
  MARIA_SANTOS,
  PRESEED_SUBMISSION_ID,
} from "./seed";

const STORAGE_KEY = "einnovation.simulation.v1";

export type SimSession = {
  sessionId: string;
  userRef: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  birthDate: string;
  isMinor: boolean;
  guardianConsentGranted: boolean;
  verified: boolean;
  verificationRef: string | null;
  verifiedAt: string | null;
  role: "student" | "coauthor";
  expiresAt: string;
};

export type SimState = {
  sessions: Record<string, SimSession>;
  submissions: Record<string, SubmissionRecord>;
  gallery: GalleryEntry[];
  livenessTokens: Record<string, { sessionId?: string }>;
};

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function digestPackage(input: {
  title: string;
  abstract: string;
  authorNames: string[];
  institution: string;
  pdfDigest: string;
  version: number;
}): string {
  const raw = JSON.stringify(input);
  let hash = 0;
  for (let i = 0; i < raw.length; i++) hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  return `sim-digest-${hash.toString(16)}`;
}

function defaultState(): SimState {
  const preseed = createPreseededSubmission();
  return {
    sessions: {},
    submissions: { [preseed.id]: preseed },
    gallery: [],
    livenessTokens: {},
  };
}

let memory = loadState();

function loadState(): SimState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as SimState;
    if (!parsed.submissions?.[PRESEED_SUBMISSION_ID]) {
      parsed.submissions = {
        ...defaultState().submissions,
        ...parsed.submissions,
      };
    }
    return parsed;
  } catch {
    return defaultState();
  }
}

function saveState(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
}

function getSubmission(id: string): SubmissionRecord | null {
  return memory.submissions[id] ?? null;
}

function setSubmission(record: SubmissionRecord): void {
  memory.submissions[record.id] = record;
  record.updatedAt = nowIso();
  saveState();
}

function transition(
  record: SubmissionRecord,
  newStatus: SubmissionStatus,
  reason?: string,
): void {
  record.status = newStatus;
  record.transitions.push({
    actorRef: "simulation",
    role: "system",
    timestamp: nowIso(),
    previousStatus: record.transitions.at(-1)?.newStatus ?? null,
    newStatus,
    reason,
  });
}

export function toPublicView(record: SubmissionRecord): SubmissionPublicView {
  const accepted = record.consentEvents.filter((e) => e.decision === "accept").length;
  return {
    id: record.id,
    title: record.title,
    abstract: record.abstract,
    authorNames: record.authorNames,
    institution: record.institution,
    packageDigest: record.packageDigest,
    agreementVersion: record.agreementVersion,
    pdfDigest: record.pdfDigest,
    pdfFileName: record.pdfFileName,
    status: record.status,
    consentSummary: {
      totalAuthors: record.authorNames.length,
      accepted,
      disputed: record.consentEvents.some((e) => e.decision === "dispute"),
    },
    version: record.version,
  };
}

// ── Sessions ─────────────────────────────────────────────

export function createSession(profile = MARIA_SANTOS): SimSession {
  const sessionId = `sim-session-${crypto.randomUUID()}`;
  const session: SimSession = {
    sessionId,
    userRef: profile.egovUniqid,
    firstName: profile.firstName,
    middleName: profile.middleName,
    lastName: profile.lastName,
    suffix: profile.suffix,
    birthDate: profile.birthDate,
    isMinor: false,
    guardianConsentGranted: false,
    verified: false,
    verificationRef: null,
    verifiedAt: null,
    role: "student",
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };
  memory.sessions[sessionId] = session;
  saveState();
  return session;
}

export function getSession(sessionId: string | undefined): SimSession | null {
  if (!sessionId) return null;
  const session = memory.sessions[sessionId];
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() < Date.now()) {
    delete memory.sessions[sessionId];
    saveState();
    return null;
  }
  return session;
}

export function deleteSession(sessionId: string): void {
  delete memory.sessions[sessionId];
  saveState();
}

export function sessionProfile(session: SimSession) {
  return {
    userRef: session.userRef,
    firstName: session.firstName,
    lastName: session.lastName,
    isMinor: session.isMinor,
    guardianConsentGranted: session.guardianConsentGranted,
    verified: session.verified,
    verificationRef: session.verificationRef,
  };
}

export function markVerified(sessionId: string, ref = "SIM-EVERIFY-001"): SimSession | null {
  const session = getSession(sessionId);
  if (!session) return null;
  session.verified = true;
  session.verificationRef = ref;
  session.verifiedAt = nowIso();
  saveState();
  return session;
}

export function markGuardianConsent(sessionId: string): SimSession | null {
  const session = getSession(sessionId);
  if (!session) return null;
  session.guardianConsentGranted = true;
  saveState();
  return session;
}

// ── Submissions ────────────────────────────────────────────

export function freezeSubmission(
  session: SimSession,
  body: {
    title: string;
    abstract: string;
    authorNames: string[];
    institution: string;
    region?: string;
    sectorTags?: string[];
    projectTypeTags?: string[];
    demoUrl?: string | null;
    pdfDigest: string;
    pdfFileName?: string | null;
  },
): SubmissionRecord {
  const id = newId("sub");
  const version = 1;
  const packageDigest = digestPackage({
    title: body.title,
    abstract: body.abstract,
    authorNames: body.authorNames,
    institution: body.institution,
    pdfDigest: body.pdfDigest,
    version,
  });
  const now = nowIso();
  const record: SubmissionRecord = {
    id,
    version,
    leadAuthorRef: session.userRef,
    title: body.title,
    abstract: body.abstract,
    authorNames: body.authorNames,
    institution: body.institution,
    region: body.region ?? "Region IV-A",
    sectorTags: body.sectorTags ?? [],
    projectTypeTags: body.projectTypeTags ?? [],
    demoUrl: body.demoUrl ?? null,
    pdfDigest: body.pdfDigest,
    pdfFileName: body.pdfFileName ?? null,
    agreementVersion: "2026.1-demo",
    packageDigest,
    status: "DOST_REVIEW",
    transitions: [],
    consentEvents: body.authorNames.map((_, i) => ({
      id: `consent-${id}-${i}`,
      actorRef: i === 0 ? session.userRef : `coauthor-${i}`,
      packageDigest,
      agreementVersion: "2026.1-demo",
      decision: "accept" as const,
      verificationRef: `SIM-VERIFY-${i}`,
      timestamp: now,
      previousEventHash: i > 0 ? `consent-${id}-${i - 1}` : null,
      eventHash: `hash-${id}-${i}`,
    })),
    invitations: [],
    schoolReviews: [],
    match: null,
    outreach: null,
    evaluation: null,
    publication: null,
    frozenAt: now,
    createdAt: now,
    updatedAt: now,
  };
  setSubmission(record);
  return record;
}

export function inviteCoAuthor(
  submissionId: string,
  label: string,
  phoneNumber: string,
): { inviteToken: string; deepLink: string } {
  const record = getSubmission(submissionId);
  if (!record) throw new Error("Submission not found.");
  const inviteToken = `invite-${crypto.randomUUID().slice(0, 12)}`;
  record.invitations.push({
    id: newId("inv"),
    inviteToken,
    label,
    phoneNumber,
    invitedUserRef: null,
    used: false,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    createdAt: nowIso(),
  });
  setSubmission(record);
  return {
    inviteToken,
    deepLink: `einnovation://consent?token=${inviteToken}`,
  };
}

export function listByInstitution(institution: string): SubmissionRecord[] {
  const norm = institution.trim().toLowerCase();
  return Object.values(memory.submissions).filter(
    (s) =>
      s.institution.trim().toLowerCase() === norm &&
      ["SCHOOL_REVIEW", "RETURNED"].includes(s.status),
  );
}

export function listAgencyCandidates(): SubmissionRecord[] {
  return Object.values(memory.submissions).filter((s) =>
    [
      "DOST_REVIEW",
      "MATCH_CANDIDATE",
      "OUTREACH_PENDING",
      "AUTHOR_INTERESTED",
      "SCHOOL_REVIEW",
      "STAKEHOLDER_CONFIRMED",
      "PROTOTYPE_REVIEW",
      "PILOT_RECOMMENDED",
      "IMPLEMENTED",
      "PUBLISHED",
    ].includes(s.status),
  );
}

export function addSchoolReview(
  submissionId: string,
  input: { institution: string; reviewerRef: string; outcome: string; reason: string },
): SubmissionRecord {
  const record = getSubmission(submissionId);
  if (!record) throw new Error("Submission not found.");
  if (record.status !== "SCHOOL_REVIEW") {
    throw new Error("Submission is not awaiting school implementation response.");
  }
  record.schoolReviews.push({
    id: newId("review"),
    institution: input.institution,
    reviewerRef: input.reviewerRef,
    outcome: input.outcome as "endorse" | "return" | "reject",
    reason: input.reason,
    timestamp: nowIso(),
  });
  if (input.outcome === "endorse") {
    if (record.outreach) {
      record.outreach.schoolConfirmed = true;
      record.outreach.schoolConfirmedAt = nowIso();
    }
    transition(record, "STAKEHOLDER_CONFIRMED", input.reason);
    transition(record, "PROTOTYPE_REVIEW", "School confirmed implementation support");
  } else if (input.outcome === "return") {
    transition(record, "RETURNED", input.reason);
  } else {
    transition(record, "REJECTED", input.reason);
  }
  setSubmission(record);
  return record;
}

export function listEndorsed(): SubmissionRecord[] {
  return listAgencyCandidates();
}

export function approveMatch(
  submissionId: string,
  caseNumber: string,
  approvedBy: string,
  advisoryExplanation?: string,
): SubmissionRecord {
  const record = getSubmission(submissionId);
  if (!record) throw new Error("Submission not found.");
  if (record.status !== "DOST_REVIEW") {
    throw new Error("Submission is not awaiting DOST review.");
  }
  record.match = {
    caseNumber,
    approvedBy,
    approvedAt: nowIso(),
    advisoryExplanation,
  };
  transition(record, "MATCH_CANDIDATE", "eReport match approved");
  transition(record, "OUTREACH_PENDING", "Ready for outreach");
  record.outreach = {
    notifiedAt: null,
    authorResponse: "accept",
    authorRespondedAt: nowIso(),
    schoolConfirmed: false,
    schoolConfirmedAt: null,
    lguConfirmed: false,
    lguContactRef: null,
    lguConfirmedAt: null,
    prototypeLink: record.demoUrl,
    technicalSummary: "Simulated outreach record",
    outreachOptIn: true,
  };
  transition(record, "AUTHOR_INTERESTED", "Author accepted (simulated)");
  setSubmission(record);
  return record;
}

export function contactSchoolAboutImplementation(submissionId: string): SubmissionRecord {
  const record = getSubmission(submissionId);
  if (!record) throw new Error("Submission not found.");
  if (!["AUTHOR_INTERESTED", "OUTREACH_PENDING"].includes(record.status)) {
    throw new Error("Submission is not ready for school outreach.");
  }
  if (record.outreach) {
    record.outreach.notifiedAt = nowIso();
  }
  transition(record, "SCHOOL_REVIEW", "DOST contacted school about implementation support");
  setSubmission(record);
  return record;
}

export function notifyOutreach(submissionId: string): void {
  const record = getSubmission(submissionId);
  if (!record?.outreach) throw new Error("Submission not in outreach.");
  record.outreach.notifiedAt = nowIso();
  setSubmission(record);
}

export function confirmStakeholder(
  submissionId: string,
  role: "school" | "lgu",
  contactRef: string,
): SubmissionRecord {
  const record = getSubmission(submissionId);
  if (!record?.outreach) throw new Error("Submission not in outreach.");
  const now = nowIso();
  if (role === "school") {
    record.outreach.schoolConfirmed = true;
    record.outreach.schoolConfirmedAt = now;
  } else {
    record.outreach.lguConfirmed = true;
    record.outreach.lguConfirmedAt = now;
    record.outreach.lguContactRef = contactRef;
  }
  if (record.outreach.schoolConfirmed && record.outreach.lguConfirmed) {
    transition(record, "STAKEHOLDER_CONFIRMED");
    transition(record, "PROTOTYPE_REVIEW");
  }
  setSubmission(record);
  return record;
}

export function recordEvaluation(
  submissionId: string,
  reviewerRef: string,
  scores: Record<string, number>,
  findings: string,
): SubmissionRecord {
  const record = getSubmission(submissionId);
  if (!record) throw new Error("Submission not found.");
  record.evaluation = {
    reviewerRef,
    rubricVersion: "2026.1-demo",
    scores,
    findings,
    recommendation: "PILOT_RECOMMENDED",
    timestamp: nowIso(),
  };
  transition(record, "PILOT_RECOMMENDED", findings);
  transition(record, "IMPLEMENTED", "Pilot recommended");
  setSubmission(record);
  return record;
}

export function publishToGallery(
  submissionId: string,
  approvedSummary: string,
): { record: SubmissionRecord; entry: GalleryEntry } {
  const record = getSubmission(submissionId);
  if (!record) throw new Error("Submission not found.");
  const publishedAt = nowIso();
  record.publication = {
    publishedAt,
    withdrawnAt: null,
    authorPublicationConsent: true,
    schoolNameDisplayConsent: true,
    lguConfirmation: true,
    approvedSummary,
    displayAuthors: record.authorNames,
    integrityReceiptRef: record.packageDigest.slice(0, 16),
  };
  transition(record, "PUBLISHED", "Gallery publication");
  setSubmission(record);
  const entry = createGalleryEntryFromSubmission(record);
  memory.gallery = memory.gallery.filter((e) => e.id !== entry.id);
  memory.gallery.unshift(entry);
  saveState();
  return { record, entry };
}

export function listGallery(filters?: {
  sector?: string;
  region?: string;
  q?: string;
}): GalleryEntry[] {
  let entries = [...memory.gallery];
  if (filters?.sector) {
    const s = filters.sector.toLowerCase();
    entries = entries.filter((e) => e.sectorTags.some((t) => t.toLowerCase().includes(s)));
  }
  if (filters?.region) {
    const r = filters.region.toLowerCase();
    entries = entries.filter((e) => e.region.toLowerCase().includes(r));
  }
  if (filters?.q) {
    const q = filters.q.toLowerCase();
    entries = entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.approvedSummary.toLowerCase().includes(q) ||
        e.sectorTags.some((t) => t.toLowerCase().includes(q)),
    );
  }
  return entries;
}

// ── Liveness ───────────────────────────────────────────────

export function createLivenessToken(sessionId?: string): string {
  const token = `liveness-${crypto.randomUUID().slice(0, 12)}`;
  memory.livenessTokens[token] = { sessionId };
  saveState();
  return token;
}

export function resetSimulation(): void {
  memory = defaultState();
  saveState();
}

export function getState(): SimState {
  return memory;
}
