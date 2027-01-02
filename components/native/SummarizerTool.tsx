"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { capabilityContracts, capabilityRunners } from "../../lib/capabilities";
import {
  countWords,
  extractiveSummary,
  FREE_WORD_LIMIT,
  markedPassage,
  MIN_WORDS,
  textWithinFreeLimit,
  type LengthId,
  type ShapeId,
} from "../../lib/summarize";
import { EXAMPLE_CREDIT, EXAMPLE_PASSAGE } from "../../lib/example-passage";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";
import { reportExport, reportPriceView, reportTaskComplete, reportTaskError, reportTaskStart, reportToolJob, reportToolUsed, type ToolJob } from "../../lib/report-event";

const extractive = capabilityContracts.find((item) => item.id === "extractive-summary");
const LENGTHS: LengthId[] = ["short", "medium", "long"];
const SHAPES: ShapeId[] = ["paragraph", "points"];

type Status = "idle" | "working" | "success" | "error";

/** Page-specific wording for a variant of the same tool (e.g. a pasted transcript). */
type ToolCopy = {
  toolLabel?: string;
  pasteLabel?: string;
  pastePlaceholder?: string;
  pasteFirst?: string;
  example?: string;
  exampleCredit?: string;
};

export function SummarizerTool({ ui, footNote, copy }: { ui: UiStrings; footNote?: import("react").ReactNode; copy?: ToolCopy }) {
  const toolLabel = copy?.toolLabel ?? ui.toolLabel;
  const pasteLabel = copy?.pasteLabel ?? ui.pasteLabel;
  const pastePlaceholder = copy?.pastePlaceholder ?? ui.pastePlaceholder;
  const pasteFirst = copy?.pasteFirst ?? ui.pasteFirst;
  const exampleText = copy?.example ?? EXAMPLE_PASSAGE;
  const exampleCredit = copy?.exampleCredit ?? EXAMPLE_CREDIT;
  const [source, setSource] = useState("");
  const [length, setLength] = useState<LengthId>("short");
  const [shape, setShape] = useState<ShapeId>("paragraph");
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);
  const words = useMemo(() => countWords(source), [source]);
  const over = words > FREE_WORD_LIMIT;
  const upgradeNote = over
    ? formatMessage(ui.overLimit, { count: words, limit: FREE_WORD_LIMIT })
    : "";
  const ready = words >= MIN_WORDS && !over;
  const working = status === "working";
  const marks = useMemo(
    () => (status === "success" && output ? markedPassage(source, length) : []),
    [status, output, source, length],
  );
  const keptCount = marks.filter((line) => line.kept).length;
  const jobRef = useRef<ToolJob | null>(null);
  const flushJob = useCallback((next: "download" | "adjust" | "retry" | "another" | "leave") => {
    const job = jobRef.current;
    if (!job) return;
    jobRef.current = null;
    reportToolJob(next, job);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    const onHide = () => flushJob("leave");
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flushJob]);

  // The paid funnel's first step: a price on the screen. The limit moment is
  // the offer card beside the input; the result moment is the line under a
  // finished summary (never both — see the result offer's render condition).
  useEffect(() => {
    if (upgradeNote) reportPriceView("tool", "limit");
    else if (status === "success" && output) reportPriceView("tool", "result");
  }, [upgradeNote, status, output]);

  function onSourceChange(next: string) {
    if (next.trim().length > 0) reportToolUsed("extractive-summary", { words: countWords(next) });
    setSource(next);
    setOutput("");
    setCopied(false);
    setMessage("");
    setStatus("idle");
    setProgress(0);
  }

  async function onExample() {
    flushJob("another");
    reportToolUsed("extractive-summary", { words: countWords(exampleText), how: "example" });
    setSource(exampleText);
    setStatus("idle");
    setMessage("");
    setOutput("");
    setCopied(false);
    window.setTimeout(() => {
      document.querySelector<HTMLButtonElement>("#summarizer [data-tool-primary]")?.click();
    }, 0);
  }

  async function onPrimary() {
    if (working) return;
    flushJob(jobRef.current?.words === words ? "retry" : "another");
    if (words < MIN_WORDS) {
      document.getElementById("source")?.focus();
      setStatus("error");
      setMessage(words > 0 ? ui.tooShort : pasteFirst);
      return;
    }
    reportTaskStart("extractive-summary", { length, shape, words });
    const startedAt = Date.now();
    setStatus("working");
    setMessage("");
    setOutput("");
    setCopied(false);
    setProgress(18);
    await new Promise((resolve) => window.setTimeout(resolve, 40));
    setProgress(62);
    const ran = await capabilityRunners["extractive-summary"](
      { source: textWithinFreeLimit(source), length, shape },
      { params: {} },
    );
    setProgress(100);
    if (ran.status !== "success" || !ran.text) {
      setStatus("error");
      setMessage(ran.text || ran.message || ui.nothingToKeep);
      reportTaskError("extract_failed");
      jobRef.current = { tool: "extractive-summary", outcome: "error", reason: "extract_failed", ms: Date.now() - startedAt, lane: "device", words };
      return;
    }
    setOutput(ran.text);
    setStatus("success");
    reportTaskComplete("extractive-summary", { length, shape, words });
    const scoredNow = markedPassage(source, length);
    jobRef.current = {
      tool: "extractive-summary",
      outcome: "ok",
      ms: Date.now() - startedAt,
      lane: "device",
      words,
      outWords: countWords(ran.text),
      kept: scoredNow.filter((line) => line.kept).length,
      total: scoredNow.length,
    };
  }

  async function onCopy() {
    if (!output) return;
    flushJob("download");
    reportExport("extractive-summary", "copy");
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
    } catch {
      setMessage(ui.copyFailed);
    }
  }

  const missedLines =
    status === "success" && output
      ? markedPassage(textWithinFreeLimit(source), length).filter((line) => !line.kept)
      : [];
  const lengthLabel = (id: LengthId) => (id === "short" ? ui.short : id === "medium" ? ui.medium : ui.long);
  const primaryLabel = working ? ui.scoring : ui.summarize;

  return (
    <>
    <section
      id="summarizer"
      className="tool-card desk"
      data-tool="extractive-summary"
      data-capability="extractive-summary"
      data-operation="text-transform"
      data-state={status}
      aria-label={toolLabel}
    >
      <div className="work">
        <div className="paste-col">
          <label className="field" htmlFor="source">
            {pasteLabel}
          </label>
          <textarea
            id="source"
            name="source"
            data-tool-input="source"
            data-input="source"
            value={source}
            placeholder={pastePlaceholder}
            onChange={(event) => onSourceChange(event.target.value)}
            aria-describedby={words > 0 ? "word-count" : undefined}
          />
          {words > 0 && (
            <p id="word-count" className={over ? "count warn" : "count"}>
              {formatMessage(ui.wordCount, { count: words, limit: FREE_WORD_LIMIT })}
            </p>
          )}
        </div>
        <div className="choice-col">
          <div className="choices">
            <label className="field" htmlFor="length">
              {ui.length}
            </label>
            <select
              id="length"
              name="length"
              data-tool-input="length"
              data-input="length"
              value={length}
              onChange={(event) => {
                flushJob("adjust");
                setLength(event.target.value as LengthId);
              }}
            >
              {LENGTHS.map((id) => (
                <option key={id} value={id}>
                  {lengthLabel(id)}
                </option>
              ))}
            </select>
            <label className="field" htmlFor="shape">
              {ui.shape}
            </label>
            <select
              id="shape"
              name="shape"
              data-tool-input="shape"
              data-input="shape"
              value={shape}
              onChange={(event) => {
                flushJob("adjust");
                setShape(event.target.value as ShapeId);
              }}
            >
              {SHAPES.map((id) => (
                <option key={id} value={id}>
                  {id === "paragraph" ? ui.paragraph : ui.points}
                </option>
              ))}
            </select>
          </div>
          <div className="capability-actions">
          <button
            type="button"
            className="btn btn-primary"
            data-tool-primary
            data-jtbd-action="run"
            data-task-reason={working ? "scoring" : ready ? "" : words > 0 ? "short" : "empty"}
            disabled={working}
            aria-disabled={working ? true : undefined}
            onClick={() => void onPrimary()}
          >
            {primaryLabel}
          </button>
          <button
              type="button"
              className="btn-quiet"
              data-shipsite-example=""
              onClick={() => void onExample()}
            >
              {ui.example}
            </button>
          </div>
          <p className="hint">{ui.freeHint}</p>
          {upgradeNote ? (
            <div className="offer-card note" role="status" data-shipsite-paywall data-shipsite-moment="limit" data-shipsite-offer="plus">
              <p className="offer-line">
                {ui.overLimitOffer}{" "}
                <a href="/api/pay/checkout?plan=plus" data-shipsite-cta data-shipsite-moment="limit" data-shipsite-offer="plus">Get Plus — $7/month</a>
              </p>
              <p>{upgradeNote}</p>
            </div>
          ) : null}
          {working ? (
            <div className="working-note" role="status">
              <p className="stage-name">{ui.scoringStage}</p>
              <div
                className="bar-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label={ui.scoring}
              >
                <div className="bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}
          <div className="result-cols" data-cols={status === "success" && output ? "two" : "one"}>
            <div className="result-block result-main" data-tool-output>
              {status === "idle" && !output ? (
                <p className="result-placeholder" data-output="placeholder">
                  Your summary appears here once you paste and press Summarize.
                </p>
              ) : null}
              {status === "error" && message ? (
                <p className="note" data-tool-error role="alert">
                  {message}
                </p>
              ) : null}
              {status === "success" && output ? (
                <>
                  <div className="sheet" data-state="success">
                    <h2>{ui.done}</h2>
                    {shape === "points" ? (
                      <ul className="points" data-output="summary">
                        {output
                          .split("\n")
                          .filter((line) => line.trim().length > 0)
                          .map((line) => (
                            <li key={line} className="kept">
                              {line}
                            </li>
                          ))}
                      </ul>
                    ) : (
                      <p data-output="summary">{output}</p>
                    )}
                    <p className="quiet" data-diff="sentences-from-paste">{ui.mayMiss}</p>
                    {status === "success" ? (
                      <p className="confirm" role="status">{ui.done}</p>
                    ) : null}
                    <div className="sheet-foot">
                      <button type="button" className="btn-copy" onClick={() => void onCopy()}>
                        {copied ? ui.copied : ui.copy}
                      </button>
                      <span className="quiet">
                        {formatMessage(ui.keptCount, { kept: keptCount, total: marks.length })}
                      </span>
                    </div>
                  </div>
                  {/* One Plus call to action per view: when the paste is over
                      the free stop, the limit card above already offers Plus. */}
                  {!upgradeNote ? (
                    <p className="cloud" data-shipsite-paywall data-shipsite-moment="result" data-shipsite-offer="plus">
                      {ui.cleaner}{" "}
                      <a href="/api/pay/checkout?plan=plus" data-shipsite-cta data-shipsite-moment="result" data-shipsite-offer="plus">Get Plus — $7/month</a>
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
            {status === "success" && output ? (
              <aside className="missed-points" aria-labelledby="missed-points-heading">
                <h3 id="missed-points-heading">Missed points</h3>
                <p className="quiet">Sentences the scoring left out of this extract.</p>
                {missedLines.length > 0 ? (
                  <>
                    <ul data-output="missed-points">
                      {missedLines.slice(0, 6).map((line) => (
                        <li key={line.index}>{line.text}</li>
                      ))}
                    </ul>
                    {missedLines.length > 6 ? (
                      <p className="quiet">…and {missedLines.length - 6} more were left out.</p>
                    ) : null}
                  </>
                ) : (
                  <p className="quiet">Nothing was left out of this extract.</p>
                )}
              </aside>
            ) : null}
          </div>
        </div>
      </div>
    </section>
      <div className="desk-foot tool-foot">
        {footNote}
        <p className="example-credit" data-shipsite-example-credit="">
          {exampleCredit}
        </p>
      </div>
    </>
  );
}
