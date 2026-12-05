"use client";

export type EventProps = Record<string, string | number | boolean>;

const TAB_KEY = "shipsite-tab-seen";

export function reportEvent(name: string, props: EventProps = {}) {
  const body = JSON.stringify({ name, props });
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
  reportEvent("task_error", { reason });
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
  const props: EventProps = { tool: job.tool, next, outcome: job.outcome, ms: job.ms, lane: job.lane };
  if (job.reason) props.reason = job.reason;
  if (typeof job.words === "number") props.words = job.words;
  if (typeof job.outWords === "number") props.out_words = job.outWords;
  if (typeof job.kept === "number") props.kept = job.kept;
  if (typeof job.total === "number") props.total = job.total;
  reportEvent("tool_job", props);
}

/** Fired the moment a visitor starts a tool run (after input validation). */
export function reportTaskStart(tool: string, props: EventProps = {}) {
  reportEvent("task_start", { tool, ...props });
}

/** Fired when the tool run produced its result. */
export function reportTaskComplete(tool: string, props: EventProps = {}) {
  reportEvent("task_complete", { tool, ...props });
}

/** Fired when the visitor exports the finished result (copy, download). */
export function reportExport(tool: string, how: string) {
  reportEvent("export", { tool, how });
}
