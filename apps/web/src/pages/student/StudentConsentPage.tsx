import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { SubmissionPublicView } from "@e-innovation/contracts";
import { ApiModeBadge } from "../../components/ApiModeBadge";
import { apiGet, apiPost } from "../../lib/student/api";
import { getSessionId } from "../../lib/student/session";
import { isWebDemoMode } from "../../lib/demo";
import {
  completeLivenessVerification,
  setLivenessReturn,
} from "./StudentVerifyPage";

const AGREEMENT_POINTS = [
  "Authors retain authorship and ownership of the work.",
  "The affiliated school is not automatically a co-owner unless authors and school separately agree.",
  "The work may be shared with government agencies to evaluate public-sector fit, with further author consent before deployment.",
  "Submitting false co-author information may be grounds for rejection.",
];

export default function StudentConsentPage() {
  const [searchParams] = useSearchParams();
  const [inviteToken, setInviteToken] = useState("");
  const [submission, setSubmission] = useState<SubmissionPublicView | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [apiMode, setApiMode] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get("token");
    if (token) setInviteToken(token);
  }, [searchParams]);

  async function loadInvite() {
    if (!inviteToken.trim()) {
      setMessage("Enter or open an invite link with a token.");
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      const result = await apiGet<{
        submission: SubmissionPublicView;
        invitation: { inviteToken: string; submissionId: string; label: string };
      }>(`/submissions/invites/${inviteToken}`, sessionId);
      setSubmission(result.submission);
      setSubmissionId(result.invitation.submissionId);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }

  async function respond(decision: "accept" | "dispute") {
    if (!submissionId || !inviteToken) return;
    if (decision === "accept" && !agreementAccepted) {
      setMessage("Read and accept the authorship agreement before signing.");
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      setLivenessReturn("/student/consent");

      const liveness = await apiPost<{ url: string; token: string; apiMode?: string }>(
        "/liveness/session",
        { callbackUrl: `${window.location.origin}/student/liveness/callback` },
      );
      setApiMode(liveness.apiMode ?? null);

      let livenessToken = liveness.token;

      if (isWebDemoMode()) {
        await completeLivenessVerification(livenessToken);
      } else {
        window.location.href = liveness.url;
        return;
      }

      const result = await apiPost<{
        status: string;
        packageDigest: string;
      }>(
        `/submissions/${submissionId}/consent`,
        {
          decision,
          livenessSessionId: livenessToken,
          inviteToken,
        },
        sessionId,
      );

      setMessage(
        decision === "accept"
          ? `Authorship consent recorded — status ${result.status}`
          : `Dispute recorded — status ${result.status}`,
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Consent failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="student-banner">
        Stage 2 — Co-author review + Face Liveness at sign time (RA 8792 e-sign).
      </div>

      {message && <p className="student-status">{message}</p>}
      {apiMode && (
        <p>
          <ApiModeBadge mode={apiMode} />
        </p>
      )}

      <input
        className="student-input"
        placeholder="Invite token"
        value={inviteToken}
        onChange={(e) => setInviteToken(e.target.value)}
      />
      <button
        type="button"
        className="student-btn"
        onClick={() => void loadInvite()}
        disabled={loading}
      >
        Load invitation
      </button>

      {loading && <div className="student-loading">Working…</div>}

      {submission && (
        <div className="student-card">
          <p className="student-card-title">{submission.title}</p>
          <p>{submission.abstract}</p>
          <p>Authors: {submission.authorNames.join(", ")}</p>
          <p>Institution: {submission.institution}</p>
          <p>Digest: {submission.packageDigest.slice(0, 16)}…</p>

          <p className="student-section">Authorship agreement (informational)</p>
          <ul className="student-agreement-list">
            {AGREEMENT_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>

          <label className="student-row">
            <span>I have read and agree to the authorship terms above</span>
            <input
              type="checkbox"
              checked={agreementAccepted}
              onChange={(e) => setAgreementAccepted(e.target.checked)}
            />
          </label>

          <button
            type="button"
            className="student-btn"
            onClick={() => void respond("accept")}
            disabled={loading}
          >
            Accept authorship (with liveness)
          </button>
          <button
            type="button"
            className="student-btn student-btn--secondary"
            onClick={() => void respond("dispute")}
            disabled={loading}
          >
            Dispute
          </button>
        </div>
      )}

      <Link to="/student/integrity" className="student-link">
        Continue to Stage 3 — Integrity receipt →
      </Link>
    </>
  );
}
