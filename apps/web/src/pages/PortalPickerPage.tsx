import { Link } from "react-router-dom";
import { isWebDemoMode } from "../lib/demo";
import "../styles/portal.css";

const PORTALS = [
  {
    to: "/portal/school",
    icon: "SCH",
    title: "School Portal",
    description:
      "OSD reviewers manage submission queues, endorse or return research, and configure institution settings.",
  },
  {
    to: "/portal/dost",
    icon: "DST",
    title: "DOST Portal",
    description:
      "DOST evaluators review endorsed projects, match eReport cases, and conduct outreach evaluations.",
  },
  {
    to: "/portal/ereport",
    icon: "eR",
    title: "eReport Simulation",
    description:
      "Demo eReport integration — browse report types, submit simulated complaints, and view sanitized cases.",
  },
] as const;

export default function PortalPickerPage() {
  return (
    <div className="portal-picker">
      {isWebDemoMode() && (
        <div className="portal-demo-banner" role="status">
          <strong>DEMO SIMULATION — not live eGov data</strong>
        </div>
      )}
      <header className="portal-picker-header">
        <h1>e-Innovation Institutional Portals</h1>
        <p>Select your portal to continue</p>
      </header>
      <main className="portal-picker-main">
        <div className="portal-picker-grid">
          {PORTALS.map((portal) => (
            <Link key={portal.to} to={portal.to} className="portal-picker-card">
              <div className="portal-picker-icon">{portal.icon}</div>
              <h2>{portal.title}</h2>
              <p>{portal.description}</p>
            </Link>
          ))}
        </div>
        <p className="portal-picker-footer">
          <Link to="/demo/walkthrough">Demo walkthrough</Link>
          {" · "}
          <Link to="/gallery">Public gallery</Link>
          {" · "}
          <Link to="/harness">Integration harness</Link>
        </p>
      </main>
    </div>
  );
}
