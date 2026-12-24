import Link from "next/link";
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
  const sections = content.sections ?? [];
  const close = sections.find((section) => section.id === "close");
  const rest = sections.filter((section) => section.id !== "close");
  const closingCta = (close?.ctas ?? content.ctas)?.find((cta) => cta.primary);
  return (
    <>
      <SiteHeader config={config} currentPath="/" />
      <main id="content">
        <div className="page hero-block">
          <h1>{content.h1}</h1>
          {content.heroText ? (
            <p className="lead">{renderCopy(content.heroText)}</p>
          ) : null}
          <SummarizerTool ui={ui} />
          <CloudSummary />
          <MediaFigure media={band} variant="band" />
        </div>
        <div className="page home-copy">
          {rest.map((section) => {
            const media =
              section.id === "example"
                ? exampleMedia
                : section.id === "what-it-does"
                  ? whatMedia
                  : section.id === "limits"
                    ? limitsMedia
                    : null;
            // An item that carries its own points is a question with a short
            // answer plus detail: render it as the faq-list definition list
            // (bold question, answer line, bulleted detail) instead of one long
            // bold-lead list item, so each entry can be scanned.
            const listNode = !section.items?.length
              ? null
              : section.items.some((item) => item.points?.length)
                ? (
                  <dl className="faq-list">
                    {section.items.map((item) => (
                      <div key={item.title || item.body}>
                        {item.title ? <dt>{renderCopy(item.title)}</dt> : null}
                        <dd>
                          {item.body ? renderCopy(item.body) : null}
                          {item.points?.length ? (
                            <ul>
                              {item.points.map((point) => (
                                <li key={point}>{renderCopy(point)}</li>
                              ))}
                            </ul>
                          ) : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )
                : (
                  <ul>
                    {section.items.map((item) => (
                      <li key={item.title || item.body}>
                        {item.title ? <strong>{renderCopy(item.title)}. </strong> : null}
                        {item.body ? renderCopy(item.body) : null}
                      </li>
                    ))}
                  </ul>
                );
            const tableNode = section.table ? (
              <div className="compare-wrap">
                <table className="compare">
                  {section.table.caption ? <caption>{section.table.caption}</caption> : null}
                  <thead>
                    <tr>
                      {section.table.columns.map((column) => (
                        <th key={column} scope="col">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row) => (
                      <tr key={row.recordKey ?? row.cells[0]}>
                        {row.cells.map((cell, index) =>
                          index === 0 ? (
                            <th key={cell} scope="row">
                              {cell}
                            </th>
                          ) : (
                            <td key={`${row.cells[0]}-${index}`} data-label={section.table?.columns[index]}>
                              {cell}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null;
            return (
              <section
                key={section.id}
                id={section.id}
                className={media ? "how-block has-media" : "how-block"}
              >
                {section.title ? <h2>{section.title}</h2> : null}
                {section.body ? <p>{renderCopy(section.body)}</p> : null}
                {section.paragraphs?.length
                  ? section.paragraphs.map((paragraph) => (
                      <p key={paragraph.slice(0, 40)}>{renderCopy(paragraph)}</p>
                    ))
                  : null}
                {media ? <MediaFigure media={media} variant="side" /> : null}
                {listNode && tableNode && section.id === "tool" ? (
                  <div className="tool-split">
                    {listNode}
                    {tableNode}
                  </div>
                ) : (
                  <>
                    {listNode}
                    {tableNode}
                  </>
                )}
                {section.steps?.length ? (
                  <ol
                    className={
                      section.id === "verify-the-example"
                        ? "how-steps steps-check"
                        : section.id === "example"
                          ? "how-steps steps-flow"
                          : section.id === "prepare"
                            ? "how-steps steps-sheet"
                            : "how-steps"
                    }
                  >
                    {section.steps.map((step) => (
                      <li key={step.title || step.body}>
                        {step.title ? <strong>{renderCopy(step.title)}. </strong> : null}
                        {step.body ? renderCopy(step.body) : null}
                      </li>
                    ))}
                  </ol>
                ) : null}
              </section>
            );
          })}
          {content.faq?.length ? (
            <section className="faq" id="faq" aria-labelledby="home-faq">
              <h2 id="home-faq">Questions</h2>
              {content.faq.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
          {close ? (
            <section className="home-close" id={close.id} aria-labelledby={`${close.id}-title`} data-email-close="true">
              {close.title ? <h2 id={`${close.id}-title`}>{renderCopy(close.title)}</h2> : null}
              {close.body ? <p>{renderCopy(close.body)}</p> : null}
              {closingCta ? (
                closingCta.href.startsWith("#") ? (
                  <a href={closingCta.href} className="btn btn-primary">
                    {closingCta.label}
                  </a>
                ) : (
                  <Link href={closingCta.href} className="btn btn-primary">
                    {closingCta.label}
                  </Link>
                )
              ) : null}
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
