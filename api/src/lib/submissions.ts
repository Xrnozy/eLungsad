import { createHash, randomBytes } from "node:crypto";
import {
  AGREEMENT_VERSION,
  type ConsentEvent,
  type CoAuthorInvitation,
  type GalleryEntry,
  type MatchRecord,
  type OutreachRecord,
  type PrototypeEvaluation,
  type PublicationRecord,
  type SchoolReviewRecord,
  type StatusTransition,
  type SubmissionPublicView,
  type SubmissionRecord,
  type SubmissionStatus,
} from "@e-innovation/contracts";
import { computeConsentEventHash, computePackageDigest } from "./digest.js";

// ponytail: in-memory Map — lost on restart; upgrade path: JSON file or DB
const submissions = new Map<string, SubmissionRecord>();
const inviteTokenIndex = new Map<string, string>();

function nowIso(): string {
  return new Date().toISOString();
}

function transition(
  record: SubmissionRecord,
  actorRef: string,
  role: string,
  newStatus: SubmissionStatus,
  reason?: string,
  reference?: string,
): void {
  record.transitions.push({
    actorRef,
    role,
    timestamp: nowIso(),
    previousStatus: record.status,
    newStatus,
    reason,
    reference,
  });
  record.status = newStatus;
  record.updatedAt = nowIso();
}

function appendConsentEvent(
  record: SubmissionRecord,
  input: {
    actorRef: string;
    decision: ConsentEvent["decision"];
    verificationRef: string;
  },
): ConsentEvent {
  const previousEventHash =
    record.consentEvents.length > 0
      ? record.consentEvents[record.consentEvents.length - 1]!.eventHash
      : null;
  const timestamp = nowIso();
  const eventHash = computeConsentEventHash({
    actorRef: input.actorRef,
    packageDigest: record.packageDigest,
    agreementVersion: record.agreementVersion,
    decision: input.decision,
    verificationRef: input.verificationRef,
    timestamp,
    previousEventHash,
  });
  const event: ConsentEvent = {
    id: randomBytes(8).toString("hex"),
    actorRef: input.actorRef,
    packageDigest: record.packageDigest,
    agreementVersion: record.agreementVersion,
    decision: input.decision,
    verificationRef: input.verificationRef,
    timestamp,
    previousEventHash,
    eventHash,
  };
  record.consentEvents.push(event);
  return event;
}

export function createSubmission(input: {
  leadAuthorRef: string;
  verificationRef: string;
  title: string;
  abstract: string;
  authorNames: string[];
  institution: string;
  region: string;
  sectorTags: string[];
  projectTypeTags: string[];
  demoUrl: string | null;
  pdfDigest: string;
  pdfFileName: string | null;
  agreementVersion: string;
}): SubmissionRecord {
  const id = `sub-${randomBytes(6).toString("hex")}`;
  const version = 1;
  const packageDigest = computePackageDigest({
    title: input.title,
    abstract: input.abstract,
    authorNames: input.authorNames,
    institution: input.institution,
    pdfDigest: input.pdfDigest,
    agreementVersion: input.agreementVersion,
    version,
  });

  const record: SubmissionRecord = {
    id,
    version,
    leadAuthorRef: input.leadAuthorRef,
    title: input.title,
    abstract: input.abstract,
    authorNames: input.authorNames,
    institution: input.institution,
    region: input.region,
    sectorTags: input.sectorTags,
    projectTypeTags: input.projectTypeTags,
    demoUrl: input.demoUrl,
    pdfDigest: input.pdfDigest,
    pdfFileName: input.pdfFileName,
    agreementVersion: input.agreementVersion,
    packageDigest,
    status: "CONSENT_PENDING",
    transitions: [],
    consentEvents: [],
    invitations: [],
    schoolReviews: [],
    match: null,
    outreach: null,
    evaluation: null,
    publication: null,
    frozenAt: nowIso(),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  appendConsentEvent(record, {
    actorRef: input.leadAuthorRef,
    decision: "accept",
    verificationRef: input.verificationRef,
  });

  transition(record, input.leadAuthorRef, "lead_author", "CONSENT_PENDING");
  submissions.set(id, record);
  return record;
}

export function getSubmission(id: string): SubmissionRecord | null {
  return submissions.get(id) ?? null;
}

export function listSubmissionsByInstitution(institution: string): SubmissionRecord[] {
  const normalized = institution.trim().toLowerCase();
  return [...submissions.values()].filter(
    (s) =>
      s.institution.trim().toLowerCase() === normalized &&
      ["SCHOOL_REVIEW", "ENDORSED", "RETURNED", "REJECTED", "MATCH_CANDIDATE", "OUTREACH_PENDING", "AUTHOR_INTERESTED", "AUTHOR_DECLINED", "STAKEHOLDER_CONFIRMED", "PROTOTYPE_REVIEW", "PILOT_RECOMMENDED", "NOT_RECOMMENDED", "NEEDS_REVISION", "IMPLEMENTED", "PUBLISHED", "FULLY_SIGNED"].includes(
        s.status,
      ),
  );
}

export function listEndorsedSubmissions(): SubmissionRecord[] {
  return [...submissions.values()].filter((s) =>
    ["ENDORSED", "MATCH_CANDIDATE", "OUTREACH_PENDING", "AUTHOR_INTERESTED", "STAKEHOLDER_CONFIRMED", "PROTOTYPE_REVIEW", "PILOT_RECOMMENDED", "IMPLEMENTED", "PUBLISHED"].includes(
      s.status,
    ),
  );
}

export function toPublicView(record: SubmissionRecord): SubmissionPublicView {
  const accepted = record.consentEvents.filter((e) => e.decision === "accept").length;
  const disputed = record.consentEvents.some((e) => e.decision === "dispute");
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
      disputed,
    },
    version: record.version,
  };
}

export function createInvitation(
  submissionId: string,
  input: { label: string; phoneNumber: string },
): CoAuthorInvitation | { error: string } {
  const record = getSubmission(submissionId);
  if (!record) return { error: "Submission not found." };
  if (record.status !== "CONSENT_PENDING") {
    return { error: "Invitations only allowed while consent is pending." };
  }

  const inviteToken = randomBytes(16).toString("hex");
  const invitation: CoAuthorInvitation = {
    id: randomBytes(6).toString("hex"),
    inviteToken,
    label: input.label,
    phoneNumber: input.phoneNumber,
    invitedUserRef: null,
    used: false,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    createdAt: nowIso(),
  };
  record.invitations.push(invitation);
  inviteTokenIndex.set(inviteToken, submissionId);
  record.updatedAt = nowIso();
  return invitation;
}

export function getInvitationByToken(
  token: string,
): { submission: SubmissionRecord; invitation: CoAuthorInvitation } | null {
  const submissionId = inviteTokenIndex.get(token);
  if (!submissionId) return null;
  const submission = getSubmission(submissionId);
  if (!submission) return null;
  const invitation = submission.invitations.find((i) => i.inviteToken === token);
  if (!invitation) return null;
  if (invitation.used) return null;
  if (new Date(invitation.expiresAt).getTime() <= Date.now()) return null;
  return { submission, invitation };
}

export function bindInvitationUser(
  invitation: CoAuthorInvitation,
  userRef: string,
): { ok: true } | { error: string } {
  if (invitation.invitedUserRef && invitation.invitedUserRef !== userRef) {
    return { error: "Invitation is bound to another identity." };
  }
  invitation.invitedUserRef = userRef;
  return { ok: true };
}

export function recordCoAuthorConsent(input: {
  submissionId: string;
  actorRef: string;
  decision: ConsentEvent["decision"];
  verificationRef: string;
  inviteToken: string;
}): { record: SubmissionRecord; event: ConsentEvent } | { error: string } {
  const record = getSubmission(input.submissionId);
  if (!record) return { error: "Submission not found." };
  if (record.status !== "CONSENT_PENDING") {
    return { error: "Submission is not awaiting consent." };
  }

  const invite = record.invitations.find((i) => i.inviteToken === input.inviteToken);
  if (!invite) return { error: "Invalid invitation." };
  if (invite.used) return { error: "Invitation already used." };
  if (new Date(invite.expiresAt).getTime() <= Date.now()) {
    return { error: "Invitation expired." };
  }
  if (invite.invitedUserRef && invite.invitedUserRef !== input.actorRef) {
    return { error: "Only the invited identity may respond." };
  }

  const existing = record.consentEvents.find((e) => e.actorRef === input.actorRef);
  if (existing) {
    return { error: "Consent already recorded for this identity." };
  }

  const event = appendConsentEvent(record, {
    actorRef: input.actorRef,
    decision: input.decision,
    verificationRef: input.verificationRef,
  });
  invite.used = true;

  if (input.decision === "dispute") {
    record.updatedAt = nowIso();
    return { record, event };
  }

  maybeFinalizeConsent(record);
  return { record, event };
}

function maybeFinalizeConsent(record: SubmissionRecord): void {
  const required = record.authorNames.length;
  const accepted = record.consentEvents.filter((e) => e.decision === "accept").length;
  const disputed = record.consentEvents.some((e) => e.decision === "dispute");
  if (disputed) return;
  if (accepted >= required) {
    transition(record, "system", "system", "FULLY_SIGNED");
    transition(record, "system", "system", "SCHOOL_REVIEW");
  }
}

export function invalidateConsentsOnChange(
  record: SubmissionRecord,
  newFields: Partial<Pick<SubmissionRecord, "title" | "abstract" | "authorNames" | "pdfDigest">>,
): SubmissionRecord {
  const nextVersion = record.version + 1;
  const title = newFields.title ?? record.title;
  const abstract = newFields.abstract ?? record.abstract;
  const authorNames = newFields.authorNames ?? record.authorNames;
  const pdfDigest = newFields.pdfDigest ?? record.pdfDigest;
  const packageDigest = computePackageDigest({
    title,
    abstract,
    authorNames,
    institution: record.institution,
    pdfDigest,
    agreementVersion: record.agreementVersion,
    version: nextVersion,
  });

  record.version = nextVersion;
  record.title = title;
  record.abstract = abstract;
  record.authorNames = authorNames;
  record.pdfDigest = pdfDigest;
  record.packageDigest = packageDigest;
  record.consentEvents = [];
  record.invitations = [];
  record.frozenAt = nowIso();
  record.updatedAt = nowIso();
  transition(record, record.leadAuthorRef, "lead_author", "CONSENT_PENDING", "Version changed — prior consents invalidated.");
  return record;
}

export function addSchoolReview(
  submissionId: string,
  review: Omit<SchoolReviewRecord, "id" | "timestamp">,
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record) return { error: "Submission not found." };
  if (record.status !== "SCHOOL_REVIEW") {
    return { error: "Submission is not in school review." };
  }
  if (record.institution.trim().toLowerCase() !== review.institution.trim().toLowerCase()) {
    return { error: "Institution mismatch." };
  }

  const entry: SchoolReviewRecord = {
    ...review,
    id: randomBytes(6).toString("hex"),
    timestamp: nowIso(),
  };
  record.schoolReviews.push(entry);

  const statusMap: Record<SchoolReviewRecord["outcome"], SubmissionStatus> = {
    endorse: "ENDORSED",
    return: "RETURNED",
    reject: "REJECTED",
    dispute_affiliation: "REJECTED",
  };
  transition(
    record,
    review.reviewerRef,
    "school_reviewer",
    statusMap[review.outcome],
    review.reason,
  );
  if (review.outcome === "endorse") {
    transition(record, review.reviewerRef, "school_reviewer", "MATCH_CANDIDATE");
  }
  return record;
}

export function approveMatch(
  submissionId: string,
  match: Omit<MatchRecord, "approvedAt">,
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record) return { error: "Submission not found." };
  if (!["ENDORSED", "MATCH_CANDIDATE"].includes(record.status)) {
    return { error: "Submission is not eligible for matching." };
  }
  record.match = { ...match, approvedAt: nowIso() };
  transition(record, match.approvedBy, "dost_reviewer", "OUTREACH_PENDING");
  record.outreach = {
    notifiedAt: null,
    authorResponse: null,
    authorRespondedAt: null,
    schoolConfirmed: false,
    schoolConfirmedAt: null,
    lguConfirmed: false,
    lguContactRef: null,
    lguConfirmedAt: null,
    prototypeLink: null,
    technicalSummary: null,
    outreachOptIn: false,
  };
  return record;
}

export function recordAuthorOutreachResponse(
  submissionId: string,
  authorRef: string,
  response: OutreachRecord["authorResponse"],
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record || !record.outreach) return { error: "Submission not in outreach." };
  if (record.leadAuthorRef !== authorRef) {
    return { error: "Only the lead author may respond." };
  }
  if (!["OUTREACH_PENDING", "AUTHOR_INTERESTED"].includes(record.status)) {
    return { error: "Outreach response not expected now." };
  }

  record.outreach.authorResponse = response;
  record.outreach.authorRespondedAt = nowIso();
  record.outreach.outreachOptIn = response === "accept";

  if (response === "decline") {
    transition(record, authorRef, "lead_author", "AUTHOR_DECLINED", "Author declined outreach.");
  } else if (response === "accept") {
    transition(record, authorRef, "lead_author", "AUTHOR_INTERESTED");
  }
  return record;
}

export function confirmStakeholder(
  submissionId: string,
  role: "school" | "lgu",
  actorRef: string,
  lguContactRef?: string,
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record || !record.outreach) return { error: "Submission not in outreach." };
  if (record.status !== "AUTHOR_INTERESTED") {
    return { error: "Author interest required before stakeholder confirmation." };
  }

  if (role === "school") {
    record.outreach.schoolConfirmed = true;
    record.outreach.schoolConfirmedAt = nowIso();
  } else {
    record.outreach.lguConfirmed = true;
    record.outreach.lguConfirmedAt = nowIso();
    record.outreach.lguContactRef = lguContactRef ?? actorRef;
  }

  if (record.outreach.schoolConfirmed && record.outreach.lguConfirmed) {
    transition(record, actorRef, role, "STAKEHOLDER_CONFIRMED");
    transition(record, actorRef, role, "PROTOTYPE_REVIEW");
  }
  return record;
}

export function submitPrototype(
  submissionId: string,
  authorRef: string,
  input: { prototypeLink: string; technicalSummary: string },
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record || !record.outreach) return { error: "Submission not in prototype review." };
  if (record.leadAuthorRef !== authorRef) return { error: "Only lead author may submit prototype." };
  if (!["PROTOTYPE_REVIEW", "NEEDS_REVISION"].includes(record.status)) {
    return { error: "Prototype submission not expected." };
  }
  record.outreach.prototypeLink = input.prototypeLink;
  record.outreach.technicalSummary = input.technicalSummary;
  record.updatedAt = nowIso();
  return record;
}

export function recordEvaluation(
  submissionId: string,
  evaluation: PrototypeEvaluation,
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record) return { error: "Submission not found." };
  if (!["PROTOTYPE_REVIEW", "NEEDS_REVISION"].includes(record.status)) {
    return { error: "Evaluation not expected for current status." };
  }
  record.evaluation = evaluation;
  transition(
    record,
    evaluation.reviewerRef,
    "dost_reviewer",
    evaluation.recommendation,
    evaluation.findings,
  );
  if (evaluation.recommendation === "PILOT_RECOMMENDED") {
    transition(record, evaluation.reviewerRef, "dost_reviewer", "IMPLEMENTED");
  }
  return record;
}

export function setPublicationConsent(
  submissionId: string,
  authorRef: string,
  input: Omit<PublicationRecord, "publishedAt" | "withdrawnAt" | "integrityReceiptRef" | "displayAuthors"> & {
    displayAuthors: string[];
  },
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record) return { error: "Submission not found." };
  if (record.leadAuthorRef !== authorRef) return { error: "Only lead author may set publication consent." };
  if (record.status !== "IMPLEMENTED" && record.status !== "PUBLISHED") {
    return { error: "Publication consent requires IMPLEMENTED status." };
  }

  record.publication = {
    ...input,
    publishedAt: null,
    withdrawnAt: null,
    integrityReceiptRef: record.packageDigest.slice(0, 16),
  };
  record.updatedAt = nowIso();
  return record;
}

export function reviewerPublishToGallery(
  submissionId: string,
  reviewerRef: string,
  approvedSummary: string,
): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record) return { error: "Submission not found." };
  if (!["IMPLEMENTED", "PILOT_RECOMMENDED"].includes(record.status)) {
    return { error: "Project must pass evaluation before gallery approval." };
  }
  if (record.status === "PILOT_RECOMMENDED") {
    transition(record, reviewerRef, "dost_reviewer", "IMPLEMENTED");
  }
  record.publication = {
    authorPublicationConsent: true,
    schoolNameDisplayConsent: true,
    lguConfirmation: true,
    approvedSummary: approvedSummary || record.abstract,
    displayAuthors: record.authorNames,
    publishedAt: null,
    withdrawnAt: null,
    integrityReceiptRef: record.packageDigest.slice(0, 16),
  };
  record.updatedAt = nowIso();
  return publishSubmission(submissionId);
}

export function publishSubmission(submissionId: string): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record || !record.publication) return { error: "Publication consent missing." };
  const pub = record.publication;
  if (!pub.authorPublicationConsent || !pub.schoolNameDisplayConsent || !pub.lguConfirmation) {
    return { error: "All publication consents required." };
  }
  if (record.status !== "IMPLEMENTED") {
    return { error: "Only IMPLEMENTED projects may be published." };
  }
  pub.publishedAt = nowIso();
  transition(record, record.leadAuthorRef, "lead_author", "PUBLISHED");
  return record;
}

export function withdrawPublication(submissionId: string, authorRef: string): SubmissionRecord | { error: string } {
  const record = getSubmission(submissionId);
  if (!record || !record.publication) return { error: "Not published." };
  if (record.leadAuthorRef !== authorRef) return { error: "Only lead author may withdraw." };
  if (record.status !== "PUBLISHED") return { error: "Not currently published." };
  record.publication.withdrawnAt = nowIso();
  transition(record, authorRef, "lead_author", "IMPLEMENTED", "Publication withdrawn.");
  return record;
}

export function listSubmissionsForUser(userRef: string): SubmissionRecord[] {
  const results: SubmissionRecord[] = [];
  const seen = new Set<string>();
  for (const record of submissions.values()) {
    if (seen.has(record.id)) continue;
    if (
      record.leadAuthorRef === userRef ||
      record.invitations.some((inv) => inv.invitedUserRef === userRef)
    ) {
      seen.add(record.id);
      results.push(record);
    }
  }
  return results;
}

export function listGalleryEntries(filters?: {
  sector?: string;
  region?: string;
  institution?: string;
  status?: string;
}): GalleryEntry[] {
  const entries: GalleryEntry[] = [];
  for (const record of submissions.values()) {
    if (record.status !== "PUBLISHED" || !record.publication?.publishedAt) continue;
    if (record.publication.withdrawnAt) continue;

    if (filters?.sector && !record.sectorTags.some((t) => t.toLowerCase().includes(filters.sector!.toLowerCase()))) {
      continue;
    }
    if (filters?.region && !record.region.toLowerCase().includes(filters.region.toLowerCase())) {
      continue;
    }
    if (
      filters?.institution &&
      !record.institution.toLowerCase().includes(filters.institution.toLowerCase())
    ) {
      continue;
    }

    entries.push({
      id: record.id,
      title: record.title,
      approvedSummary: record.publication.approvedSummary,
      sectorTags: record.sectorTags,
      projectTypeTags: record.projectTypeTags,
      region: record.region,
      institution: record.institution,
      implementationStatus: record.status,
      displayAuthors: record.publication.displayAuthors,
      integrityReceiptRef: record.publication.integrityReceiptRef,
      publishedAt: record.publication.publishedAt,
      demoData: record.demoData,
    });
  }
  return entries;
}

export function seedDemoSubmissions(): void {
  if (submissions.size > 0) return;

  const demoLead = "demo-lead-ref";
  const demo = createSubmission({
    leadAuthorRef: demoLead,
    verificationRef: "demo-verify-ref",
    title: "[DEMO] Flood Monitoring Capstone",
    abstract: "Fixture submission for school review and gallery testing.",
    authorNames: ["Demo Lead", "Demo Coauthor"],
    institution: "Demo State University",
    region: "Region IV-A",
    sectorTags: ["disaster", "environment"],
    projectTypeTags: ["capstone"],
    demoUrl: "https://example.com/demo",
    pdfDigest: "demo-pdf-digest-sha256",
    pdfFileName: "demo-capstone.pdf",
    agreementVersion: AGREEMENT_VERSION,
  });
  demo.demoData = true;
  demo.consentEvents.push({
    id: "demo-co-consent",
    actorRef: "demo-coauthor-ref",
    packageDigest: demo.packageDigest,
    agreementVersion: AGREEMENT_VERSION,
    decision: "accept",
    verificationRef: "demo-co-verify",
    timestamp: nowIso(),
    previousEventHash: demo.consentEvents[0]?.eventHash ?? null,
    eventHash: createHash("sha256").update("demo-co").digest("hex"),
  });
  transition(demo, demoLead, "system", "FULLY_SIGNED");
  transition(demo, demoLead, "system", "SCHOOL_REVIEW");
}

seedDemoSubmissions();
