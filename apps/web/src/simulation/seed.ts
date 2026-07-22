import type { GalleryEntry, SubmissionRecord } from "@e-innovation/contracts";

export const MARIA_SANTOS = {
  egovUniqid: "maria-santos-ref",
  firstName: "Maria",
  middleName: "Cruz",
  lastName: "Santos",
  suffix: null as string | null,
  birthDate: "2002-03-15",
};

export const PRESEED_SUBMISSION_ID = "sub-demo-flood-iot-001";

export const ereportCase = {
  caseNumber: "PFM-DEMO-CALABARZON-0426",
  subject: "Flooding near public market — CALABARZON",
  status: "open",
  formattedStatus: "Open",
  message:
    "Sanitized demo report: knee-deep flood near barangay market after heavy rain. Residents request drainage improvement.",
  piiStripped: true,
};

export function createPreseededSubmission(): SubmissionRecord {
  const now = new Date().toISOString();
  return {
    id: PRESEED_SUBMISSION_ID,
    version: 1,
    leadAuthorRef: MARIA_SANTOS.egovUniqid,
    title: "Barangay FloodWatch IoT",
    abstract:
      "Low-cost ESP32 ultrasonic sensors and LoRa relay for creek-level monitoring in a CALABARZON barangay, with SMS alerts for residents near the public market.",
    authorNames: ["Maria Santos", "Juan Dela Cruz"],
    institution: "University of the Philippines Diliman",
    region: "CALABARZON",
    sectorTags: ["disaster", "urban", "iot"],
    projectTypeTags: ["iot", "system"],
    demoUrl: "https://demo.e-innovation.local/floodwatch",
    pdfDigest: "sha256-demo-flood-iot-pdf",
    pdfFileName: "floodwatch-iot-upd-demo.pdf",
    agreementVersion: "2026.1-demo",
    packageDigest: "demo-package-digest-floodwatch-v1",
    status: "DOST_REVIEW",
    transitions: [],
    consentEvents: [
      {
        id: "consent-maria",
        actorRef: MARIA_SANTOS.egovUniqid,
        packageDigest: "demo-package-digest-floodwatch-v1",
        agreementVersion: "2026.1-demo",
        decision: "accept",
        verificationRef: "SIM-EVERIFY-MARIA",
        timestamp: now,
        previousEventHash: null,
        eventHash: "sim-consent-maria",
      },
      {
        id: "consent-juan",
        actorRef: "juan-dela-cruz-ref",
        packageDigest: "demo-package-digest-floodwatch-v1",
        agreementVersion: "2026.1-demo",
        decision: "accept",
        verificationRef: "SIM-EVERIFY-JUAN",
        timestamp: now,
        previousEventHash: "sim-consent-maria",
        eventHash: "sim-consent-juan",
      },
    ],
    invitations: [
      {
        id: "inv-juan-001",
        inviteToken: "demo-invite-juan",
        label: "Juan Dela Cruz",
        phoneNumber: "+639178765432",
        invitedUserRef: "juan-dela-cruz-ref",
        used: true,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: now,
      },
    ],
    schoolReviews: [],
    match: null,
    outreach: null,
    evaluation: null,
    publication: null,
    frozenAt: now,
    createdAt: now,
    updatedAt: now,
    demoData: true,
  };
}

export function createGalleryEntryFromSubmission(
  record: SubmissionRecord,
): GalleryEntry {
  return {
    id: `gallery-${record.id}`,
    title: record.title,
    approvedSummary:
      record.publication?.approvedSummary ??
      "UP Diliman student researchers deployed affordable water-level sensors with SMS alerts for barangay flood response in CALABARZON.",
    sectorTags: record.sectorTags,
    projectTypeTags: record.projectTypeTags,
    region: record.region,
    institution: record.institution,
    implementationStatus: "PUBLISHED",
    displayAuthors: record.authorNames,
    integrityReceiptRef:
      record.publication?.integrityReceiptRef ?? record.packageDigest.slice(0, 16),
    publishedAt: record.publication?.publishedAt ?? new Date().toISOString(),
    demoData: true,
  };
}
