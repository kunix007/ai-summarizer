// Server-only trial_task settlement (owner requirement). One row per logical
// job in the existing shipsite_events table, so the paid entitlement the site
// sells is measured from what the server actually reserved and delivered:
//   id      "evs_" + first 16 lowercase hex of SHA-256 of the UTF-8 JSON array
//           ["trial_task", projectId, stableJobId]  (deterministic: a replayed
//           settlement for the same logical job is ignored, INSERT OR IGNORE)
//   name    "trial_task"
//   props   access ("free"/"paid" from the entitlement actually reserved),
//           outcome ("ok" only for usable delivery, else "error"),
//           cost_micros (actual total USD millionths incl. retries; null when
//           the provider reports no priced usage), allowance (the free limit
//           per 30 days for this job type), hit (1 once per account reaching
//           that free limit, else 0), covered_from (ISO only since continuous
//           complete measurement under this policy; null before that).
// Unknown facts stay null; nothing is inferred from the lane, page claims,
// price or the current plan. Never callable from a page: backend/events.mjs
// refuses the name from browsers (SERVER_ONLY), and only backend/summary.mjs
// calls this after its own entitlement check.

const NAME = "trial_task";

async function eventId(projectId, stableJobId) {
  const payload = JSON.stringify([NAME, projectId ?? null, stableJobId]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  const hex = [...new Uint8Array(digest)]
    .slice(0, 8)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `evs_${hex}`;
}

/**
 * Settle one logical job. Returns true when a row was written (or already
 * stood); false when there is no store or the write failed — the caller's
 * job response must never fail on measurement.
 */
export async function recordTrialTask(
  env,
  { projectId = null, stableJobId, access = null, outcome = null, costMicros = null, allowance = null, hit = 0, coveredFrom = null, path = null },
) {
  if (!env?.DB || !stableJobId) return false;
  const props = {
    access: access ?? null,
    outcome: outcome ?? null,
    cost_micros: typeof costMicros === "number" && Number.isFinite(costMicros) ? Math.round(costMicros) : null,
    allowance: typeof allowance === "number" && Number.isFinite(allowance) ? allowance : null,
    hit: hit ? 1 : 0,
    covered_from: coveredFrom ?? null,
    job: String(stableJobId).slice(0, 128),
  };
  try {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, NULL)",
    )
      .bind(
        await eventId(projectId, stableJobId),
        NAME,
        path,
        JSON.stringify(props).slice(0, 2000),
        new Date().toISOString(),
      )
      .run();
    return true;
  } catch {
    return false;
  }
}
