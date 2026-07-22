import { useState } from "react";
import type { HarnessReport } from "@e-innovation/contracts";
import { apiGet } from "../lib/api";

export default function HarnessPage() {
  const [report, setReport] = useState<HarnessReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runHarness() {
    setLoading(true);
    setError(null);
    try {
      const result = await apiGet<HarnessReport>("/harness/run");
      setReport(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harness failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="card">
        <h2>Phase 0 Integration Harness</h2>
        <p>Runs provider proofs against staging credentials configured in the API.</p>
        <button onClick={runHarness} disabled={loading}>
          {loading ? "Running…" : "Run harness"}
        </button>
        {error && <p>{error}</p>}
      </div>
      {report && (
        <div className="card">
          <h3>Summary</h3>
          <pre>{JSON.stringify(report.summary, null, 2)}</pre>
          {report.liveApiEnabled !== undefined && (
            <p>
              Live API: {report.liveApiEnabled ? "enabled" : "disabled"}
            </p>
          )}
          {report.serviceModes && (
            <>
              <h3>Service modes</h3>
              <pre>{JSON.stringify(report.serviceModes, null, 2)}</pre>
            </>
          )}
          <h3>Proofs</h3>
          <pre>{JSON.stringify(report.proofs, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
