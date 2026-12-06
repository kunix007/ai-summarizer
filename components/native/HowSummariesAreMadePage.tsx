import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";
import { MediaFigure, pageMedia } from "./PageMedia";

export function HowSummariesAreMadePage({ content, config }: NativeRouteProps) {
  const extractMedia = pageMedia(config, "/how-summaries-are-made/", "extractive");
  return (
    <>
      <SiteHeader config={config} currentPath="/how-summaries-are-made/" />
      <main id="content">
        <div className="page how-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead how-lead">{renderCopy(content.heroText)}</p> : null}
          {(content.sections ?? []).map((section) => (
            <section
              key={section.id}
              id={section.id}
              className={section.id === "extractive" && extractMedia ? "how-block has-media" : "how-block"}
            >
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.id === "extractive" ? <MediaFigure media={extractMedia} variant="side" /> : null}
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
            <section className="faq" aria-labelledby="how-faq">
              <h2 id="how-faq">Questions</h2>
              {content.faq?.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
          <p className="how-return">
            <Link href="/#summarizer">Summarize pasted text</Link>
          </p>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
