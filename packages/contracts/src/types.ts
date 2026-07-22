export type HealthResponse = {
  ok: true;
  service: string;
  timestamp: string;
};

export type AppSession = {
  sessionId: string;
  userRef: string;
  role: "student" | "coauthor";
  expiresAt: string;
};

export type IdentityVerificationResult = {
  verified: boolean;
  verificationRef: string | null;
  verifiedAt: string | null;
};

export type ResearchDraft = {
  id: string;
  title: string;
  shortDescription: string;
  problem: string;
  motivation: string;
  proposedSolution: string;
  intendedBeneficiaries: string;
  limitations: string;
  status: "proposed" | "ongoing" | "defended";
  sectorTags: string[];
  projectTypeTags: string[];
  coAuthors: string[];
  institution: string;
  demoUrl: string | null;
  visibility: "private" | "public_after_approval";
  pdfFileName: string | null;
  pdfSha256: string | null;
  updatedAt: string;
};

export type HarnessProofResult = {
  id: string;
  name: string;
  status: "pass" | "fail" | "skipped";
  latencyMs: number;
  timestamp: string;
  sanitizedShape?: Record<string, unknown>;
  error?: string;
};

export type HarnessReport = {
  runAt: string;
  environment: string;
  liveApiEnabled?: boolean;
  serviceModes?: Record<string, string>;
  proofs: HarnessProofResult[];
  summary: {
    pass: number;
    fail: number;
    skipped: number;
  };
  /** Chain proofs excluded per product decision — eGovChain not implemented. */
  outOfScope?: string[];
};
