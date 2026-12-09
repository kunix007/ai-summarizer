"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

/* The owner's measurement tags, read from lib/site-config.json (analyticsTags):
 * Shipsite keeps that key current from the owner's settings, so a later id
 * change needs no code. Loaded by ordinary DOM code in one effect on the
 * production build only — never on a preview. There is no inline script text:
 * every vendor bootstrap is written with ordinary code below, and every address
 * this file names comes from the config or the vendor's documented host. */

type TagFn = ((...args: unknown[]) => void) & { q?: unknown[] };

type RuntimeAnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

const analyticsTags =
  (siteConfig as unknown as { analyticsTags?: RuntimeAnalyticsTags }).analyticsTags ?? {};

const GA4_SRC = "https://www.googletagmanager.com/gtag/js?id=";
const GTM_SRC = "https://www.googletagmanager.com/gtm.js?id=";
const CLARITY_SRC = "https://www.clarity.ms/tag/";
const CLOUDFLARE_SRC = "https://static.cloudflareinsights.com/beacon.min.js";

function appendScript(src: string, async: boolean, extra?: Record<string, string>): void {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.async = async;
  if (!async) script.defer = true;
  script.setAttribute("src", src);
  for (const [name, value] of Object.entries(extra ?? {})) script.setAttribute(name, value);
  document.head.appendChild(script);
}

export function AnalyticsTags(): null {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const win = window as unknown as { dataLayer?: unknown[]; gtag?: TagFn; clarity?: TagFn };

    const ga4 = analyticsTags.ga4;
    if (ga4) {
      win.dataLayer = win.dataLayer || [];
      const gtag: TagFn = function (...args: unknown[]) {
        (win.dataLayer as unknown[]).push(args);
      };
      win.gtag = gtag;
      gtag("js", new Date());
      gtag("config", ga4);
      appendScript(`${GA4_SRC}${encodeURIComponent(ga4)}`, true);
    }

    const clarity = analyticsTags.clarity;
    if (clarity) {
      const clarityFn: TagFn = function (...args: unknown[]) {
        clarityFn.q = clarityFn.q || [];
        clarityFn.q.push(args);
      };
      clarityFn.q = [];
      win.clarity = clarityFn;
      appendScript(`${CLARITY_SRC}${encodeURIComponent(clarity)}`, true);
    }

    const gtm = analyticsTags.gtm;
    if (gtm) {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`${GTM_SRC}${encodeURIComponent(gtm)}`, true);
    }

    const cloudflare = analyticsTags.cloudflare;
    if (cloudflare) {
      appendScript(CLOUDFLARE_SRC, false, {
        "data-cf-beacon": JSON.stringify({ token: cloudflare }),
      });
    }

    // The vendor's snippet carries defer; appendScript keeps a script that is
    // not async defer, so the effect never blocks on a third party.
    const plausible = analyticsTags.plausible;
    if (plausible?.src && plausible.domain) {
      appendScript(plausible.src, false, { "data-domain": plausible.domain });
    }
  }, []);

  return null;
}
