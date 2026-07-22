import { useEffect, useState } from "react";
import type { SubmissionPublicView } from "@e-innovation/contracts";
import PageShell from "../components/PageShell";
import { apiGet, apiPost, reviewerHeaders } from "../lib/api";

type QueueItem = SubmissionPublicView & {
  consentEvents?: { actorRef: string; decision: string; timestamp: string }[];
  demoUrl?: string | null;
  integrityReceiptRef?: string;
};

export default function SchoolReviewPage() {
  const [institution, setInstitution] = useState("Demo State University");
  const [submissions, setSubmissions] = useState<QueueItem[]>([]);
  const [selected, setSelected] = useState<QueueItem | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadQueue() {
    setError(null);
    try {
      const result = await apiGet<{ submissions: QueueItem[] }>(
        "/school/submissions",
        undefined,
        reviewerHeaders("school", institution),
      );
      setSubmissions(result.submissions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load queue");
    }
  }

  useEffect(() => {
    void loadQueue();
  }, [institution]);

  async function decide(outcome: "endorse" | "return" | "reject" | "dispute_affiliation") {
    if (!selected || !reason.trim()) {
      setError("Select a submission and provide a reason.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await apiPost(
        `/school/submissions/${selected.id}/review`,
        { outcome, reason },
        undefined,
        reviewerHeaders("school", institution),
      );
      setMessage(`Recorded: ${outcome}`);
      setReason("");
      setSelected(null);
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
    }
  }

  return (
    <PageShell
      theme="school"
      welcome={{
        name: institution,
        email: "osd@institution.edu.ph",
        subtitle: "School / OSD Review Office",
        actions: (
          <button type="button" className="btn-outline btn-sm" onClick={() => void loadQueue()}>
            Refresh queue
          </button>
        ),
      }}
    >
      <div className="demo-banner">
        School/OSD review — mock reviewer session via headers (hackathon). Least
        privilege: only submissions for the selected institution are returned.
      </div>

      <div className="card">
        <label htmlFor="institution">Institution</label>
        <input
          id="institution"
          value={institution}
          onChange={(e) => setInstitution(e.target.value)}
        />
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {message && <div className="alert alert--success">{message}</div>}

      <div className="card">
        <h3>Endorsement queue</h3>
        <p>
          <span className="badge badge--school">{submissions.length} pending</span>
        </p>
        {submissions.length === 0 ? (
          <p>No affiliated submissions in review. Freeze one from mobile first.</p>
        ) : (
          <ul className="queue-list">
            {submissions.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={`queue-item${selected?.id === s.id ? " selected" : ""}`}
                  onClick={() => setSelected(s)}
                >
                  <div>
                    <div className="queue-item__title">{s.title}</div>
                    <div className="queue-item__meta">{s.status}</div>
                  </div>
                  <span className="badge badge--muted">{s.authorNames.length} authors</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected && (
        <div className="card">
          <h3>{selected.title}</h3>
          <p>
            <span className="badge badge--school">{selected.status}</span>
          </p>
          <p>{selected.abstract}</p>
          <p>
            Authors: {selected.authorNames.join(", ")} · Digest:{" "}
            {selected.packageDigest.slice(0, 12)}…
          </p>
          <p>
            Consent: {selected.consentSummary.accepted}/
            {selected.consentSummary.totalAuthors} accepted
          </p>
          {selected.demoUrl && (
            <p>
              Demo:{" "}
              <a href={selected.demoUrl} target="_blank" rel="noreferrer">
                {selected.demoUrl}
              </a>
            </p>
          )}

          <label htmlFor="reason">Reason (required)</label>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
          />

          <div className="action-row">
            <button type="button" className="role-accent" onClick={() => void decide("endorse")}>
              Endorse
            </button>
            <button type="button" className="btn-outline" onClick={() => void decide("return")}>
              Return
            </button>
            <button type="button" className="btn-outline danger" onClick={() => void decide("reject")}>
              Reject
            </button>
          </div>
        </div>
      )}
    </PageShell>
  );
}
