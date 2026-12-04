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

export function reportToolJob(props: EventProps) {
  reportEvent("tool_job", props);
}
