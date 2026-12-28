// The site's event record (owner-accounts.md, "Analytics"). One helper on the
// page reports an event three ways; this module is the Worker side of way 3:
// it validates the POSTed event, refuses the payment names (a payment the
// page reported is no payment), and stores the row with the contract's
// columns: id "evt_" + 16 lowercase hex for browser events ("evs_" for the
// Worker's own payment rows, see recordServerEvent), the page path, the JSON
// props, occurred_at (the Worker's time, ISO) and sid (the visit id the page
// sent — this site measures in the aggregate mode, so it stays empty).

const SERVER_ONLY = new Set([
  "purchase",
  "refund",
  "checkout_started",
  "checkout_completed",
  // The entitlement measurement rows (backend/trial-task.mjs): the Worker
  // settles them from the server's own evidence, never from a page.
  "trial_task",
]);
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
const SID = /^[0-9a-f]{8,64}$/;

function randomId(prefix) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return prefix + hex;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

// Rate-limit per visitor: QA's x-shipsite-qa-visit header names the visit when
// present, so it is the first key; then the visitor's IP.
const recentHits = new Map();

function rateLimited(visitor) {
  if (!visitor) return false;
  const cutoff = Date.now() - 60000;
  const hits = (recentHits.get(visitor) || []).filter((t) => t > cutoff);
  if (hits.length >= 120) {
    recentHits.set(visitor, hits);
    return true;
  }
  hits.push(Date.now());
  recentHits.set(visitor, hits);
  if (recentHits.size > 500) {
    for (const [key, times] of recentHits) {
      if (!times.some((t) => t > cutoff)) recentHits.delete(key);
    }
  }
  return false;
}

/** Worker-owned rows: purchase, refund, checkout_started, checkout_completed
 * and the webhook dedupe marker. Never callable from a page. */
export async function recordServerEvent(env, name, props, path = null) {
  if (!env?.DB) return;
  try {
    await env.DB
      .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, NULL)")
      .bind(randomId("evs_"), name, JSON.stringify(props ?? {}).slice(0, 2000), new Date().toISOString())
      .run();
  } catch {
    // The payment flow must not fail on telemetry.
  }
}

/** Public proof for the offer: completed summaries in the last 7 days.
 *  A result is a task_complete the tool recorded, excluding the signed-out
 *  sample demo. Never a user count, never a review, and zero when the record
 *  is empty or unread. */
export async function handleProof(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method_not_allowed" }, 405);
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  let results7d = 0;
  if (env.DB) {
    try {
      const row = await env.DB
        .prepare(
          "SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'task_complete' AND occurred_at >= ? AND (props IS NULL OR props NOT LIKE '%\"demo\":true%')",
        )
        .bind(since)
        .first();
      const n = Number(row?.n);
      if (Number.isFinite(n) && n > 0) results7d = Math.floor(n);
    } catch {
      results7d = 0;
    }
  }
  return json({ results7d, windowDays: 7, reviews: 0 });
}

export async function handleEvents(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body = null;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!EVENT_NAME.test(name)) return json({ error: "invalid" }, 400);
  if (SERVER_ONLY.has(name)) return json({ error: "server_event" }, 400);
  const props = body?.props && typeof body.props === "object" && !Array.isArray(body.props) ? body.props : {};
  const rawPath = typeof body?.path === "string" ? body.path.trim() : "";
  const path = rawPath.startsWith("/") ? rawPath.slice(0, 200) : null;
  const sid = typeof body?.sid === "string" && SID.test(body.sid.trim()) ? body.sid.trim() : null;
  const visitor = request.headers.get("x-shipsite-qa-visit") || request.headers.get("cf-connecting-ip") || "";
  if (env.DB && !rateLimited(visitor)) {
    // Best-effort telemetry: a database the migrations have not reached yet
    // drops the event instead of 500ing the visitor's beacon.
    try {
      await env.DB
        .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(randomId("evt_"), name, path, JSON.stringify(props).slice(0, 2000), new Date().toISOString(), sid)
        .run();
      if (Math.random() < 0.02) {
        await env.DB
          .prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
          .bind(new Date(Date.now() - 90 * 86400000).toISOString())
          .run();
      }
    } catch {
      // The event is dropped; the route still answers ok.
    }
  }
  return json({ ok: true });
}
