import { json, readJson } from "./http.mjs";

function messageId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return `msg_${hex}`;
}

export async function handleContact(request, env) {
  let body;
  try {
    body = await readJson(request);
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const name = String(body.name || "").trim().slice(0, 200);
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
  const id = messageId();
  await env.DB.prepare(
    "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)",
  )
    .bind(id, path, JSON.stringify({ name, email, message }), new Date().toISOString())
    .run();
  return json({ ok: true, stored: true, id }, 200);
}
