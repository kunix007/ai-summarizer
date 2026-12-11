import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

// Same family as TextSummarizerPage / HowSummariesAreMadePage: the site's
// existing SummarizerTool (the browser-side extractive engine) as this
// content page's working tool, then the page's own sections and FAQ.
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
          {content.heroText ? <p className="lead how-lead">{renderCopy(content.heroText)}</p> : null}
          <SummarizerTool ui={ui} />
          {(content.sections ?? []).map((section) => (
            <section key={section.id} id={section.id} className="how-block">
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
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
          {cta ? (
            <p className="how-return">
              <a className="btn btn-primary" href={cta.href}>
                {cta.label}
              </a>
            </p>
          ) : null}
          <p className="how-return">
            Related: <a href="/text-summarizer/">Text summarizer</a> — the same engine, for any paste;{" "}
            <a href="/how-to-summarize-an-article/">how to summarize an article</a> — the reader's steps, one at a time.
          </p>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
