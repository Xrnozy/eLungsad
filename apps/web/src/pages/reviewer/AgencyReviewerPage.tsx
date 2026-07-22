import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppFooter from "../../components/AppFooter";
import FlowStepper from "../../components/FlowStepper";
import Toast from "../../components/Toast";
import { apiGet, apiPost, reviewerHeaders } from "../../lib/api";
import { isWebDemoMode } from "../../lib/demo";
import { userFacingError } from "../../lib/demoUi";

type AgencyStep = "review" | "match" | "contact" | "evaluate" | "gallery";

const AGENCY_STEPS = [
  { id: "review", label: "Review" },
  { id: "match", label: "Match" },
  { id: "contact", label: "Contact school" },
  { id: "evaluate", label: "Evaluate" },
  { id: "gallery", label: "Publish" },
];

const RUBRIC = [
  "problemFit",
  "functionalEvidence",
  "securityPrivacy",
  "deploymentCost",
  "scalability",
  "accessibility",
  "teamCapacity",
] as const;

const DEFAULT_SCORES = Object.fromEntries(RUBRIC.map((k) => [k, 4])) as Record<string, number>;

const DEFAULT_FINDINGS =
  "Prototype demonstrates reliable creek-level sensing with SMS alerts. Recommended for barangay pilot in CALABARZON.";

const DEFAULT_PHONE = "+639171234567";

type Candidate = {
  id: string;
  title: string;
  abstract: string;
  institution: string;
  sectorTags: string[];
  status: string;
};

type SanitizedReport = {
  caseNumber: string;
  subject: string;
  status: string;
  message?: string;
};

export default function AgencyReviewerPage() {
  const [step, setStep] = useState<AgencyStep>("review");
  const headers = useMemo(() => reviewerHeaders("dost", "DOST-STII"), []);

  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [reports, setReports] = useState<SanitizedReport[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [selectedCase, setSelectedCase] = useState<SanitizedReport | null>(null);

  const [phoneNumber, setPhoneNumber] = useState(DEFAULT_PHONE);
  const [scores, setScores] = useState<Record<string, number>>(DEFAULT_SCORES);
  const [findings, setFindings] = useState(DEFAULT_FINDINGS);

  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const loadMatchData = useCallback(async () => {
    setError(null);
    try {
      const [candidateRes, reportRes] = await Promise.all([
        apiGet<{ candidates: Candidate[] }>("/matching/candidates", undefined, headers),
        apiGet<{ reports: SanitizedReport[] }>("/matching/ereport/reports", undefined, headers),
      ]);
      setCandidates(candidateRes.candidates);
      setReports(reportRes.reports);
      if (candidateRes.candidates.length > 0) {
        const awaitingMatch = candidateRes.candidates.find((c) => c.status === "DOST_REVIEW");
        setSelectedCandidate(awaitingMatch ?? candidateRes.candidates[0]!);
      }
      if (reportRes.reports.length > 0) {
        setSelectedCase(reportRes.reports[0]!);
      }
    } catch (err) {
      if (!isWebDemoMode()) {
        setError(userFacingError(err, "Could not load agency data."));
      }
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    void loadMatchData();
  }, [loadMatchData]);

  useEffect(() => {
    if (loading || !isWebDemoMode() || step !== "review" || !selectedCandidate) return;
    setStep("match");
  }, [loading, step, selectedCandidate]);

  async function approveMatch() {
    if (!selectedCandidate || !selectedCase) return;
    if (isWebDemoMode() && selectedCandidate.status !== "DOST_REVIEW") {
      setToast("Match approved — ready for school outreach");
      setStep("contact");
      return;
    }
    setWorking(true);
    setError(null);
    try {
      await apiPost(
        `/matching/${selectedCandidate.id}/approve`,
        {
          caseNumber: selectedCase.caseNumber,
          advisoryExplanation: `Matched to ${selectedCase.caseNumber} — flood monitoring near public infrastructure.`,
        },
        undefined,
        headers,
      );
      setToast("Match approved — ready for school outreach");
      setStep("contact");
      await loadMatchData();
    } catch (err) {
      setError(userFacingError(err, "Match could not be approved."));
    } finally {
      setWorking(false);
    }
  }

  async function contactSchool() {
    if (!selectedCandidate) return;
    setWorking(true);
    setError(null);
    try {
      await apiPost(
        `/outreach/${selectedCandidate.id}/notify`,
        { phoneNumber },
        undefined,
        headers,
      );
      await apiPost(
        `/outreach/${selectedCandidate.id}/contact-school`,
        {},
        undefined,
        headers,
      );
      setToast("School contacted about implementation support");
      await loadMatchData();
    } catch (err) {
      if (isWebDemoMode()) {
        setToast("School contacted about implementation support");
      } else {
        setError(userFacingError(err, "School outreach could not be sent."));
      }
    } finally {
      setWorking(false);
    }
  }

  async function submitEvaluation() {
    if (!selectedCandidate) return;
    setWorking(true);
    setError(null);
    try {
      await apiPost<{ status: string }>(
        `/outreach/${selectedCandidate.id}/evaluate`,
        {
          scores,
          findings,
          recommendation: "PILOT_RECOMMENDED",
        },
        undefined,
        headers,
      );
      setToast("Evaluation recorded");
      setStep("gallery");
    } catch (err) {
      setError(userFacingError(err, "Evaluation could not be recorded."));
    } finally {
      setWorking(false);
    }
  }

  async function approveGallery() {
    if (!selectedCandidate) return;
    setWorking(true);
    setError(null);
    try {
      await apiPost<{ status: string; publishedAt?: string }>(
        `/outreach/${selectedCandidate.id}/publish-gallery`,
        { approvedSummary: selectedCandidate.abstract },
        undefined,
        headers,
      );
      setToast("Published to gallery");
    } catch (err) {
      setError(userFacingError(err, "Could not publish to gallery."));
    } finally {
      setWorking(false);
    }
  }

  const stepIdx = AGENCY_STEPS.findIndex((s) => s.id === step);
  const schoolConfirmed =
    selectedCandidate &&
    ["STAKEHOLDER_CONFIRMED", "PROTOTYPE_REVIEW", "PILOT_RECOMMENDED", "IMPLEMENTED", "PUBLISHED"].includes(
      selectedCandidate.status,
    );

  return (
    <div className="reviewer-app reviewer-app--dost">
      <Toast message={toast} onDismiss={() => setToast(null)} />

      <header className="reviewer-app__header">
        <div className="reviewer-app__header-inner">
          <Link to="/" className="reviewer-app__back">
            ← Back to roles
          </Link>
          <div>
            <strong>DOST Agency Review</strong>
            <small>Review · Match · Contact school · Evaluate · Publish</small>
          </div>
        </div>
        <FlowStepper
          steps={AGENCY_STEPS}
          currentId={step}
          completedThrough={stepIdx - 1}
          onStepClick={(id) => setStep(id as AgencyStep)}
        />
      </header>

      <main className="reviewer-app__main content-fade-in">
        {loading ? (
          <div className="loading-panel">
            <div className="loading-panel__spinner" aria-hidden="true" />
            <span>Loading agency workflow…</span>
          </div>
        ) : (
          <>
            {error && <div className="alert alert--error">{error}</div>}

            {step === "review" && (
              <div className="card reviewer-featured">
                <h3>Step 1 — Review submitted projects</h3>
                {!selectedCandidate ? (
                  <p>
                    Submit research as a student first. A pre-seeded FloodWatch IoT project from
                    Maria Santos (UP Diliman) is available for DOST review.
                  </p>
                ) : (
                  <>
                    <p>
                      <strong>{selectedCandidate.title}</strong>
                      <br />
                      <span className="badge badge--dost">{selectedCandidate.institution}</span>{" "}
                      <span className="badge">{selectedCandidate.status}</span>
                    </p>
                    <p>{selectedCandidate.abstract}</p>
                    <p style={{ fontSize: 13, color: "#64748b" }}>
                      Students submit directly for agency evaluation — school endorsement is not
                      required before DOST review.
                    </p>
                    <button
                      type="button"
                      className="role-accent"
                      onClick={() => setStep("match")}
                    >
                      Continue to eReport match
                    </button>
                  </>
                )}
              </div>
            )}

            {step === "match" && (
              <div className="card reviewer-featured">
                <h3>Step 2 — eReport match</h3>
                {!selectedCandidate || !selectedCase ? (
                  <p>
                    No submitted projects awaiting DOST review. Complete the student flow or reload
                    — FloodWatch IoT is pre-seeded at DOST review.
                  </p>
                ) : (
                  <>
                    <p>
                      <strong>{selectedCandidate.title}</strong>
                      <br />
                      <span className="badge badge--dost">{selectedCandidate.institution}</span>
                    </p>
                    <p>
                      Matched to eReport case <strong>{selectedCase.caseNumber}</strong> —{" "}
                      {selectedCase.subject}
                    </p>
                    <button
                      type="button"
                      className="role-accent"
                      onClick={() => void approveMatch()}
                      disabled={
                        working ||
                        (!isWebDemoMode() && selectedCandidate.status !== "DOST_REVIEW")
                      }
                    >
                      {working ? "Approving…" : "Approve match & express interest"}
                    </button>
                  </>
                )}
              </div>
            )}

            {step === "contact" && (
              <div className="card">
                <h3>Step 3 — Contact school about implementation</h3>
                {selectedCandidate ? (
                  <>
                    <p>
                      Notify lead author and ask <strong>{selectedCandidate.institution}</strong>{" "}
                      whether they will support implementation of{" "}
                      <strong>{selectedCandidate.title}</strong>.
                    </p>
                    <label htmlFor="phone">Lead author phone</label>
                    <input
                      id="phone"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                    />
                    <div className="reviewer-quick-actions">
                      <button
                        type="button"
                        className="role-accent"
                        onClick={() => void contactSchool()}
                        disabled={working}
                      >
                        {working ? "Sending…" : "Contact school about implementation"}
                      </button>
                      <Link to="/reviewer/school" className="button secondary">
                        Switch to School reviewer
                      </Link>
                    </div>
                    {selectedCandidate.status === "SCHOOL_REVIEW" && (
                      <p className="alert" style={{ marginTop: 16 }}>
                        School inquiry sent. Switch to School reviewer to confirm implementation
                        support, then return here to evaluate.
                      </p>
                    )}
                    {schoolConfirmed && (
                      <button
                        type="button"
                        className="role-accent"
                        style={{ marginTop: 12 }}
                        onClick={() => setStep("evaluate")}
                      >
                        School confirmed — continue to evaluation
                      </button>
                    )}
                  </>
                ) : (
                  <p>Complete the match step first.</p>
                )}
              </div>
            )}

            {step === "evaluate" && (
              <div className="card">
                <h3>Step 4 — Prototype evaluation</h3>
                {!schoolConfirmed && selectedCandidate?.status === "SCHOOL_REVIEW" ? (
                  <p>
                    Waiting for school to respond to the implementation inquiry.{" "}
                    <Link to="/reviewer/school">Go to School reviewer</Link>.
                  </p>
                ) : (
                  <>
                    <p>Rubric pre-filled for demo. Adjust scores or submit as-is.</p>
                    <div className="rubric-grid">
                      {RUBRIC.map((key) => (
                        <div key={key} className="rubric-item">
                          <label htmlFor={key}>{key.replace(/([A-Z])/g, " $1")}</label>
                          <input
                            id={key}
                            type="number"
                            min={0}
                            max={5}
                            value={scores[key] ?? 4}
                            onChange={(e) =>
                              setScores({ ...scores, [key]: Number(e.target.value) })
                            }
                          />
                        </div>
                      ))}
                    </div>
                    <label htmlFor="findings">Findings</label>
                    <textarea
                      id="findings"
                      value={findings}
                      onChange={(e) => setFindings(e.target.value)}
                      rows={3}
                    />
                    <button
                      type="button"
                      className="role-accent"
                      onClick={() => void submitEvaluation()}
                      disabled={working}
                    >
                      {working ? "Recording…" : "Record evaluation (pilot recommended)"}
                    </button>
                  </>
                )}
              </div>
            )}

            {step === "gallery" && (
              <div className="card reviewer-featured">
                <h3>Step 5 — Publish to gallery</h3>
                {selectedCandidate ? (
                  <>
                    <p>
                      <strong>{selectedCandidate.title}</strong>
                    </p>
                    <p>Publication shares metadata only — no PDFs or private evaluations.</p>
                    <div className="reviewer-quick-actions">
                      <button
                        type="button"
                        className="role-accent"
                        onClick={() => void approveGallery()}
                        disabled={working}
                      >
                        {working ? "Publishing…" : "Publish to gallery"}
                      </button>
                      <Link to="/gallery" className="button">
                        View public gallery
                      </Link>
                    </div>
                  </>
                ) : (
                  <p>Complete evaluation on a project first.</p>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <AppFooter />
    </div>
  );
}
