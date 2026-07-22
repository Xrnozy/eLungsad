import { useEffect, useState } from "react";
import PageShell from "../components/PageShell";
import { apiGet, apiPost, reviewerHeaders } from "../lib/api";

type Candidate = {
  id: string;
  title: string;
  abstract: string;
  institution: string;
  region: string;
  sectorTags: string[];
  status: string;
  demoData?: boolean;
};

type SanitizedReport = {
  caseNumber: string;
  subject: string;
  status: string;
  formattedStatus?: string;
  message?: string;
  piiStripped?: boolean;
};

export default function MatchingPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [reports, setReports] = useState<SanitizedReport[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [selectedCase, setSelectedCase] = useState<SanitizedReport | null>(null);
  const [sector, setSector] = useState("");
  const [explanation, setExplanation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const headers = reviewerHeaders("dost", "DOST-STII");

  async function loadData() {
    setError(null);
    try {
      const [candidateRes, reportRes] = await Promise.all([
        apiGet<{ candidates: Candidate[] }>(
          `/matching/candidates${sector ? `?sector=${encodeURIComponent(sector)}` : ""}`,
          undefined,
          headers,
        ),
        apiGet<{ reports: SanitizedReport[]; demoData?: boolean }>(
          "/matching/ereport/reports",
          undefined,
          headers,
        ),
      ]);
      setCandidates(candidateRes.candidates);
      setReports(reportRes.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load matching data");
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function requestExplanation() {
    if (!selectedCandidate || !selectedCase) return;
    setExplanation(null);
    try {
      const result = await apiPost<{
        advisory: boolean;
        explanation: string | null;
        note?: string;
        error?: string;
      }>(
        `/matching/${selectedCandidate.id}/explain`,
        {
          caseNumber: selectedCase.caseNumber,
          caseSummary: selectedCase.message ?? selectedCase.subject,
        },
        undefined,
        headers,
      );
      setExplanation(
        result.explanation ??
          result.error ??
          "AI unavailable — use deterministic filters and manual review.",
      );
    } catch (err) {
      setExplanation(err instanceof Error ? err.message : "AI request failed");
    }
  }

  async function approveMatch() {
    if (!selectedCandidate || !selectedCase) return;
    setMessage(null);
    setError(null);
    try {
      await apiPost(
        `/matching/${selectedCandidate.id}/approve`,
        {
          caseNumber: selectedCase.caseNumber,
          advisoryExplanation: explanation ?? undefined,
        },
        undefined,
        headers,
      );
      setMessage("Match approved (case number reference stored only).");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approve failed");
    }
  }

  return (
    <PageShell
      theme="ereport"
      welcome={{
        name: "eReport Matcher",
        email: "matcher@egov.ph",
        subtitle: "Citizen Case Matching — PII stripped",
        actions: (
          <button type="button" className="btn-outline btn-sm" onClick={() => void loadData()}>
            Refresh data
          </button>
        ),
      }}
    >
      <div className="demo-banner">
        eReport matching — complainant PII stripped. AI explanations are advisory;
        human must approve. Uses real eReport when credentials are configured.
      </div>

      <div className="card">
        <div className="filter-row">
          <div>
            <label htmlFor="sector">Sector filter</label>
            <input
              id="sector"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              placeholder="e.g. disaster"
            />
          </div>
          <button type="button" onClick={() => void loadData()}>
            Apply filters
          </button>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {message && <div className="alert alert--success">{message}</div>}

      <div className="two-col">
        <div className="card">
          <h3>Endorsed candidates</h3>
          <p>
            <span className="badge badge--dost">{candidates.length} available</span>
          </p>
          {candidates.length === 0 ? (
            <p>No endorsed candidates. Complete school endorsement first.</p>
          ) : (
            <ul className="queue-list">
              {candidates.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`queue-item${selectedCandidate?.id === c.id ? " selected" : ""}`}
                    onClick={() => setSelectedCandidate(c)}
                  >
                    <div>
                      <div className="queue-item__title">
                        {c.title} {c.demoData && <span className="badge badge--muted">fixture</span>}
                      </div>
                      <div className="queue-item__meta">
                        {c.institution} · {c.sectorTags.join(", ")}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3>Sanitized eReport cases</h3>
          <p>
            <span className="badge badge--ereport">{reports.length} cases</span>{" "}
            <span className="badge badge--muted">PII stripped</span>
          </p>
          {reports.length === 0 ? (
            <p>No sanitized cases available.</p>
          ) : (
            <ul className="queue-list">
              {reports.map((r) => (
                <li key={r.caseNumber}>
                  <button
                    type="button"
                    className={`queue-item${selectedCase?.caseNumber === r.caseNumber ? " selected" : ""}`}
                    onClick={() => setSelectedCase(r)}
                  >
                    <div>
                      <div className="queue-item__title">{r.caseNumber}</div>
                      <div className="queue-item__meta">{r.subject}</div>
                    </div>
                    <span className="badge badge--ereport">{r.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {selectedCandidate && selectedCase && (
        <div className="match-panel">
          <h3>Match review</h3>
          <p>
            <strong>{selectedCandidate.title}</strong>{" "}
            <span className="match-arrow">↔</span>{" "}
            <strong>{selectedCase.caseNumber}</strong>
          </p>
          <p>{selectedCandidate.abstract}</p>
          <p style={{ fontSize: 13 }}>
            Case: {selectedCase.message ?? selectedCase.subject}
          </p>

          <div className="action-row">
            <button type="button" className="btn-outline" onClick={() => void requestExplanation()}>
              Get advisory eGovAI explanation
            </button>
            <button type="button" onClick={() => void approveMatch()}>
              Approve match (human)
            </button>
          </div>

          {explanation && (
            <div className="card card--flat" style={{ marginTop: 16, marginBottom: 0 }}>
              <span className="badge badge--ereport">Advisory AI</span>
              <p style={{ marginTop: 8 }}>{explanation}</p>
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
}
