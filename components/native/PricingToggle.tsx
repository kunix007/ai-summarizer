"use client";

import { useState, type ReactNode } from "react";

type Props = {
  monthlyLabel: string;
  yearlyLabel: string;
  monthly: ReactNode;
  yearly: ReactNode;
  free: ReactNode;
};

export function PricingToggle({ monthlyLabel, yearlyLabel, monthly, yearly, free }: Props) {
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
      <div className={yearlyOn ? "plan-row is-off" : "plan-row"} data-billing="monthly">
        {monthly}
      </div>
      <div className={yearlyOn ? "plan-row" : "plan-row is-off"} data-billing="yearly">
        {free}
        {yearly}
      </div>
    </div>
  );
}
