import { FREE_LIMITS, limitsFor, normalizeTier, periodActive, planLimitsPayload } from "./plans.mjs";
import { readSession, upsertSession } from "./auth.mjs";
import { wantsHtml } from "./http.mjs";
import { json, readJson, safePath } from "./http.mjs";
import { WaffoPancake, verifyWebhook } from "@waffo/pancake-ts";

const PRICES = {
  plus: { month: 700, year: 7000, label: "Plus" },
  studio: { month: 1200, year: 12000, label: "Studio" },
};

function paymentReady(env) {
  return Boolean(String(env.PAYMENT_TEST_MERCHANT_ID || env.PAYMENT_MERCHANT_ID || "").trim())
    && Boolean(String(env.PAYMENT_TEST_PRIVATE_KEY || env.PAYMENT_PRIVATE_KEY || "").trim());
}

function callerLimits(session) {
  const tier = normalizeTier(session?.plan);
  const paid = Boolean(tier && periodActive(session));
  if (!paid) {
    return {
      paid: false,
      plan: null,
      limits: {
        words: FREE_LIMITS.words,
        cloud_generations: 0,
        per_period: 0,
        history_hours: 0,
      },
      used: { cloud_generations: 0 },
    };
  }
  const limits = limitsFor(tier);
  return {
    paid: true,
    plan: tier,
    limits: {
      words: limits.words,
      max_words: limits.words,
      cloud_generations: limits.perPeriod,
      per_period: limits.perPeriod,
      history_hours: limits.historyHours,
      history_days: tier === "studio" ? 90 : 30,
    },
    used: { cloud_generations: 0 },
  };
}

export async function handlePlan(request, env) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  if (sessionId) {
    if (!env.DB) return json({ status: "pending", plan: null, paid: false });
    const row = await env.DB.prepare(
      "SELECT plan, status, period_end FROM shipsite_sessions WHERE provider_customer = ? OR id = ?",
    )
      .bind(sessionId, sessionId)
      .first();
    if (!row) return json({ status: "pending", plan: null, paid: false });
    const tier = normalizeTier(row.plan);
    const status = row.status === "refunded" || row.status === "canceled" ? row.status : "active";
    return json({ status, plan: tier, paid: status === "active" && Boolean(tier) });
  }
  const session = await readSession(request, env);
  const base = callerLimits(session);
  if (session && base.paid && env.DB) {
    const used = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM cloud_summaries
       WHERE user_id = ? AND status = 'complete' AND created_at >= ? AND created_at < ?`,
    )
      .bind(session.id, session.period_start, session.period_end)
      .first();
    base.used = { cloud_generations: Number(used?.n || 0) };
  }
  return json({ ...base, plans: planLimitsPayload(), offers: [] });
}

function catalogFor(env) {
  let raw = {};
  try {
    raw = JSON.parse(String(env.PAYMENT_PRODUCTS || "{}"));
  } catch {
    raw = {};
  }
  return raw;
}

export async function handleStatus(request, env) {
  const catalog = catalogFor(env);
  const products = {
    plus: catalog?.plus?.month || null,
    "plus-annual": catalog?.plus?.year || null,
    studio: catalog?.studio?.month || null,
    "studio-annual": catalog?.studio?.year || null,
  };
  return json({
    keysBound: paymentReady(env) && Boolean(waffoClient(env)),
    mode: env.SHIPSITE_ENVIRONMENT === "production" ? "live" : "test",
    project: String(env.SHIPSITE_PROJECT_ID || "").trim() || null,
    products,
  });
}

export async function handleCheckout(request, env) {
  const url = new URL(request.url);
  const plan = normalizeTier(url.searchParams.get("plan") || "");
  const period = url.searchParams.get("period") === "year" ? "year" : "month";
  if (!plan || !PRICES[plan]) return json({ error: "invalid_request", detail: "Unknown plan." }, 400);
  const session = await readSession(request, env);
  if (!session) {
    const next = `/api/pay/checkout?plan=${plan}&period=${period}`;
    if (wantsHtml(request)) {
      return Response.redirect(new URL(`/api/auth/google/start?next=${encodeURIComponent(next)}`, url.origin), 302);
    }
    return json({ error: "sign_in_required", detail: "Sign in to use a cloud summary." }, 401);
  }
  if (!paymentReady(env)) {
    if (wantsHtml(request)) {
      return Response.redirect(new URL("/pricing/?checkout=payment_not_connected", url.origin), 302);
    }
    return json({ error: "payment_not_connected", detail: "Checkout is not connected yet." }, 503);
  }
  const client = waffoClient(env);
  const catalog = catalogFor(env);
  const productId = catalog?.[plan]?.[period] || "";
  if (!client || !productId) {
    if (wantsHtml(request)) {
      return Response.redirect(new URL("/pricing/?checkout=payment_not_connected", url.origin), 302);
    }
    return json({ error: "payment_not_connected", detail: "Checkout is not connected yet." }, 503);
  }
  const successUrl = new URL(`/pricing/?checkout=success&plan=${plan}&period=${period}`, url.origin).toString();
  try {
    const checkout = await client.checkout.authenticated.create({
      productId,
      currency: "USD",
      buyerIdentity: session.id,
      buyerEmail: typeof session.email === "string" && session.email ? session.email : undefined,
      successUrl,
      metadata: {
        user_id: session.id,
        shipsite_tier_id: period === "year" ? `${plan}-annual` : plan,
        shipsite_project_id: String(env.SHIPSITE_PROJECT_ID || "").trim(),
        period,
      },
      orderMerchantExternalId: session.id.slice(0, 128),
    });
    if (!checkout?.checkoutUrl) throw new Error("no checkout URL returned");
    if (wantsHtml(request)) return Response.redirect(checkout.checkoutUrl, 302);
    return json({ url: checkout.checkoutUrl, session_id: checkout.sessionId || null });
  } catch (err) {
    console.error("checkout create failed:", err && err.message ? err.message : err);
    if (wantsHtml(request)) {
      return Response.redirect(new URL("/pricing/?checkout=payment_error", url.origin), 302);
    }
    return json({ error: "payment_error", detail: "Checkout could not be started." }, 502);
  }
}

function waffoClient(env) {
  const test = env.SHIPSITE_ENVIRONMENT !== "production";
  const merchantId = String((test ? env.PAYMENT_TEST_MERCHANT_ID : env.PAYMENT_MERCHANT_ID) || "").trim();
  const privateKey = String((test ? env.PAYMENT_TEST_PRIVATE_KEY : env.PAYMENT_PRIVATE_KEY) || "").trim().replace(/\\n/g, "\n");
  const storeId = String(env.WAFFO_STORE_ID || "").trim();
  if (!merchantId || !privateKey || !storeId) return null;
  return new WaffoPancake({
    merchantId,
    privateKey,
    environment: test ? "test" : "production",
  });
}

export async function handlePortal(request, env) {
  const session = await readSession(request, env);
  if (!session) {
    if (wantsHtml(request)) {
      const next = safePath(new URL(request.url).searchParams.get("next") || "/pricing/");
      return Response.redirect(new URL(`/api/auth/google/start?next=${encodeURIComponent(next)}`, request.url), 302);
    }
    return json({ error: "sign_in_required", detail: "Sign in to manage your plan." }, 401);
  }
  const client = waffoClient(env);
  if (client) {
    try {
      const link = await client.auth.createCustomerPortalLink({
        storeId: String(env.WAFFO_STORE_ID).trim(),
        buyerIdentity: session.id,
      });
      if (link?.portalUrl) return Response.redirect(link.portalUrl, 302);
    } catch (err) {
      console.error("billing portal link failed:", err && err.message ? err.message : err);
    }
  }
  if (wantsHtml(request)) {
    return Response.redirect(new URL("/account/?portal=payment_not_connected", request.url), 302);
  }
  return json({ error: "payment_not_connected", detail: "Billing portal is not connected yet." }, 503);
}

export async function handleWebhook(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  // The event is only acted on after its signature verifies against Waffo's own
  // webhook public key for this environment (Test on the preview, Production in
  // production). PAYMENT_WEBHOOK_PUBLIC_KEY, when the owner saved one, overrides
  // the key for both. A bad or missing signature answers 400 and grants nothing.
  const raw = await request.text();
  const signature = request.headers.get("x-waffo-signature");
  const options = String(env.PAYMENT_WEBHOOK_PUBLIC_KEY || "").trim()
    ? { publicKey: env.PAYMENT_WEBHOOK_PUBLIC_KEY.trim() }
    : { environment: env.SHIPSITE_ENVIRONMENT === "production" ? "prod" : "test" };
  let event;
  try {
    event = verifyWebhook(raw, signature, options);
  } catch {
    return json({ error: "invalid_signature", detail: "Webhook signature did not verify." }, 400);
  }
  const eventType = String(event?.eventType || "");
  const data = event?.data ?? {};
  const metadata = data.orderMetadata ?? data.metadata ?? data.subscription?.metadata ?? {};
  const eventId = typeof event?.eventId === "string" ? event.eventId : typeof event?.id === "string" ? event.id : "";
  const tier = normalizeTier(metadata.shipsite_tier_id || metadata.tier || "");
  const userId =
    (typeof metadata.user_id === "string" && metadata.user_id) ||
    (typeof data.orderMerchantExternalId === "string" && data.orderMerchantExternalId) ||
    "";
  const refund = eventType === "refund.succeeded";
  const purchase = [
    "order.completed",
    "subscription.activated",
    "subscription.payment_succeeded",
    "subscription.renewed",
    "subscription.recovered",
    "subscription.uncanceled",
  ].includes(eventType);
  const canceled = eventType === "subscription.canceled";
  if ((!purchase && !refund && !canceled) || !eventId || !tier || !userId || !env.DB) {
    return json({ ok: true, ignored: true });
  }
  const seen = await env.DB.prepare("SELECT id FROM shipsite_events WHERE name = ? AND props = ?")
    .bind("webhook", eventId)
    .first();
  if (seen) return json({ ok: true, duplicate: true });
  const now = new Date();
  const periodDays = (metadata.period === "year" || tier.endsWith("-annual") ? 365 : 30);
  const periodEnd = new Date(now.getTime() + periodDays * 86400000);
  await upsertSession(env, {
    id: userId,
    email: typeof data.buyerEmail === "string" ? data.buyerEmail : "",
    plan: tier,
    status: refund ? "refunded" : canceled ? "canceled" : "active",
    period_start: now.toISOString(),
    period_end: periodEnd.toISOString(),
    provider_customer: typeof data.customerId === "string" ? data.customerId : "",
  });
  await env.DB
    .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, NULL, ?, ?, NULL)")
    .bind(`evs_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`, "webhook", eventId, new Date().toISOString())
    .run();
  return json({ ok: true });
}
