import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { SubmissionPublicView } from "@e-innovation/contracts";
import AppFooter from "../../components/AppFooter";
import FlowStepper from "../../components/FlowStepper";
import Toast from "../../components/Toast";
import { apiGet, apiPost, reviewerHeaders } from "../../lib/api";
import { isWebDemoMode } from "../../lib/demo";
import { userFacingError } from "../../lib/demoUi";

type QueueItem = SubmissionPublicView & {
  demoUrl?: string | null;
};

const INSTITUTION = "University of the Philippines Diliman";
const DEFAULT_REASON =
  "UP Diliman OSD can provide faculty mentorship and lab access for a barangay pilot deployment.";

type ImplementationOutcome = "endorse" | "return" | "reject";

export default function SchoolReviewerPage() {
  const [step, setStep] = useState<"queue" | "respond">("queue");
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState<QueueItem[]>([]);
  const [selected, setSelected] = useState<QueueItem | null>(null);
  const [reason, setReason] = useState(DEFAULT_REASON);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const loadQueue = useCallback(async () => {
    setError(null);
    try {
      const result = await apiGet<{ submissions: QueueItem[] }>(
        "/school/submissions",
        undefined,
        reviewerHeaders("school", INSTITUTION),
      );
      setSubmissions(result.submissions);
      if (result.submissions.length > 0) {
        setSelected(result.submissions[0]!);
        setStep("respond");
      }
    } catch (err) {
      if (!isWebDemoMode()) {
        setError(userFacingError(err, "Could not load implementation inquiries."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function respond(outcome: ImplementationOutcome) {
    if (!selected) return;
    setWorking(true);
    setError(null);
    try {
      await apiPost(
        `/school/submissions/${selected.id}/review`,
        { outcome, reason: reason.trim() || DEFAULT_REASON },
        undefined,
        reviewerHeaders("school", INSTITUTION),
      );
      const labels: Record<ImplementationOutcome, string> = {
        endorse: "Implementation support confirmed",
        return: "More information requested",
        reject: "Implementation support declined",
      };
      setToast(labels[outcome]);
      setSelected(null);
      setStep("queue");
      await loadQueue();
    } catch (err) {
      setError(userFacingError(err, "Response could not be recorded."));
    } finally {
      setWorking(false);
    }
  }

  const featured = selected ?? submissions[0] ?? null;
  const leadAuthor = featured?.authorNames[0] ?? "the student researcher";

  return (
    <div className="reviewer-app reviewer-app--school">
      <Toast message={toast} onDismiss={() => setToast(null)} />

      <header className="reviewer-app__header">
        <div className="reviewer-app__header-inner">
          <Link to="/" className="reviewer-app__back">
            ← Back to roles
          </Link>
          <div>
            <strong>School / OSD Review</strong>
            <small>Implementation inquiries from DOST</small>
          </div>
        </div>
        <FlowStepper
          steps={[
            { id: "queue", label: "Inquiries" },
            { id: "respond", label: "Respond" },
          ]}
          currentId={step}
          completedThrough={step === "respond" ? 0 : -1}
          onStepClick={(id) => setStep(id as "queue" | "respond")}
        />
      </header>

      <main className="reviewer-app__main content-fade-in">
        {loading ? (
          <div className="loading-panel">
            <div className="loading-panel__spinner" aria-hidden="true" />
            <span>Loading implementation inquiries…</span>
          </div>
        ) : (
          <>
            {error && <div className="alert alert--error">{error}</div>}

            {submissions.length === 0 ? (
              <div className="card">
                <h3>No implementation inquiries yet</h3>
                <p>
                  DOST contacts your institution after reviewing a submission. Complete the agency
                  <strong> Contact school</strong> step first, or reload after DOST outreach.
                </p>
                <button type="button" className="btn-outline" onClick={() => void loadQueue()}>
                  Refresh inquiries
                </button>
                <Link to="/reviewer/agency" className="button secondary" style={{ marginLeft: 8 }}>
                  Go to Agency (DOST)
                </Link>
              </div>
            ) : (
              <>
                <div className="card">
                  <h3>Implementation inquiries from DOST</h3>
                  <p>
                    <span className="badge badge--school">{submissions.length} pending</span>
                  </p>
                  {submissions.length > 1 && (
                    <ul className="queue-list">
                      {submissions.map((s) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            className={`queue-item${featured?.id === s.id ? " selected" : ""}`}
                            onClick={() => {
                              setSelected(s);
                              setStep("respond");
                            }}
                          >
                            <div>
                              <div className="queue-item__title">{s.title}</div>
                              <div className="queue-item__meta">{s.status}</div>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {featured && step === "respond" && (
                  <div className="card reviewer-featured">
                    <h3>{featured.title}</h3>
                    <p className="reviewer-inquiry-message">
                      DOST is interested in implementing <strong>{featured.title}</strong> by{" "}
                      <strong>{leadAuthor}</strong>. Will your institution support implementation
                      of this student work?
                    </p>
                    <p>{featured.abstract}</p>
                    <p>Authors: {featured.authorNames.join(", ")}</p>

                    <label htmlFor="reason">Response notes (optional)</label>
                    <textarea
                      id="reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={2}
                    />

                    <div className="reviewer-quick-actions">
                      <button
                        type="button"
                        className="role-accent"
                        onClick={() => void respond("endorse")}
                        disabled={working}
                      >
                        {working ? "Saving…" : "Confirm implementation support"}
                      </button>
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => void respond("return")}
                        disabled={working}
                      >
                        Request more info
                      </button>
                      <button
                        type="button"
                        className="button"
                        onClick={() => void respond("reject")}
                        disabled={working}
                      >
                        Decline
                      </button>
                    </div>
                    <Link to="/reviewer/agency" className="button secondary">
                      Continue as Agency (DOST)
                    </Link>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      <AppFooter />
    </div>
  );
}
