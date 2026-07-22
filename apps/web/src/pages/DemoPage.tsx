import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DemoBanner from "../components/DemoBanner";
import { apiGet } from "../lib/api";

export default function DemoPage() {
  const [consent, setConsent] = useState<unknown>(null);
  const [matches, setMatches] = useState<unknown>(null);

  useEffect(() => {
    apiGet("/demo/consent/package").then(setConsent);
    apiGet("/demo/ereport/matches").then(setMatches);
  }, []);

  return (
    <div>
      <DemoBanner />
      <div className="card">
        <p>
          For the full guided story, use the{" "}
          <Link to="/demo/walkthrough">Demo Walkthrough</Link>.
        </p>
      </div>
      <div className="card">
        <h3>Consent package fixture (Phase 3)</h3>
        <pre>{JSON.stringify(consent, null, 2)}</pre>
      </div>
      <div className="card">
        <h3>eReport match fixture (Phase 6)</h3>
        <pre>{JSON.stringify(matches, null, 2)}</pre>
      </div>
    </div>
  );
}
