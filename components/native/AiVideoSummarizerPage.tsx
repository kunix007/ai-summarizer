import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

/**
 * Original sample transcript written for this site — a realistic stand-in for
 * a recorded team meeting, free to reuse. Whole sentences with periods, so the
 * extractive scoring has something to rank.
 */
const SAMPLE_TRANSCRIPT =
  "Okay, thanks everyone for joining. I recorded this so we can skip the notes. " +
  "First item: onboarding is taking new users too long, and Maya found that most of them stop at the second screen of the setup. " +
  "We agreed to move the workspace tour until after the first project is created, so nobody sees it before they have something of their own. " +
  "Second item is billing. We cannot announce the new plan prices until finance signs off, so the pricing page stays as it is this sprint. " +
  "Support raised the ticket backlog. Tom will prototype a faster way to search past tickets and bring it to Friday's review. " +
  "Last thing: please read the churn report before our next meeting, because the roadmap call depends on it. " +
  "That is everything. Thanks, and I will post the recording in the team channel.";

function TranscriptFlowFigure() {
  return (
    <figure className="summary-flow" aria-label="From a pasted transcript to an extractive summary">
      <ol className="summary-flow-steps">
        <li>
          <span className="summary-flow-name">Your transcript</span>
          <span className="summary-flow-lines" aria-hidden="true">
            <span /><span /><span /><span /><span /><span />
          </span>
        </li>
        <li>
          <span className="summary-flow-name">Score whole sentences</span>
          <span className="summary-flow-lines summary-flow-scored" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </span>
        </li>
        <li>
          <span className="summary-flow-name">Your summary</span>
          <span className="summary-flow-lines summary-flow-result" aria-hidden="true">
            <span /><span /><span />
          </span>
        </li>
      </ol>
    </figure>
  );
}

export function AiVideoSummarizerPage({ route, content, config }: NativeRouteProps) {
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
      <SiteHeader config={config} currentPath="/ai-video-summarizer/" />
      <main id="content">
        <div className="page how-page">
          <h1>{content.h1}</h1>
          {updated ? (
            <p className="page-updated">
              Last updated{" "}
              <time dateTime={route.lastModified}>{updated}</time>.
            </p>
          ) : null}
          <p className="hero-lede">{renderCopy(content.heroText)}</p>
          <SummarizerTool
            ui={ui}
            copy={{
              toolLabel: "Video transcript summarizer",
              pasteLabel: "Paste the transcript",
              pastePlaceholder: "Paste the words spoken in the video — a transcript or copied captions.",
              pasteFirst: "Paste the transcript first.",
              example: SAMPLE_TRANSCRIPT,
              exampleCredit: "Sample transcript: original text written for this site — free to reuse.",
            }}
            footNote={
              <p className="quiet">
                Runs the same on-device scoring as the site&apos;s text summarizer, on the
                transcript you paste — not on the video file itself.
              </p>
            }
          />
          {(content.sections ?? []).map((section) => (
            <section key={section.id} id={section.id} className="how-block">
              {(section.anchors ?? []).map((anchor) => (
                <span key={anchor} id={anchor} aria-hidden="true" />
              ))}
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.id === "how-it-scores" ? <TranscriptFlowFigure /> : null}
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
            <section className="faq" aria-labelledby="video-summarizer-faq">
              <h2 id="video-summarizer-faq">Questions</h2>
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
              <p>One pasted transcript, one click, and the summary is yours to copy.</p>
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
