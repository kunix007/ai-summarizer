import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

// Same family as HowSummariesAreMadePage / TextSummarizerPage: the site's
// header and footer, one reading column (.page.how-page), the page's own
// sections and FAQ, then the CTA back to the tool.
export function HowToSummarizeAnArticlePage({ route, content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const cta = content.ctas?.[0];
  const updated = route.lastModified
    ? new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;
  return (
    <>
      <SiteHeader config={config} currentPath="/how-to-summarize-an-article/" />
      <main id="content">
        <div className="page how-page">
          <h1>{content.h1}</h1>
          {updated ? (
            <p className="page-updated">
              Last updated{" "}
              <time dateTime={route.lastModified}>{updated}</time>.
            </p>
          ) : null}
          {content.heroText ? <p className="lead how-lead">{renderCopy(content.heroText)}</p> : null}
          {(content.sections ?? []).length ? (
            <nav className="page-toc" aria-label="On this page">
              {content.sections!.map((section) => (
                <a key={section.id} href={`#${section.id}`}>
                  {section.tocLabel ?? section.title}
                </a>
              ))}
              <a href="#how-to-summarize-an-article-faq">Common questions</a>
            </nav>
          ) : null}
          {(content.sections ?? []).map((section) => (
            <section key={section.id} className="how-block">
              {(section.anchors ?? []).map((anchor) => (
                <span key={anchor} id={anchor} aria-hidden="true" />
              ))}
              <h2 id={section.id}>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {(section.paragraphs ?? []).map((paragraph, i) => (
                <p key={i}>{renderCopy(paragraph)}</p>
              ))}
              {section.embedTool ? <SummarizerTool ui={ui} /> : null}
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
              {section.example ? (
                <figure className="ba-example">
                  <div className="ba-label">{section.example.sourceLabel}</div>
                  <blockquote className="ba-source">{renderCopy(section.example.source)}</blockquote>
                  <div className="ba-label">{section.example.summaryLabel}</div>
                  <blockquote className="ba-summary">{section.example.summary}</blockquote>
                  {section.example.note ? (
                    <figcaption>{renderCopy(section.example.note)}</figcaption>
                  ) : null}
                </figure>
              ) : null}
              {section.items?.map((item) => (
                <p key={item.title}>
                  <strong>{item.title}.</strong> {item.body ? renderCopy(item.body) : null}
                </p>
              ))}
            </section>
          ))}
          {(content.faq ?? []).length ? (
            <section className="faq" aria-labelledby="how-to-summarize-an-article-faq">
              <h2 id="how-to-summarize-an-article-faq">Common questions</h2>
              {content.faq?.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
          {cta ? (
            <p className="how-return">
              {cta.href.startsWith("#") ? (
                <a className="btn btn-primary" href={cta.href}>
                  {cta.label}
                </a>
              ) : (
                <Link className="btn btn-primary" href={cta.href}>
                  {cta.label}
                </Link>
              )}
            </p>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
