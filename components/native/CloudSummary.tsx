"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { capabilityContracts, capabilityRunners } from "../../lib/capabilities";
import { countWords } from "../../lib/summarize";
import type { LengthId, ShapeId } from "../../lib/summarize";
import { EXAMPLE_PASSAGE } from "../../lib/example-passage";
import {
  reportExport,
  reportTaskComplete,
  reportTaskError,
  reportTaskStart,
  reportToolJob,
  type ToolJob,
} from "../../lib/report-event";

const PLAN_WORDS: Record<string, number> = {
  free: 1200,
  plus: 8000,
  studio: 15000,
};

/** Short code for the runner's failure message, shared by task_error and tool_job. */
function cloudReason(message: string): string {
  if (message.startsWith("Sign in")) return "sign_in_required";
  if (message.startsWith("Cloud summary is not connected")) return "api_key_missing";
  if (message.startsWith("Cloud summary could not be reached")) return "unreachable";
  if (message.startsWith("Paste text")) return "empty_input";
  return "cloud_failed";
}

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

  const words = useMemo(() => countWords(source), [source]);
  const cap = PLAN_WORDS.studio;
  const jobRef = useRef<ToolJob | null>(null);
  const flushJob = useCallback((next: "download" | "adjust" | "retry" | "another" | "leave") => {
    const job = jobRef.current;
    if (!job) return;
    jobRef.current = null;
    reportToolJob(next, job);
  }, []);

  useEffect(() => {
    const onHide = () => flushJob("leave");
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flushJob]);

  function onExample() {
    flushJob("another");
    setSource(EXAMPLE_PASSAGE);
    setLength("short");
    setShape("paragraph");
    setCopied(false);
    setSummary("");
    setOutput("");
    setStatus("idle");
    setNote("");
  }

  async function onRun() {
    if (status === "running") return;
    flushJob(jobRef.current?.words === words ? "retry" : "another");
    setCopied(false);
    setSummary("");
    setOutput("");
    reportTaskStart("cloud-summary", { length, shape, words });
    const startedAt = Date.now();
    setStatus("running");
    setNote("Checking the plan, then asking for a cleaner summary.");
    try {
      const cloud = capabilityContracts.find((item) => item.id === "cloud-summary");
      if (!cloud) {
        setStatus("error");
        setNote("The cloud summary is not available.");
        reportTaskError("no_capability");
        jobRef.current = { tool: "cloud-summary", outcome: "error", reason: "no_capability", ms: Date.now() - startedAt, lane: "cloud" };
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
        setStatus("error");
        setOutput(message);
        setNote(message);
        const reason = cloudReason(message);
        reportTaskError(reason);
        jobRef.current = { tool: "cloud-summary", outcome: "error", reason, ms: Date.now() - startedAt, lane: "cloud", words };
        return;
      }
      const text = typeof result.text === "string" ? result.text : "";
      if (!text) {
        setStatus("error");
        setOutput("The cloud summary came back empty. Try again.");
        setNote("The cloud summary came back empty. Try again.");
        reportTaskError("empty_result");
        jobRef.current = { tool: "cloud-summary", outcome: "error", reason: "empty_result", ms: Date.now() - startedAt, lane: "cloud", words };
        return;
      }
      setSummary(text);
      setOutput(text);
      setStatus("success");
      setNote("Cloud summary ready. Copy it if you need it later.");
      reportTaskComplete("cloud-summary", { length, shape, words });
      jobRef.current = {
        tool: "cloud-summary",
        outcome: "ok",
        ms: Date.now() - startedAt,
        lane: "cloud",
        words,
        outWords: countWords(text),
      };
    } catch {
      const message = "The cloud summary did not finish. Try again.";
      setStatus("error");
      setOutput(message);
      setNote(message);
      reportTaskError("unreachable");
      jobRef.current = { tool: "cloud-summary", outcome: "error", reason: "unreachable", ms: Date.now() - startedAt, lane: "cloud", words };
    }
  }

  async function onCopy() {
    if (!summary) return;
    flushJob("download");
    reportExport("cloud-summary", "copy");
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setNote("Copy failed. Select the summary and copy it yourself.");
    }
  }

  return (
    <section
      className="cloud-tool"
      data-capability="cloud-summary"
      data-tool="cloud-summary"
      data-operation="text-transform"
      data-state={status}
      aria-labelledby="cloud-summary-heading"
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
      <button type="button" className="btn-quiet" data-shipsite-example="" onClick={onExample}>
        Try the sample
      </button>
      <p className="example-credit" data-shipsite-example-credit="">
        Loads the same public-domain opening as the free extract above.
      </p>
      <div className="choice-row">
        <label htmlFor="cloud-length">{lengthInput?.label ?? "Short, medium, or long"}</label>
        <select
          id="cloud-length"
          name="length"
          data-input="length"
          data-tool-input="length"
          value={length}
          onChange={(event) => {
            flushJob("adjust");
            setLength(event.target.value as LengthId);
          }}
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
          onChange={(event) => {
            flushJob("adjust");
            setShape(event.target.value as ShapeId);
          }}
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
          onChange={(event) => {
            flushJob("adjust");
            setPlanState(event.target.value);
          }}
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
        {output ? <p>{output}</p> : null}
      </div>
    </section>
  );
}
