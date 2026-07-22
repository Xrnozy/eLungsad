import { Link, useLocation } from "react-router-dom";
import { stageForPath, STUDENT_STAGES } from "../../lib/student/stages";

export default function StageProgress() {
  const location = useLocation();
  const current = stageForPath(location.pathname);

  return (
    <nav className="student-stage-progress" aria-label="Journey stages 0–8">
      {STUDENT_STAGES.map((stage) => {
        const active = stage.id === current;
        const complete = stage.id < current;
        return (
          <Link
            key={stage.id}
            to={stage.path}
            className={`student-stage-chip${active ? " active" : ""}${complete ? " complete" : ""}`}
            title={`Stage ${stage.id}: ${stage.label}`}
          >
            <span className="student-stage-num">{stage.id}</span>
            <span className="student-stage-label">{stage.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
