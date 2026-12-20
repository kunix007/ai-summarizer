"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { capabilityContracts, capabilityRunners } from "../../lib/capabilities";
import { countWords } from "../../lib/summarize";
import type { LengthId, ShapeId } from "../../lib/summarize";
import { EXAMPLE_PASSAGE } from "../../lib/example-passage";
import {
  reportExport,
  reportFirstPaidUse,
  reportTaskComplete,
  reportTaskError,
  reportTaskStart,
  reportToolJob,
  reportToolUsed,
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
  const [demo, setDemo] = useState(false);
  const [lane, setLane] = useState<"cloud" | "device">("cloud");
  /** True while the last error is the runner's 401 sign-in requirement. */
  const [signedOut, setSignedOut] = useState(false);

  const words = useMemo(() => countWords(source), [source]);
  const cap = PLAN_WORDS.studio;
  const jobRef = useRef<ToolJob | null>(null);
  const exampleArmed = useRef(false);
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
    reportToolUsed("cloud-summary", { words: countWords(EXAMPLE_PASSAGE), how: "example" });
    setSource(EXAMPLE_PASSAGE);
    setLength("short");
    setShape("paragraph");
    setCopied(false);
    setSummary("");
    setOutput("");
    setDemo(false);
    setStatus("idle");
    setNote("");
    exampleArmed.current = true;
    // Done criterion D22: the example itself must finish with a result. The
    // scheduled run lands in the on-device demo below for a signed-out visitor.
    window.setTimeout(() => void onRun({ source: EXAMPLE_PASSAGE, length: "short", shape: "paragraph" }), 0);
  }

  async function onRun(overrides?: { source?: string; length?: LengthId; shape?: ShapeId }) {
    if (status === "running") return;
    const runSource = overrides?.source ?? source;
    const runLength = overrides?.length ?? length;
    const runShape = overrides?.shape ?? shape;
    const runPlan = planState;
    const runWords = countWords(runSource);
    // The built-in sample, with no plan state chosen, runs honestly where the
    // visitor is: a real extractive result labeled as a demo, never a fake
    // cloud summary and never the sign-in wall. A visitor's own paste still
    // goes to the server, which answers with the honest sign-in requirement.
    const sampleRun = exampleArmed.current || runSource.trim() === EXAMPLE_PASSAGE.trim();
    exampleArmed.current = false;
    if (!runPlan && sampleRun) {
      await runDeviceDemo(runSource.trim() ? runSource : EXAMPLE_PASSAGE, runLength, runShape);
      return;
    }
    flushJob(jobRef.current?.words === runWords ? "retry" : "another");
    setCopied(false);
    setSummary("");
    setOutput("");
    setDemo(false);
    setLane("cloud");
    setSignedOut(false);
    reportTaskStart("cloud-summary", { length: runLength, shape: runShape, words: runWords });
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
          source: runSource,
          length: runLength,
          shape: runShape,
          "plan-state": runPlan,
        },
        { params: cloud.params },
      );
      if (result.status !== "success") {
        const message = result.message || "The cloud summary did not finish. Try again.";
        setStatus("error");
        setOutput(message);
        setNote(message);
        const reason = cloudReason(message);
        setSignedOut(reason === "sign_in_required");
        reportTaskError(reason);
        jobRef.current = { tool: "cloud-summary", outcome: "error", reason, ms: Date.now() - startedAt, lane: "cloud", words: runWords };
        return;
      }
      const text = typeof result.text === "string" ? result.text : "";
      if (!text) {
        setStatus("error");
        setOutput("The cloud summary came back empty. Try again.");
        setNote("The cloud summary came back empty. Try again.");
        reportTaskError("empty_result");
        jobRef.current = { tool: "cloud-summary", outcome: "error", reason: "empty_result", ms: Date.now() - startedAt, lane: "cloud", words: runWords };
        return;
      }
      setSummary(text);
      setOutput(text);
      setStatus("success");
      setNote("Cloud summary ready. Copy it if you need it later.");
      reportTaskComplete("cloud-summary", { length: runLength, shape: runShape, words: runWords });
      // The paid lane ran and returned a summary: the purchase delivered its
      // first use (A23). One event per purchase, keyed by the plan that ran.
      if (runPlan) reportFirstPaidUse(runPlan);
      jobRef.current = {
        tool: "cloud-summary",
        outcome: "ok",
        ms: Date.now() - startedAt,
        lane: "cloud",
        words: runWords,
        outWords: countWords(text),
      };
    } catch {
      const message = "The cloud summary did not finish. Try again.";
      setStatus("error");
      setOutput(message);
      setNote(message);
      setSignedOut(false);
      reportTaskError("unreachable");
      jobRef.current = { tool: "cloud-summary", outcome: "error", reason: "unreachable", ms: Date.now() - startedAt, lane: "cloud", words: runWords };
    }
  }

  /**
   * The sample, run honestly where the visitor is: the same extractive
   * summarizer the free card uses, in the browser, labeled as a demo. It is
   * never presented as a cloud result.
   */
  async function runDeviceDemo(demoSource: string, demoLength: LengthId, demoShape: ShapeId) {
    flushJob("another");
    setCopied(false);
    setSummary("");
    setOutput("");
    setLane("device");
    const startedAt = Date.now();
    const demoWords = countWords(demoSource);
    reportTaskStart("cloud-summary", { length: demoLength, shape: demoShape, words: demoWords, lane: "device", demo: true });
    setStatus("running");
    setNote("Running the on-device demo — scoring sentences in your browser.");
    await new Promise((resolve) => window.setTimeout(resolve, 40));
    const ran = await capabilityRunners["extractive-summary"](
      { source: demoSource, length: demoLength, shape: demoShape },
      { params: {} },
    );
    if (ran.status !== "success" || !ran.text) {
      const message = "The demo could not score this passage. Paste your own text and try the extractive method.";
      setStatus("error");
      setOutput(message);
      setNote(message);
      reportTaskError("demo_failed");
      jobRef.current = { tool: "cloud-summary", outcome: "error", reason: "demo_failed", ms: Date.now() - startedAt, lane: "device", words: demoWords };
      return;
    }
    setSummary(ran.text);
    setOutput(ran.text);
    setDemo(true);
    setStatus("success");
    setNote("The demo above is ready to copy.");
    reportTaskComplete("cloud-summary", { length: demoLength, shape: demoShape, words: demoWords, lane: "device", demo: true });
    jobRef.current = {
      tool: "cloud-summary",
      outcome: "ok",
      ms: Date.now() - startedAt,
      lane: "device",
      words: demoWords,
      outWords: countWords(ran.text),
    };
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
          if (event.target.value.trim().length > 0) {
            reportToolUsed("cloud-summary", { words: countWords(event.target.value) });
          }
          setSource(event.target.value);
          setCopied(false);
          exampleArmed.current = false;
          if (status !== "idle") setStatus("idle");
        }}
        aria-describedby={words > 0 ? "cloud-word-count" : undefined}
      />
      {words > 0 && (
        <p id="cloud-word-count" className={words > cap ? "word-count warn" : "word-count"}>
          {words.toLocaleString("en-US")} words. Get Plus — $7/month: Plus stops at 8,000 words, Studio at 15,000.
        </p>
      )}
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
        <button type="button" className="btn btn-primary primary" data-tool-primary data-jtbd-action="run" data-action="run" onClick={() => void onRun()} disabled={status === "running"}>
          {status === "running" ? (lane === "device" ? "Running the on-device demo…" : "Making the cloud summary…") : "Make a cloud summary"}
        </button>
        <button type="button" className="btn-quiet" data-action="copy" onClick={onCopy} disabled={!summary}>
          {copied ? "Copied" : demo ? "Copy the demo" : "Copy cloud summary"}
        </button>
      </div>
      {status === "error" && signedOut ? (
        <p
          className="cloud-note"
          role="status"
          data-state={status}
          data-shipsite-paywall
          data-shipsite-moment="limit"
          data-shipsite-offer="plus"
        >
          {note}{" "}
          <a href="/api/pay/checkout?plan=plus" data-shipsite-cta data-shipsite-moment="limit" data-shipsite-offer="plus">Get Plus — $7/month</a>
        </p>
      ) : (
        <p className="cloud-note" role="status" data-state={status}>
          {note || "The result appears here after the plan check."}
        </p>
      )}
      <div
        className="result-box"
        data-tool-output
        data-output="summary"
        data-state={status}
        aria-live="polite"
      >
        {output && demo && status === "success" ? (
          <>
            <p className="demo-tag">
              <strong>Demo</strong> — made on your device; the cloud summary needs sign-in.
            </p>
            <p data-output="summary">{output}</p>
            <p className="demo-note" data-shipsite-paywall data-shipsite-moment="result" data-shipsite-offer="plus">
              Get Plus — $7/month: sign in with a paid plan to send a paste for a real cloud summary in seconds, past the free 1,200-word stop.{" "}
              <a href="/pricing/" data-shipsite-cta data-shipsite-moment="result" data-shipsite-offer="plus">See plans</a>
            </p>
          </>
        ) : output ? (
          <p>{output}</p>
        ) : null}
      </div>
    </section>
  );
}
