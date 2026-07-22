import { useState } from "react";
import { isWebDemoMode } from "../../lib/demo";
import {
  demoSignIn,
  exchangeEgovCode,
  redirectToEgovSso,
} from "../../lib/student/auth";

type Props = {
  onComplete: () => void | Promise<void>;
  onError: (message: string | null) => void;
};

export default function StudentIdentitySignIn({ onComplete, onError }: Props) {
  const [busy, setBusy] = useState<"demo" | "exchange" | null>(null);
  const [exchangeCode, setExchangeCode] = useState("");

  async function handleDemoSignIn() {
    setBusy("demo");
    onError(null);
    try {
      await demoSignIn();
      await onComplete();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Demo sign-in failed");
    } finally {
      setBusy(null);
    }
  }

  async function handleExchangeCode() {
    const code = exchangeCode.trim();
    if (!code) {
      onError("Paste an exchange code from the eGovPH portal.");
      return;
    }
    setBusy("exchange");
    onError(null);
    try {
      await exchangeEgovCode(code);
      setExchangeCode("");
      await onComplete();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Exchange failed");
    } finally {
      setBusy(null);
    }
  }

  const disabled = busy !== null;

  return (
    <div className="student-signin">
      <button
        type="button"
        className="student-btn"
        onClick={() => void handleDemoSignIn()}
        disabled={disabled}
      >
        {busy === "demo" ? "Signing in…" : "Continue with Demo Account"}
      </button>
      <p className="student-signin__hint">
        {isWebDemoMode()
          ? "Local simulation — instant sign-in as Maria Santos, no API required."
          : "Guaranteed hackathon path — no eGovPH widget or MPIN required."}
      </p>

      {!isWebDemoMode() && (
        <>
          <div className="student-signin__divider">
            <span>or use real staging SSO</span>
          </div>

          <button
            type="button"
            className="student-btn student-btn--secondary"
            onClick={() => redirectToEgovSso()}
            disabled={disabled}
          >
            Sign in with eGovPH (staging)
          </button>
          <p className="student-signin__help">
            Use your registered eGovPH staging account. Test account from docs:{" "}
            <strong>josie@yopmail.com</strong>
          </p>
          <p className="student-signin__help student-signin__help--warn">
            Invalid Credentials = wrong MPIN or account not registered in STAGING
          </p>

          <details className="student-signin__exchange">
            <summary>Paste exchange code (bypass widget MPIN)</summary>
            <p className="student-signin__help">
              From the eGovPH partner portal: Generate exchange code, then paste it here.
            </p>
            <input
              className="student-input"
              placeholder="Paste exchange code"
              value={exchangeCode}
              onChange={(e) => setExchangeCode(e.target.value)}
              disabled={disabled}
            />
            <button
              type="button"
              className="student-btn student-btn--secondary"
              onClick={() => void handleExchangeCode()}
              disabled={disabled || !exchangeCode.trim()}
            >
              {busy === "exchange" ? "Exchanging…" : "Sign in with exchange code"}
            </button>
          </details>
        </>
      )}
    </div>
  );
}
