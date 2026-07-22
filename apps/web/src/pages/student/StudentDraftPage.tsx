import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { ResearchDraft } from "@e-innovation/contracts";
import { ApiModeBadge } from "../../components/ApiModeBadge";
import { apiPost } from "../../lib/student/api";
import {
  createEmptyDraft,
  digestPdfFile,
  loadDraft,
  saveDraft,
  validateHttpsUrl,
  validatePdfSelection,
} from "../../lib/student/draft";

const SECTOR_PRESETS = ["health", "urban", "economic", "disaster", "education"];
const TYPE_PRESETS = ["mobile", "web", "system", "iot"];

export default function StudentDraftPage() {
  const [draft, setDraft] = useState<ResearchDraft>(createEmptyDraft());
  const [aiConsent, setAiConsent] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [duplicateNote, setDuplicateNote] = useState<string | null>(null);
  const [duplicateRisk, setDuplicateRisk] = useState<string | null>(null);
  const [apiMode, setApiMode] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadDraft().then((existing) => {
      if (existing) setDraft(existing);
    });
  }, []);

  async function persistDraft(next: ResearchDraft) {
    const updated = { ...next, updatedAt: new Date().toISOString() };
    setDraft(updated);
    setSaving(true);
    try {
      await saveDraft(updated);
    } finally {
      setSaving(false);
    }
  }

  async function pickPdf(file: File) {
    const validationError = validatePdfSelection(file);
    if (validationError) {
      setMessage(validationError);
      return;
    }

    const pdfSha256 = await digestPdfFile(file);
    await persistDraft({
      ...draft,
      pdfFileName: file.name,
      pdfSha256,
    });
    setMessage(`Attached ${file.name}`);
  }

  function toggleTag(field: "sectorTags" | "projectTypeTags", tag: string) {
    const current = draft[field];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    void persistDraft({ ...draft, [field]: next });
  }

  async function suggestTags() {
    if (!aiConsent) {
      setMessage("Enable AI assist before sending abstract content.");
      return;
    }
    try {
      const response = await apiPost<{
        advisory: boolean;
        suggestions: string[];
        apiMode?: string;
      }>("/ai/suggest-tags", {
        title: draft.title,
        abstract: draft.shortDescription,
      });
      setSuggestions(response.suggestions);
      setApiMode(response.apiMode ?? null);
      setMessage(null);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not fetch suggestions.");
    }
  }

  async function checkDuplicates() {
    if (!aiConsent) {
      setMessage("Enable AI assist before duplicate advisory.");
      return;
    }
    try {
      const response = await apiPost<{
        riskLevel: string;
        note: string;
        apiMode?: string;
      }>("/ai/check-duplicates", {
        title: draft.title,
        abstract: `${draft.shortDescription}\n${draft.motivation}`,
      });
      setDuplicateRisk(response.riskLevel);
      setDuplicateNote(response.note);
      setApiMode(response.apiMode ?? null);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Duplicate check failed.");
    }
  }

  async function saveAll() {
    if (!draft.title.trim()) {
      setMessage("Project title is required.");
      return;
    }
    if (!validateHttpsUrl(draft.demoUrl)) {
      setMessage("Demo links must use HTTPS.");
      return;
    }
    await persistDraft(draft);
    setMessage("Draft stored locally in this browser.");
  }

  return (
    <>
      <div className="student-banner">
        Stage 1 — PDF stays device-local. Only digest + metadata are sent when freezing.
      </div>

      {message && <p className="student-status">{message}</p>}
      {apiMode && (
        <p>
          <ApiModeBadge mode={apiMode} />
        </p>
      )}

      <label className="student-label" htmlFor="draft-title">
        Project name
      </label>
      <input
        id="draft-title"
        className="student-input"
        value={draft.title}
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
      />

      <label className="student-label" htmlFor="draft-abstract">
        Short description (what it is)
      </label>
      <textarea
        id="draft-abstract"
        className="student-textarea"
        value={draft.shortDescription}
        onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })}
      />

      <label className="student-label" htmlFor="draft-long">
        Long description (why it was made, problem addressed)
      </label>
      <textarea
        id="draft-long"
        className="student-textarea"
        value={draft.motivation}
        onChange={(e) => setDraft({ ...draft, motivation: e.target.value })}
      />

      <label className="student-label" htmlFor="draft-status">
        Status
      </label>
      <select
        id="draft-status"
        className="student-input"
        value={draft.status}
        onChange={(e) =>
          setDraft({
            ...draft,
            status: e.target.value as ResearchDraft["status"],
          })
        }
      >
        <option value="proposed">Proposed</option>
        <option value="ongoing">Ongoing</option>
        <option value="defended">Defended</option>
      </select>

      <label className="student-label" htmlFor="draft-institution">
        School / affiliated group
      </label>
      <input
        id="draft-institution"
        className="student-input"
        value={draft.institution}
        onChange={(e) => setDraft({ ...draft, institution: e.target.value })}
      />

      <label className="student-label" htmlFor="draft-coauthors">
        Co-authors (comma-separated)
      </label>
      <input
        id="draft-coauthors"
        className="student-input"
        value={draft.coAuthors.join(", ")}
        onChange={(e) =>
          setDraft({
            ...draft,
            coAuthors: e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          })
        }
      />

      <p className="student-section">Sector tags</p>
      <div className="student-btn-row" style={{ flexWrap: "wrap" }}>
        {SECTOR_PRESETS.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`student-btn student-btn--secondary${draft.sectorTags.includes(tag) ? "" : ""}`}
            style={{ flex: "0 1 auto", fontSize: 12 }}
            onClick={() => toggleTag("sectorTags", tag)}
          >
            {draft.sectorTags.includes(tag) ? "✓ " : ""}
            {tag}
          </button>
        ))}
      </div>

      <p className="student-section">Project type tags</p>
      <div className="student-btn-row" style={{ flexWrap: "wrap" }}>
        {TYPE_PRESETS.map((tag) => (
          <button
            key={tag}
            type="button"
            className="student-btn student-btn--secondary"
            style={{ flex: "0 1 auto", fontSize: 12 }}
            onClick={() => toggleTag("projectTypeTags", tag)}
          >
            {draft.projectTypeTags.includes(tag) ? "✓ " : ""}
            {tag}
          </button>
        ))}
      </div>

      <label className="student-label" htmlFor="draft-demo-url">
        Video demo or live demo link (HTTPS, ≤10 min spoken + subtitled)
      </label>
      <input
        id="draft-demo-url"
        className="student-input"
        value={draft.demoUrl ?? ""}
        onChange={(e) => setDraft({ ...draft, demoUrl: e.target.value || null })}
      />

      <label className="student-label" htmlFor="draft-visibility">
        Visibility
      </label>
      <select
        id="draft-visibility"
        className="student-input"
        value={draft.visibility}
        onChange={(e) =>
          setDraft({
            ...draft,
            visibility: e.target.value as ResearchDraft["visibility"],
          })
        }
      >
        <option value="private">Private until approved</option>
        <option value="public_after_approval">Public after approval</option>
      </select>

      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void pickPdf(file);
        }}
      />
      <button
        type="button"
        className="student-btn"
        onClick={() => fileRef.current?.click()}
      >
        {draft.pdfFileName ? `PDF: ${draft.pdfFileName}` : "Attach research PDF"}
      </button>

      <div className="student-row">
        <span>Allow eGovAI assist (title/abstract only)</span>
        <input
          type="checkbox"
          checked={aiConsent}
          onChange={(e) => setAiConsent(e.target.checked)}
          aria-label="Allow AI assist"
        />
      </div>

      <button
        type="button"
        className="student-btn student-btn--secondary"
        onClick={() => void suggestTags()}
      >
        Get advisory tag suggestions
      </button>

      <button
        type="button"
        className="student-btn student-btn--secondary"
        onClick={() => void checkDuplicates()}
      >
        Advisory duplicate / near-duplicate flag
      </button>

      {suggestions.length > 0 && (
        <div className="student-card">
          <p className="student-card-title">Advisory tag suggestions</p>
          <p>{suggestions.join(", ")}</p>
        </div>
      )}

      {duplicateNote && (
        <div className="student-card">
          <p className="student-card-title">
            Duplicate advisory — risk: {duplicateRisk ?? "unknown"}
          </p>
          <p>{duplicateNote}</p>
          <p style={{ fontSize: 12, color: "#64748b" }}>
            Advisory only — not a plagiarism score. Human review required.
          </p>
        </div>
      )}

      <button type="button" className="student-btn" onClick={() => void saveAll()}>
        {saving ? "Saving…" : "Save draft"}
      </button>

      <Link to="/student/submission" className="student-link">
        Continue to Stage 2 — Signing →
      </Link>
    </>
  );
}
