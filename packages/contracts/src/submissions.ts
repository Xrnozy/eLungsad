import type { StatusTransition, SubmissionStatus } from "./status.js";

export const AGREEMENT_VERSION = "2026.1-demo";

export type ConsentDecision = "accept" | "dispute";

export type ConsentEvent = {
  id: string;
  actorRef: string;
  packageDigest: string;
  agreementVersion: string;
  decision: ConsentDecision;
  verificationRef: string;
  timestamp: string;
  previousEventHash: string | null;
  eventHash: string;
};

export type CoAuthorInvitation = {
  id: string;
  inviteToken: string;
  label: string;
  phoneNumber: string;
  invitedUserRef: string | null;
  used: boolean;
  expiresAt: string;
  createdAt: string;
};

export type SchoolReviewOutcome = "endorse" | "return" | "reject" | "dispute_affiliation";

export type SchoolReviewRecord = {
  id: string;
  institution: string;
  reviewerRef: string;
  outcome: SchoolReviewOutcome;
  reason: string;
  timestamp: string;
};

export type MatchRecord = {
  caseNumber: string;
  approvedBy: string;
  approvedAt: string;
  advisoryExplanation?: string;
};

export type OutreachAuthorResponse = "accept" | "decline" | "clarify";

export type OutreachRecord = {
  notifiedAt: string | null;
  authorResponse: OutreachAuthorResponse | null;
  authorRespondedAt: string | null;
  schoolConfirmed: boolean;
  schoolConfirmedAt: string | null;
  lguConfirmed: boolean;
  lguContactRef: string | null;
  lguConfirmedAt: string | null;
  prototypeLink: string | null;
  technicalSummary: string | null;
  outreachOptIn: boolean;
};

export type PrototypeEvaluation = {
  reviewerRef: string;
  rubricVersion: string;
  scores: Record<string, number>;
  findings: string;
  recommendation: "PILOT_RECOMMENDED" | "NOT_RECOMMENDED" | "NEEDS_REVISION";
  timestamp: string;
};

export type PublicationRecord = {
  publishedAt: string | null;
  withdrawnAt: string | null;
  authorPublicationConsent: boolean;
  schoolNameDisplayConsent: boolean;
  lguConfirmation: boolean;
  approvedSummary: string;
  displayAuthors: string[];
  integrityReceiptRef: string;
};

export type SubmissionRecord = {
  id: string;
  version: number;
  leadAuthorRef: string;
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
  packageDigest: string;
  status: SubmissionStatus;
  transitions: StatusTransition[];
  consentEvents: ConsentEvent[];
  invitations: CoAuthorInvitation[];
  schoolReviews: SchoolReviewRecord[];
  match: MatchRecord | null;
  outreach: OutreachRecord | null;
  evaluation: PrototypeEvaluation | null;
  publication: PublicationRecord | null;
  frozenAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** True for harness/demo seed rows */
  demoData?: boolean;
};

export type SubmissionPublicView = {
  id: string;
  title: string;
  abstract: string;
  authorNames: string[];
  institution: string;
  packageDigest: string;
  agreementVersion: string;
  pdfDigest: string;
  pdfFileName: string | null;
  status: SubmissionStatus;
  consentSummary: {
    totalAuthors: number;
    accepted: number;
    disputed: boolean;
  };
  version: number;
};

export type GalleryEntry = {
  id: string;
  title: string;
  approvedSummary: string;
  sectorTags: string[];
  projectTypeTags: string[];
  region: string;
  institution: string;
  implementationStatus: SubmissionStatus;
  displayAuthors: string[];
  integrityReceiptRef: string;
  publishedAt: string;
  demoData?: boolean;
};

export type FreezeSubmissionRequest = {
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
  agreementVersion?: string;
};

export type InviteCoAuthorRequest = {
  label: string;
  phoneNumber: string;
};

export type ConsentRequest = {
  decision: ConsentDecision;
  livenessSessionId: string;
  inviteToken?: string;
};

export type SchoolReviewRequest = {
  outcome: SchoolReviewOutcome;
  reason: string;
};

export type ApproveMatchRequest = {
  caseNumber: string;
};

export type AuthorOutreachResponseRequest = {
  response: OutreachAuthorResponse;
};

export type PrototypeSubmissionRequest = {
  prototypeLink: string;
  technicalSummary: string;
  deploymentDependencies?: string;
  securityRisks?: string;
  estimatedCost?: string;
  accessibilityNotes?: string;
  scalingPlan?: string;
};

export type PrototypeEvaluationRequest = {
  scores: Record<string, number>;
  findings: string;
  recommendation: PrototypeEvaluation["recommendation"];
};

export type PublicationConsentRequest = {
  authorPublicationConsent: boolean;
  schoolNameDisplayConsent: boolean;
  lguConfirmation: boolean;
  approvedSummary: string;
};
