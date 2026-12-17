/**
 * AI Summarizer Worker. Serves the static export and the site's own /api routes.
 * Sales and Google sign-in stay off until the owner connects those accounts.
 * Cloud summary, history, checkout and sign-in are this Worker's own routes.
 */

import { handleAuthConfig, handleGoogleCallback, handleGoogleStart, handleSession } from "./backend/auth.mjs";
import { handleCheckout, handleStatus, handlePlan, handlePortal, handleWebhook } from "./backend/pay.mjs";
import { handleContact } from "./backend/contact.mjs";
import { handleHistory, handleSummary } from "./backend/summary.mjs";
import { handleEvents, handleProof } from "./backend/events.mjs";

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

// Production only: www <-> apex alias of the configured canonical host serves
// static public pages from the canonical host. Custom routes (/api/), sensitive
// paths, OAuth params, non-https, ports and preview hosts never redirect; the
// guards skip anything uncertain instead of guessing.
export function publicHostRedirect(request, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production" || !["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  let site;
  try { site = new URL(env.NEXT_PUBLIC_SITE_URL); } catch { return null; }
  if (site.protocol !== "https:" || site.port || site.pathname !== "/" || url.port || url.protocol !== "https:" ||
      !site.hostname.includes(".") || /(?:^|\.)(?:workers\.dev|pages\.dev|localhost)$/.test(site.hostname)) return null;
  const twin = site.hostname.startsWith("www.") ? site.hostname.slice(4) : "www." + site.hostname;
  if (url.hostname !== twin || !/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$|^\/(?:robots\.txt|sitemap\.xml)$/i.test(url.pathname) ||
      /\/(?:api|auth|oauth|callback|login|logout|sign-?in|sign-?up|account|billing|checkout|pay|payment|webhook|admin)(?:\/|$)/i.test(url.pathname) ||
      /(?:^|[?&])(?:code|token|state|session_id)=/i.test(url.search)) return null;
  url.hostname = site.hostname;
  return url.href;
}

// Production only: keep the exact copy of a public hashed CSS asset in the
// edge cache so a cold 404 (a deploy that rotated hashes) still serves the
// style the live HTML asks for. Cache availability never blocks delivery.
export async function retainedStyle(request, response, env, ctx) {
  const url = new URL(request.url);
  if (env.SHIPSITE_ENVIRONMENT !== "production" || request.method !== "GET" || url.search ||
      request.headers.has("Authorization") || request.headers.has("Range") ||
      !/^\/(?:_next\/static\/(?:chunks|css)|__shipsite\/static)\/(?:recipe\.)?[a-z0-9_-]{8,}\.css$/i.test(url.pathname)) return response;
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return response;
    if (response.status === 404) {
      const old = await cache.match(url.href);
      if (old?.status === 200 && old.headers.get("X-Shipsite-Style") === "1" && /^text\/css\b/i.test(old.headers.get("Content-Type"))) return old;
    }
    if (ctx?.waitUntil && response.status === 200 && /^text\/css\b/i.test(response.headers.get("Content-Type")) &&
        !response.headers.has("Set-Cookie") && !/private|no-store/i.test(response.headers.get("Cache-Control"))) {
      const copy = new Response(response.clone().body, { headers: {
        "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=2592000, immutable", "X-Shipsite-Style": "1",
      } });
      ctx.waitUntil(cache.put(url.href, copy).catch(() => {}));
    }
  } catch { /* Cache availability never blocks asset delivery. */ }
  return response;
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
      // frame-ancestors keeps the site unframed; the script/connect hosts are the
      // owner's measurement tags (lib/site-config.json analyticsTags), loaded on
      // the production build: GA4, Clarity, GTM, Cloudflare Web Analytics, Plausible.
      headers.set(
        "Content-Security-Policy",
        "frame-ancestors 'none'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.google-analytics.com https://*.clarity.ms https://static.cloudflareinsights.com https://plausible.shipsolo.io; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.clarity.ms https://cloudflareinsights.com https://plausible.shipsolo.io; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://*.clarity.ms https://cloudflareinsights.com https://plausible.shipsolo.io"
      );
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

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/api/summary") return handleSummary(request, env);
  if (path === "/api/history") return handleHistory(request, env);
  const historyId = path.match(/^\/api\/history\/([^/]+)$/);
  if (historyId) return handleHistory(request, env, decodeURIComponent(historyId[1]));
  if (path === "/api/auth/config") return handleAuthConfig(request, env);
  if (path === "/api/auth/session") return handleSession(request, env);
  if (path === "/api/auth/google/start") return handleGoogleStart(request, env);
  if (path === "/api/auth/google/callback") return handleGoogleCallback(request, env);
  if (path === "/api/pay/checkout") return handleCheckout(request, env);
  if (path === "/api/pay/webhook") return handleWebhook(request, env);
  if (path === "/api/pay/plan") return handlePlan(request, env);
  if (path === "/api/pay/portal") return handlePortal(request, env);
  if (path === "/api/pay/status") return handleStatus(request, env);
  if (path === "/api/_site/contact" || path === "/api/contact") return handleContact(request, env);
  if (path === "/api/_site/events") return handleEvents(request, env);
  if (path === "/api/proof") return handleProof(request, env);
  return json({ error: "not_found" }, 404);
}

async function serveAsset(request, env, ctx) {
  // Static public pages only: /api/ and the other custom routes were handled
  // above, so an alias redirect can never cover API, payment or auth traffic.
  const host = publicHostRedirect(request, env);
  if (host) return Response.redirect(host, 301);
  const slash = slashRedirect(request);
  if (slash) return slash;
  if (env.ASSETS) {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return retainedStyle(request, asset, env, ctx);
    // A 404 from ASSETS on a public hashed CSS file may still have its exact
    // earlier copy in the edge cache; restore that before the page fallback.
    const restored = await retainedStyle(request, asset, env, ctx);
    if (restored.status !== 404) return restored;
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
  async fetch(request, env, ctx) {
    const secure = httpsRedirect(request);
    if (secure) return securityHeaders(secure, request);
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
        try {
          return securityHeaders(await handleApi(request, env), request);
        } catch (error) {
          const code = error && error.code === "invalid_json" ? "invalid_json" : "handler_error";
          const status = code === "invalid_json" ? 400 : 500;
          return securityHeaders(json({ error: code }, status), request);
        }
      }
    return securityHeaders(await serveAsset(request, env, ctx), request);
  },
};
