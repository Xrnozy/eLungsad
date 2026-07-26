/**
 * Login page controller.
 */
import { signIn, getSession } from "../shared/js/auth.js";
import { getPortalEntryForRole, getPortalForRole, resolveAuthPortal, portalTabReturnPath } from "../shared/js/permissions.js";
import { getConfigStatus } from "../shared/js/supabase-client.js";

const form = document.getElementById("login-form");
const errorEl = document.getElementById("login-error");
const submitBtn = document.getElementById("login-submit");
const configNotice = document.getElementById("login-config-notice");

function showError(message) {
  if (!errorEl) return;
  if (!message) {
    errorEl.hidden = true;
    errorEl.textContent = "";
    return;
  }
  errorEl.hidden = false;
  errorEl.textContent = message;
}

function redirectTarget(role, fallback) {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("redirect");
  if (requested && requested.startsWith("/")) {
    const url = new URL(requested, window.location.origin);
    if (window.self === window.top) {
      url.searchParams.delete("embedded");
      if (!url.searchParams.get("slot")) url.searchParams.set("slot", "1");
    }
    return `${url.pathname}${url.search}`;
  }
  if (fallback) return fallback;
  return portalTabReturnPath(getPortalForRole(role));
}

/** Ensure tab-shell logins persist auth under slot 1 when redirect omits ?slot=. */
function ensureRedirectHasSlot() {
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get("redirect");
  if (!redirect?.startsWith("/")) return;
  const url = new URL(redirect, window.location.origin);
  if (url.searchParams.get("slot")) return;
  url.searchParams.set("slot", "1");
  const loginUrl = new URL(window.location.href);
  loginUrl.searchParams.set("redirect", `${url.pathname}${url.search}`);
  window.history.replaceState(null, "", loginUrl);
}

const CONFIG_NOTICE = {
  "no-runtime-env":
    "Supabase credentials are not loaded. Use npm run dev (not npx serve or file://) so .env is served at /shared/js/runtime-env.js.",
  placeholder:
    "Supabase is not configured. Copy .env.example to .env, set SUPABASE_URL and SUPABASE_ANON_KEY, then restart npm run dev.",
  "secret-key":
    "Wrong key in .env: SUPABASE_ANON_KEY must be the anon (public) key, not the secret/service_role key. In Supabase Dashboard → Project Settings → API, copy the anon public key (not sb_secret_…).",
};

async function init() {
  document.documentElement.classList.remove("auth-pending");
  document.documentElement.classList.add("login-ready");

  if (window.self !== window.top) {
    document.documentElement.classList.add("login-embedded");
  }

  const portal = resolveAuthPortal();
  if (window.__elunsadEnvFetch) {
    try {
      await window.__elunsadEnvFetch;
    } catch {
      // loadConfig / getConfigStatus will retry
    }
  }

  let status = await getConfigStatus();
  for (let attempt = 0; status !== "ok" && attempt < 8; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    status = await getConfigStatus();
  }
  // #region agent log
  fetch('http://127.0.0.1:7393/ingest/a3d94618-6314-4575-a824-1a4f72c924bd',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'64f0d4'},body:JSON.stringify({sessionId:'64f0d4',location:'login.js:init',message:'config status',data:{status,hasEnvText:Boolean(window.__elunsadRuntimeEnvText)},timestamp:Date.now(),hypothesisId:'D'})}).catch(()=>{});
  // #endregion
  if (status !== "ok") {
    const msg = configNotice?.querySelector("span");
    if (msg) msg.textContent = CONFIG_NOTICE[status] ?? CONFIG_NOTICE.placeholder;
    configNotice?.removeAttribute("hidden");
    document.getElementById("login-portal-links")?.removeAttribute("hidden");
    submitBtn?.setAttribute("disabled", "");
    return;
  }

  const existing = await getSession(portal);
  if (existing?.role) {
    window.location.replace(redirectTarget(existing.role));
    return;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("error") === "access_denied") {
    showError("Your account does not have access to that portal.");
  }

  document.getElementById("demo-chips")?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-demo-email]");
    if (!chip) return;
    const emailInput = form?.querySelector('input[name="email"]');
    if (emailInput) emailInput.value = chip.dataset.demoEmail;
    form?.querySelector('input[name="password"]')?.focus();
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError("");
    submitBtn?.setAttribute("disabled", "");
    submitBtn.textContent = "Signing in…";

    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");

    ensureRedirectHasSlot();

    try {
      const session = await signIn(email, password, portal);
      window.location.replace(redirectTarget(session.role));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign in failed.";
      if (/secret API key/i.test(message)) {
        showError(CONFIG_NOTICE["secret-key"]);
      } else if (/database error querying schema/i.test(message)) {
        showError(
          "Demo users need a database fix. In Supabase SQL Editor, run supabase/fix-auth-users.sql (or re-run seed after pulling latest). See supabase/README.md."
        );
      } else {
        showError(message);
      }
      submitBtn?.removeAttribute("disabled");
      submitBtn.textContent = "Sign in";
    }
  });
}

init();
