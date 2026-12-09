import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { CloudSummary } from "./CloudSummary";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import { MediaFigure, pageMedia } from "./PageMedia";
import type { NativeRouteProps } from "./registry";

export function HomePage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const band = pageMedia(config, "/", null, "hero-subject");
  const exampleMedia = pageMedia(config, "/", "example");
  const whatMedia = pageMedia(config, "/", "what-it-does");
  const limitsMedia = pageMedia(config, "/", "limits");
  return (
    <>
      <SiteHeader config={config} currentPath="/" />
      <main id="content">
        <div className="page hero-block">
          <h1>{content.h1}</h1>
          {content.heroText ? (
            <p className="lead">Paste English and copy a shorter version before you finish reading.</p>
          ) : null}
          <SummarizerTool ui={ui} />
          <CloudSummary />
          <MediaFigure media={band} variant="band" />
        </div>
        <div className="page reading">
          {(content.sections ?? []).map((section) => (
            <section key={section.id} id={section.id}>
              {section.title ? <h2>{section.title}</h2> : null}
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.id === "example" ? <MediaFigure media={exampleMedia} variant="full" /> : null}
              {section.id === "what-it-does" ? <MediaFigure media={whatMedia} variant="side" /> : null}
              {section.id === "limits" ? <MediaFigure media={limitsMedia} variant="small" /> : null}
              {section.steps ? (
                <ol>
                  {section.steps.map((step, index) => (
                    <li key={index}>
                      {step.title ? <strong>{renderCopy(step.title)}. </strong> : null}
                      {renderCopy(step.body)}
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.items ? (
                <ul>
                  {section.items.map((item, index) => (
                    <li key={index}>
                      {item.title ? <strong>{renderCopy(item.title)}. </strong> : null}
                      {renderCopy(item.body)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          {content.faq && content.faq.length ? (
            <section id="faq">
              <h2>Questions</h2>
              {content.faq.map((item) => (
                <details key={item.question}>
                  <summary>{renderCopy(item.question)}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
          <p>
            <a href="#summarizer">{ui.backToTool}</a>
          </p>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
