import { Link } from "react-router-dom";
import PortalLayout from "../../components/PortalLayout";

export default function DostPortalPage() {
  return (
    <PortalLayout
      portalId="dost"
      portalTitle="DOST Portal"
      portalSubtitle="e-Innovation · STII Evaluation"
      userName="Engr. Mark Villanueva"
      userEmail="m.villanueva@dost.gov.ph"
      userRole="DOST Evaluator"
      catalogTitle="Evaluation services"
      welcomeActions={
        <>
          <Link to="/portal/dost/matching" className="portal-btn-outline">
            Open eReport matching
          </Link>
          <span className="portal-btn-outline" style={{ opacity: 0.6, cursor: "default" }}>
            View API credentials
          </span>
        </>
      }
      cards={[
        {
          title: "Endorsed projects",
          subtitle: "Pipeline",
          description:
            "Browse school-endorsed research candidates ready for DOST sector matching and evaluation.",
          to: "/portal/dost/matching",
          icon: "P",
        },
        {
          title: "eReport matching",
          subtitle: "Integration",
          description:
            "Match endorsed research to sanitized eReport cases. Complainant PII is stripped; AI explanations are advisory only.",
          to: "/portal/dost/matching",
          icon: "M",
        },
        {
          title: "Outreach & evaluation",
          subtitle: "Field work",
          description:
            "Notify lead authors, collect stakeholder confirmations, and record prototype evaluation scores.",
          to: "/portal/dost/outreach",
          icon: "O",
        },
        {
          title: "Prototype review",
          subtitle: "Assessment",
          description:
            "Score prototypes against the DOST rubric — problem fit, security, scalability, and team capacity.",
          to: "/portal/dost/outreach",
          icon: "R",
        },
      ]}
    />
  );
}
