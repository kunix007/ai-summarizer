"use client";

import { useEffect, useState } from "react";

type CloudState = "idle" | "working" | "success" | "error";

const CLOUD_ERRORS: Record<string, string> = {
  sign_in_required: "Sign in to use a cloud summary.",
  plan_required: "A paid plan is required for a cloud summary.",
  word_limit_exceeded: "This paste is over your plan's word cap.",
  quota_exceeded: "No cloud generations left this month.",
  allowance_exceeded: "No cloud generations left this month.",
  api_key_missing: "Cloud summary is not connected yet.",
  provider_failed: "The cloud summary could not be made. Try again.",
};

export function CloudSummary({ source, length, shape }: { source: string; length: string; shape: string }) {
  const [signedIn, setSignedIn] = useState(false);
  const [state, setState] = useState<CloudState>("idle");
  const [message, setMessage] = useState("");
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { signed_in?: boolean } | null) => {
        if (!cancelled) setSignedIn(body?.signed_in === true);
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onCloud() {
    setState("working");
    setMessage("");
    setCopied(false);
    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": `cloud-${length}-${shape}-${source.length}-${Date.now()}`,
        },
        body: JSON.stringify({ source, length, shape }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        detail?: string;
        summary?: string;
      };
      if (!response.ok || !body.summary) {
        const text =
          body.error === "api_key_missing"
            ? "Cloud summary is not connected yet."
            : CLOUD_ERRORS[body.error || ""] || body.detail || "The cloud summary could not be made.";
        setState("error");
        setMessage(text);
        return;
      }
      setOutput(body.summary);
      setState("success");
    } catch {
      setState("error");
      setMessage("The cloud summary could not be made. Try again.");
    }
  }

  async function onCopy() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="cloud-tool" data-capability="cloud-summary" data-tool="cloud-summary">
      <p className="quiet">A paid plan sends this paste to Gemini for a cleaner summary.</p>
      <button
        type="button"
        className="btn-quiet"
        data-tool-primary=""
        disabled={state === "working"}
        onClick={() => void onCloud()}
      >
        {state === "working" ? "Writing the cloud summary" : "Make a cloud summary"}
      </button>
      {signedIn ? null : <p className="note">Sign in to use a cloud summary.</p>}
      {state === "error" && message ? (
        <p className="note" data-tool-error role="alert">
          {message}
        </p>
      ) : null}
      {state === "success" && output ? (
        <div className="sheet" data-state="success" data-tool-output>
          <p data-output="summary">{output}</p>
          <button type="button" className="btn-copy" onClick={() => void onCopy()}>
            {copied ? "Copied" : "Copy cloud summary"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
