import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

export function AboutPage({ content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader config={config} currentPath="/about/" />
      <main id="content">
        <div className="page about-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead about-lead">{renderCopy(content.heroText)}</p> : null}
          <div className="about-split">
            <div className="about-copy">
              {sections.map((section) => (
                <section key={section.id} id={section.id}>
                  <h2>{section.title}</h2>
                  {section.body ? <p>{renderCopy(section.body)}</p> : null}
                  {section.items?.map((item) => (
                    <p key={item.title}>
                      <strong>{item.title}</strong> {item.body ? renderCopy(item.body) : null}
                    </p>
                  ))}
                </section>
              ))}
            </div>
            <aside className="about-aside">
              <p className="aside-label">On this site</p>
              <Link href="/">Paste and summarize</Link>
              <Link href="/how-summaries-are-made/">How summaries are made</Link>
              <Link href="/pricing/">Pricing</Link>
              <Link href="/contact/">Contact</Link>
            </aside>
          </div>
          {(content.faq ?? []).length ? (
            <section className="faq" aria-labelledby="about-faq">
              <h2 id="about-faq">Questions</h2>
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
