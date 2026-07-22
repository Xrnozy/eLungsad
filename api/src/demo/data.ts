import type { GalleryEntry, SubmissionRecord } from "@e-innovation/contracts";

export const MARIA_SANTOS = {
  egovUniqid: "demo-maria-santos-001",
  firstName: "Maria",
  middleName: "Cruz",
  lastName: "Santos",
  suffix: null as string | null,
  birthDate: "2002-03-15",
};

export const JUAN_DELA_CRUZ = {
  name: "Juan Dela Cruz",
  role: "co-author",
  institution: "University of the Philippines Diliman",
};

export const demoSubmission: SubmissionRecord = {
  id: "sub-demo-flood-iot-001",
  version: 1,
  leadAuthorRef: "maria-santos-ref",
  title: "Barangay FloodWatch: Low-Cost IoT Sensors for Early Flood Alerts",
  abstract:
    "A community-deployed sensor network using ESP32 nodes and ultrasonic distance sensors to monitor creek levels in a CALABARZON barangay. Data is relayed via LoRa to a barangay dashboard with SMS alerts for residents near the public market.",
  authorNames: ["Maria Santos", "Juan Dela Cruz"],
  institution: "University of the Philippines Diliman",
  region: "CALABARZON",
  sectorTags: ["Disaster Risk Reduction", "IoT", "Community Resilience"],
  projectTypeTags: ["Prototype", "Barangay Innovation", "Flood Monitoring"],
  demoUrl: "https://demo.e-innovation.local/floodwatch",
  pdfDigest: "sha256-demo-flood-iot-pdf",
  pdfFileName: "floodwatch-iot-upd-demo.pdf",
  agreementVersion: "2026.1-demo",
  packageDigest: "demo-package-digest-v1",
  status: "CONSENT_PENDING",
  transitions: [],
  consentEvents: [],
  invitations: [
    {
      id: "inv-demo-juan-001",
      inviteToken: "demo-invite-juan",
      label: "Juan Dela Cruz",
      phoneNumber: "+63917***4567",
      invitedUserRef: "juan-dela-cruz-ref",
      used: false,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    },
  ],
  schoolReviews: [],
  match: null,
  outreach: null,
  evaluation: null,
  publication: null,
  frozenAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  demoData: true,
};

export const ereportCaseRaw = {
  case_number: "PFM-DEMO-CALABARZON-0426",
  subject: "Flooding near public market — CALABARZON",
  message:
    "Sanitized demo report: knee-deep flood near barangay market after heavy rain. Residents request drainage improvement.",
  status: "open",
  formatted_status: "Open (Demo)",
  region: "CALABARZON",
  municipality: "San Pablo City",
  category: "Flooding / Drainage",
  complainant_name: "REDACTED",
  complainant_email: "REDACTED",
  complainant_phone: "+63917***0000",
  complainant_address: "REDACTED — PII stripped for research matching",
};

export const galleryEntry: GalleryEntry = {
  id: "gallery-demo-flood-iot-001",
  title: "Barangay FloodWatch: Low-Cost IoT Sensors for Early Flood Alerts",
  approvedSummary:
    "UP Diliman student researchers deployed affordable water-level sensors with SMS alerts, helping barangay responders act faster during flooding near the public market in CALABARZON.",
  sectorTags: ["Disaster Risk Reduction", "IoT", "Flood Monitoring"],
  projectTypeTags: ["Prototype", "Barangay Innovation"],
  region: "CALABARZON",
  institution: "University of the Philippines Diliman",
  implementationStatus: "PUBLISHED",
  displayAuthors: ["Maria Santos", "Juan Dela Cruz"],
  integrityReceiptRef: "local-receipt-demo-v1",
  publishedAt: new Date().toISOString(),
  demoData: true,
};

export type DemoState = {
  verified: boolean;
  consentAccepted: boolean;
  schoolEndorsed: boolean;
  matchApproved: boolean;
  outreachConfirmed: boolean;
};

export const demoState: DemoState = {
  verified: false,
  consentAccepted: false,
  schoolEndorsed: false,
  matchApproved: false,
  outreachConfirmed: false,
};
