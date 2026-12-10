"use client";

import { useEffect, useState } from "react";

/**
 * Trust beside the offer: the last 7 days of real completed summaries, counted
 * from the site's own event record. Zero is an honest number. Reviews are not
 * shown, because none have been consented.
 */
export function OfferProof() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/proof", { signal: controller.signal, headers: { accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { results7d?: unknown } | null) => {
        if (body && typeof body.results7d === "number" && Number.isFinite(body.results7d) && body.results7d >= 0) {
          setCount(Math.floor(body.results7d));
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const shown = count === null ? "0" : String(count);
  const noun = count === 1 ? "summary" : "summaries";

  return (
    <p className="offer-proof" data-offer-proof="results-7d">
      <strong>{shown}</strong> real {noun} completed in the last 7 days. No reviews are shown, because none have been consented.
    </p>
  );
}
