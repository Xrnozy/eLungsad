import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiGet, apiPost } from "../../lib/student/api";
import { getSessionId, isDemoSession, saveSessionId } from "../../lib/student/session";
import { isWebDemoMode } from "../../lib/demo";

function usesDemoVerification(): boolean {
  return isWebDemoMode() || isDemoSession();
}

const LIVENESS_RETURN_KEY = "einnovation.student.livenessReturn";

export function setLivenessReturn(path: string) {
  sessionStorage.setItem(LIVENESS_RETURN_KEY, path);
}

export function consumeLivenessReturn(): string {
  const path = sessionStorage.getItem(LIVENESS_RETURN_KEY) ?? "/student";
  sessionStorage.removeItem(LIVENESS_RETURN_KEY);
  return path;
}

export async function completeLivenessVerification(
  livenessSessionId: string,
): Promise<{ verificationRef: string | null }> {
  const sessionId = await getSessionId();
  if (!sessionId) throw new Error("Missing app session.");

  const result = await apiGet<{
    successful: boolean;
    status: string;
    confidenceScore: number;
  }>(`/liveness/result/${livenessSessionId}`);

  if (!result.successful) {
    throw new Error(
      `Liveness not successful (${result.status}, score ${result.confidenceScore}).`,
    );
  }

  if (usesDemoVerification()) {
    const demo = await apiPost<{
      verified: boolean;
      verificationRef: string | null;
    }>("/demo/verify", {}, sessionId);
    if (!demo.verified) throw new Error("Identity verification failed.");
    return { verificationRef: demo.verificationRef };
  }

  const verify = await apiPost<{
    verified: boolean;
    verificationRef: string | null;
  }>("/identity/verify", { livenessSessionId }, sessionId);

  if (!verify.verified) throw new Error("Identity verification failed.");
  return { verificationRef: verify.verificationRef };
}

export default function StudentVerifyPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startLiveness() {
    setLoading(true);
    setStatus(null);
    setError(null);
    try {
      const callbackUrl = `${window.location.origin}/student/liveness/callback`;
      setLivenessReturn("/student");

      const session = await apiPost<{ url: string; token: string }>(
        "/liveness/session",
        { callbackUrl },
      );

      if (usesDemoVerification()) {
        const verify = await completeLivenessVerification(session.token);
        setStatus(`Verified — ref ${verify.verificationRef ?? "n/a"}`);
        setTimeout(() => navigate("/student"), 1200);
        return;
      }

      window.location.href = session.url;
      setStatus("Waiting for liveness callback…");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Liveness failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="student-page-title">Face Liveness Verification</h1>
      <p className="student-page-subtitle">
        {isWebDemoMode()
          ? "Demo mode simulates the provider-hosted liveness flow instantly."
          : "Opens the provider-hosted liveness flow and returns to this web app."}
      </p>

      {status && <p className="student-status">{status}</p>}
      {error && <p className="student-error">{error}</p>}

      {loading ? (
        <div className="student-loading">Working…</div>
      ) : (
        <button type="button" className="student-btn" onClick={() => void startLiveness()}>
          Start liveness check
        </button>
      )}

      <Link to="/student" className="student-link">
        ← Back to home
      </Link>
    </>
  );
}

export function StudentLivenessCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setError("Missing liveness token.");
      return;
    }

    void (async () => {
      try {
        await completeLivenessVerification(token);
        navigate(consumeLivenessReturn());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Verification failed");
      }
    })();
  }, [navigate, searchParams]);

  if (error) {
    return (
      <>
        <p className="student-error">{error}</p>
        <Link to="/student" className="student-link">
          ← Back to home
        </Link>
      </>
    );
  }

  return <div className="student-loading">Completing verification…</div>;
}

export function StudentAuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) {
      setError("Missing exchange code.");
      return;
    }

    void (async () => {
      try {
        const result = await apiPost<{
          session: { sessionId: string };
        }>("/auth/egov/exchange", {
          code,
          state: searchParams.get("state"),
        });
        await saveSessionId(result.session.sessionId);
        navigate("/student");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sign-in failed");
      }
    })();
  }, [navigate, searchParams]);

  if (error) {
    return (
      <>
        <p className="student-error">{error}</p>
        <Link to="/student" className="student-link">
          ← Back to home
        </Link>
      </>
    );
  }

  return <div className="student-loading">Completing sign-in…</div>;
}
