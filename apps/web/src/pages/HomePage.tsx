import { Link, useNavigate } from "react-router-dom";
import AppFooter from "../components/AppFooter";

const ROLES = [
  {
    id: "student",
    to: "/student",
    title: "Student Researcher",
    description: "Submit research for DOST/agency evaluation — co-authors and integrity receipt included.",
    badge: "ST",
    accent: "school",
  },
  {
    id: "agency",
    to: "/reviewer/agency",
    title: "Agency (DOST)",
    description: "Review submitted projects first, match to eReport cases, and evaluate prototypes.",
    badge: "AG",
    accent: "dost",
  },
  {
    id: "school",
    to: "/reviewer/school",
    title: "School Reviewer",
    description: "Respond when DOST asks whether your institution will support implementation.",
    badge: "SC",
    accent: "school",
  },
] as const;

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="role-home">
      <header className="role-home__header">
        <div className="role-home__header-inner">
          <div className="role-home__brand">
            <span className="portal-logo__mark">ei</span>
            <div>
              <strong>e-Innovation</strong>
              <small>Research authorship platform</small>
            </div>
          </div>
          <Link to="/gallery" className="role-home__gallery-link">
            Public gallery
          </Link>
        </div>
      </header>

      <main className="role-home__main">
        <div className="role-home__intro">
          <h1>Choose your role</h1>
          <p>
            Students submit for agency evaluation. DOST reviews and matches first; schools confirm
            implementation willingness when DOST reaches out.
          </p>
        </div>

        <div className="role-picker-grid">
          {ROLES.map((role) => (
            <article key={role.id} className={`role-picker-card role-picker-card--${role.accent}`}>
              <span className="role-picker-card__badge" aria-hidden="true">
                {role.badge}
              </span>
              <h2>{role.title}</h2>
              <p>{role.description}</p>
              <button
                type="button"
                className="role-picker-card__start role-accent"
                onClick={() => navigate(role.to)}
              >
                Start
              </button>
            </article>
          ))}
        </div>

        <p className="role-home__hint">
          Demo path: Student → DOST → School → Gallery. Pre-seeded with Maria Santos and FloodWatch
          IoT at UP Diliman.
        </p>
      </main>

      <AppFooter />
    </div>
  );
}
