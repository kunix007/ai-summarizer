import { randomId } from "./ids.mjs";
import { json, readJson } from "./http.mjs";

export async function handleContact(request, env) {
  let body;
  try {
    body = await readJson(request);
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const email = String(body.email || "").trim();
  const message = String(body.message || "").trim();
  const path = String(body.path || body.page_url || "").slice(0, 300);
  if (!email || !email.includes("@") || email.length > 200) {
    return json({ error: "invalid_email" }, 400);
  }
  if (message.length < 2 || message.length > 8000) {
    return json({ error: "invalid_message" }, 400);
  }
  if (!env?.DB) return json({ error: "storage_unavailable" }, 503);
  const id = randomId("msg_");
  await env.DB.prepare(
    "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)",
  )
    .bind(id, path, JSON.stringify({ email, message }), new Date().toISOString())
    .run();
  return json({ ok: true, stored: true, id }, 200);
}
