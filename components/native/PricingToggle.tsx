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
      {/* Both billing sets stay in the page's HTML; the toggle only shows one. */}
      <div className="plan-row" data-billing="monthly" hidden={yearlyOn}>
        {monthly}
      </div>
      <div className="plan-row" data-billing="yearly" hidden={!yearlyOn}>
        {yearly}
      </div>
    </div>
  );
}
