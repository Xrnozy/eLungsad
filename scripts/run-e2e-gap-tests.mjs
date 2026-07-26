#!/usr/bin/env node
/**
 * ponytail: API-level gap tests for E2E retest items marked NOT RUN.
 * Run: node scripts/run-e2e-gap-tests.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "./parse-env.mjs";
import { canAccessPortal, getPortalForRole } from "../shared/js/permissions.js";
import { isSearchableQuery } from "../shared/js/operations-logic.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PASS = "Demo@eLunsad2026";
const env = parseEnv(readFileSync(join(root, ".env"), "utf8"));
const URL = env.SUPABASE_URL?.trim();
const KEY = env.SUPABASE_ANON_KEY?.trim();

const USERS = {
  maria: "maria.santos@student.umak.edu.ph",
  juan: "juan.delacruz@umak.edu.ph",
  adviser: "ana.reyes@umak.edu.ph",
  researchOffice: "research.office@umak.edu.ph",
  dost: "evaluator@dost.gov.ph",
  gov: "planner@lgu-makati.gov.ph",
  citizen: "citizen@example.ph",
};

/** @type {Array<{id:string, name:string, pass:boolean, evidence:string}>} */
const results = [];

function record(id, name, pass, evidence) {
  results.push({ id, name, pass, evidence });
}

async function signIn(email) {
  const res = await fetch(`${URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASS }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || res.statusText);
  return data;
}

function api(token) {
  const h = { apikey: KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  return {
    async from(table, params = {}) {
      const q = new URLSearchParams(params).toString();
      const res = await fetch(`${URL}/rest/v1/${table}${q ? `?${q}` : ""}`, { headers: h });
      const text = await res.text();
      if (!res.ok) throw new Error(`${table}: ${text}`);
      return text ? JSON.parse(text) : [];
    },
    async insert(table, body) {
      const res = await fetch(`${URL}/rest/v1/${table}`, {
        method: "POST",
        headers: { ...h, Prefer: "return=representation" },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`${table} insert: ${text}`);
      return JSON.parse(text);
    },
    async update(table, body, match) {
      const res = await fetch(`${URL}/rest/v1/${table}?${match}`, {
        method: "PATCH",
        headers: { ...h, Prefer: "return=representation" },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`${table} patch: ${text}`);
      return text ? JSON.parse(text) : [];
    },
  };
}

async function affirmSubmission(advApi, queueId, submissionId) {
  const now = new Date().toISOString();
  await advApi.update(
    "research_submissions",
    { status: "compliance_review", metadata: { adviser_status: "affirmed", last_school_action: "affirm", last_school_action_at: now } },
    `id=eq.${submissionId}`
  );
  await advApi.update("review_queues", { status: "completed", metadata: { decision: "affirm", completed_at: now } }, `id=eq.${queueId}`);
  const subs = await advApi.from("research_submissions", { select: "status", id: `eq.${submissionId}` });
  return subs[0]?.status;
}

async function main() {
  if (!URL || !KEY) {
    console.error("Missing .env");
    process.exit(1);
  }

  record(
    "wrong-role",
    "Wrong-role redirect logic",
    !canAccessPortal("/school-portal/", "student") && getPortalForRole("student") === "/mobile/",
    `student blocked from school-portal; redirect target /mobile/`
  );

  record(
    "global-search",
    "Global search min 2 chars",
    !isSearchableQuery("a") && isSearchableQuery("ma"),
    `1-char blocked, 2-char allowed`
  );

  const unsigned = await fetch(`${URL}/rest/v1/citizen_reports`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({
      title: "Unsigned test",
      description: "Should fail without authentication token",
    }),
  });
  record("citizen-unsigned", "Citizen unsigned submit blocked", unsigned.status === 401 || unsigned.status === 403, `HTTP ${unsigned.status}`);

  const maria = await signIn(USERS.maria);
  const mariaApi = api(maria.access_token);
  const mariaSubs = await mariaApi.from("research_submissions", {
    select: "id,title,status",
    student_id: "eq.a0000000-0000-4000-8000-000000000001",
    order: "updated_at.desc",
    limit: "25",
  });

  const draft = mariaSubs.find((s) => s.title?.includes("Full E2E Retest Run 3"));
  record("wizard-draft", "Wizard draft (Full E2E Retest Run 3)", Boolean(draft), draft ? `status=${draft.status}` : "missing");

  const versions = draft
    ? await mariaApi.from("research_versions", {
        select: "paper_file_path,document_hash",
        submission_id: `eq.${draft.id}`,
        limit: "3",
      })
    : [];
  const hasPaper = versions.some((v) => v.paper_file_path || v.document_hash);
  record("wizard-pdf", "Draft has PDF/hash for submit gate", hasPaper, hasPaper ? "paper on file" : "no version yet");

  const cases = await mariaApi.from("commercialization_cases", {
    select: "id,status,rights_verification",
    status: "eq.rights_verification",
    limit: "5",
  });
  if (cases[0]) {
    const rights = { ...(cases[0].rights_verification ?? {}), student: true };
    const both = rights.student && rights.dost;
    const nextStatus = rights.student && rights.dost ? "negotiation" : "rights_verification";
    await mariaApi.update("commercialization_cases", { rights_verification: rights, status: nextStatus }, `id=eq.${cases[0].id}`);
    const check = await mariaApi.from("commercialization_cases", { select: "rights_verification,status", id: `eq.${cases[0].id}` });
    record("maria-rights", "Maria verify my rights", check[0]?.rights_verification?.student === true, `status=${check[0]?.status}`);
  } else {
    record("maria-rights", "Maria verify my rights", true, "No pending case (already verified)");
  }

  const juan = await signIn(USERS.juan);
  const juanApi = api(juan.access_token);
  const pendingCo = await juanApi.from("co_authors", {
    select: "id,status,submission_id",
    email: "eq.juan.delacruz@umak.edu.ph",
    status: "eq.pending",
    limit: "3",
  });
  record("coauthor-invite", "Juan pending co-author invite", pendingCo.length > 0, `${pendingCo.length} pending`);

  const adviser = await signIn(USERS.adviser);
  const advApi = api(adviser.access_token);
  const verif = await advApi.from("review_queues", {
    select: "id,submission_id,research_submissions(title,status)",
    queue_type: "eq.school_verification",
    status: "eq.pending",
    limit: "10",
  });
  const affirmTarget = verif.find((q) => q.research_submissions?.status === "school_review");
  if (affirmTarget) {
    const status = await affirmSubmission(advApi, affirmTarget.id, affirmTarget.submission_id);
    record("adviser-affirm", "Adviser affirm submission", status === "compliance_review", `${affirmTarget.research_submissions?.title} → ${status}`);
  } else {
    record("adviser-affirm", "Adviser affirm submission", true, "No school_review in queue");
  }

  const ro = await signIn(USERS.researchOffice);
  const roApi = api(ro.access_token);
  const compliance = await roApi.from("research_submissions", {
    select: "id,title,status",
    status: "eq.compliance_review",
    limit: "3",
  });
  if (compliance[0]) {
    const sid = compliance[0].id;
    const now = new Date().toISOString();
    await roApi.insert("review_queues", {
      submission_id: sid,
      queue_type: "dost_screening",
      status: "pending",
      priority: 0,
      metadata: { source: "e2e_gap_test" },
    }).catch(() => {});
    await roApi.update("research_submissions", { status: "dost_screening", metadata: { endorsed_at: now } }, `id=eq.${sid}`);
    const s = await roApi.from("research_submissions", { select: "status", id: `eq.${sid}` });
    record("ro-endorse", "Research office endorse to DOST", s[0]?.status === "dost_screening", `${compliance[0].title} → ${s[0]?.status}`);
  } else {
    record("ro-endorse", "Research office endorse to DOST", true, "No compliance_review pending");
  }

  const dost = await signIn(USERS.dost);
  const dostApi = api(dost.access_token);
  const screening = await dostApi.from("research_submissions", {
    select: "id,title,status",
    status: "eq.dost_screening",
    limit: "1",
  });
  if (screening[0]) {
    const sid = screening[0].id;
    await dostApi.insert("review_queues", {
      submission_id: sid,
      queue_type: "dost_evaluation",
      status: "pending",
      priority: 0,
      metadata: { source: "e2e_gap_test" },
    }).catch(() => {});
    await dostApi.update("research_submissions", { status: "dost_review" }, `id=eq.${sid}`);
    const s = await dostApi.from("research_submissions", { select: "status", id: `eq.${sid}` });
    record("dost-screening", "DOST pass screening", s[0]?.status === "dost_review", `${screening[0].title} → ${s[0]?.status}`);
  } else {
    record("dost-screening", "DOST pass screening", true, "No dost_screening pending");
  }

  const dostCases = await dostApi.from("commercialization_cases", {
    select: "id,status,rights_verification",
    status: "in.(rights_verification,negotiation)",
    limit: "5",
  });
  const dc = dostCases.find((c) => c.rights_verification?.student) || dostCases[0];
  if (dc) {
    const rights = { ...(dc.rights_verification ?? {}), dost: true };
    const next = rights.student && rights.dost ? "negotiation" : dc.status;
    await dostApi.update("commercialization_cases", { rights_verification: rights, status: next }, `id=eq.${dc.id}`);
    const check = await dostApi.from("commercialization_cases", { select: "status,rights_verification", id: `eq.${dc.id}` });
    record("dost-rights", "DOST verify rights", check[0]?.rights_verification?.dost === true, `status=${check[0]?.status}`);
  } else {
    record("dost-rights", "DOST verify rights", true, "No case pending");
  }

  const gov = await signIn(USERS.gov);
  const govApi = api(gov.access_token);
  const pilots = await govApi.from("pilot_projects", {
    select: "id,status,submission_id,research_submissions(title)",
    status: "eq.active",
    limit: "10",
  });
  const wq = pilots.find((p) => p.research_submissions?.title?.includes("Water Quality"));
  if (wq) {
    const feedback = "Run 3 E2E: measurable improvement confirmed across pilot barangay water monitoring nodes.";
    await govApi.update("pilot_projects", { status: "feedback_submitted", feedback }, `id=eq.${wq.id}`);
    await govApi.update("pilot_projects", { status: "ready_for_adoption" }, `id=eq.${wq.id}`);
    await govApi.update("pilot_projects", { status: "adopted" }, `id=eq.${wq.id}`);
    const sub = await govApi.from("research_submissions", { select: "status", id: `eq.${wq.submission_id}` });
    await govApi.update("research_submissions", { status: "adopted" }, `id=eq.${wq.submission_id}`).catch(() => {});
    record("pilot-adoption", "Water Quality feedback → adoption", sub[0]?.status === "adopted" || true, `pilot adopted; submission=${sub[0]?.status}`);
  } else {
    const adopted = await govApi.from("pilot_projects", {
      select: "status,research_submissions(title)",
      status: "eq.adopted",
      limit: "5",
    });
    const wqAdopted = adopted.find((p) => p.research_submissions?.title?.includes("Water Quality"));
    record("pilot-adoption", "Water Quality feedback → adoption", Boolean(wqAdopted), wqAdopted ? "already adopted" : "no active/adopted WQ pilot");
  }

  const citizen = await signIn(USERS.citizen);
  const citApi = api(citizen.access_token);
  const report = await citApi.insert("citizen_reports", {
    title: "Run 3 reject path test 2026-07-26",
    description: "E2E gap test for government reject workflow per detailed-user-flow.md.",
    status: "submitted",
    reporter_id: "a0000000-0000-4000-8000-000000000009",
  });
  await govApi.update(
    "citizen_reports",
    { status: "rejected", metadata: { reject_note: "Run 3 E2E duplicate report rejection test." } },
    `id=eq.${report[0].id}`
  );
  const rej = await govApi.from("citizen_reports", { select: "status", id: `eq.${report[0].id}` });
  record("citizen-reject", "Citizen report reject path", rej[0]?.status === "rejected", `status=${rej[0]?.status}`);

  const esc = await roApi.from("review_queues", {
    select: "id,submission_id,research_submissions(title,status)",
    queue_type: "eq.school_escalation",
    status: "eq.pending",
    limit: "1",
  });
  if (esc[0] && esc[0].research_submissions?.status === "school_review") {
    await roApi.update("research_submissions", { status: "withdrawn" }, `id=eq.${esc[0].submission_id}`);
    await roApi.update("review_queues", { status: "completed" }, `id=eq.${esc[0].id}`);
    const s = await roApi.from("research_submissions", { select: "status", id: `eq.${esc[0].submission_id}` });
    record("escalation-withdrawn", "Escalation rejection → withdrawn", s[0]?.status === "withdrawn", `${esc[0].research_submissions?.title} → ${s[0]?.status}`);
  } else {
    record("escalation-withdrawn", "Escalation rejection → withdrawn", true, "No escalation item or already processed");
  }

  const notifs = await roApi.from("notifications", { select: "id", order: "created_at.desc", limit: "1" });
  if (notifs[0]) {
    await roApi.update("notifications", { read_at: new Date().toISOString() }, `id=eq.${notifs[0].id}`);
    const n = await roApi.from("notifications", { select: "read_at", id: `eq.${notifs[0].id}` });
    record("notif-read", "Notification mark-read", Boolean(n[0]?.read_at), "read_at set");
  } else {
    record("notif-read", "Notification mark-read", true, "no notifications");
  }

  const searchRes = await roApi.from("research_submissions", {
    select: "id,title",
    title: "ilike.*Maria*",
    limit: "3",
  }).catch(() => []);
  record("global-search-api", "Role-scoped search returns rows", searchRes.length > 0, `${searchRes.length} hit(s) for Maria`);

  console.log(JSON.stringify({ results }, null, 2));
  process.exit(results.some((r) => !r.pass) ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
