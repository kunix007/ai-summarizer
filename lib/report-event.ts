"use client";

export type EventProps = Record<string, string | number | boolean>;

const TAB_KEY = "shipsite-tab-seen";

declare global {
  interface Window {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  }
}

// attempt ids live in memory per page load; a tool's second start in the same
// page load is a retry of the task.
const attemptNumbers = new Map<string, number>();
let lastAttemptId = "";

function pagePath(): string {
  const p = window.location.pathname;
  return p.endsWith("/") ? p : `${p}/`;
}

/**
 * One helper, three ways (owner-accounts.md, Analytics): the page's own event
 * record (window.__shipsiteEvents, on preview and production), the owner's
 * analytics platform when the page loaded one, and the site's own Worker
 * (POST /api/_site/events with {name, path, props, sid}). This site measures
 * in the aggregate mode, so sid is not sent.
 */
export function reportEvent(name: string, props: EventProps = {}) {
  if (typeof window === "undefined") return;
  const path = pagePath();
  const at = new Date().toISOString();

  window.__shipsiteEvents = window.__shipsiteEvents ?? [];
  if (window.__shipsiteEvents.length < 200) window.__shipsiteEvents.push({ name, path, at });

  const w = window as typeof window & {
    gtag?: (...args: unknown[]) => void;
    plausible?: (event: string, options?: { props?: Record<string, unknown> }) => void;
  };
  try {
    w.gtag?.("event", name, { ...props });
    w.plausible?.(name, { props: { path, ...props } });
  } catch {
    // Analytics must never break the tool.
  }

  const body = JSON.stringify({ name, path, props });
  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const sent = navigator.sendBeacon(
        "/api/_site/events",
        new Blob([body], { type: "application/json" }),
      );
      if (sent) return;
    }
  } catch {
    // Fall through to fetch.
  }
  if (typeof fetch === "undefined") return;
  void fetch("/api/_site/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

export function reportPageView(path: string) {
  let entrance = false;
  try {
    const referrer = document.referrer;
    const otherHost = referrer.length > 0 && !referrer.startsWith(window.location.origin);
    entrance = otherHost || window.sessionStorage.getItem(TAB_KEY) !== "1";
    window.sessionStorage.setItem(TAB_KEY, "1");
  } catch {
    entrance = true;
  }
  reportEvent("page_view", { path, entrance });
}

export function reportTaskError(reason: string) {
  reportEvent("task_error", { reason, attempt_id: lastAttemptId });
}

/** One tool job as it resolved: result or failure, plus timing and the tool's own numbers. */
export type ToolJob = {
  tool: string;
  outcome: "ok" | "error";
  reason?: string;
  ms: number;
  lane: "device" | "cloud";
  words?: number;
  outWords?: number;
  kept?: number;
  total?: number;
};

/**
 * Fired once per job, at the visitor's first action after the result or the
 * failure (download, adjust, retry, another, or leave on pagehide).
 */
export function reportToolJob(next: string, job: ToolJob) {
  const props: EventProps = {
    tool: job.tool,
    attempt_id: lastAttemptId || `${job.tool}-unknown`,
    next,
    outcome: job.outcome,
    ms: job.ms,
    lane: job.lane,
  };
  if (job.reason) props.reason = job.reason;
  if (typeof job.words === "number") props.words = job.words;
  if (typeof job.outWords === "number") props.out_words = job.outWords;
  if (typeof job.kept === "number") props.kept = job.kept;
  if (typeof job.total === "number") props.total = job.total;
  reportEvent("tool_job", props);
}

/** Fired the moment a visitor starts a tool run (after input validation). */
export function reportTaskStart(tool: string, props: EventProps = {}) {
  const n = (attemptNumbers.get(tool) ?? 0) + 1;
  attemptNumbers.set(tool, n);
  lastAttemptId = `${tool}-${n}-${Date.now().toString(36)}`;
  reportEvent("task_start", { tool, attempt_id: lastAttemptId, retry: n > 1, ...props });
}

/** Fired when the tool run produced its result. */
export function reportTaskComplete(tool: string, props: EventProps = {}) {
  reportEvent("task_complete", { tool, attempt_id: lastAttemptId || `${tool}-unknown`, ...props });
}

// "Used the tool" is a funnel step of its own (conversion check, step 1): the
// visitor went past the page view and actually put text into the tool. Once
// per tool per page load.
const toolsUsed = new Set<string>();

/**
 * Fired the first time a visitor puts their own text into a tool's input on
 * this page load (typed or pasted), or fills it with the offered example.
 */
export function reportToolUsed(tool: string, props: EventProps = {}) {
  if (toolsUsed.has(tool)) return;
  toolsUsed.add(tool);
  reportEvent("tool_used", { tool, ...props });
}

// A price the visitor can see — the pricing page or a tool's offer card — is
// the first step of the paid funnel. Once per `where` per page load.
const priceViews = new Set<string>();

/** Fired when a price becomes visible to the visitor (props {where}). */
export function reportPriceView(where: string, moment?: string) {
  if (priceViews.has(where)) return;
  priceViews.add(where);
  reportEvent("price_view", moment ? { where, moment } : { where });
}

/** Fired when the visitor exports the finished result (copy, download). */
export function reportExport(tool: string, how: string) {
  reportEvent("export", { tool, attempt_id: lastAttemptId || `${tool}-unknown`, how });
}

// "First paid use" is the paid-funnel step after a purchase: the paid lane (a
// Plus or Studio cloud generation) ran for the first time. Once per tier per
// page load; a free or unknown plan never reports it.
const paidPlansUsed = new Set<string>();

/** Fired when the paid lane first runs after a purchase (props {plan}). */
export function reportFirstPaidUse(plan: string | null | undefined) {
  const tier = String(plan || "").toLowerCase();
  if (tier !== "plus" && tier !== "studio") return;
  if (paidPlansUsed.has(tier)) return;
  paidPlansUsed.add(tier);
  reportEvent("first_paid_use", { plan: tier });
}
