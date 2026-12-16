import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

// Same family as TextSummarizerPage: the site's header and footer, one
// reading column (.page.how-page), and the same working extractive tool
// embedded in the first screen, so this page both teaches the task and
// runs it. Sections can carry a real before/after example (the engine's
// own output from a genuine source paragraph).
export function ArticleSummarizerPage({ route, content, config }: NativeRouteProps) {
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
      <SiteHeader config={config} currentPath="/article-summarizer/" />
      <main id="content">
        <div className="page how-page">
          <h1>{content.h1}</h1>
          {updated ? (
            <p className="page-updated">
              Last updated{" "}
              <time dateTime={route.lastModified}>{updated}</time>.
            </p>
          ) : null}
          <SummarizerTool
            ui={ui}
            footNote={content.heroText ? <p className="lead how-lead">{renderCopy(content.heroText)}</p> : null}
          />
          {(content.sections ?? []).map((section) => (
            <section key={section.id} id={section.id} className="how-block">
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.example ? (
                <figure className="ba-example">
                  <div className="ba-label">{section.example.sourceLabel}</div>
                  <blockquote className="ba-source">{section.example.source}</blockquote>
                  <div className="ba-label">{section.example.summaryLabel}</div>
                  <blockquote className="ba-summary">{section.example.summary}</blockquote>
                  {section.example.note ? (
                    <figcaption>{renderCopy(section.example.note)}</figcaption>
                  ) : null}
                </figure>
              ) : null}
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
              {section.items?.map((item) => (
                <p key={item.title}>
                  <strong>{item.title}.</strong> {item.body ? renderCopy(item.body) : null}
                </p>
              ))}
            </section>
          ))}
          {(content.faq ?? []).length ? (
            <section className="faq" aria-labelledby="article-summarizer-faq">
              <h2 id="article-summarizer-faq">Questions</h2>
              {content.faq?.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
          <section className="how-block">
            <p className="how-return">
              <a className="btn btn-primary" href="#summarizer">
                Summarize pasted text
              </a>
            </p>
            <p className="page-close">
              The same engine runs on the <Link href="/text-summarizer/">text summarizer</Link>{" "}
              page for any paste, and <Link href="/how-to-summarize-an-article/">how to
              summarize an article</Link> covers the method step by step.
              {cta ? (
                <>
                  {" "}
                  <Link href={cta.href}>{cta.label}</Link> when you outgrow the free caps.
                </>
              ) : null}
            </p>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
