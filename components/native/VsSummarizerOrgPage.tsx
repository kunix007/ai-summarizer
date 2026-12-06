import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";
import { MediaFigure, pageMedia } from "./PageMedia";

export function VsSummarizerOrgPage({ content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const strongerMedia = pageMedia(config, "/vs-summarizer-org/", "where-they-are-stronger");
  return (
    <>
      <SiteHeader config={config} currentPath="/vs-summarizer-org/" />
      <main id="content">
        <div className="page compare-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          {content.ctas?.length ? (
            <div className="page-actions">
              {content.ctas.map((cta) =>
                cta.primary ? (
                  <Link key={cta.href} href={cta.href} className="btn btn-primary">
                    {cta.label}
                  </Link>
                ) : (
                  <Link key={cta.href} href={cta.href} className="btn btn-quiet">
                    {cta.label}
                  </Link>
                ),
              )}
            </div>
          ) : null}
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className={section.id === "where-they-are-stronger" && strongerMedia ? "has-media" : undefined}
            >
              {section.title ? <h2>{section.title}</h2> : null}
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.id === "where-they-are-stronger" ? <MediaFigure media={strongerMedia} variant="side" /> : null}
              {section.items ? (
                <ul>
                  {section.items.map((item) => (
                    <li key={item.title}>
                      {item.title ? <strong>{item.title}. </strong> : null}
                      {item.body ? renderCopy(item.body) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {section.steps ? (
                <ol>
                  {section.steps.map((step) => (
                    <li key={step.title}>
                      <strong>{step.title}. </strong>
                      {renderCopy(step.body)}
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.table ? (
                <div className="compare-wrap">
                  {section.table.lastCheckedAt &&
                  section.table.rows.every(
                    (row) => row.sourceUrl && !/site\.example/.test(row.sourceUrl),
                  ) ? (
                    <p className="checked">
                      Checked <time dateTime={section.table.lastCheckedAt}>{section.table.lastCheckedAt}</time>
                    </p>
                  ) : null}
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
              ) : null}
            </section>
          ))}
          {content.faq?.length ? (
            <section id="faq">
              <h2>Questions</h2>
              {content.faq.map((item) => (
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
