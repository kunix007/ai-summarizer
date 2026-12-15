import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

// Same family as TextSummarizerPage: the site's header and footer, one
// reading column (.page.how-page), the page's own sections and FAQ — the
// working tool itself lives on /text-summarizer/ (#summarizer), so this
// page teaches the task and hands the reader there.
export function ArticleSummarizerPage({ route, content, config }: NativeRouteProps) {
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
          <section className="how-block">
            {cta ? (
              <p className="how-return">
                <a className="btn btn-primary" href={cta.href}>
                  {cta.label}
                </a>
              </p>
            ) : null}
            <p>The tool itself lives one click away, open to any article you paste.</p>
            <p className="how-return">
              <Link className="btn btn-primary" href="/text-summarizer/">
                Summarize your article
              </Link>
            </p>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
