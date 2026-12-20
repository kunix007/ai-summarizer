/**
 * Gemini chat completions, the shape the backend contract names.
 * Host generativelanguage.googleapis.com, default base
 * https://generativelanguage.googleapis.com/v1beta/openai/chat/completions,
 * model gemini-flash-latest, read choices[0].message.content.
 * A missing key is the caller's job (503 api_key_missing) and never reaches here.
 */

const DEFAULT_BASE = "https://generativelanguage.googleapis.com/v1beta/openai";
const DEFAULT_MODEL = "gemini-flash-latest";

const SYSTEM =
  "Write one shorter English reading of the paste. Use only facts from the paste. Do not give medical, legal, or academic advice. Do not claim the reading is complete. If shape is points, each line starts with '- '. If shape is paragraph, return one paragraph. short is briefest, medium is the middle, long keeps more. No title and no preamble.";

export function providerUrl(env) {
  const base = String(env?.LLM_BASE_URL || DEFAULT_BASE).replace(/\/$/, "");
  return `${base}/chat/completions`;
}

export function providerModel(env) {
  return String(env?.LLM_MODEL || DEFAULT_MODEL);
}

export async function generateCloudSummary({ apiKey, text, length, shape, env }) {
  const key = String(apiKey || "").trim();
  if (!key) {
    const error = new Error("api_key_missing");
    error.code = "api_key_missing";
    throw error;
  }
  let response;
  try {
    response = await fetch(providerUrl(env), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      // "Ready in seconds, not after a wait": the same 45-second bound the
      // plan contract reports as generation_timeout_seconds in GET /api/pay/plan.
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model: providerModel(env),
        temperature: 0.2,
        max_tokens: 1024,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: `Length: ${length}\nShape: ${shape}\n\n${text}` },
        ],
      }),
    });
  } catch (cause) {
    const error = new Error("provider_failed");
    error.code = "provider_failed";
    error.status = 502;
    error.cause = cause;
    throw error;
  }
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const error = new Error("provider_failed");
    error.code = "provider_failed";
    error.status = 502;
    error.providerStatus = response.status;
    error.detail = payload?.error?.message || "The summary service did not return a summary.";
    throw error;
  }
  const summary = String(payload?.choices?.[0]?.message?.content || "").trim();
  if (!summary) {
    const error = new Error("provider_failed");
    error.code = "provider_failed";
    error.status = 502;
    throw error;
  }
  return summary;
}
