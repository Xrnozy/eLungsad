import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { HarnessReport } from "@e-innovation/contracts";
import AppFooter from "../components/AppFooter";
import { apiGet } from "../lib/api";

type PublicConfig = {
  apiPublicUrl: string;
  demoMode?: boolean;
  liveApiEnabled?: boolean;
  credentialReadiness: Record<string, unknown>;
};

export default function AdminStatusPage() {
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [report, setReport] = useState<HarnessReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<PublicConfig>("/config/public")
      .then(setConfig)
      .catch((err: Error) => setError(err.message));
  }, []);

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
    <div className="role-home">
      <header className="role-home__header">
        <div className="role-home__header-inner">
          <Link to="/" className="reviewer-app__back">
            ← Roles
          </Link>
          <div>
            <strong>API status</strong>
            <small>Integration readiness (admin)</small>
          </div>
        </div>
      </header>

      <main className="reviewer-app__main">
        <div className="card">
          <h2>Configuration</h2>
          {error && <div className="alert alert--error">{error}</div>}
          {config && (
            <pre style={{ fontSize: 12, overflow: "auto" }}>
              {JSON.stringify(config, null, 2)}
            </pre>
          )}
        </div>

        <div className="card">
          <h2>Integration harness</h2>
          <p>Run provider proofs against configured eGov credentials.</p>
          <button type="button" onClick={() => void runHarness()} disabled={loading}>
            {loading ? "Running…" : "Run harness"}
          </button>
          {report && (
            <>
              <h3>Summary</h3>
              <pre style={{ fontSize: 12, overflow: "auto" }}>
                {JSON.stringify(report.summary, null, 2)}
              </pre>
              {report.serviceModes && (
                <>
                  <h3>Service modes</h3>
                  <pre style={{ fontSize: 12, overflow: "auto" }}>
                    {JSON.stringify(report.serviceModes, null, 2)}
                  </pre>
                </>
              )}
            </>
          )}
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
