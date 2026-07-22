import { Link, Outlet, useSearchParams } from "react-router-dom";
import AppFooter from "../AppFooter";
import "../../styles/student.css";

export default function StudentLayout() {
  const [searchParams] = useSearchParams();
  const phoneFrame = searchParams.get("frame") === "phone";

  return (
    <div className={`student-app${phoneFrame ? " student-app--phone" : ""}`}>
      <header className="student-app__header">
        <div className="student-app__header-inner">
          <Link to="/" className="student-app__back">
            ← Roles
          </Link>
          <div className="student-app__brand">
            <span className="student-app__logo">eGov</span>
            <div>
              <strong>Student Research</strong>
              <small>e-Innovation submission</small>
            </div>
          </div>
        </div>
      </header>

      <main className="student-app__main">
        {phoneFrame ? (
          <div className="student-phone-shell">
            <div className="student-phone-frame">
              <div className="student-phone-notch" aria-hidden="true" />
              <div className="student-phone-screen">
                <Outlet />
              </div>
            </div>
          </div>
        ) : (
          <div className="student-app__content">
            <Outlet />
          </div>
        )}
      </main>

      <AppFooter />
    </div>
  );
}
