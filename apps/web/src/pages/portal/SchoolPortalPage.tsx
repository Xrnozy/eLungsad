import { Link } from "react-router-dom";
import { useState } from "react";
import PortalLayout from "../../components/PortalLayout";

const INSTITUTIONS = [
  "Demo State University",
  "University of the Philippines Diliman",
  "De La Salle University",
];

export default function SchoolPortalPage() {
  const [institution, setInstitution] = useState(INSTITUTIONS[0]);

  return (
    <PortalLayout
      portalId="school"
      portalTitle="School Portal"
      portalSubtitle="e-Innovation · OSD Review"
      userName="Dr. Ana Reyes"
      userEmail="ana.reyes@demo-state-university.edu.ph"
      userRole="School / OSD Reviewer"
      catalogTitle="Review services"
      welcomeActions={
        <>
          <label htmlFor="institution-picker" className="sr-only">
            Institution
          </label>
          <select
            id="institution-picker"
            className="portal-institution-select"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
          >
            {INSTITUTIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <Link to="/portal/school/review" className="portal-btn-outline">
            Open review queue
          </Link>
          <span className="portal-btn-outline" style={{ opacity: 0.6, cursor: "default" }}>
            View credentials
          </span>
        </>
      }
      cards={[
        {
          title: "Submission queue",
          subtitle: "Review",
          description:
            "View affiliated research submissions awaiting school endorsement. Least-privilege scoping by institution.",
          to: "/portal/school/review",
          icon: "Q",
        },
        {
          title: "Endorse / Return / Reject",
          subtitle: "Decisions",
          description:
            "Record endorsement, return for revision, or reject with required reason. All actions are audit-logged.",
          to: "/portal/school/review",
          icon: "✓",
        },
        {
          title: "Institution settings",
          subtitle: "Configuration",
          description:
            "Manage institution profile, reviewer assignments, and affiliation boundaries for your campus.",
          to: "/portal/school/review",
          icon: "⚙",
        },
      ]}
    />
  );
}
