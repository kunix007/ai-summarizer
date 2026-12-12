"use client";

/**
 * Paid plans stay labeled Coming soon while the owner has not connected
 * Google sign-in and the payment platform. Nothing is sold from this site
 * today, so this component never renders a buy link or checkout control —
 * only the Coming soon status line. The entry offer is named first, before
 * the Coming soon status, so every paid mention leads with its price.
 */
export function PlanBuy({
  tier,
  price,
  label,
}: {
  tier: string;
  price: string;
  label: string;
}) {
  return (
    <p className="plan-soon" data-shipsite-plan-status="coming-soon">
      Get {tier} — {price} · {label}
    </p>
  );
}
