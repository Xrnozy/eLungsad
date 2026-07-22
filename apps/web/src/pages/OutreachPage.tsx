import { useState } from "react";
import PageShell from "../components/PageShell";
import { apiPost, reviewerHeaders } from "../lib/api";

const RUBRIC = [
  "problemFit",
  "functionalEvidence",
  "securityPrivacy",
  "deploymentCost",
  "scalability",
  "accessibility",
  "teamCapacity",
] as const;

export default function OutreachPage() {
  const [submissionId, setSubmissionId] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [findings, setFindings] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dostHeaders = reviewerHeaders("dost", "DOST-STII");
  const schoolHeaders = reviewerHeaders("school", "Demo State University");
  const lguHeaders = reviewerHeaders("lgu", "Demo LGU");

  async function notifyAuthor() {
    setError(null);
    try {
      await apiPost(
        `/outreach/${submissionId}/notify`,
        { phoneNumber },
        undefined,
        dostHeaders,
      );
      setMessage("Neutral outreach SMS queued (or demo fallback).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Notify failed");
    }
  }

  async function confirmSchool() {
    setError(null);
    try {
      const result = await apiPost<{ status: string }>(
        `/outreach/${submissionId}/stakeholder-confirm`,
        {},
        undefined,
        schoolHeaders,
      );
      setMessage(`School confirmed. Status: ${result.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "School confirm failed");
    }
  }

  async function confirmLgu() {
    setError(null);
    try {
      const result = await apiPost<{ status: string }>(
        `/outreach/${submissionId}/stakeholder-confirm`,
        {},
        undefined,
        lguHeaders,
      );
      setMessage(`LGU confirmed. Status: ${result.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "LGU confirm failed");
    }
  }

  async function submitEvaluation() {
    setError(null);
    try {
      const result = await apiPost<{ status: string; disclaimer?: string }>(
        `/outreach/${submissionId}/evaluate`,
        {
          scores,
          findings,
          recommendation: "PILOT_RECOMMENDED",
        },
        undefined,
        dostHeaders,
      );
      setMessage(`${result.disclaimer ?? ""} Status: ${result.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed");
    }
  }

  return (
    <PageShell
      theme="dost"
      welcome={{
        name: "DOST-STII",
        email: "evaluator@dost.gov.ph",
        subtitle: "Science & Innovation Evaluation",
        actions: (
          <span className="badge badge--dost">Prototype Review</span>
        ),
      }}
    >
      <div className="demo-banner">
        Outreach & prototype evaluation — consent-based. No funding claims. Author
        responses happen in mobile; stakeholders confirm here.
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {message && <div className="alert alert--success">{message}</div>}

      <div className="card">
        <h3>Submission lookup</h3>
        <label htmlFor="submissionId">Submission ID</label>
        <input
          id="submissionId"
          value={submissionId}
          onChange={(e) => setSubmissionId(e.target.value)}
          placeholder="sub-…"
        />

        <label htmlFor="phone">Lead author phone (eMessage)</label>
        <input
          id="phone"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
        />
        <button type="button" className="role-accent" onClick={() => void notifyAuthor()}>
          Notify lead author
        </button>
      </div>

      <div className="two-col">
        <div className="card">
          <h3>Stakeholder confirmations</h3>
          <p>Confirm pilot boundaries and community need before evaluation.</p>
          <div className="action-row">
            <button type="button" className="btn-outline" onClick={() => void confirmSchool()}>
              School confirm boundaries
            </button>
            <button type="button" className="btn-outline" onClick={() => void confirmLgu()}>
              LGU confirm need
            </button>
          </div>
        </div>

        <div className="card">
          <h3>Evaluation rubric</h3>
          <p>Score each criterion 0–5. Human reviewer records final recommendation.</p>
          <div className="rubric-grid">
            {RUBRIC.map((key) => (
              <div key={key} className="rubric-item">
                <label htmlFor={key}>{key.replace(/([A-Z])/g, " $1")}</label>
                <input
                  id={key}
                  type="number"
                  min={0}
                  max={5}
                  value={scores[key] ?? ""}
                  onChange={(e) =>
                    setScores({ ...scores, [key]: Number(e.target.value) })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Written findings</h3>
        <label htmlFor="findings">Evaluation notes</label>
        <textarea
          id="findings"
          value={findings}
          onChange={(e) => setFindings(e.target.value)}
          rows={4}
          placeholder="Document prototype strengths, gaps, and pilot readiness…"
        />
        <button type="button" className="role-accent" onClick={() => void submitEvaluation()}>
          Record evaluation (human)
        </button>
      </div>
    </PageShell>
  );
}
