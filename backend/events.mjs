const SERVER_ONLY = new Set(["purchase", "refund", "checkout_started", "checkout_completed"]);

export async function recordEvent(env, name, props) {
  if (!env?.DB) return;
  try {
    await env.DB.prepare("INSERT INTO shipsite_events (name, props) VALUES (?, ?)")
      .bind(name, JSON.stringify(props || {}).slice(0, 2000))
      .run();
  } catch {
    // Telemetry must not fail the route that wrote it.
  }
}

export async function handleEvents(request, env) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "invalid_json");
  }
  const name = String(body?.name || "").trim();
  if (!name || name.length > 80) return jsonError(400, "invalid_event");
  if (SERVER_ONLY.has(name)) return jsonError(400, "server_event");
  const props = body?.props && typeof body.props === "object" ? body.props : {};
  await recordEvent(env, name, props);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function jsonError(status, error) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
