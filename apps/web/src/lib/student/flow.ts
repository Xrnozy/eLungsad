export type StudentStep = "identity" | "submit" | "coauthors" | "integrity" | "done";

export const STUDENT_FLOW_STEPS: { id: StudentStep; label: string }[] = [
  { id: "identity", label: "Identity" },
  { id: "submit", label: "Submit" },
  { id: "coauthors", label: "Co-authors" },
  { id: "integrity", label: "Integrity" },
  { id: "done", label: "Awaiting DOST" },
];

const FLOW_KEY = "einnovation.studentFlow";

export type StudentFlowState = {
  step: StudentStep;
  packageId: string | null;
  packageDigest: string | null;
  submissionStatus: string | null;
};

const DEFAULT_FLOW: StudentFlowState = {
  step: "identity",
  packageId: null,
  packageDigest: null,
  submissionStatus: null,
};

export function loadFlowState(): StudentFlowState {
  try {
    const raw = sessionStorage.getItem(FLOW_KEY);
    if (!raw) return { ...DEFAULT_FLOW };
    return { ...DEFAULT_FLOW, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_FLOW };
  }
}

export function saveFlowState(patch: Partial<StudentFlowState>): StudentFlowState {
  const next = { ...loadFlowState(), ...patch };
  sessionStorage.setItem(FLOW_KEY, JSON.stringify(next));
  return next;
}

export function stepIndex(step: StudentStep): number {
  return STUDENT_FLOW_STEPS.findIndex((s) => s.id === step);
}
