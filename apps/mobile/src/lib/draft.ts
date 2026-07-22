import * as SecureStore from "expo-secure-store";
import type { ResearchDraft } from "@e-innovation/contracts";

const DRAFT_KEY = "einnovation.researchDraft";

export async function loadDraft(): Promise<ResearchDraft | null> {
  const raw = await SecureStore.getItemAsync(DRAFT_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as ResearchDraft;
}

export async function saveDraft(draft: ResearchDraft): Promise<void> {
  await SecureStore.setItemAsync(DRAFT_KEY, JSON.stringify(draft));
}

export async function clearDraft(): Promise<void> {
  await SecureStore.deleteItemAsync(DRAFT_KEY);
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

export function validateHttpsUrl(url: string | null): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validatePdfSelection(file: {
  name?: string | null;
  size?: number | null;
  mimeType?: string | null;
}): string | null {
  if (!file.name?.toLowerCase().endsWith(".pdf")) {
    return "Only PDF files are accepted.";
  }
  if (file.mimeType && file.mimeType !== "application/pdf") {
    return "Invalid PDF mime type.";
  }
  const maxBytes = 15 * 1024 * 1024;
  if (file.size && file.size > maxBytes) {
    return "PDF exceeds the 15 MB limit.";
  }
  return null;
}
