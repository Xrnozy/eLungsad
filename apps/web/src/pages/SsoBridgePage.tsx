import { useLayoutEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_URL } from "../lib/api";
import {
  deliverEgovExchangeCode,
  resolveSsoRedirectTarget,
} from "../lib/egovSso";
import { demoSignIn } from "../lib/student/auth";

const WIDGET_SCRIPT_ID = "egov-hackathon-sso-widget-script";
const WIDGET_SCRIPT_SRC =
  "https://widgets.e.gov.ph/egov-hackathon-sso-widget.js";

declare global {
  interface Window {
    CUSTOM_ONSUCCESS_FUNCTION?: (exchangeCode: string) => void;
  }
}

function setEgovMeta(name: string, content: string) {
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function ensureWidgetScript(): void {
  if (document.getElementById(WIDGET_SCRIPT_ID)) return;

  const script = document.createElement("script");
  script.id = WIDGET_SCRIPT_ID;
  script.src = WIDGET_SCRIPT_SRC;
  script.async = true;
  script.defer = true;
  document.body.appendChild(script);
}

export default function SsoBridgePage() {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const redirectTarget = resolveSsoRedirectTarget(redirectParam);
  const clientId = import.meta.env.VITE_EGOV_CLIENT_ID ?? "HACKATHON_SSO";

  const redirectRef = useRef(redirectTarget);
  redirectRef.current = redirectTarget;

  const buttonRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  useLayoutEffect(() => {
    window.CUSTOM_ONSUCCESS_FUNCTION = (exchangeCode: string) => {
      deliverEgovExchangeCode(exchangeCode, redirectRef.current);
    };

    setEgovMeta("egov-environment", "STAGING");
    setEgovMeta("egov-client-id", clientId);
    setEgovMeta("egov-sso-onsuccess", "CUSTOM_ONSUCCESS_FUNCTION");

    if (!buttonRef.current || !portalRef.current) return;

    ensureWidgetScript();

    return () => {
      delete window.CUSTOM_ONSUCCESS_FUNCTION;
    };
  }, [clientId]);

  async function handleDemoSignIn() {
    setDemoLoading(true);
    setDemoError(null);
    try {
      await demoSignIn();
      const webReturn = `${window.location.origin}/student`;
      window.location.href = redirectParam?.startsWith("http")
        ? redirectTarget
        : webReturn;
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : "Demo sign-in failed");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="sso-bridge-page">
      <div className="sso-bridge-card">
        <div className="sso-bridge-brand">
          <span className="sso-bridge-logo" aria-hidden="true">
            eGov
          </span>
          <div>
            <h1>eGovPH SSO Bridge</h1>
            <p className="sso-bridge-lead">
              Sign in with your eGovPH account to continue in the student app.
            </p>
          </div>
        </div>

        <section className="sso-bridge-widget" aria-label="Sign in with eGovPH">
          <p className="sso-bridge-widget-label">Sign in with eGovPH</p>
          <div className="sso-bridge-widget-mount">
            <div ref={buttonRef} id="egov-sso-widget-button"></div>
          </div>
        </section>

        <p className="sso-bridge-meta">
          Exchange endpoint:{" "}
          <code>{API_URL}/auth/egov/exchange</code>
        </p>
        <p className="sso-bridge-meta">
          Return target: <code>{redirectTarget}</code>
        </p>

        {demoError && <p className="sso-bridge-error">{demoError}</p>}

        <div className="sso-bridge-actions">
          <button
            type="button"
            className="sso-bridge-demo-btn"
            onClick={() => void handleDemoSignIn()}
            disabled={demoLoading}
          >
            {demoLoading ? "Signing in…" : "Demo sign-in"}
          </button>
          <Link to="/student" className="sso-bridge-back">
            ← Back to student app
          </Link>
        </div>
      </div>

      <div ref={portalRef} id="egov-sso-widget-portal"></div>
    </div>
  );
}
