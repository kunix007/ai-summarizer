"use client";

import { useState } from "react";
import { countWords, extractiveSummary } from "../../lib/summarize";
import { EXAMPLE_CREDIT } from "../../lib/example-passage";
import { reportExport, reportToolUsed } from "../../lib/report-event";

const EXAMPLE_PARAGRAPH =
  "To Sherlock Holmes she is always THE woman. I have seldom heard him mention her under any other name. In his eyes she eclipses and predominates the whole of her sex. It was not that he felt any emotion akin to love for Irene Adler.";

const EXAMPLE_SUMMARY =
  "To Sherlock Holmes she is always THE woman. It was not that he felt any emotion akin to love for Irene Adler.";

function firstParagraph(text: string): string {
  const blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return blocks[0] ?? "";
}

export function ParagraphSummarizer() {
  const [source, setSource] = useState("");
  const [output, setOutput] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  function onPaste(value: string) {
    const paragraph = firstParagraph(value);
    setSource(paragraph);
    setOutput("");
    setMessage("");
    setCopied(false);
    setStatus("idle");
    if (paragraph.trim()) reportToolUsed("paragraph-summary");
  }

  function onSummarize() {
    const paragraph = firstParagraph(source);
    const result = extractiveSummary(paragraph, "short");
    if (!result.ok) {
      setOutput("");
      setStatus("error");
      setMessage(
        result.reason === "too_short"
          ? "Enter one paragraph of at least 10 words."
          : "Paste one paragraph first.",
      );
      return;
    }
    if (result.summaryWords >= result.sourceWords) {
      setOutput("");
      setStatus("error");
      setMessage("That paragraph is already one sentence. Add a second sentence so it can be shorter.");
      return;
    }
    setOutput(result.summary);
    setStatus("success");
    setMessage("");
    setCopied(false);
  }

  async function onCopy() {
    if (!output) return;
    reportExport("paragraph-summary", "copy");
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
    } catch {
      setMessage("Copy failed. Select the summary and copy it yourself.");
    }
  }

  const words = countWords(source);
  const ready = words >= 10;

  function loadExample() {
    onPaste(EXAMPLE_PARAGRAPH);
    setOutput(EXAMPLE_SUMMARY);
    setStatus("success");
    setMessage("");
  }

  return (
    <section
      id="summarizer"
      className="tool-card desk paragraph-tool"
      data-tool="paragraph-summary"
      data-capability="paragraph-summary"
      data-operation="text-transform"
      data-state={status}
      aria-label="Paragraph summarizer"
    >
      <div className="work">
        <div className="paste-col">
          <label className="field" htmlFor="paragraph-source">
            Paste one paragraph
          </label>
          <textarea
            id="paragraph-source"
            name="paragraph"
            data-tool-input="source"
            data-input="source"
            data-primary-upload=""
            value={source}
            rows={6}
            placeholder="Paste one paragraph of English. A second paragraph is left out."
            onChange={(event) => onPaste(event.target.value)}
            aria-describedby={words > 0 ? "paragraph-count" : undefined}
          />
          {words > 0 ? (
            <p id="paragraph-count" className="count">
              {words} words in this paragraph
            </p>
          ) : null}
        </div>
        <div className="choice-col">
          <div className="capability-actions">
            <button
              type="button"
              className="btn btn-primary"
              data-tool-primary
              data-jtbd-action="run"
              disabled={!ready}
              onClick={onSummarize}
            >
              Summarize paragraph
            </button>
            <button
              type="button"
              className="btn-quiet"
              data-shipsite-example=""
              onClick={loadExample}
            >
              Try a paragraph
            </button>
          </div>
          <p className="hint">One paragraph in. A shorter summary out. Copy it when it appears.</p>
          <div className="result-block result-main" data-tool-output>
            {status === "idle" && !output ? (
              <p className="result-placeholder" data-output="placeholder">
                Your shorter summary appears here.
              </p>
            ) : null}
            {status === "error" && message ? (
              <p className="note" data-tool-error role="alert">
                {message}
              </p>
            ) : null}
            {status === "success" && output ? (
              <div className="sheet" data-state="success">
                <h2>Shorter summary</h2>
                <p data-output="summary">{output}</p>
                <div className="sheet-foot">
                  <button type="button" className="btn-copy" onClick={() => void onCopy()}>
                    {copied ? "Copied" : "Copy summary"}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <p className="example-credit" data-shipsite-example-credit="">
        {EXAMPLE_CREDIT} The sample button uses the opening paragraph only.
      </p>
    </section>
  );
}
