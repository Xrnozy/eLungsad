import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiModeBadge } from "../../components/ApiModeBadge";
import { demoSignIn } from "../../lib/student/auth";
import { apiDelete, apiGet, apiPost } from "../../lib/student/api";
import { isWebDemoMode } from "../../lib/demo";
import { clearSessionId, getLocalDemoProfile, getSessionId, isLocalDemoSession } from "../../lib/student/session";

type SessionProfile = {
  userRef: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  birthDate: string;
  isMinor: boolean;
  guardianConsentGranted?: boolean;
  verified: boolean;
  verificationRef: string | null;
  verifiedAt: string | null;
};

export default function StudentHomePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [guardianAck, setGuardianAck] = useState(false);

  async function refreshProfile() {
    setLoading(true);
    setError(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) {
        setProfile(null);
        return;
      }
      if (isLocalDemoSession(sessionId)) {
        setProfile(getLocalDemoProfile());
        return;
      }
      const result = await apiGet<{ profile: SessionProfile }>(
        "/auth/session",
        sessionId,
      );
      setProfile(result.profile);
    } catch (err) {
      setProfile(null);
      setError(err instanceof Error ? err.message : "Failed to load session");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshProfile();
  }, []);

  async function signIn() {
    setSigningIn(true);
    setError(null);
    try {
      await demoSignIn();
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setSigningIn(false);
    }
  }

  async function recordGuardianConsent() {
    if (!guardianAck) {
      setError("Guardian must acknowledge consent before biometrics.");
      return;
    }
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      await apiPost("/auth/guardian-consent", { acknowledged: true }, sessionId);
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Consent failed");
    }
  }

  async function signOut() {
    const sessionId = await getSessionId();
    if (sessionId) {
      await apiDelete("/auth/session", sessionId).catch(() => undefined);
      await clearSessionId();
    }
    setProfile(null);
  }

  if (loading) {
    return <div className="student-loading">Loading…</div>;
  }

  const needsGuardianConsent =
    profile?.isMinor && !profile.guardianConsentGranted;

  return (
    <>
      <h1 className="student-page-title">Student Research App</h1>
      <p className="student-page-subtitle">
        Stage 0 — eGovPH SSO, National ID eVerify, and Face Liveness (one-time).
      </p>

      {!isWebDemoMode() && (
        <p style={{ marginBottom: 8 }}>
          <ApiModeBadge mode="live" />
        </p>
      )}

      {error && <p className="student-error">{error}</p>}

      {!profile ? (
        <button
          type="button"
          className="student-btn"
          onClick={() => void signIn()}
          disabled={signingIn}
        >
          {signingIn
            ? "Signing in…"
            : isWebDemoMode()
              ? "Continue with eGovPH (demo)"
              : "Continue with eGovPH"}
        </button>
      ) : (
        <div className="student-card">
          <p className="student-card-title">
            {profile.firstName} {profile.lastName}
          </p>
          <p>User ref: {profile.userRef}</p>
          <p>Minor: {profile.isMinor ? "Yes" : "No"}</p>
          <p>Verified: {profile.verified ? "Yes" : "No"}</p>
          {profile.verificationRef && (
            <p>Verification ref: {profile.verificationRef}</p>
          )}

          {needsGuardianConsent && (
            <div className="student-banner student-banner--demo">
              <p>
                <strong>Guardian consent required</strong> (Data Privacy Act) before
                any biometric capture for researchers under 18.
              </p>
              <label className="student-row">
                <span>I am the parent/guardian and consent to identity verification</span>
                <input
                  type="checkbox"
                  checked={guardianAck}
                  onChange={(e) => setGuardianAck(e.target.checked)}
                />
              </label>
              <button
                type="button"
                className="student-btn"
                onClick={() => void recordGuardianConsent()}
              >
                Record guardian consent
              </button>
            </div>
          )}

          {!profile.verified && !needsGuardianConsent && (
            <button
              type="button"
              className="student-btn"
              onClick={() => navigate("/student/verify")}
            >
              Verify with Face Liveness
            </button>
          )}

          {profile.verified && (
            <>
              <button
                type="button"
                className="student-btn"
                onClick={() => navigate("/student/draft")}
              >
                Stage 1 — Research Draft
              </button>
              <button
                type="button"
                className="student-btn"
                onClick={() => navigate("/student/submission")}
              >
                Stage 2 — Freeze & Invite
              </button>
              <button
                type="button"
                className="student-btn student-btn--secondary"
                onClick={() => navigate("/student/integrity")}
              >
                Stage 3 — Integrity Receipt
              </button>
            </>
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

      <Link to="/student/demo" className="student-link">
        View demo fixtures
      </Link>
    </>
  );
}
