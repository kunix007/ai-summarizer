import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

export function TextSummarizerPage({ route, content, config }: NativeRouteProps) {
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
      <SiteHeader config={config} currentPath="/text-summarizer/" />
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
            <section className="faq" aria-labelledby="text-summarizer-faq">
              <h2 id="text-summarizer-faq">Questions</h2>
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
              <a className="btn btn-primary" href="#summarizer">
                {cta.label}
              </a>
            </p>
          ) : null}
          <p className="how-return">
            Related: <a href="/article-summarizer/">Article summarizer</a> — the same engine, preset for long articles, essays and papers;{" "}
            <a href="/how-to-summarize-an-article/">how to summarize an article</a> — the steps, in your own words.
          </p>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
