import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet } from "../../lib/student/api";

export default function StudentDemoPage() {
  const [consent, setConsent] = useState<unknown>(null);
  const [matches, setMatches] = useState<unknown>(null);

  useEffect(() => {
    void apiGet("/demo/consent/package").then(setConsent).catch(() => undefined);
    void apiGet("/demo/ereport/matches").then(setMatches).catch(() => undefined);
  }, []);

  return (
    <>
      <div className="student-banner">
        Demo data — Phases 3+ use local-only fixtures (no blockchain).
      </div>

      <div className="student-card">
        <p className="student-card-title">Consent package fixture</p>
        <pre style={{ fontSize: 11, overflow: "auto", margin: 0 }}>
          {JSON.stringify(consent, null, 2)}
        </pre>
      </div>

      <div className="student-card">
        <p className="student-card-title">eReport match fixture</p>
        <pre style={{ fontSize: 11, overflow: "auto", margin: 0 }}>
          {JSON.stringify(matches, null, 2)}
        </pre>
      </div>

      <Link to="/student" className="student-link">
        ← Back to home
      </Link>
    </>
  );
}
