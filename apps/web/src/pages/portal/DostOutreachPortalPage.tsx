import { Link } from "react-router-dom";
import PortalLayout from "../../components/PortalLayout";
import OutreachPage from "../OutreachPage";

export default function DostOutreachPortalPage() {
  return (
    <PortalLayout
      portalId="dost"
      portalTitle="DOST Portal"
      portalSubtitle="e-Innovation · STII Evaluation"
      userName="Engr. Mark Villanueva"
      userEmail="m.villanueva@dost.gov.ph"
      userRole="DOST Evaluator"
      catalogTitle=""
      cards={undefined}
      breadcrumb={
        <>
          <Link to="/portal/dost">DOST Portal</Link>
          {" / "}
          <span>Outreach & evaluation</span>
        </>
      }
    >
      <OutreachPage />
    </PortalLayout>
  );
}
