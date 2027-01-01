"use client";

import { useEffect } from "react";
import { reportEvent, reportPageView } from "../../lib/report-event";

export function EventReporter() {
  useEffect(() => {
    const path = window.location.pathname.endsWith("/")
      ? window.location.pathname
      : `${window.location.pathname}/`;
    reportPageView(path);
    // Funnel step: a visitor clicked a paid-plan checkout control. A delegated
    // capture listener counts the click wherever the CTA is rendered (offer
    // card, pricing table, plans block), even if navigation unmounts the page.
    const onClick = (event: MouseEvent) => {
      const target =
        event.target instanceof Element
          ? event.target.closest("[data-shipsite-cta], [data-shipsite-checkout]")
          : null;
      if (!target) return;
      reportEvent("checkout_click", {
        href: target.getAttribute("href") ?? "",
        offer: target.getAttribute("data-shipsite-offer") ?? "",
        moment: target.getAttribute("data-shipsite-moment") ?? "",
        path: window.location.pathname,
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
