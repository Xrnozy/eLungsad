export const STUDENT_STAGES = [
  { id: 0, label: "Identity", path: "/student" },
  { id: 1, label: "Submit", path: "/student" },
  { id: 2, label: "Co-authors", path: "/student" },
  { id: 3, label: "Integrity", path: "/student" },
  { id: 4, label: "Done", path: "/student" },
] as const;

export function stageForPath(_pathname: string): number {
  return 0;
}
