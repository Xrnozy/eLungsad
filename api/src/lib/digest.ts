import { createHash } from "node:crypto";
import { AGREEMENT_VERSION } from "@e-innovation/contracts";

export function computePackageDigest(input: {
  title: string;
  abstract: string;
  authorNames: string[];
  institution: string;
  pdfDigest: string;
  agreementVersion?: string;
  version?: number;
}): string {
  const payload = JSON.stringify({
    title: input.title.trim(),
    abstract: input.abstract.trim(),
    authorNames: [...input.authorNames].map((n) => n.trim()).sort(),
    institution: input.institution.trim(),
    pdfDigest: input.pdfDigest,
    agreementVersion: input.agreementVersion ?? AGREEMENT_VERSION,
    version: input.version ?? 1,
  });
  return createHash("sha256").update(payload).digest("hex");
}

export function computeConsentEventHash(input: {
  actorRef: string;
  packageDigest: string;
  agreementVersion: string;
  decision: string;
  verificationRef: string;
  timestamp: string;
  previousEventHash: string | null;
}): string {
  const payload = JSON.stringify(input);
  return createHash("sha256").update(payload).digest("hex");
}
