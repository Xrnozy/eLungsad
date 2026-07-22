import { Link } from "react-router-dom";
import PortalLayout from "../../components/PortalLayout";
import MatchingPage from "../MatchingPage";

export default function DostMatchingPortalPage() {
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
          <span>eReport matching</span>
        </>
      }
    >
      <MatchingPage />
    </PortalLayout>
  );
}
