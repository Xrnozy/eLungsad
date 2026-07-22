import { Link } from "react-router-dom";
import PortalLayout from "../../components/PortalLayout";

export default function EreportPortalPage() {
  return (
    <PortalLayout
      portalId="ereport"
      portalTitle="eReport Simulation"
      portalSubtitle="e-Innovation · Integration Demo"
      userName="Integration Tester"
      userEmail="demo@ereport-simulation.gov.ph"
      userRole="eReport API Demo"
      catalogTitle="eReport services"
      welcomeActions={
        <>
          <Link to="/portal/ereport/simulation" className="portal-btn-outline">
            Open simulation console
          </Link>
          <span className="portal-btn-outline" style={{ opacity: 0.6, cursor: "default" }}>
            View API credentials
          </span>
        </>
      }
      cards={[
        {
          title: "Report types",
          subtitle: "Catalog",
          description:
            "Browse available eReport complaint categories — disaster, infrastructure, health, and more.",
          to: "/portal/ereport/simulation?tab=types",
          icon: "T",
        },
        {
          title: "Submit complaint",
          subtitle: "Simulation",
          description:
            "Simulate submitting a citizen complaint. No real PII is collected; responses use fixture data.",
          to: "/portal/ereport/simulation?tab=submit",
          icon: "+",
        },
        {
          title: "Reports list",
          subtitle: "Browse",
          description:
            "View sanitized report summaries from the demo API. Complainant details are stripped.",
          to: "/portal/ereport/simulation?tab=list",
          icon: "≡",
        },
        {
          title: "View by case number",
          subtitle: "Lookup",
          description:
            "Look up a case by number and inspect the sanitized payload returned by the eReport adapter.",
          to: "/portal/ereport/simulation?tab=case",
          icon: "#",
        },
      ]}
    />
  );
}
