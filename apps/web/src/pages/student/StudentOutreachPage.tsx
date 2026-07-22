import { useState } from "react";
import { Link } from "react-router-dom";
import { apiPost } from "../../lib/student/api";
import { getSessionId } from "../../lib/student/session";

export default function StudentOutreachPage() {
  const [submissionId, setSubmissionId] = useState("");
  const [prototypeLink, setPrototypeLink] = useState("");
  const [technicalSummary, setTechnicalSummary] = useState("");
  const [approvedSummary, setApprovedSummary] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function withSession<T>(fn: (sessionId: string) => Promise<T>) {
    const sessionId = await getSessionId();
    if (!sessionId) throw new Error("Sign in first.");
    return fn(sessionId);
  }

  async function authorResponse(response: "accept" | "decline" | "clarify") {
    try {
      const result = await withSession((sessionId) =>
        apiPost<{ status: string }>(
          `/outreach/${submissionId}/author-response`,
          { response },
          sessionId,
        ),
      );
      setMessage(`Recorded — status ${result.status}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed");
    }
  }

  async function submitPrototype() {
    try {
      await withSession((sessionId) =>
        apiPost(
          `/outreach/${submissionId}/prototype`,
          { prototypeLink, technicalSummary },
          sessionId,
        ),
      );
      setMessage("Prototype details submitted.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed");
    }
  }

  async function setPublicationConsent() {
    try {
      await withSession((sessionId) =>
        apiPost(
          `/gallery/${submissionId}/consent`,
          {
            authorPublicationConsent: true,
            schoolNameDisplayConsent: true,
            lguConfirmation: true,
            approvedSummary,
          },
          sessionId,
        ),
      );
      setMessage("Publication consent recorded.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed");
    }
  }

  async function publish() {
    try {
      const result = await withSession((sessionId) =>
        apiPost<{ status: string }>(
          `/gallery/${submissionId}/publish`,
          {},
          sessionId,
        ),
      );
      setMessage(`Published — status ${result.status}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed");
    }
  }

  async function withdraw() {
    try {
      const result = await withSession((sessionId) =>
        apiPost<{ status: string }>(
          `/gallery/${submissionId}/withdraw`,
          {},
          sessionId,
        ),
      );
      setMessage(`Withdrawn — status ${result.status}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed");
    }
  }

  return (
    <>
      <div className="student-banner">
        Outreach responses and publication consent. No case details in SMS.
      </div>

      {message && <p className="student-status">{message}</p>}

      <input
        className="student-input"
        placeholder="Submission ID"
        value={submissionId}
        onChange={(e) => setSubmissionId(e.target.value)}
      />

      <p className="student-section">Author outreach response</p>
      <div className="student-btn-row">
        <button
          type="button"
          className="student-btn"
          onClick={() => void authorResponse("accept")}
        >
          Accept
        </button>
        <button
          type="button"
          className="student-btn student-btn--secondary"
          onClick={() => void authorResponse("decline")}
        >
          Decline
        </button>
      </div>

      <p className="student-section">Prototype submission</p>
      <input
        className="student-input"
        placeholder="Prototype HTTPS link"
        value={prototypeLink}
        onChange={(e) => setPrototypeLink(e.target.value)}
      />
      <textarea
        className="student-textarea"
        placeholder="Technical summary"
        value={technicalSummary}
        onChange={(e) => setTechnicalSummary(e.target.value)}
      />
      <button
        type="button"
        className="student-btn"
        onClick={() => void submitPrototype()}
      >
        Submit prototype
      </button>

      <p className="student-section">Publication (Phase 8)</p>
      <textarea
        className="student-textarea"
        placeholder="Approved public summary"
        value={approvedSummary}
        onChange={(e) => setApprovedSummary(e.target.value)}
      />
      <button
        type="button"
        className="student-btn"
        onClick={() => void setPublicationConsent()}
      >
        Record publication consent
      </button>
      <button
        type="button"
        className="student-btn student-btn--secondary"
        onClick={() => void publish()}
      >
        Publish to gallery
      </button>
      <button
        type="button"
        className="student-btn student-btn--secondary"
        onClick={() => void withdraw()}
      >
        Withdraw publication
      </button>

      <Link to="/student" className="student-link">
        ← Back to home
      </Link>
    </>
  );
}
