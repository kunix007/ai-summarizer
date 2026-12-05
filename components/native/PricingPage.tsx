import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import type { NativeRouteProps } from "./registry";
import { renderCopy } from "./render-copy";
import { EventReporter } from "../site/EventReporter";

type Plan = {
  id: string;
  name: string;
  benefit: string;
  facts: string[];
  popular?: boolean;
};

// Free-first launch (owner-accounts.md): sign-in is not connected, so paid plans
// render as honest "coming soon" cards — no price, no billing copy, no buy control.
// The contract's prices return on this page when the owner connects sign-in and payments.
const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    benefit: "A short version from your own sentences, on this device.",
    facts: ["Up to 1,200 words", "No sign-in and no count", "The extract is not saved"],
  },
  {
    id: "plus",
    name: "Plus",
    benefit: "Plus returns a checked cloud summary of the same paste.",
    facts: ["A paste of up to 8,000 words", "40 cloud generations a month", "Kept on your account for 30 days"],
    popular: true,
  },
  {
    id: "studio",
    name: "Studio",
    benefit: "Studio is the heavier month of that same checked summary.",
    facts: ["A paste of up to 15,000 words", "80 cloud generations a month", "Kept on your account for 90 days"],
  },
];

function PlanCards() {
  return (
    <>
      {plans.map((plan) => (
        <article key={plan.id} className={plan.popular ? "plan-card is-popular" : "plan-card"} data-plan={plan.id}>
          {plan.popular ? <p className="plan-mark">Most popular</p> : null}
          <h3>{plan.name}</h3>
          <p className="plan-benefit">{plan.benefit}</p>
          {plan.id === "free" ? (
            <>
              <p className="plan-figure">
                Free
                <span>today</span>
              </p>
              <p className="plan-note">No card.</p>
            </>
          ) : (
            <p className="plan-figure" data-shipsite-plan-status="coming-soon">
              Coming soon
            </p>
          )}
          <ul className="plan-facts">
            {plan.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
          {plan.id === "free" ? (
            <Link className="btn" href="/#summarizer">
              Summarize free
            </Link>
          ) : null}
        </article>
      ))}
    </>
  );
}

export function PricingPage({ content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const intro = sections.find((section) => section.id === "plans");
  const comparison = sections.find((section) => section.table);
  const table = comparison?.table;
  const questions = content.faq ?? [];

  return (
    <>
      <EventReporter />
      <SiteHeader config={config} currentPath="/pricing/" />
      <main id="content" className="page price-page">
        <h1>{content.h1}</h1>
        {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}

        <section id="plans" className="price-plans" aria-labelledby="plans-heading">
          <h2 id="plans-heading">{intro?.title ?? "What each plan does"}</h2>
          {intro?.body ? <p>{renderCopy(intro.body)}</p> : null}
          {intro?.items?.length ? (
            <ul className="plan-copy">
              {intro.items.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}.</strong> {renderCopy(item.body)}
                </li>
              ))}
            </ul>
          ) : null}
          <PlanCards />
        </section>

        {table ? (
          <section id="comparison" className="price-compare" aria-labelledby="compare-heading">
            <h2 id="compare-heading">{comparison?.title}</h2>
            {comparison?.body ? <p>{renderCopy(comparison.body)}</p> : null}
            <div className="compare-wrap">
              <table className="compare">
                <caption className="visually-hidden">Plan differences</caption>
                <thead>
                  <tr>
                    {table.columns.map((column) => (
                      <th key={column || "feature"} scope="col">
                        {column || "Feature"}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.cells[0]}>
                      {row.cells.map((cell, index) =>
                        index === 0 ? (
                          <th key={cell} scope="row">
                            {cell}
                          </th>
                        ) : (
                          <td key={`${row.cells[0]}-${index}`} data-plan={table.columns[index]}>
                            {cell}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {questions.length ? (
          <section className="price-faq" aria-labelledby="faq-heading">
            <h2 id="faq-heading">Common questions</h2>
            <dl className="faq-list">
              {questions.map((item) => (
                <div key={item.question}>
                  <dt>{item.question}</dt>
                  <dd>{renderCopy(item.answer)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        <p className="price-return">
          <Link href="/#summarizer">Summarize pasted text</Link>
          {" · "}
          <Link href="/refunds/">Refunds and cancellation</Link>
        </p>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
