import type { ResearchDraft } from "@e-innovation/contracts";

const DRAFT_KEY = "einnovation.researchDraft";

export async function loadDraft(): Promise<ResearchDraft | null> {
  const raw = localStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as ResearchDraft;
}

export async function saveDraft(draft: ResearchDraft): Promise<void> {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function createEmptyDraft(): ResearchDraft {
  const now = new Date().toISOString();
  return {
    id: `draft-${now}`,
    title: "",
    shortDescription: "",
    problem: "",
    motivation: "",
    proposedSolution: "",
    intendedBeneficiaries: "",
    limitations: "",
    status: "proposed",
    sectorTags: [],
    projectTypeTags: [],
    coAuthors: [],
    institution: "",
    demoUrl: null,
    visibility: "private",
    pdfFileName: null,
    pdfSha256: null,
    updatedAt: now,
  };
}

/** Pre-filled Maria Santos story for simulation demos */
export function createSimulationDraft(): ResearchDraft {
  const base = createEmptyDraft();
  return {
    ...base,
    title: "Barangay FloodWatch IoT",
    shortDescription:
      "Low-cost ESP32 ultrasonic sensors for creek-level monitoring with SMS alerts near the public market.",
    motivation:
      "Barangays lack affordable early flood warnings. This project addresses knee-deep flooding near markets in CALABARZON.",
    status: "defended",
    sectorTags: ["disaster", "urban"],
    projectTypeTags: ["iot", "system"],
    coAuthors: ["Juan Dela Cruz"],
    institution: "University of the Philippines Diliman",
    demoUrl: "https://demo.e-innovation.local/floodwatch",
    pdfFileName: "floodwatch-iot-upd-demo.pdf",
    pdfSha256: "sha256-demo-flood-iot-pdf",
  };
}

export function validateHttpsUrl(url: string | null): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validatePdfSelection(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "Only PDF files are accepted.";
  }
  if (file.type && file.type !== "application/pdf") {
    return "Invalid PDF mime type.";
  }
  const maxBytes = 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    return "PDF exceeds the 15 MB limit.";
  }
  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function sha256HexOfString(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function digestPdfFile(file: File): Promise<string> {
  const base64 = await fileToBase64(file);
  return sha256HexOfString(base64);
}
