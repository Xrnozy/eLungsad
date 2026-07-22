import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { ResearchDraft } from "@e-innovation/contracts";
import { ApiModeBadge } from "../../components/ApiModeBadge";
import { apiPost } from "../../lib/student/api";
import { loadDraft } from "../../lib/student/draft";
import { getSessionId } from "../../lib/student/session";

export default function StudentSubmissionPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<ResearchDraft | null>(null);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [coAuthorName, setCoAuthorName] = useState("");
  const [coAuthorPhone, setCoAuthorPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [smsApiMode, setSmsApiMode] = useState<string | null>(null);

  useEffect(() => {
    void loadDraft().then(setDraft);
  }, []);

  async function freezePackage() {
    if (!draft?.pdfSha256) {
      setMessage("Attach a PDF before freezing the package.");
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      const authorNames = ["Lead Author", ...draft.coAuthors.filter(Boolean)];

      const result = await apiPost<{
        packageId: string;
        packageDigest: string;
        status: string;
      }>(
        "/submissions/freeze",
        {
          title: draft.title,
          abstract: draft.shortDescription,
          authorNames,
          institution: draft.institution || "Unspecified",
          region: "Region IV-A",
          sectorTags: draft.sectorTags,
          projectTypeTags: draft.projectTypeTags,
          demoUrl: draft.demoUrl,
          pdfDigest: draft.pdfSha256,
          pdfFileName: draft.pdfFileName,
        },
        sessionId,
      );
      setPackageId(result.packageId);
      setMessage(
        `Package frozen — ID ${result.packageId}, digest ${result.packageDigest.slice(0, 12)}…`,
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Freeze failed");
    } finally {
      setLoading(false);
    }
  }

  async function inviteCoAuthor() {
    if (!packageId) {
      setMessage("Freeze the package before inviting co-authors.");
      return;
    }
    if (!coAuthorName.trim() || !coAuthorPhone.trim()) {
      setMessage("Co-author name and phone are required.");
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      const result = await apiPost<{
        inviteToken: string;
        deepLink: string;
        sms: { sent: boolean; demoFallback?: boolean };
      }>(
        `/submissions/${packageId}/invite`,
        { label: coAuthorName, phoneNumber: coAuthorPhone },
        sessionId,
      );
      setSmsApiMode(result.sms.sent ? "live" : "demo_fallback");
      setMessage(
        result.sms.sent
          ? "Neutral SMS queued via eMessage."
          : `SMS demo fallback. Share link: ${result.deepLink}`,
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="student-banner">
        Freeze sends metadata + PDF digest only. PDF stays on device. No blockchain.
      </div>

      {message && (
        <p className="student-status">
          {message}{" "}
          {smsApiMode && <ApiModeBadge mode={smsApiMode} />}
        </p>
      )}

      {draft ? (
        <div className="student-card">
          <p className="student-card-title">Draft summary</p>
          <p>Title: {draft.title || "(empty)"}</p>
          <p>Institution: {draft.institution || "(empty)"}</p>
          <p>PDF digest: {draft.pdfSha256 ? "set" : "missing"}</p>
          <p>
            Co-authors:{" "}
            {draft.coAuthors.length ? draft.coAuthors.join(", ") : "none"}
          </p>
        </div>
      ) : (
        <p>Loading draft…</p>
      )}

      <button
        type="button"
        className="student-btn"
        onClick={() => void freezePackage()}
        disabled={loading}
      >
        {loading ? "Working…" : "Freeze submission package"}
      </button>

      {packageId && (
        <div className="student-card">
          <p className="student-card-title">Invite co-author</p>
          <p>Package: {packageId}</p>
          <input
            className="student-input"
            placeholder="Co-author display name"
            value={coAuthorName}
            onChange={(e) => setCoAuthorName(e.target.value)}
          />
          <input
            className="student-input"
            placeholder="Phone (+63…)"
            value={coAuthorPhone}
            onChange={(e) => setCoAuthorPhone(e.target.value)}
          />
          <button
            type="button"
            className="student-btn"
            onClick={() => void inviteCoAuthor()}
            disabled={loading}
          >
            Send neutral SMS invite
          </button>
        </div>
      )}

      <button
        type="button"
        className="student-btn student-btn--secondary"
        onClick={() => navigate("/student/integrity")}
      >
        Stage 3 — Integrity receipt
      </button>

      <button
        type="button"
        className="student-btn student-btn--secondary"
        onClick={() => navigate("/student/consent")}
      >
        Respond to invite
      </button>

      <button
        type="button"
        className="student-btn student-btn--secondary"
        onClick={() => navigate("/student/outreach")}
      >
        Outreach & publication
      </button>

      <Link to="/student" className="student-link">
        ← Back to home
      </Link>
    </>
  );
}
