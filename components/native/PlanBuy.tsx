"use client";

/**
 * Paid plans stay labeled Coming soon while the owner has not connected
 * Google sign-in and the payment platform. No buy link is rendered
 * while the site launches free first. publicSalesAllowed in site-config
 * is false until then. The entry offer is named first, before the
 * Coming soon status, so every paid control leads with its price.
 */
export function PlanBuy({
  tier,
  tierId,
  period,
  price,
  label,
  sales,
}: {
  tier: string;
  /** The plan id the checkout charges ("plus", "studio"). */
  tierId: string;
  period: "monthly" | "yearly";
  price: string;
  label: string;
  /** true when site-config's publicSalesAllowed is on: the buy control is a
   * direct-checkout link carrying the funnel's CTA marks. While sales are
   * paused it stays the Coming soon status line. */
  sales: boolean;
}) {
  if (sales) {
    return (
      <a
        className="btn plan-buy"
        href={`/api/pay/checkout?plan=${tierId}`}
        data-shipsite-cta
        data-shipsite-moment="page"
        data-shipsite-offer={tierId}
      >
        Get {tier} — {price}
      </a>
    );
  }
  return (
    <p className="plan-soon" data-shipsite-plan-status="coming-soon">
      Get {tier} — {price} · {label}
    </p>
  );
}
