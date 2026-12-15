import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import type { NativeRouteProps } from "./registry";
import { renderCopy } from "./render-copy";
import { PricingToggle } from "./PricingToggle";
import { OfferProof } from "./OfferProof";
import { MediaFigure, pageMedia } from "./PageMedia";
type Plan = {
  id: string;
  /** The tier id checkout charges with (contract pricing.md). */
  tier?: string;
  name: string;
  price: string;
  period: string;
  note: string;
  benefit: string;
  facts: string[];
  cta: string;
  popular?: boolean;
};

const monthly: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "/mo",
    note: "No card.",
    benefit: "A short version from your own sentences, on this device.",
    facts: ["Runs on this device", "No sign-in and no count", "The extract is not saved"],
    cta: "",
  },
  {
    id: "plus",
    tier: "plus",
    name: "Plus",
    price: "$7",
    period: "/mo",
    note: "Charged each month.",
    benefit: "Plus returns a checked cloud summary of the same paste.",
    facts: ["A cleaner summary you can read straight through", "Ready in seconds, not after a wait on your device", "Come back to summaries you already made"],
    cta: "$7/month",
    popular: true,
  },
  {
    id: "studio",
    tier: "studio",
    name: "Studio",
    price: "$12",
    period: "/mo",
    note: "Renews every month.",
    benefit: "Studio is the heavier month of that same checked summary.",
    facts: ["The same cleaner summary, for the long ones too", "Ready in seconds", "A bigger stack you can reopen for three months"],
    cta: "$12/month",
  },
];

const yearly: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "/mo",
    note: "Still free.",
    benefit: "The same on-device extract, with nothing billed for the year.",
    facts: ["The free extract, all year", "No account and no monthly count", "Nothing from the free extract is stored"],
    cta: "",
  },
  {
    id: "plus",
    tier: "plus-annual",
    name: "Plus",
    price: "$5.83",
    period: "/mo",
    note: "Billed $70 a year. Save $14.",
    benefit: "The same checked cloud summary, prepaid for twelve months.",
    facts: ["A cleaner summary you can read straight through", "Ready in seconds, not after a wait on your device", "Come back to summaries you already made"],
    cta: "$5.83/mo, billed $70 a year",
    popular: true,
  },
  {
    id: "studio",
    tier: "studio-annual",
    name: "Studio",
    price: "$10",
    period: "/mo",
    note: "Billed $120 a year. Save $24.",
    benefit: "A heavier yearly allowance of the same checked summary.",
    facts: ["The same cleaner summary, for the long ones too", "Ready in seconds", "A bigger stack you can reopen for three months"],
    cta: "$10/mo, billed $120 a year",
  },
];

function PlanCards({
  plans,
  period,
}: {
  plans: Plan[];
  period: "monthly" | "yearly";
}) {
  return (
    <>
      {plans.map((plan) => (
        <article key={plan.id} className={plan.popular ? "plan-card is-popular" : "plan-card"} data-plan={plan.id}>
          {plan.popular ? <p className="plan-mark">Most popular</p> : null}
          <h3>{plan.name}</h3>
          <p className="plan-benefit">{plan.benefit}</p>
          <p className="plan-figure">
            {plan.price}
            <span>{plan.period}</span>
          </p>
          <p className="plan-note">{plan.note}</p>
          <p className="plan-refund">
            <Link href="/refunds/">Cancel anytime — refunds and cancellation</Link>
          </p>
          <ul className="plan-facts">
            {plan.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
          {plan.id === "free" ? (
            <Link className="btn" href="/#summarizer">
              Summarize free
            </Link>
          ) : (
            <a
              className="btn"
              href={`/api/pay/checkout?plan=${plan.tier}`}
              data-shipsite-checkout
              data-product={plan.tier}
            >
              {plan.cta}
            </a>
          )}
        </article>
      ))}
    </>
  );
}

export function PricingPage({ content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const intro = sections.find((section) => section.id === "plans");
  const plansMedia = pageMedia(config, "/pricing/", "plans");
  const comparison = sections.find((section) => section.table);
  const table = comparison?.table;
  const questions = content.faq ?? [];

  return (
    <>
      <SiteHeader config={config} currentPath="/pricing/" />
      <main id="content" className="page price-page">
        <h1>{content.h1}</h1>
        {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}

        <section
          id="plans"
          className="price-plans"
          aria-labelledby="plans-heading"
          data-shipsite-paywall
          data-shipsite-moment="page"
        >
          <h2 id="plans-heading">{intro?.title ?? "What each plan does"}</h2>
          {intro?.body ? <p>{renderCopy(intro.body)}</p> : null}
          <MediaFigure media={plansMedia} variant="side" />
          {intro?.items?.length ? (
            <ul className="plan-copy">
              {intro.items.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}.</strong> {renderCopy(item.body)}
                </li>
              ))}
            </ul>
          ) : null}
          <OfferProof />
          <PricingToggle
            monthlyLabel="Monthly"
            yearlyLabel="Yearly, save 17%"
            monthly={<PlanCards plans={monthly} period="monthly" />}
            yearly={<PlanCards plans={yearly} period="yearly" />}
          />
          <div className="compare-wrap">
            <table className="compare">
              <caption>Refunds and cancelling, plan by plan</caption>
              <thead>
                <tr>
                  <th scope="col">Plan</th>
                  <th scope="col">Cancelling</th>
                  <th scope="col">Money back</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Free</th>
                  <td>Nothing is charged, so there is nothing to cancel or refund.</td>
                  <td>—</td>
                </tr>
                <tr>
                  <th scope="row">Plus</th>
                  <td>Cancel anytime; the period already paid runs to its end, and that period is not refunded.</td>
                  <td>Not automatic: the owner reviews each request. <Link href="/refunds/">Refunds</Link>.</td>
                </tr>
                <tr>
                  <th scope="row">Studio</th>
                  <td>Cancel anytime.</td>
                  <td>The <Link href="/refunds/">refunds page</Link> explains when money already taken comes back.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="plan-manage">
            <a href="/api/pay/portal" data-shipsite-billing-portal>
              Manage your plan
            </a>
            <span className="quiet"> — cancel your subscription or update your payment method.</span>
          </p>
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
          <Link href="/article-summarizer/">Article summarizer</Link>
          {" · "}
          <Link href="/refunds/">Refunds and cancellation</Link>
        </p>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
