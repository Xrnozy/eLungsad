import { useCallback, useState } from "react";
import DemoBanner from "../components/DemoBanner";
import { apiGet, apiPost } from "../lib/api";

type StepId =
  | "signin"
  | "verify"
  | "draft"
  | "consent"
  | "endorse"
  | "ereport"
  | "outreach"
  | "gallery";

type Step = {
  id: StepId;
  title: string;
  summary: string;
};

const STEPS: Step[] = [
  {
    id: "signin",
    title: "1. Sign in with eGovPH",
    summary: "Maria Santos signs in via simulated eGov SSO.",
  },
  {
    id: "verify",
    title: "2. Identity verified",
    summary: "Face liveness + eVerify confirm the lead author.",
  },
  {
    id: "draft",
    title: "3. Research draft + AI tags",
    summary: "Flood monitoring IoT paper with eGovAI tag suggestions.",
  },
  {
    id: "consent",
    title: "4. Co-author consent",
    summary: "Juan Dela Cruz receives SMS invite and consents.",
  },
  {
    id: "endorse",
    title: "5. School endorsement",
    summary: "UP Diliman research office endorses the submission.",
  },
  {
    id: "ereport",
    title: "6. eReport match",
    summary: "Advisory match to a sanitized CALABARZON flooding case.",
  },
  {
    id: "outreach",
    title: "7. Stakeholder outreach",
    summary: "School + LGU confirm pilot interest.",
  },
  {
    id: "gallery",
    title: "8. Published gallery",
    summary: "Innovation appears in the public gallery.",
  },
];

type StepResult = {
  ok: boolean;
  detail: unknown;
  error?: string;
};

export default function WalkthroughPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [results, setResults] = useState<Partial<Record<StepId, StepResult>>>({});
  const [busy, setBusy] = useState(false);

  const runStep = useCallback(
    async (stepId: StepId, sessionOverride?: string) => {
      const sid = sessionOverride ?? sessionId ?? undefined;
      setBusy(true);
      try {
        let detail: unknown;
        switch (stepId) {
          case "signin": {
            const res = await apiPost<{
              session: { sessionId: string };
              profile: { firstName: string; lastName: string };
            }>("/demo/auth/sign-in", {});
            setSessionId(res.session.sessionId);
            detail = res;
            break;
          }
          case "verify": {
            detail = await apiPost("/demo/verify", {}, sid);
            break;
          }
          case "draft": {
            detail = await apiPost("/ai/suggest-tags", {
              title: "Barangay FloodWatch: Low-Cost IoT Sensors for Early Flood Alerts",
              abstract:
                "Community-deployed ESP32 flood sensors for a CALABARZON barangay near the public market.",
            });
            break;
          }
          case "consent": {
            const invite = await apiPost("/demo/coauthor/invite", {
              phoneNumber: "+639189876543",
            });
            const consent = await apiPost("/demo/consent", {}, sid);
            detail = { invite, consent, package: await apiGet("/demo/consent/package") };
            break;
          }
          case "endorse": {
            detail = await apiPost("/demo/school/endorse", {}, sid);
            break;
          }
          case "ereport": {
            const matches = await apiGet("/demo/ereport/matches");
            const match = await apiPost("/demo/match", {}, sid);
            detail = { matches, match };
            break;
          }
          case "outreach": {
            detail = await apiPost("/demo/outreach/respond", { response: "accept" }, sid);
            break;
          }
          case "gallery": {
            detail = await apiGet("/demo/gallery");
            break;
          }
        }
        setResults((prev) => ({ ...prev, [stepId]: { ok: true, detail } }));
        setActiveStep((i) => Math.min(i + 1, STEPS.length - 1));
      } catch (err) {
        const message = err instanceof Error ? err.message : "Step failed";
        setResults((prev) => ({
          ...prev,
          [stepId]: { ok: false, detail: null, error: message },
        }));
      } finally {
        setBusy(false);
      }
    },
    [sessionId],
  );

  const runAll = async () => {
    let sid = sessionId;
    for (const step of STEPS) {
      setActiveStep(STEPS.indexOf(step));
      if (step.id === "signin") {
        const res = await apiPost<{ session: { sessionId: string } }>(
          "/demo/auth/sign-in",
          {},
        );
        sid = res.session.sessionId;
        setSessionId(sid);
        setResults((prev) => ({ ...prev, signin: { ok: true, detail: res } }));
        continue;
      }
      await runStep(step.id, sid ?? undefined);
    }
  };

  const current = STEPS[activeStep];

  return (
    <div className="walkthrough">
      <DemoBanner />
      <div className="card walkthrough-hero">
        <h2>Demo Walkthrough</h2>
        <p>
          Click through the full e-Innovation story in 5–10 minutes. Every step uses
          simulated eGov services — no live credentials or exchange codes required.
        </p>
        <div className="walkthrough-actions">
          <button type="button" onClick={runAll} disabled={busy}>
            {busy ? "Running…" : "Run full story"}
          </button>
        </div>
      </div>

      <div className="step-progress">
        {STEPS.map((step, index) => (
          <button
            key={step.id}
            type="button"
            className={`step-pill ${index === activeStep ? "active" : ""} ${results[step.id]?.ok ? "done" : ""}`}
            onClick={() => setActiveStep(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>

      <div className="card walkthrough-step">
        <h3>{current.title}</h3>
        <p>{current.summary}</p>
        <button
          type="button"
          onClick={() => runStep(current.id)}
          disabled={busy || (current.id === "verify" && !sessionId)}
        >
          {busy ? "Simulating…" : `Simulate: ${current.title.replace(/^\d+\.\s*/, "")}`}
        </button>
        {current.id === "verify" && !sessionId && (
          <p className="hint">Complete step 1 (sign in) first.</p>
        )}
        {results[current.id] && (
          <div className={`step-result ${results[current.id]?.ok ? "ok" : "err"}`}>
            {results[current.id]?.error ? (
              <p>{results[current.id]?.error}</p>
            ) : (
              <pre>{JSON.stringify(results[current.id]?.detail, null, 2)}</pre>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h3>Pre-seeded submission</h3>
        <p>
          <span className="badge">Maria Santos</span>{" "}
          <span className="badge">Juan Dela Cruz</span>{" "}
          <span className="badge">UP Diliman</span>{" "}
          <span className="badge">CALABARZON</span>
        </p>
        <p>
          <strong>Barangay FloodWatch</strong> — low-cost IoT flood sensors for barangay
          early warning, matched to a sanitized eReport case about flooding near a public
          market.
        </p>
      </div>
    </div>
  );
}
