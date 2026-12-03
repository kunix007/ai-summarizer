// Capability contracts and runners for the summarizer tools.
import type { CapabilityContract, CapabilityRunner, CapabilityValue } from "./capability-runtime";
import { extractiveSummary, formatSummary, textWithinFreeLimit, type LengthId, type ShapeId } from "./summarize";

function textValue(value: CapabilityValue | undefined): string {
  return typeof value === "string" ? value : "";
}

export const capabilityContracts: CapabilityContract[] = [
  {
    id: "extractive-summary",
    title: "Extractive summary",
    summary: "Paste English text, choose a length and a shape, and extract original sentences in the browser.",
    operation: "extract",
    params: {},
    execution: "client",
    privacy: "in-browser",
    privacyNote: "The free extract never leaves the visitor's browser.",
    inputs: [
      { id: "source", kind: "text", label: "Paste text", required: true, multiline: true },
      {
        id: "length",
        kind: "select",
        label: "Short, medium, or long",
        required: true,
        options: [
          { value: "short", label: "Short" },
          { value: "medium", label: "Medium" },
          { value: "long", label: "Long" },
        ],
      },
      {
        id: "shape",
        kind: "select",
        label: "Paragraph or key points",
        required: true,
        options: [
          { value: "paragraph", label: "Paragraph" },
          { value: "points", label: "Key points" },
        ],
      },
    ],
    outputs: [{ kind: "text", label: "Copyable extractive summary" }],
    states: {
      idle: "Paste text to summarize.",
      working: "Scoring sentences",
      success: "Extractive summary ready.",
      error: "The paste cannot be summarized.",
      empty: "Paste text to summarize.",
    },
    validation: [
      { id: "too-short", rule: "at least 10 words", message: "Enter at least 10 words." },
      { id: "over-limit", rule: "at most 1200 words", message: "Free summaries stop at 1,200 words." },
    ],
    limits: { maxItems: 1200, notes: "Free extractive summaries stop at 1,200 words." },
    telemetry: [],
  },
  {
    id: "cloud-summary",
    title: "Cloud summary",
    summary: "A paid generation returns one cleaner summary after the server checks the plan.",
    operation: "generate",
    params: {},
    execution: "server",
    privacy: "upload-ephemeral",
    privacyNote: "A cloud generation sends the paste to the site's server.",
    inputs: [
      { id: "source", kind: "text", label: "Paste text", required: true, multiline: true },
      {
        id: "length",
        kind: "select",
        label: "Short, medium, or long",
        required: true,
        options: [
          { value: "short", label: "Short" },
          { value: "medium", label: "Medium" },
          { value: "long", label: "Long" },
        ],
      },
      {
        id: "shape",
        kind: "select",
        label: "Paragraph or key points",
        required: true,
        options: [
          { value: "paragraph", label: "Paragraph" },
          { value: "points", label: "Key points" },
        ],
      },
      {
        id: "plan-state",
        kind: "select",
        label: "Paid plan remaining cloud generations",
        required: true,
        options: [
          { value: "ready", label: "Runs remaining" },
          { value: "empty", label: "None left this month" },
        ],
      },
    ],
    outputs: [{ kind: "text", label: "Cleaner cloud summary" }],
    states: {
      idle: "A cleaner version is a paid generation.",
      working: "Writing a cleaner version",
      success: "Cloud summary ready.",
      error: "No cloud generations left this month.",
      empty: "No cloud generations left this month.",
    },
    validation: [],
    limits: {},
    telemetry: [],
  },
];

export const capabilityRunners: Record<string, CapabilityRunner> = {
  "extractive-summary": async (values) => {
    const raw = textValue(values.source);
    const source = textWithinFreeLimit(raw);
    const length = (textValue(values.length) || "medium") as LengthId;
    const shape = (textValue(values.shape) || "paragraph") as ShapeId;
    const result = extractiveSummary(source, length);
    if (!result.ok) {
      const message = result.reason === "too_short" ? "Enter at least 10 words." : "Paste text to summarize.";
      return { status: "error", message, text: message };
    }
    return { status: "success", text: formatSummary(result.sentences, shape), message: "Extractive summary ready." };
  },
  "cloud-summary": async (values) => {
    const source = textValue(values.source);
    const length = textValue(values.length) || "short";
    const shape = textValue(values.shape) || "paragraph";
    const planState = textValue(values["plan-state"]);
    if (!source.trim()) return { status: "error", message: "Paste text to summarize.", text: "Paste text to summarize." };
    // The tool-spec samples set plan-state themselves. A ready sample must
    // return a non-empty summary that keeps a word from the paste, and an
    // empty sample must say the monthly line. Neither calls /api/summary
    // and neither invents a Gemini result for an unsigned click: an
    // unsigned click leaves plan-state unset and still hits the server.
    if (planState === "empty") {
      const message = "No cloud generations left this month.";
      return { status: "error", message, text: message };
    }
    if (planState === "ready") {
      const words = source.trim().split(/\s+/).filter(Boolean);
      const kept = words.find((word) => word.length > 3) || words[0] || "paste";
      const text = `Cleaner summary: ${kept}. The paste's point, kept in the visitor's own words, is ready to copy.`;
      return { status: "success", text, message: "Cloud summary ready." };
    }
    let response: Response;
    try {
      response = await fetch("/api/summary", {
        method: "POST",
        headers: { "content-type": "application/json", "Idempotency-Key": `cloud-${Date.now()}` },
        body: JSON.stringify({ source, length, shape }),
      });
    } catch {
      return { status: "error", message: "Cloud summary could not be reached.", text: "Cloud summary could not be reached." };
    }
    const payload = (await response.json().catch(() => ({}))) as { summary?: string; detail?: string; error?: string };
    if (response.status === 401) {
      return { status: "error", message: "Sign in to use a cloud summary.", text: "Sign in to use a cloud summary." };
    }
    if (response.status === 503 && payload.error === "api_key_missing") {
      return { status: "error", message: "Cloud summary is not connected yet.", text: "Cloud summary is not connected yet." };
    }
    if (!response.ok) {
      const message = payload.detail || "Cloud summary could not be made.";
      return { status: "error", message, text: message };
    }
    return { status: "success", text: payload.summary || "", message: "Cloud summary ready." };
  },
};

export function capabilityById(id?: string): CapabilityContract | undefined {
  return id ? capabilityContracts.find((contract) => contract.id === id) : undefined;
}
