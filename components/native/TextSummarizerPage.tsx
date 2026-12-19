import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

function SummaryFlowFigure() {
  return (
    <figure className="summary-flow" aria-label="From pasted text to an extractive summary">
      <ol className="summary-flow-steps">
        <li>
          <span className="summary-flow-index" aria-hidden="true">01</span>
          <span className="summary-flow-name">Your text</span>
          <span className="summary-flow-lines" aria-hidden="true">
            <span /><span /><span /><span /><span /><span />
          </span>
        </li>
        <li>
          <span className="summary-flow-index" aria-hidden="true">02</span>
          <span className="summary-flow-name">Score whole sentences</span>
          <span className="summary-flow-lines summary-flow-scored" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </span>
        </li>
        <li>
          <span className="summary-flow-index" aria-hidden="true">03</span>
          <span className="summary-flow-name">Your summary</span>
          <span className="summary-flow-lines summary-flow-result" aria-hidden="true">
            <span /><span /><span />
          </span>
        </li>
      </ol>
    </figure>
  );
}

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
                  <blockquote className="ba-source">{renderCopy(section.example.source)}</blockquote>
                  <div className="ba-label">{section.example.summaryLabel}</div>
                  <blockquote className="ba-summary">{section.example.summary}</blockquote>
                  {section.example.note ? (
                    <figcaption>{renderCopy(section.example.note)}</figcaption>
                  ) : null}
                </figure>
              ) : null}
              {section.id === "summarize-yours" ? <SummaryFlowFigure /> : null}
              {section.items?.map((item) => (
                <p key={item.title}>
                  <strong>{item.title}.</strong> {item.body ? renderCopy(item.body) : null}
                </p>
              ))}
              {section.table ? (
                <div className="compare-wrap">
                  <table className="compare">
                    {section.table.caption ? <caption>{section.table.caption}</caption> : null}
                    <thead>
                      <tr>
                        {section.table.columns.map((column) => (
                          <th key={column || "row"} scope="col">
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
                                {renderCopy(cell)}
                              </th>
                            ) : (
                              <td key={`${row.cells[0]}-${index}`} data-label={section.table?.columns[index]}>
                                {renderCopy(cell)}
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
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
            <section className="how-block">
              <p>One paste, one click, and the summary is yours to copy.</p>
              <p className="how-return">
                <a className="btn btn-primary" href="#summarizer">
                  {cta.label}
                </a>
              </p>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
