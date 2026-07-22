import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PortalLayout from "../../components/PortalLayout";
import { apiGet, reviewerHeaders } from "../../lib/api";

type Tab = "types" | "submit" | "list" | "case";

const REPORT_TYPES = [
  { code: "DISASTER", label: "Disaster & calamity", description: "Flooding, landslides, typhoon damage" },
  { code: "INFRA", label: "Infrastructure", description: "Roads, bridges, public facilities" },
  { code: "HEALTH", label: "Health & sanitation", description: "Clinic access, waste management" },
  { code: "ENV", label: "Environment", description: "Pollution, deforestation, water quality" },
];

type SanitizedCase = {
  caseNumber?: string;
  case_number?: string;
  subject: string;
  status?: string;
  formattedStatus?: string;
  message?: string;
  region?: string;
  piiStripped?: boolean;
};

type CaseResponse = {
  case: Record<string, unknown>;
  region?: string;
  matchHint?: string;
  demoData?: boolean;
};

export default function EreportSimulationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (searchParams.get("tab") as Tab) || "list";
  const [reports, setReports] = useState<SanitizedCase[]>([]);
  const [selectedCase, setSelectedCase] = useState<Record<string, unknown> | null>(null);
  const [caseLookup, setCaseLookup] = useState("");
  const [submitSubject, setSubmitSubject] = useState("");
  const [submitType, setSubmitType] = useState("DISASTER");
  const [submitResult, setSubmitResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab === "list" || tab === "case") {
      setLoading(true);
      setError(null);
      const headers = reviewerHeaders("dost", "DOST-STII");
      Promise.all([
        apiGet<{ reports: SanitizedCase[] }>(
          "/matching/ereport/reports",
          undefined,
          headers,
        ).catch(() => ({ reports: [] as SanitizedCase[] })),
        apiGet<{ candidates: SanitizedCase[] }>("/demo/ereport/matches").catch(() => ({
          candidates: [] as SanitizedCase[],
        })),
      ])
        .then(([matchRes, demoRes]) => {
          const fromMatching = matchRes.reports ?? [];
          const fromDemo = (demoRes.candidates ?? []).map((c) => ({
            caseNumber: c.caseNumber,
            subject: c.subject,
            region: c.region,
            status: "OPEN",
            piiStripped: true,
          }));
          const merged = [...fromMatching];
          for (const d of fromDemo) {
            if (!merged.some((m) => (m.caseNumber ?? m.case_number) === d.caseNumber)) {
              merged.push(d);
            }
          }
          setReports(merged);
        })
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [tab]);

  async function lookupCase() {
    if (!caseLookup.trim()) return;
    setLoading(true);
    setError(null);
    setSelectedCase(null);
    try {
      const result = await apiGet<CaseResponse>("/demo/ereport/case");
      setSelectedCase({
        ...result.case,
        region: result.region,
        matchHint: result.matchHint,
        demoData: result.demoData ?? true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Case lookup failed");
    } finally {
      setLoading(false);
    }
  }

  function simulateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const fakeCase = `ER-DEMO-${Date.now().toString(36).toUpperCase()}`;
    setSubmitResult(
      `Simulated complaint submitted. Case number: ${fakeCase} (fixture — not sent to live eReport).`,
    );
    setSubmitSubject("");
  }

  function setTab(next: Tab) {
    setSearchParams({ tab: next });
  }

  return (
    <PortalLayout
      portalId="ereport"
      portalTitle="eReport Simulation"
      portalSubtitle="e-Innovation · Integration Demo"
      userName="Integration Tester"
      userEmail="demo@ereport-simulation.gov.ph"
      userRole="eReport API Demo"
      catalogTitle="Simulation console"
      breadcrumb={
        <>
          <Link to="/portal/ereport">eReport Portal</Link>
          {" / "}
          <span>Simulation</span>
        </>
      }
      welcomeActions={undefined}
      cards={undefined}
    >
      <div className="ereport-pii-notice">
        All data on this page is sanitized demo fixture data. Complainant PII is stripped before display.
      </div>

      <div className="ereport-sim-tabs" role="tablist">
        {(
          [
            ["types", "Report types"],
            ["submit", "Submit complaint"],
            ["list", "Reports list"],
            ["case", "View by case number"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className={`ereport-sim-tab ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p style={{ color: "#b91c1c" }}>{error}</p>}

      {tab === "types" && (
        <div className="portal-grid">
          {REPORT_TYPES.map((type) => (
            <div key={type.code} className="portal-card" style={{ cursor: "default" }}>
              <div className="portal-card-icon">{type.code.charAt(0)}</div>
              <h3 className="portal-card-title">{type.label}</h3>
              <p className="portal-card-subtitle">{type.code}</p>
              <p className="portal-card-desc">{type.description}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "submit" && (
        <div className="card">
          <h3>Submit complaint (simulated)</h3>
          <p style={{ color: "#64748b", fontSize: 14 }}>
            This form does not call the live eReport API. It generates a demo case reference only.
          </p>
          <form onSubmit={simulateSubmit}>
            <label htmlFor="submit-type">Report type</label>
            <select
              id="submit-type"
              value={submitType}
              onChange={(e) => setSubmitType(e.target.value)}
            >
              {REPORT_TYPES.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.label}
                </option>
              ))}
            </select>
            <label htmlFor="submit-subject">Subject</label>
            <input
              id="submit-subject"
              value={submitSubject}
              onChange={(e) => setSubmitSubject(e.target.value)}
              placeholder="Brief description of the issue"
              required
            />
            <button type="submit">Submit (simulation)</button>
          </form>
          {submitResult && <p style={{ color: "#15803d" }}>{submitResult}</p>}
        </div>
      )}

      {tab === "list" && (
        <div>
          <h3 className="portal-section-title">Sanitized reports</h3>
          {loading && <p>Loading…</p>}
          {!loading && reports.length === 0 && <p>No demo reports available.</p>}
          {reports.map((r) => {
            const num = r.caseNumber ?? r.case_number ?? "unknown";
            return (
              <div key={num} className="ereport-case-card">
                <h4>
                  {num}: {r.subject}
                </h4>
                <p className="ereport-case-meta">
                  Status: {r.formattedStatus ?? r.status ?? "OPEN"}
                  {r.region ? ` · Region: ${r.region}` : ""}
                  {r.piiStripped !== false ? " · PII stripped" : ""}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {tab === "case" && (
        <div className="card">
          <h3>Look up case by number</h3>
          <label htmlFor="case-lookup">Case number</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              id="case-lookup"
              value={caseLookup}
              onChange={(e) => setCaseLookup(e.target.value)}
              placeholder="e.g. ER-2024-00123"
              style={{ flex: 1, minWidth: 200, marginBottom: 0 }}
            />
            <button type="button" onClick={() => void lookupCase()} disabled={loading}>
              {loading ? "Loading…" : "Look up"}
            </button>
          </div>
          {selectedCase && (
            <div className="ereport-case-card" style={{ marginTop: 16 }}>
              <h4>Sanitized case payload</h4>
              <pre style={{ fontSize: 12, overflow: "auto" }}>
                {JSON.stringify(selectedCase, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
