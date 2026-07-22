import { Navigate, Route, Routes } from "react-router-dom";
import SimulationBanner from "./components/SimulationBanner";
import RedirectTo from "./components/RedirectTo";
import StudentLayout from "./components/student/StudentLayout";
import AdminStatusPage from "./pages/AdminStatusPage";
import DemoWalkthroughPage from "./pages/DemoWalkthroughPage";
import GalleryPage from "./pages/GalleryPage";
import HomePage from "./pages/HomePage";
import AgencyReviewerPage from "./pages/reviewer/AgencyReviewerPage";
import SchoolReviewerPage from "./pages/reviewer/SchoolReviewerPage";
import SsoBridgePage from "./pages/SsoBridgePage";
import StudentConsentPage from "./pages/student/StudentConsentPage";
import StudentFlowPage from "./pages/student/StudentFlowPage";
import {
  StudentAuthCallbackPage,
  StudentLivenessCallbackPage,
} from "./pages/student/StudentVerifyPage";

export default function App() {
  return (
    <>
      <SimulationBanner />
      <Routes>
      <Route path="/" element={<HomePage />} />

      <Route path="/student" element={<StudentLayout />}>
        <Route index element={<StudentFlowPage />} />
        <Route path="consent" element={<StudentConsentPage />} />
        <Route path="liveness/callback" element={<StudentLivenessCallbackPage />} />
        <Route path="auth/callback" element={<StudentAuthCallbackPage />} />
        {/* Legacy student routes → unified flow */}
        <Route path="verify" element={<Navigate to="/student" replace />} />
        <Route path="draft" element={<Navigate to="/student" replace />} />
        <Route path="submission" element={<Navigate to="/student" replace />} />
        <Route path="integrity" element={<Navigate to="/student" replace />} />
        <Route path="outreach" element={<Navigate to="/student" replace />} />
        <Route path="demo" element={<Navigate to="/student" replace />} />
      </Route>

      <Route path="/reviewer/school" element={<SchoolReviewerPage />} />
      <Route path="/reviewer/agency" element={<AgencyReviewerPage />} />

      <Route path="/gallery" element={<GalleryPage />} />
      <Route path="/admin/status" element={<AdminStatusPage />} />
      <Route path="/sso-bridge" element={<SsoBridgePage />} />
      <Route path="/demo/walkthrough" element={<DemoWalkthroughPage />} />

      {/* Legacy portal routes → new flows */}
      <Route path="/school" element={<RedirectTo to="/reviewer/school" />} />
      <Route path="/matching" element={<RedirectTo to="/reviewer/agency" />} />
      <Route path="/outreach" element={<RedirectTo to="/reviewer/agency" />} />
      <Route path="/harness" element={<RedirectTo to="/admin/status" />} />
      <Route path="/demo" element={<RedirectTo to="/demo/walkthrough" />} />
      <Route path="/portal/school" element={<RedirectTo to="/reviewer/school" />} />
      <Route path="/portal/school/review" element={<RedirectTo to="/reviewer/school" />} />
      <Route path="/portal/dost" element={<RedirectTo to="/reviewer/agency" />} />
      <Route path="/portal/dost/matching" element={<RedirectTo to="/reviewer/agency" />} />
      <Route path="/portal/dost/outreach" element={<RedirectTo to="/reviewer/agency" />} />
      <Route path="/portal/ereport" element={<RedirectTo to="/reviewer/agency" />} />
      <Route path="/portal/ereport/simulation" element={<RedirectTo to="/reviewer/agency" />} />
    </Routes>
    </>
  );
}
