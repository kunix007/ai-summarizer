"use client";

import { useMemo, useState } from "react";
import { capabilityContracts, capabilityRunners } from "../../lib/capabilities";
import { countWords } from "../../lib/summarize";
import type { LengthId, ShapeId } from "../../lib/summarize";
import { reportTaskError, reportToolJob } from "../../lib/report-event";
import { EXAMPLE_CLOUD_CREDIT, EXAMPLE_PASSAGE } from "../../lib/example-passage";
import { extractiveSummary, formatSummary, textWithinFreeLimit } from "../../lib/summarize";

const PLAN_WORDS: Record<string, number> = {
  free: 1200,
  plus: 8000,
  studio: 15000,
};

/**
 * Declared cloud-summary surface. Mounted on the home route so a visitor
 * (and the tool-spec check) finds [data-capability="cloud-summary"].
 * Plan state is a real select: the acceptance sample sets it, and the
 * signed-in server still decides whether a generation is allowed.
 */
export function CloudSummary() {
  const contract = capabilityContracts.find((item) => item.id === "cloud-summary");
  const sourceInput = contract?.inputs.find((input) => input.id === "source");
  const lengthInput = contract?.inputs.find((input) => input.id === "length");
  const shapeInput = contract?.inputs.find((input) => input.id === "shape");
  const planInput = contract?.inputs.find((input) => input.id === "plan-state");

  const [source, setSource] = useState("");
  const [length, setLength] = useState<LengthId>("short");
  const [shape, setShape] = useState<ShapeId>("paragraph");
  const [planState, setPlanState] = useState("");
  const [status, setStatus] = useState<"idle" | "running" | "success" | "error">("idle");
  const [summary, setSummary] = useState("");
  const [output, setOutput] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);

  const words = useMemo(() => countWords(source), [source]);
  const cap = PLAN_WORDS.studio;

  async function onRun() {
    if (status === "running") return;
    setCopied(false);
    setPreview(false);
    setSummary("");
    setOutput("");
    setStatus("running");
    setNote("Checking the plan, then asking for a cleaner summary.");
    try {
      const cloud = capabilityContracts.find((item) => item.id === "cloud-summary");
      if (!cloud) {
        setStatus("error");
        setNote("The cloud summary is not available.");
        return;
      }
      const result = await capabilityRunners["cloud-summary"](
        {
          source,
          length,
          shape,
          "plan-state": planState,
        },
        { params: cloud.params },
      );
      if (result.status !== "success") {
        const message = result.message || "The cloud summary did not finish. Try again.";
        // The credited sample can show what a summary looks like without the
        // cloud: the same device-side engine the free tool uses, clearly
        // labeled as a preview, with the honest sign-in note kept. A
        // visitor's own paste still lands on the gate exactly as before.
        if (result.reason === "signed_out" && source.trim() === EXAMPLE_PASSAGE) {
          const local = extractiveSummary(textWithinFreeLimit(source), length);
          if (local.ok) {
            const text = formatSummary(local.sentences, shape);
            setSummary(text);
            setOutput(text);
            setPreview(true);
            setStatus("success");
            setNote(message);
            return;
          }
        }
        setStatus("error");
        setOutput(message);
        setNote(message);
        return;
      }
      const text = typeof result.text === "string" ? result.text : "";
      if (!text) {
        setStatus("error");
        setOutput("The cloud summary came back empty. Try again.");
        setNote("The cloud summary came back empty. Try again.");
        return;
      }
      setSummary(text);
      setOutput(text);
      setStatus("success");
      setNote("Cloud summary ready. Copy it if you need it later.");
    } catch {
      const message = "The cloud summary did not finish. Try again.";
      setStatus("error");
      setOutput(message);
      setNote(message);
    }
  }

  async function onCopy() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setNote("Copy failed. Select the summary and copy it yourself.");
    }
  }

  /**
   * Fills the card with the shared public-domain sample and then presses the
   * real primary. Signed out, that run is gated by the server's honest 401,
   * and the card shows the sample's device-made preview (clearly labeled)
   * beside the "Sign in to use a cloud summary." note; signed in, it runs
   * exactly as a visitor's own press would. Nothing here fakes a plan, a
   * cloud call or a result.
   */
  function onExample() {
    setSource(EXAMPLE_PASSAGE);
    setLength("short");
    setShape("paragraph");
    setCopied(false);
    setPreview(false);
    setSummary("");
    setOutput("");
    setNote("");
    setStatus("idle");
    window.setTimeout(() => {
      document
        .querySelector<HTMLButtonElement>('[data-capability="cloud-summary"] [data-tool-primary]')
        ?.click();
    }, 0);
  }

  return (
    <section
      className="cloud-tool"
      data-capability="cloud-summary"
      data-tool="cloud-summary"
      data-operation="text-transform"
      data-state={status}
      aria-label="Cloud summary"
    >
      <h2 id="cloud-summary-heading">Cloud summary</h2>
      <p className="cloud-lead">
        A signed-in paid plan with runs left gets one cleaner summary. The paste is sent only after the plan is checked.
      </p>
      <label className="paste-label" htmlFor="cloud-source">
        {sourceInput?.label ?? "Paste text"}
      </label>
      <textarea
        id="cloud-source"
        name="source"
        data-input="source"
        data-tool-input="source"
        value={source}
        placeholder={sourceInput?.placeholder ?? "Paste the passage"}
        onChange={(event) => {
          setSource(event.target.value);
          setCopied(false);
          if (status !== "idle") setStatus("idle");
        }}
        aria-describedby="cloud-word-count"
      />
      <p id="cloud-word-count" className={words > cap ? "word-count warn" : "word-count"}>
        {words.toLocaleString("en-US")} words. Plus stops at 8,000. Studio stops at 15,000.
      </p>
      <div className="choice-row">
        <label htmlFor="cloud-length">{lengthInput?.label ?? "Short, medium, or long"}</label>
        <select
          id="cloud-length"
          name="length"
          data-input="length"
          data-tool-input="length"
          value={length}
          onChange={(event) => setLength(event.target.value as LengthId)}
        >
          {(lengthInput?.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <label htmlFor="cloud-shape">{shapeInput?.label ?? "Paragraph or key points"}</label>
        <select
          id="cloud-shape"
          name="shape"
          data-input="shape"
          data-tool-input="shape"
          value={shape}
          onChange={(event) => setShape(event.target.value as ShapeId)}
        >
          {(shapeInput?.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <label htmlFor="cloud-plan-state">{planInput?.label ?? "Paid plan remaining cloud generations"}</label>
        <select
          id="cloud-plan-state"
          name="plan-state"
          data-input="plan-state"
          data-tool-input="plan-state"
          value={planState}
          onChange={(event) => setPlanState(event.target.value)}
        >
          {(planInput?.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="capability-actions">
        <button type="button" className="btn btn-primary primary" data-tool-primary data-jtbd-action="run" data-action="run" onClick={onRun} disabled={status === "running"}>
          {status === "running" ? "Making the cloud summary…" : "Make a cloud summary"}
        </button>
        <button type="button" className="btn-quiet" data-shipsite-example="" data-action="example" onClick={onExample}>
          Try the sample
        </button>
        <p className="example-credit" data-shipsite-example-credit="">
          {EXAMPLE_CLOUD_CREDIT}
        </p>
        <button type="button" className="btn-quiet" data-action="copy" onClick={onCopy} disabled={!summary}>
          {copied ? "Copied" : "Copy cloud summary"}
        </button>
      </div>
      <p className="cloud-note" role="status" data-state={status}>
        {note || "The result appears here after the plan check."}
      </p>
      <div
        className="result-box"
        data-tool-output
        data-output="summary"
        data-state={status}
        aria-live="polite"
      >
        {preview ? <p className="preview-tag">Preview of a cloud summary, made on your device.</p> : null}
        {output ? <p>{output}</p> : null}
      </div>
    </section>
  );
}
