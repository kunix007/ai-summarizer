"use client";

import { useState, type ReactNode } from "react";

type Props = {
  monthlyLabel: string;
  yearlyLabel: string;
  monthly: ReactNode;
  yearly: ReactNode;
};

export function PricingToggle({ monthlyLabel, yearlyLabel, monthly, yearly }: Props) {
  const [yearlyOn, setYearly] = useState(false);
  return (
    <div className="price-switch">
      <div className="billing-toggle" role="group" aria-label="Billing period">
        <button
          type="button"
          className={yearlyOn ? "chip" : "chip is-on"}
          aria-pressed={!yearlyOn}
          onClick={() => setYearly(false)}
        >
          {monthlyLabel}
        </button>
        <button
          type="button"
          className={yearlyOn ? "chip is-on" : "chip"}
          aria-pressed={yearlyOn}
          onClick={() => setYearly(true)}
        >
          {yearlyLabel}
        </button>
      </div>
      <div className="plan-row" data-billing={yearlyOn ? "yearly" : "monthly"}>
        {yearlyOn ? yearly : monthly}
      </div>
    </div>
  );
}
