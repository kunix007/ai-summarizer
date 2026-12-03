import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { renderCopy } from "./render-copy";
import { PricingToggle } from "./PricingToggle";
import type { NativeRouteProps } from "./registry";

const monthly = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "/mo",
    note: "On your device. No sign-in.",
    benefit: "A short version of your paste, before you finish reading.",
    specs: ["Up to 1,200 English words", "Original sentences you can copy", "No count"],
    cta: "Summarize free",
    href: "/#summarizer",
    checkout: false,
    popular: false,
  },
  {
    id: "plus",
    name: "Plus",
    price: "$7",
    period: "/mo",
    note: "40 cloud generations a month.",
    benefit: "One cleaner cloud summary of the same paste.",
    specs: ["Checked before it is returned", "Cancel anytime"],
    cta: "Start Plus",
    href: "/api/pay/checkout?plan=plus",
    checkout: true,
    popular: true,
  },
  {
    id: "studio",
    name: "Studio",
    price: "$12",
    period: "/mo",
    note: "80 cloud generations a month.",
    benefit: "The same cloud summary, for a heavier month.",
    specs: ["Checked before it is returned", "Cancel anytime"],
    cta: "Start Studio",
    href: "/api/pay/checkout?plan=studio",
    checkout: true,
    popular: false,
  },
];

const yearly = [
  {
    id: "plus-yearly",
    name: "Plus",
    price: "$5.83",
    period: "/mo",
    note: "billed $70 yearly",
    save: "save 17%",
    benefit: "One cleaner cloud summary of the same paste.",
    specs: ["40 cloud generations a month", "Cancel anytime"],
    cta: "Start Plus",
    href: "/api/pay/checkout?plan=plus-yearly",
    checkout: true,
    popular: true,
  },
  {
    id: "studio-yearly",
    name: "Studio",
    price: "$10",
    period: "/mo",
    note: "billed $120 yearly",
    save: "save 17%",
    benefit: "The same cloud summary, for a heavier month.",
    specs: ["80 cloud generations a month", "Cancel anytime"],
    cta: "Start Studio",
    href: "/api/pay/checkout?plan=studio-yearly",
    checkout: true,
    popular: false,
  },
];

function PlanCard(plan: (typeof monthly)[number] | (typeof yearly)[number]) {
  const save = "save" in plan ? plan.save : "";
  return (
    <article className={plan.popular ? "plan-card is-popular" : "plan-card"}>
      <h3>{plan.name}</h3>
      {plan.popular ? <p className="plan-mark">Most popular</p> : null}
      <p className="plan-price">
        <span className="plan-figure">{plan.price}</span>
        <span className="plan-period">{plan.period}</span>
      </p>
      <p className="plan-note">
        {save ? <span>{save} · </span> : null}
        {plan.note}
      </p>
      <p className="plan-benefit">{plan.benefit}</p>
      <ul>
        {plan.specs.map((spec) => (
          <li key={spec}>{spec}</li>
        ))}
      </ul>
      {plan.checkout ? (
        <a className="btn btn-primary" href={plan.href} data-shipsite-checkout data-product={plan.id}>
          {plan.cta}
        </a>
      ) : (
        <Link className="btn" href={plan.href}>
          {plan.cta}
        </Link>
      )}
    </article>
  );
}

export function PricingPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const comparison = sections.find((section) => section.table);
  const table = comparison?.table;
  const checked = table?.lastCheckedAt;

  return (
    <>
      <SiteHeader config={config} currentPath="/pricing/" />
      <main id="content">
        <div className="page price-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          <PricingToggle
            monthlyLabel={ui.billingMonthly}
            yearlyLabel={ui.billingYearly}
            monthly={monthly.map((plan) => (
              <PlanCard key={plan.id} {...plan} />
            ))}
            yearly={yearly.map((plan) => (
              <PlanCard key={plan.id} {...plan} />
            ))}
            free={<PlanCard key="free-yearly" {...monthly[0]} />}
          />
          {sections.map((section) =>
            section.table ? null : (
              <section key={section.id} id={section.id} className="price-copy">
                {section.title ? <h2>{section.title}</h2> : null}
                {section.body ? <p>{renderCopy(section.body)}</p> : null}
                {section.items ? (
                  <ul>
                    {section.items.map((item) => (
                      <li key={item.title}>
                        {item.title ? <strong>{item.title}. </strong> : null}
                        {item.body ? renderCopy(item.body) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ),
          )}
          {comparison && table ? (
            <section id={comparison.id} className="compare" aria-labelledby="compare-heading">
              <h2 id="compare-heading">{comparison.title}</h2>
              {comparison.body ? <p>{renderCopy(comparison.body)}</p> : null}
              {checked ? (
                <p className="checked">
                  Checked <time dateTime={checked}>{checked}</time>
                </p>
              ) : null}
              <table>
                {table.caption ? <caption>{table.caption}</caption> : null}
                <thead>
                  <tr>
                    {table.columns.map((column) => (
                      <th key={column} scope="col">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.recordKey ?? row.cells[0]}>
                      {row.cells.map((cell, index) =>
                        index === 0 ? (
                          <th key={cell} scope="row">
                            {cell}
                          </th>
                        ) : (
                          <td key={`${row.cells[0]}-${index}`} data-label={table.columns[index]}>
                            {cell}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}
          {content.faq?.length ? (
            <section id="faq" className="price-faq">
              <h2>Questions</h2>
              {content.faq.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
          <p className="trust-line">
            <Link href="/refunds/">Refunds and cancellation</Link>
          </p>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
