import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

export function RefundsPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/refunds/" />
      <main id="content">
        <div className="page refunds-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          <p className="refund-ask">
            <Link className="btn btn-primary" href="/contact/">Ask about a charge</Link>
          </p>
          {(content.sections ?? []).map((section) => (
            <section key={section.id} id={section.id}>
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.steps?.length ? (
                <ol className="how-steps">
                  {section.steps.map((step) => (
                    <li key={step.title}>
                      <strong>{step.title}</strong>
                      {step.body ? <span>{renderCopy(step.body)}</span> : null}
                    </li>
                  ))}
                </ol>
              ) : null}
            </section>
          ))}
          {(content.faq ?? []).length ? (
            <section className="faq" aria-labelledby="refund-faq">
              <h2 id="refund-faq">Questions</h2>
              {content.faq?.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
