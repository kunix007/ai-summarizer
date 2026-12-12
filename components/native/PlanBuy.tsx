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
  period,
  price,
  label,
}: {
  tier: string;
  period: "monthly" | "yearly";
  price: string;
  label: string;
}) {
  return (
    <p className="plan-soon" data-shipsite-plan-status="coming-soon">
      Get {tier} — {price} · {label}
    </p>
  );
}
