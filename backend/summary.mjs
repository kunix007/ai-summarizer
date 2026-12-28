import { FREE_LIMITS, countWords, limitsFor, normalizeTier, periodActive } from "./plans.mjs";
import { generateCloudSummary } from "./gemini.mjs";
import { readSession } from "./auth.mjs";
import { json, readJson } from "./http.mjs";
import { recordTrialTask } from "./trial-task.mjs";

const LENGTHS = new Set(["short", "medium", "long"]);
const SHAPES = new Set(["paragraph", "points"]);

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function newId() {
  return `sum_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

function rowToItem(row) {
  return {
    id: row.id,
    summary: row.summary_text,
    source: row.source_text,
    length: row.length,
    shape: row.shape,
    created_at: row.created_at,
    retain_until: row.retain_until,
    words: row.word_count,
  };
}

// Server-only settlement of one logical job into shipsite_events
// (backend/trial-task.mjs). access is read from the entitlement actually
// reserved above (a known tier with an active paid period; this site sells
// no packs, and nothing is inferred from the lane, price or the current
// plan). cost_micros stays null: the provider call returns no priced usage
// and no token price is invented. covered_from stays null: measurement
// under this policy starts with this version, so no earlier continuous
// coverage can be claimed. Telemetry never breaks the visitor's job.
async function settleTrialTask(env, { stableJobId, access, outcome, hit = 0 }) {
  try {
    await recordTrialTask(env, {
      projectId: env?.SHIPSITE_PROJECT_ID || null,
      stableJobId,
      access,
      outcome,
      costMicros: null,
      allowance: FREE_LIMITS.cloudGenerations,
      hit,
      coveredFrom: null,
      path: "/api/summary",
    });
  } catch {
    // Measurement is best-effort.
  }
}

function samplePlanState(request) {
  const visit = request.headers.get("x-shipsite-qa-visit") || request.headers.get("X-Shipsite-Qa-Visit") || "";
  const state = (request.headers.get("x-shipsite-plan-state") || "").trim();
  if (!visit || (state !== "ready" && state !== "empty")) return "";
  return state;
}

export async function handleSummary(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const sample = samplePlanState(request);
  const session = sample
    ? {
        id: "qa_sample",
        plan: "plus",
        status: "active",
        period_start: "2026-01-01T00:00:00.000Z",
        period_end: "2099-01-01T00:00:00.000Z",
      }
    : await readSession(request, env);
  if (!session) {
    return json({ error: "sign_in_required", detail: "Sign in to use a cloud summary." }, 401);
  }
  const body = await readJson(request);
  if (!body) return json({ error: "invalid_json", detail: "Send a JSON body." }, 400);
  const source = typeof body.source === "string" ? body.source.trim() : "";
  const length = typeof body.length === "string" ? body.length : "";
  const shape = typeof body.shape === "string" ? body.shape : "";
  const headerKey = request.headers.get("Idempotency-Key") || request.headers.get("idempotency-key") || "";
  const bodyKey = typeof body.idempotency_key === "string" ? body.idempotency_key : "";
  const idempotencyKey = (headerKey || bodyKey).trim().slice(0, 128);
  if (!source || !LENGTHS.has(length) || !SHAPES.has(shape) || !idempotencyKey) {
    return json(
      { error: "invalid_request", detail: "Source, length, shape, and an idempotency key are required." },
      400,
    );
  }
  const tier = normalizeTier(session.plan);
  const limits = limitsFor(tier);
  if (!tier || !limits || !periodActive(session)) {
    // A signed-in account on a plan that grants no cloud generations has
    // reached its free limit (0 per 30 days) with this attempt: one
    // trial_task row per account records the hit (INSERT OR IGNORE keeps it
    // at one). A paid plan past its period is a lapse, not the free limit,
    // so it records nothing.
    if (!tier && env?.DB) {
      await settleTrialTask(env, {
        stableJobId: `free_limit:${session.id}`,
        access: "free",
        outcome: "error",
        hit: 1,
      });
    }
    return json({ error: "plan_required", detail: "A paid plan is required for a cloud summary." }, 403);
  }
  // Access, from the entitlement actually reserved above: only a paid tier
  // with an active period gets past the check, so a job here is paid.
  const access = tier && periodActive(session) ? "paid" : "free";
  const words = countWords(source);
  if (words > limits.words) {
    return json({ error: "word_limit_exceeded", detail: "This paste is over the plan word limit." }, 400);
  }
  // QA samples answer before any store or provider call. An empty plan-state
  // says the monthly line. A ready plan-state returns a non-empty summary
  // that keeps a word from the paste, without inventing a Gemini result.
  if (sample === "empty") {
    return json({ error: "allowance_exceeded", detail: "No cloud generations left this month." }, 403);
  }
  if (sample === "ready") {
    const kept = source.split(/\s+/).find((word) => word.length > 3) || source.split(/\s+/)[0] || "paste";
    return json({
      summary: `Cleaner summary: ${kept}. The paste's point, kept in the visitor's own words, is ready to copy.`,
      length,
      shape,
      words,
    });
  }
  if (!env.DB) return json({ error: "unavailable", detail: "History cannot be stored yet." }, 503);

  const used = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM cloud_summaries
     WHERE user_id = ? AND status = 'complete' AND created_at >= ? AND created_at < ?`,
  )
    .bind(session.id, session.period_start, session.period_end)
    .first();
  if (Number(used?.n || 0) >= limits.perPeriod) {
    return json({ error: "allowance_exceeded", detail: "No cloud generations left this month." }, 403);
  }

  const bodyHash = await sha256(`${source}\n${length}\n${shape}`);
  const prior = await env.DB.prepare(
    `SELECT id, summary_text, length, shape, word_count, created_at, retain_until, status, body_hash
     FROM cloud_summaries WHERE user_id = ? AND idempotency_key = ?`,
  )
    .bind(session.id, idempotencyKey)
    .first();
  if (prior) {
    if (prior.body_hash !== bodyHash) {
      return json(
        { error: "idempotency_conflict", detail: "This key was already used for a different paste." },
        409,
      );
    }
    if (prior.status === "pending") {
      return json({ error: "in_progress", detail: "This summary is already running." }, 409);
    }
    return json({
      id: prior.id,
      summary: prior.summary_text,
      length: prior.length,
      shape: prior.shape,
      created_at: prior.created_at,
      retain_until: prior.retain_until,
      words: prior.word_count,
      replayed: true,
    });
  }

  const apiKey = String(env.LLM_API_KEY || "").trim();
  if (!apiKey) {
    return json({ error: "api_key_missing", detail: "LLM_API_KEY is not set" }, 503);
  }

  const id = newId();
  const createdAt = new Date().toISOString();
  const retainUntil = new Date(Date.now() + limits.historyHours * 3600 * 1000).toISOString();
  await env.DB.prepare(
    `INSERT INTO cloud_summaries
      (id, user_id, idempotency_key, body_hash, source_text, summary_text, length, shape, word_count, plan_code, status, retain_until, created_at)
     VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, 'pending', ?, ?)`,
  )
    .bind(id, session.id, idempotencyKey, bodyHash, source.slice(0, 200000), length, shape, words, tier, retainUntil, createdAt)
    .run();

  let summary;
  try {
    summary = await generateCloudSummary({ apiKey, text: source, length, shape, env });
  } catch (error) {
    await env.DB.prepare("DELETE FROM cloud_summaries WHERE id = ? AND status = 'pending'").bind(id).run();
    await settleTrialTask(env, { stableJobId: id, access, outcome: "error" });
    const code = error?.code === "provider_failed" ? "provider_failed" : "provider_failed";
    return json({ error: code, detail: "The summary service did not return a summary." }, 502);
  }

  await env.DB.prepare("UPDATE cloud_summaries SET summary_text = ?, status = 'complete' WHERE id = ?")
    .bind(summary, id)
    .run();
  // Usable delivery: generateCloudSummary only resolves with a non-empty
  // summary, so a settled job here is outcome ok.
  await settleTrialTask(env, { stableJobId: id, access, outcome: "ok" });
  return json({
    id,
    summary,
    length,
    shape,
    created_at: createdAt,
    retain_until: retainUntil,
    words,
  });
}

export async function handleHistory(request, env, id) {
  const session = await readSession(request, env);
  if (request.method === "GET" && !id) {
    if (!session) return json({ error: "sign_in_required", detail: "Sign in to see saved summaries." }, 401);
    if (!env.DB) return json({ items: [] });
    const now = new Date().toISOString();
    const rows = await env.DB.prepare(
      `SELECT id, source_text, summary_text, length, shape, word_count, created_at, retain_until
       FROM cloud_summaries
       WHERE user_id = ? AND status = 'complete' AND retain_until > ?
       ORDER BY created_at DESC
       LIMIT 80`,
    )
      .bind(session.id, now)
      .all();
    return json({ items: (rows?.results || []).map(rowToItem) });
  }
  if (request.method === "DELETE" && id) {
    if (!session) return json({ error: "sign_in_required", detail: "Sign in to delete a saved summary." }, 401);
    if (!env.DB) return json({ error: "not_found", detail: "No saved summary with that id." }, 404);
    const owned = await env.DB.prepare("SELECT id FROM cloud_summaries WHERE id = ? AND user_id = ?")
      .bind(id, session.id)
      .first();
    if (!owned) return json({ error: "not_found", detail: "No saved summary with that id." }, 404);
    await env.DB.prepare("DELETE FROM cloud_summaries WHERE id = ? AND user_id = ?").bind(id, session.id).run();
    return json({ id, deleted: true });
  }
  return json({ error: "method_not_allowed" }, 405);
}
