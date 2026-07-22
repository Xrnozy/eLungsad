import { useCallback, useState } from "react";
import DemoBanner from "../components/DemoBanner";
import PageShell from "../components/PageShell";
import { apiGet, apiPost } from "../lib/api";

type StepId =
  | "signin"
  | "verify"
  | "submission"
  | "consent"
  | "endorse"
  | "ereport"
  | "match"
  | "gallery";

type Step = {
  id: StepId;
  title: string;
  summary: string;
  method: "GET" | "POST";
  path: string;
};

const STEPS: Step[] = [
  {
    id: "signin",
    title: "1. Sign in",
    summary: "Maria Santos signs in via demo eGovPH SSO.",
    method: "POST",
    path: "/demo/auth/sign-in",
  },
  {
    id: "verify",
    title: "2. Identity verified",
    summary: "eVerify confirms the lead author (simulated).",
    method: "POST",
    path: "/demo/verify",
  },
  {
    id: "submission",
    title: "3. Research submission",
    summary: "Flood monitoring IoT research at UP Diliman with co-author Juan Dela Cruz.",
    method: "GET",
    path: "/demo/submission",
  },
  {
    id: "consent",
    title: "4. Co-author consent",
    summary: "Juan Dela Cruz accepts the frozen consent package.",
    method: "POST",
    path: "/demo/consent",
  },
  {
    id: "endorse",
    title: "5. School endorsement",
    summary: "UP Diliman research office endorses the submission.",
    method: "POST",
    path: "/demo/school/endorse",
  },
  {
    id: "ereport",
    title: "6. eReport case",
    summary: "Sanitized CALABARZON flooding case — no complainant PII.",
    method: "GET",
    path: "/demo/ereport/case",
  },
  {
    id: "match",
    title: "7. Match approved",
    summary: "Advisory match between research and eReport case.",
    method: "POST",
    path: "/demo/match",
  },
  {
    id: "gallery",
    title: "8. Published gallery",
    summary: "Innovation appears in the public gallery.",
    method: "GET",
    path: "/demo/gallery",
  },
];

type StepResult = {
  ok: boolean;
  detail: unknown;
  error?: string;
};

export default function DemoWalkthroughPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [results, setResults] = useState<Partial<Record<StepId, StepResult>>>({});
  const [busy, setBusy] = useState(false);

  const completedCount = STEPS.filter((s) => results[s.id]?.ok).length;
  const progressPct = Math.round((completedCount / STEPS.length) * 100);

  const runStep = useCallback(
    async (stepId: StepId, sessionOverride?: string) => {
      const sid = sessionOverride ?? sessionId ?? undefined;
      setBusy(true);
      try {
        let detail: unknown;
        switch (stepId) {
          case "signin": {
            const res = await apiPost<{
              demoData: boolean;
              session: { sessionId: string };
              profile: { firstName: string; lastName: string };
            }>("/demo/auth/sign-in", {});
            setSessionId(res.session.sessionId);
            detail = res;
            break;
          }
          case "verify":
            detail = await apiPost("/demo/verify", {}, sid);
            break;
          case "submission":
            detail = await apiGet("/demo/submission", sid);
            break;
          case "consent":
            detail = await apiPost("/demo/consent", {}, sid);
            break;
          case "endorse":
            detail = await apiPost("/demo/school/endorse", {}, sid);
            break;
          case "ereport":
            detail = await apiGet("/demo/ereport/case", sid);
            break;
          case "match":
            detail = await apiPost("/demo/match", {}, sid);
            break;
          case "gallery":
            detail = await apiGet("/demo/gallery", sid);
            break;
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
  const needsSession = current.id === "verify";

  return (
    <PageShell
      welcome={{
        name: "Demo Walkthrough",
        subtitle: "Simulated eGov services — no live credentials",
      }}
    >
      <div className="walkthrough">
        <DemoBanner />

        <div className="card walkthrough-hero">
          <h2>Full story simulation</h2>
          <p>
            Step through the e-Innovation story using demo API endpoints. All responses
            include <code>demoData: true</code> — no live eGov credentials required.
          </p>
          <div className="progress-bar" aria-label="Walkthrough progress">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <p className="progress-label">
            {completedCount} of {STEPS.length} steps complete ({progressPct}%)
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
              title={step.title}
            >
              {index + 1}
            </button>
          ))}
        </div>

        <div className="card walkthrough-step">
          <h3>{current.title}</h3>
          <p>{current.summary}</p>
          <p className="hint">
            <code>{current.method}</code> <code>{current.path}</code>
          </p>
          <button
            type="button"
            onClick={() => runStep(current.id)}
            disabled={busy || (needsSession && !sessionId)}
          >
            {busy ? "Simulating…" : `Run step ${activeStep + 1}`}
          </button>
          {needsSession && !sessionId && (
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
          <h3>Demo cast</h3>
          <p>
            <span className="badge">Maria Santos</span>{" "}
            <span className="badge">Juan Dela Cruz</span>{" "}
            <span className="badge">UP Diliman</span>{" "}
            <span className="badge">CALABARZON</span>
          </p>
          <p>
            <strong>Barangay FloodWatch</strong> — low-cost IoT flood sensors for barangay
            early warning, matched to a sanitized eReport flooding case.
          </p>
        </div>
      </div>
    </PageShell>
  );
}
