"use client";

import { useEffect, useMemo, useState } from "react";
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
import { reportTaskError, reportToolJob } from "../../lib/report-event";

const extractive = capabilityContracts.find((item) => item.id === "extractive-summary");
const LENGTHS: LengthId[] = ["short", "medium", "long"];
const SHAPES: ShapeId[] = ["paragraph", "points"];

type Status = "idle" | "working" | "success" | "error";

export function SummarizerTool({ ui }: { ui: UiStrings }) {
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

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function onSourceChange(next: string) {
    setSource(next);
    setOutput("");
    setCopied(false);
    setMessage("");
    setStatus("idle");
    setProgress(0);
  }

  async function onExample() {
    setSource(EXAMPLE_PASSAGE);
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
    if (words < MIN_WORDS) {
      document.getElementById("source")?.focus();
      setStatus("error");
      setMessage(words > 0 ? ui.tooShort : ui.pasteFirst);
      return;
    }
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
      return;
    }
    setOutput(ran.text);
    setStatus("success");
  }

  async function onCopy() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
    } catch {
      setMessage(ui.copyFailed);
    }
  }

  const lengthLabel = (id: LengthId) => (id === "short" ? ui.short : id === "medium" ? ui.medium : ui.long);
  const primaryLabel = working ? ui.scoring : ui.summarize;

  return (
    <section
      id="summarizer"
      className="tool-card desk"
      data-tool="extractive-summary"
      data-capability="extractive-summary"
      data-operation="text-transform"
      data-state={status}
      aria-label={ui.toolLabel}
    >
      <div className="work">
        <div className="paste-col">
          <label className="field" htmlFor="source">
            {ui.pasteLabel}
          </label>
          <textarea
            id="source"
            name="source"
            data-tool-input="source"
            data-input="source"
            value={source}
            placeholder={ui.pastePlaceholder}
            onChange={(event) => onSourceChange(event.target.value)}
            aria-describedby="word-count"
          />
          <p id="word-count" className={over ? "count warn" : "count"}>
            {formatMessage(ui.wordCount, { count: words, limit: FREE_WORD_LIMIT })}
          </p>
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
              onChange={(event) => setLength(event.target.value as LengthId)}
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
              onChange={(event) => setShape(event.target.value as ShapeId)}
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
            <p className="example-credit" data-shipsite-example-credit="">
              {EXAMPLE_CREDIT}
            </p>
          </div>
          <p className="hint">{ui.freeHint}</p>
          {upgradeNote ? (
            <p className="note" role="status">
              {upgradeNote}
            </p>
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
          <div className="result-block" data-tool-output>
            {status !== "error" && !output ? (
              <p className="quiet result-placeholder">{ui.resultPlaceholder}</p>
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
              <p className="cloud">
                <a href="/pricing/">{ui.cleaner}</a>
              </p>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
