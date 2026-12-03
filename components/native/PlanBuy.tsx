"use client";

/**
 * Paid plans stay labeled Coming soon while the owner has not connected
 * Google sign-in and the payment platform. No buy link is rendered
 * while the site launches free first. publicSalesAllowed in site-config
 * is false until then.
 */
export function PlanBuy({
  label,
}: {
  tier: string;
  period: "monthly" | "yearly";
  label: string;
}) {
  return (
    <p className="plan-soon" data-shipsite-plan-status="coming-soon">
      {label}
    </p>
  );
}
