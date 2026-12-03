import { randomId } from "./ids.mjs";
import { json, readJson, safePath, wantsHtml } from "./http.mjs";

const COOKIE = "shipsite_session";

export function googleConfigured(env) {
  return Boolean(String(env?.GOOGLE_CLIENT_ID || "").trim() && String(env?.GOOGLE_CLIENT_SECRET || "").trim());
}

function cookieValue(request) {
  const header = request.headers.get("cookie") || "";
  const match = header.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : "";
}

export async function readSession(request, env) {
  const id = cookieValue(request);
  if (!id || !env?.DB) return null;
  const row = await env.DB.prepare(
    `SELECT id, email, name, plan, status, period_start, period_end, provider_customer
     FROM shipsite_sessions WHERE id = ?`,
  )
    .bind(id)
    .first();
  return row || null;
}

function sessionCookie(id, request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${encodeURIComponent(id)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`;
}

function clearCookie(request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function handleAuthConfig(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ error: "method_not_allowed" }, 405);
  }
  return json({ sign_in_ready: googleConfigured(env) });
}

export async function handleSession(request, env) {
  if (request.method === "DELETE") {
    return json({ signed_in: false }, 200, { "set-cookie": clearCookie(request) });
  }
  if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
  const session = await readSession(request, env);
  if (!session) return json({ signed_in: false });
  return json({
    signed_in: true,
    email: session.email,
    name: session.name,
    plan: session.plan || "free",
    period_end: session.period_end || null,
  });
}

export async function handleGoogleStart(request, env) {
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }
  const url = new URL(request.url);
  const next = safePath(url.searchParams.get("next"), "/account/");
  if (!googleConfigured(env)) {
    if (wantsHtml(request)) {
      return Response.redirect(new URL(`/?sign_in=not_connected`, url).toString(), 302);
    }
    return json({ error: "google_auth_not_configured" }, 409);
  }
  const state = randomId("st_");
  const redirectUri = new URL("/api/auth/google/callback", url).toString();
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  auth.searchParams.set("redirect_uri", redirectUri);
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", "openid email profile");
  auth.searchParams.set("state", `${state}.${encodeURIComponent(next)}`);
  auth.searchParams.set("prompt", "select_account");
  return Response.redirect(auth.toString(), 302);
}

export async function handleGoogleCallback(request, env) {
  const url = new URL(request.url);
  if (!googleConfigured(env)) {
    return Response.redirect(new URL("/?sign_in=not_connected", url).toString(), 302);
  }
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const next = safePath(decodeURIComponent(state.split(".").slice(1).join(".") || "/account/"));
  if (!code) return Response.redirect(new URL("/?sign_in=failed", url).toString(), 302);

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: new URL("/api/auth/google/callback", url).toString(),
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    return Response.redirect(new URL("/?sign_in=failed", url).toString(), 302);
  }
  const token = await tokenRes.json();
  const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` },
  });
  if (!profileRes.ok) {
    return Response.redirect(new URL("/?sign_in=failed", url).toString(), 302);
  }
  const profile = await profileRes.json();
  const email = String(profile.email || "").slice(0, 200);
  const name = String(profile.name || "").slice(0, 200);
  if (!email) return Response.redirect(new URL("/?sign_in=failed", url).toString(), 302);

  const existing = await env.DB.prepare("SELECT id, plan, status, period_start, period_end, provider_customer FROM shipsite_sessions WHERE email = ?")
    .bind(email)
    .first();
  const id = existing?.id || randomId("ses_");
  if (existing) {
    await env.DB.prepare("UPDATE shipsite_sessions SET name = ? WHERE id = ?").bind(name, id).run();
  } else {
    await env.DB.prepare(
      "INSERT INTO shipsite_sessions (id, email, name, plan, created_at) VALUES (?, ?, ?, ?, ?)",
    )
      .bind(id, email, name, "free", new Date().toISOString())
      .run();
  }
  return new Response(null, {
    status: 302,
    headers: {
      location: new URL(next, url).toString(),
      "set-cookie": sessionCookie(id, request),
    },
  });
}

export async function upsertSession(env, { email, plan, status, periodStart, periodEnd, providerCustomer }) {
  if (!env?.DB || !email) return null;
  const existing = await env.DB.prepare("SELECT id FROM shipsite_sessions WHERE email = ?").bind(email).first();
  const id = existing?.id || randomId("ses_");
  if (existing) {
    await env.DB.prepare(
      `UPDATE shipsite_sessions
       SET plan = ?, status = ?, period_start = ?, period_end = ?, provider_customer = ?
       WHERE id = ?`,
    )
      .bind(plan, status, periodStart, periodEnd, providerCustomer || null, id)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO shipsite_sessions
        (id, email, plan, status, period_start, period_end, provider_customer, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, email, plan, status, periodStart, periodEnd, providerCustomer || null, new Date().toISOString())
      .run();
  }
  return id;
}

export { readJson };
