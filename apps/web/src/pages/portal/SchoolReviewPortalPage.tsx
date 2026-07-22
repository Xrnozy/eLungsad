import { Link } from "react-router-dom";
import PortalLayout from "../../components/PortalLayout";
import SchoolReviewPage from "../SchoolReviewPage";

export default function SchoolReviewPortalPage() {
  return (
    <PortalLayout
      portalId="school"
      portalTitle="School Portal"
      portalSubtitle="e-Innovation · OSD Review"
      userName="Dr. Ana Reyes"
      userEmail="ana.reyes@demo-state-university.edu.ph"
      userRole="School / OSD Reviewer"
      catalogTitle=""
      cards={undefined}
      breadcrumb={
        <>
          <Link to="/portal/school">School Portal</Link>
          {" / "}
          <span>Submission queue</span>
        </>
      }
    >
      <SchoolReviewPage />
    </PortalLayout>
  );
}
