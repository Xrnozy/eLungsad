import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { ResearchDraft } from "@e-innovation/contracts";
import StudentIdentitySignIn from "../../components/student/StudentIdentitySignIn";
import FlowStepper from "../../components/FlowStepper";
import Toast from "../../components/Toast";
import { exchangeEgovCode } from "../../lib/student/auth";
import { apiDelete, apiGet, apiPost } from "../../lib/student/api";
import {
  createEmptyDraft,
  createSimulationDraft,
  digestPdfFile,
  loadDraft,
  saveDraft,
  validateHttpsUrl,
  validatePdfSelection,
} from "../../lib/student/draft";
import {
  loadFlowState,
  saveFlowState,
  stepIndex,
  STUDENT_FLOW_STEPS,
  type StudentStep,
} from "../../lib/student/flow";
import {
  clearSessionId,
  getSessionId,
  getLocalDemoProfile,
  isDemoSession,
  isLocalDemoSession,
  updateLocalDemoProfile,
} from "../../lib/student/session";
import { isWebDemoMode } from "../../lib/demo";
import { userFacingError } from "../../lib/demoUi";
import { completeLivenessVerification, setLivenessReturn } from "./StudentVerifyPage";

type SessionProfile = {
  userRef: string;
  firstName: string;
  lastName: string;
  isMinor: boolean;
  guardianConsentGranted?: boolean;
  verified: boolean;
  verificationRef: string | null;
};

const AGREEMENT_POINTS = [
  "Authors retain authorship and ownership of the work.",
  "The affiliated school is not automatically a co-owner unless authors and school separately agree.",
  "The work may be shared with government agencies to evaluate public-sector fit.",
  "Submitting false co-author information may be grounds for rejection.",
];

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function LoadingPanel({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="loading-panel" aria-busy="true">
      <div className="loading-panel__spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export default function StudentFlowPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState<StudentStep>(() => loadFlowState().step);
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [draft, setDraft] = useState<ResearchDraft>(createEmptyDraft());
  const [packageId, setPackageId] = useState<string | null>(() => loadFlowState().packageId);
  const [packageDigest, setPackageDigest] = useState<string | null>(
    () => loadFlowState().packageDigest,
  );
  const [submissionStatus, setSubmissionStatus] = useState<string | null>(
    () => loadFlowState().submissionStatus,
  );
  const [integrityDigest, setIntegrityDigest] = useState<string | null>(null);
  const [coAuthorName, setCoAuthorName] = useState("Juan Dela Cruz");
  const [coAuthorPhone, setCoAuthorPhone] = useState("+639178765432");
  const [guardianAck, setGuardianAck] = useState(false);
  const [working, setWorking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const ssoCodeHandled = useRef(false);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  function usesDemoVerification() {
    return isWebDemoMode() || isDemoSession();
  }

  function goTo(next: StudentStep, patch: Partial<ReturnType<typeof loadFlowState>> = {}) {
    setStep(next);
    saveFlowState({ step: next, ...patch });
  }

  async function refreshProfile() {
    const sessionId = await getSessionId();
    if (!sessionId) {
      setProfile(null);
      return null;
    }
    if (isLocalDemoSession(sessionId)) {
      const local = getLocalDemoProfile();
      setProfile(local);
      return local;
    }
    try {
      const result = await apiGet<{ profile: SessionProfile }>("/auth/session", sessionId);
      setProfile(result.profile);
      return result.profile;
    } catch (err) {
      if (isWebDemoMode()) {
        setProfile(null);
        return null;
      }
      throw err;
    }
  }

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const existingDraft = await loadDraft();
        if (existingDraft) setDraft(existingDraft);
        else if (isWebDemoMode()) setDraft(createSimulationDraft());
        await refreshProfile();
      } catch {
        if (!isWebDemoMode()) setError("Unable to load session. Please try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const code = searchParams.get("code");
    if (!code || ssoCodeHandled.current) return;
    ssoCodeHandled.current = true;

    void (async () => {
      setLoading(true);
      setError(null);
      try {
        await exchangeEgovCode(code, searchParams.get("state"));
        await refreshProfile();
        navigate({ pathname: "/student", search: "" }, { replace: true });
        showToast("Signed in with eGovPH");
      } catch (err) {
        setError(userFacingError(err, "Sign-in could not be completed."));
        navigate({ pathname: "/student", search: "" }, { replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate, searchParams, showToast]);

  useEffect(() => {
    if (step !== "integrity") return;
    void (async () => {
      const d = await loadDraft();
      if (!d?.pdfSha256) return;
      const metadata = {
        title: d.title,
        shortDescription: d.shortDescription,
        longDescription: d.motivation,
        institution: d.institution,
        status: d.status,
        sectorTags: d.sectorTags,
        projectTypeTags: d.projectTypeTags,
        visibility: d.visibility,
        pdfSha256: d.pdfSha256,
      };
      const combined = await sha256Hex(`${d.pdfSha256}:${JSON.stringify(metadata)}`);
      setIntegrityDigest(combined);
    })();
  }, [step]);

  async function signOut() {
    const sessionId = await getSessionId();
    if (sessionId) {
      await apiDelete("/auth/session", sessionId).catch(() => undefined);
      await clearSessionId();
    }
    setProfile(null);
    goTo("identity");
  }

  async function recordGuardianConsent() {
    if (!guardianAck && !isWebDemoMode()) {
      setError("Guardian must acknowledge consent before biometrics.");
      return;
    }
    const sessionId = await getSessionId();
    if (!sessionId) return;
    if (isLocalDemoSession(sessionId)) {
      updateLocalDemoProfile({ guardianConsentGranted: true });
      await refreshProfile();
      showToast("Guardian consent recorded");
      return;
    }
    try {
      await apiPost("/auth/guardian-consent", { acknowledged: true }, sessionId);
      await refreshProfile();
      showToast("Guardian consent recorded");
    } catch {
      if (!isWebDemoMode()) setError("Could not record consent.");
    }
  }

  async function startLiveness() {
    setWorking(true);
    setError(null);
    try {
      const sessionId = await getSessionId();
      if (sessionId && isLocalDemoSession(sessionId)) {
        updateLocalDemoProfile({
          verified: true,
          verificationRef: "LOCAL-DEMO-VERIFY",
        });
        await refreshProfile();
        showToast("Identity verified");
        return true;
      }

      setLivenessReturn("/student");
      const session = await apiPost<{ url: string; token: string }>(
        "/liveness/session",
        { callbackUrl: `${window.location.origin}/student/liveness/callback` },
      );
      if (usesDemoVerification()) {
        await completeLivenessVerification(session.token);
        await refreshProfile();
        showToast("Identity verified");
        return true;
      }
      window.location.href = session.url;
      return false;
    } catch (err) {
      if (!isWebDemoMode()) {
        setError(userFacingError(err, "Verification could not be completed."));
      } else {
        updateLocalDemoProfile({ verified: true, verificationRef: "LOCAL-DEMO-VERIFY" });
        await refreshProfile();
        showToast("Identity verified");
        return true;
      }
      return false;
    } finally {
      setWorking(false);
    }
  }

  async function handleIdentityComplete() {
    const p = await refreshProfile();
    if (!p) return;
    showToast("Signed in");
    if (!p.verified) {
      const verified = await startLiveness();
      if (verified) goTo("submit");
    } else {
      goTo("submit");
    }
  }

  async function persistDraft(next: ResearchDraft) {
    const updated = { ...next, updatedAt: new Date().toISOString() };
    setDraft(updated);
    await saveDraft(updated);
  }

  async function pickPdf(file: File) {
    const validationError = validatePdfSelection(file);
    if (validationError) {
      showToast(validationError);
      return;
    }
    const pdfSha256 = await digestPdfFile(file);
    await persistDraft({ ...draft, pdfFileName: file.name, pdfSha256 });
    showToast(`Attached ${file.name}`);
  }

  async function submitResearch() {
    if (!draft.title.trim() || !draft.shortDescription.trim() || !draft.institution.trim()) {
      setError("Title, short description, and school are required.");
      return;
    }
    if (!draft.pdfSha256) {
      setError("Attach a research PDF before submitting.");
      return;
    }
    if (!validateHttpsUrl(draft.demoUrl)) {
      setError("Demo links must use HTTPS.");
      return;
    }

    setWorking(true);
    setError(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      const p = await refreshProfile();
      if (!p?.verified) throw new Error("Complete identity verification first.");

      await persistDraft(draft);
      const authorNames = [
        `${profile?.firstName ?? "Maria"} ${profile?.lastName ?? "Santos"}`,
        ...draft.coAuthors.filter(Boolean),
      ];
      const result = await apiPost<{
        packageId: string;
        packageDigest: string;
        status: string;
      }>(
        "/submissions/freeze",
        {
          title: draft.title,
          abstract: draft.shortDescription,
          authorNames,
          institution: draft.institution,
          region: "Region IV-A",
          sectorTags: draft.sectorTags,
          projectTypeTags: draft.projectTypeTags,
          demoUrl: draft.demoUrl,
          pdfDigest: draft.pdfSha256,
          pdfFileName: draft.pdfFileName,
        },
        sessionId,
      );
      setPackageId(result.packageId);
      setPackageDigest(result.packageDigest);
      setSubmissionStatus(result.status);
      goTo("coauthors", {
        packageId: result.packageId,
        packageDigest: result.packageDigest,
        submissionStatus: result.status,
      });
      showToast("Research submitted");
    } catch (err) {
      setError(userFacingError(err, "Submission could not be completed."));
    } finally {
      setWorking(false);
    }
  }

  async function inviteCoAuthor() {
    if (!packageId) return;
    if (!coAuthorName.trim() || !coAuthorPhone.trim()) {
      setError("Co-author name and phone are required.");
      return;
    }
    setWorking(true);
    setError(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      await apiPost<{
        deepLink: string;
        sms: { sent: boolean };
      }>(
        `/submissions/${packageId}/invite`,
        { label: coAuthorName, phoneNumber: coAuthorPhone },
        sessionId,
      );
      showToast("Co-author invite sent");
      setCoAuthorName("Juan Dela Cruz");
      setCoAuthorPhone("+639178765432");
    } catch (err) {
      if (!isWebDemoMode()) {
        setError(userFacingError(err, "Invite could not be sent."));
      } else {
        showToast("Co-author invite sent (demo)");
      }
    } finally {
      setWorking(false);
    }
  }

  function finishCoAuthors() {
    goTo("integrity");
    showToast("Proceeding to integrity receipt");
  }

  function finishIntegrity() {
    goTo("done", { submissionStatus: submissionStatus ?? "DOST_REVIEW" });
    setSubmissionStatus(submissionStatus ?? "DOST_REVIEW");
    showToast("Submission complete");
  }

  const needsGuardianConsent =
    profile?.isMinor && !profile.guardianConsentGranted && !isWebDemoMode();
  const completedThrough = stepIndex(step) - 1;

  function handleStepClick(id: string) {
    const target = id as StudentStep;
    const targetIdx = stepIndex(target);
    if (targetIdx <= stepIndex(step)) goTo(target);
  }

  if (loading) {
    return <LoadingPanel />;
  }

  return (
    <div className="student-flow content-fade-in">
      <Toast message={toast} onDismiss={() => setToast(null)} />

      <FlowStepper
        steps={STUDENT_FLOW_STEPS}
        currentId={step}
        completedThrough={completedThrough}
        onStepClick={handleStepClick}
      />

      {error && <p className="student-error">{error}</p>}

      {step === "identity" && (
        <section className="student-flow__section">
          <h1 className="student-page-title">Sign in & verify identity</h1>
          <p className="student-page-subtitle">
            eGovPH SSO and Face Liveness — one-time per researcher.
          </p>

          {!profile ? (
            <StudentIdentitySignIn
              onComplete={() => void handleIdentityComplete()}
              onError={(msg) => setError(isWebDemoMode() ? null : msg)}
            />
          ) : (
            <div className="student-card">
              <p className="student-card-title">
                {profile.firstName} {profile.lastName}
              </p>
              <p>Verified: {profile.verified ? "Yes" : "No"}</p>

              {needsGuardianConsent && (
                <div className="student-banner student-banner--demo">
                  <p>
                    <strong>Guardian consent</strong> — optional in demo; check to record consent
                    before biometrics.
                  </p>
                  <label className="student-row">
                    <span>Parent/guardian consents to identity verification</span>
                    <input
                      type="checkbox"
                      checked={guardianAck}
                      onChange={(e) => setGuardianAck(e.target.checked)}
                    />
                  </label>
                  <button
                    type="button"
                    className="student-btn student-btn--secondary"
                    onClick={() => void recordGuardianConsent()}
                  >
                    Record guardian consent
                  </button>
                </div>
              )}

              {!profile.verified && (
                <button
                  type="button"
                  className="student-btn"
                  onClick={async () => {
                    const ok = await startLiveness();
                    if (ok) goTo("submit");
                  }}
                  disabled={working}
                >
                  {working ? "Verifying…" : "Verify with Face Liveness"}
                </button>
              )}

              {profile.verified && (
                <button type="button" className="student-btn" onClick={() => goTo("submit")}>
                  Continue to research submission
                </button>
              )}

              <button
                type="button"
                className="student-btn student-btn--secondary"
                onClick={() => void signOut()}
              >
                Sign out
              </button>
            </div>
          )}
        </section>
      )}

      {step === "submit" && (
        <section className="student-flow__section">
          <h1 className="student-page-title">Research submission</h1>
          <p className="student-page-subtitle">
            Pre-filled for demo — review and submit. PDF digest only; file stays on device.
          </p>

          <label className="student-label" htmlFor="draft-title">
            Project name
          </label>
          <input
            id="draft-title"
            className="student-input"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />

          <label className="student-label" htmlFor="draft-abstract">
            Short description
          </label>
          <textarea
            id="draft-abstract"
            className="student-textarea"
            value={draft.shortDescription}
            onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })}
          />

          <label className="student-label" htmlFor="draft-long">
            Long description (problem addressed)
          </label>
          <textarea
            id="draft-long"
            className="student-textarea"
            value={draft.motivation}
            onChange={(e) => setDraft({ ...draft, motivation: e.target.value })}
          />

          <label className="student-label" htmlFor="draft-institution">
            School / affiliated group
          </label>
          <input
            id="draft-institution"
            className="student-input"
            value={draft.institution}
            onChange={(e) => setDraft({ ...draft, institution: e.target.value })}
          />

          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void pickPdf(file);
            }}
          />

          <div className="student-flow__actions">
            <p className="student-status" style={{ margin: 0 }}>
              {draft.pdfFileName
                ? `PDF attached: ${draft.pdfFileName}`
                : "Demo PDF digest pre-loaded"}
            </p>
            <button
              type="button"
              className="student-btn"
              onClick={() => void submitResearch()}
              disabled={working}
            >
              {working ? "Submitting…" : "Submit research package"}
            </button>
          </div>
        </section>
      )}

      {step === "coauthors" && (
        <section className="student-flow__section">
          <h1 className="student-page-title">Co-author consent</h1>
          <p className="student-page-subtitle">
            Optional in demo — invite co-authors or continue to integrity receipt.
          </p>

          {packageId && (
            <div className="student-card">
              <p className="student-card-title">{draft.title || "Research package"}</p>
              <p style={{ fontSize: 13, color: "#64748b" }}>
                Package ID: {packageId.slice(0, 12)}…
              </p>
            </div>
          )}

          <ul className="student-agreement-list">
            {AGREEMENT_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>

          <input
            className="student-input"
            placeholder="Co-author display name"
            value={coAuthorName}
            onChange={(e) => setCoAuthorName(e.target.value)}
          />
          <input
            className="student-input"
            placeholder="Phone (+63…)"
            value={coAuthorPhone}
            onChange={(e) => setCoAuthorPhone(e.target.value)}
          />
          <button
            type="button"
            className="student-btn student-btn--secondary"
            onClick={() => void inviteCoAuthor()}
            disabled={working}
          >
            Send invite (optional)
          </button>

          <button type="button" className="student-btn" onClick={finishCoAuthors}>
            Continue to integrity receipt
          </button>
        </section>
      )}

      {step === "integrity" && (
        <section className="student-flow__section">
          <h1 className="student-page-title">Integrity receipt</h1>
          <p className="student-page-subtitle">
            Local SHA-256 digest of PDF + metadata — authorship evidence.
          </p>

          <div className="student-card student-card--receipt">
            <p className="student-card-title">Authorship digest</p>
            <p style={{ fontSize: 11, wordBreak: "break-all" }}>
              {integrityDigest ?? "Generating digest…"}
            </p>
            <p style={{ marginTop: 12, fontSize: 12, color: "#64748b" }}>
              Timestamp: {new Date().toISOString()}
            </p>
          </div>

          <button type="button" className="student-btn" onClick={finishIntegrity}>
            Finish submission
          </button>
        </section>
      )}

      {step === "done" && (
        <section className="student-flow__section">
          <h1 className="student-page-title">Submitted — awaiting DOST review</h1>
          <div className="student-card">
            <p className="student-card-title">Submitted for agency evaluation</p>
            <p>
              Status: <strong>{submissionStatus ?? "DOST_REVIEW"}</strong>
            </p>
            {packageId && <p>Submission ID: {packageId}</p>}
            <p style={{ fontSize: 13, color: "#64748b", marginTop: 12 }}>
              Your research goes to DOST/agency first. If DOST is interested in implementation,
              they will contact your school separately.
            </p>
          </div>
          <Link to="/reviewer/agency" className="student-btn" style={{ textAlign: "center" }}>
            Continue as Agency (DOST)
          </Link>
          <Link
            to="/"
            className="student-btn student-btn--secondary"
            style={{ textAlign: "center" }}
          >
            Back to roles
          </Link>
        </section>
      )}
    </div>
  );
}
