/**
 * AI Summarizer Worker. Serves the static export and the site's own /api routes.
 * Sales and Google sign-in stay off until the owner connects those accounts.
 */

const PRODUCTION_HOSTS = new Set(
  (process.env.NEXT_PUBLIC_SITE_URL || "")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean),
);

function isLocalHost(hostname) {
  return (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(hostname) ||
    hostname.includes(":")
  );
}

function httpsRedirect(request) {
  const url = new URL(request.url);
  if (url.protocol === "https:" || isLocalHost(url.hostname)) return null;
  url.protocol = "https:";
  const status = request.method === "GET" || request.method === "HEAD" ? 301 : 308;
  return Response.redirect(url.toString(), status);
}

function slashRedirect(request) {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/")) return null;
  if (url.pathname.endsWith("/") || url.pathname.includes(".")) return null;
  url.pathname = `${url.pathname}/`;
  return Response.redirect(url.toString(), 308);
}

function securityHeaders(response, request) {
  const headers = new Headers(response.headers);
  const url = new URL(request.url);
  const preview = !PRODUCTION_HOSTS.has(url.hostname);
  if (url.protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) {
      headers.set("X-Frame-Options", "DENY");
      headers.set("Content-Security-Policy", "frame-ancestors 'none'");
    }
  }
  if (url.pathname.startsWith("/_next/static/")) {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  }
  if (preview) headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function sessionId(request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)sid=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function splitSentences(text) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function scoreSentence(sentence, index, total) {
  const words = sentence.toLowerCase().match(/[a-z0-9']+/g) || [];
  const unique = new Set(words.filter((word) => word.length > 3)).size;
  const position = index === 0 || index === total - 1 ? 2 : 1;
  return unique * position + Math.min(words.length, 24);
}

function extractSummary(source, length) {
  const sentences = splitSentences(source);
  const words = (source.match(/[A-Za-z0-9']+/g) || []).length;
  if (words < 10) {
    return { error: "too_short", message: "Enter at least 10 words." };
  }
  const keepRatio = length === "short" ? 0.34 : length === "long" ? 0.7 : 0.5;
  const keep = Math.max(1, Math.min(sentences.length, Math.round(sentences.length * keepRatio)));
  const ranked = sentences
    .map((sentence, index) => ({ sentence, index, score: scoreSentence(sentence, index, sentences.length) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, keep)
    .sort((a, b) => a.index - b.index);
  return { sentences: ranked.map((row) => row.sentence), words };
}

async function handleSummary(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await readJson(request);
  const source = typeof body?.source === "string" ? body.source : "";
  const length = body?.length === "short" || body?.length === "long" ? body.length : "medium";
  const shape = body?.shape === "points" ? "points" : "paragraph";
  const result = extractSummary(source, length);
  if (result.error) return json({ error: result.error, message: result.message }, 400);
  const text = shape === "points" ? result.sentences.map((line) => `- ${line}`).join("\n") : result.sentences.join(" ");
  const id = crypto.randomUUID();
  if (env.DB) {
    await env.DB.prepare(
      "INSERT INTO shipsite_summaries (id, session_id, source_excerpt, summary, length, shape) VALUES (?, ?, ?, ?, ?, ?)",
    )
      .bind(id, sessionId(request), source.slice(0, 280), text, length, shape)
      .run();
  }
  return json({ id, status: "success", text, sentences: result.sentences, words: result.words, length, shape });
}

async function handleHistory(request, env, id) {
  if (!env.DB) return json({ items: [] });
  const sid = sessionId(request);
  if (request.method === "DELETE" && id) {
    await env.DB.prepare("DELETE FROM shipsite_summaries WHERE id = ? AND (session_id IS NULL OR session_id = ?)").bind(id, sid).run();
    return json({ ok: true });
  }
  if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
  const rows = sid
    ? await env.DB.prepare("SELECT id, summary, length, shape, created_at FROM shipsite_summaries WHERE session_id = ? ORDER BY created_at DESC LIMIT 40").bind(sid).all()
    : { results: [] };
  return json({ items: rows.results ?? [] });
}

function plans() {
  return {
    public_sales: false,
    sign_in_ready: false,
    plans: [
      { id: "free", name: "Free", price_usd: 0, period: null, words: 1200, cloud: false },
      { id: "plus", name: "Plus", price_usd: 7, period: "month", words: 8000, cloud: true, status: "coming_soon" },
      { id: "studio", name: "Studio", price_usd: 12, period: "month", words: 8000, cloud: true, status: "coming_soon" },
    ],
  };
}

async function handleContact(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2) {
    return json({ error: "invalid", message: "Enter an email and a message." }, 400);
  }
  if (!env.DB) return json({ error: "unavailable", message: "Messages cannot be stored yet." }, 503);
  const id = `msg_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const page = typeof body?.path === "string" && body.path ? body.path : "/contact/";
  const payload = JSON.stringify({ email, message: message.slice(0, 4000), name: typeof body?.name === "string" ? body.name.slice(0, 200) : "" });
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)").bind(id, page.slice(0, 300), payload, new Date().toISOString()).run();
  return json({ ok: true, stored: true, id });
}

async function handleEvent(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await readJson(request);
  const name = typeof body?.name === "string" ? body.name.slice(0, 80) : "";
  if (!name) return json({ error: "invalid" }, 400);
  if (env.DB) {
    await env.DB.prepare("INSERT INTO shipsite_events (name, props) VALUES (?, ?)").bind(name, JSON.stringify(body?.props ?? {}).slice(0, 2000)).run();
  }
  return json({ ok: true });
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/api/auth/config" && request.method === "GET") return json({ sign_in_ready: false });
  if (path === "/api/auth/google/start") {
    if (request.headers.get("accept")?.includes("text/html")) {
      return Response.redirect(new URL("/account/", url).toString(), 302);
    }
    return json({ error: "google_auth_not_configured" }, 409);
  }
  if (path === "/api/summary") return handleSummary(request, env);
  if (path === "/api/history") return handleHistory(request, env);
  const historyId = path.match(/^\/api\/history\/([^/]+)$/);
  if (historyId) return handleHistory(request, env, decodeURIComponent(historyId[1]));
  if (path === "/api/pay/plan" && request.method === "GET") return json(plans());
  if (path === "/api/pay/checkout" || path === "/api/pay/portal") {
    return json({ error: "sales_paused", message: "Paid plans are not on sale yet." }, 503);
  }
  if (path === "/api/pay/return") return Response.redirect(new URL("/pricing/", url).toString(), 302);
  if (path === "/api/pay/webhook" && request.method === "POST") return json({ ok: true, ignored: true });
  if (path === "/api/_site/contact" || path === "/api/contact") return handleContact(request, env);
  if (path === "/api/_site/events") return handleEvent(request, env);
  return json({ error: "not_found" }, 404);
}

async function serveAsset(request, env) {
  const slash = slashRedirect(request);
  if (slash) return slash;
  if (env.ASSETS) {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return asset;
  }
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/") && !url.pathname.includes(".")) {
    const page = new URL(`${url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`}index.html`, url);
    if (env.ASSETS) {
      const asset = await env.ASSETS.fetch(new Request(page, request));
      if (asset.status !== 404) return asset;
    }
  }
  return new Response("Not found", { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
}

export default {
  async fetch(request, env) {
    const secure = httpsRedirect(request);
    if (secure) return securityHeaders(secure, request);
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return securityHeaders(await handleApi(request, env), request);
    return securityHeaders(await serveAsset(request, env), request);
  },
};
