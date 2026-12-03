"use client";

import { useEffect, useState } from "react";

type Row = {
  id: string;
  summary: string;
  length: string;
  shape: string;
  words: number;
  created_at: string;
};

export function AccountHistory() {
  const [rows, setRows] = useState<Row[]>([]);
  const [ready, setReady] = useState(false);
  const [signedOut, setSignedOut] = useState(true);
  const [plan, setPlan] = useState("free");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [note, setNote] = useState("");

  async function load() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch("/api/history", { signal: controller.signal });
      if (response.status === 401 || !response.ok) {
        setSignedOut(true);
        setRows([]);
        return;
      }
      const body = (await response.json()) as { items?: Row[] };
      setSignedOut(false);
      setRows(body.items ?? []);
      const planRes = await fetch("/api/pay/plan", { signal: controller.signal });
      const planBody = (await planRes.json().catch(() => null)) as {
        plan?: string | null;
        limits?: { per_period?: number };
        used?: { cloud_generations?: number };
      } | null;
      const code = planBody?.plan || "free";
      setPlan(code);
      const cap = planBody?.limits?.per_period;
      const used = planBody?.used?.cloud_generations;
      setRemaining(typeof cap === "number" && typeof used === "number" ? Math.max(0, cap - used) : null);
    } catch {
      setSignedOut(true);
      setRows([]);
    } finally {
      clearTimeout(timer);
      setReady(true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function remove(id: string) {
    const response = await fetch(`/api/history/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setNote("That summary could not be deleted.");
      return;
    }
    setRows((current) => current.filter((row) => row.id !== id));
  }

  const planLabel = plan === "studio" ? "Studio" : plan === "plus" ? "Plus" : "Free";

  return (
    <div className="account-board">
      <p className="account-state" data-shipsite-plan={plan === "free" ? "free" : plan}>
        {signedOut
          ? "Signed-out visitors keep the free extractive summary. A paid plan appears here after checkout."
          : `${planLabel}${remaining === null ? "" : ` · ${remaining} cloud summaries left this period`}`}
      </p>
      {!ready ? <p className="hint">Loading saved summaries.</p> : null}
      {ready && signedOut ? (
        <p className="hint">
          Sign-in is not connected yet. Saved cloud summaries appear here after you sign in on a paid plan.
        </p>
      ) : null}
      {ready && !signedOut && rows.length === 0 ? (
        <p className="hint">No saved summaries yet. A cloud summary appears here after a paid generation.</p>
      ) : null}
      {ready && rows.length > 0 ? (
        <ul className="history-list">
          {rows.map((row) => (
            <li key={row.id} className="history-row">
              <p>{row.summary}</p>
              <p className="hint">
                {row.created_at.slice(0, 10)} · {row.words} words · {row.length} · {row.shape}
              </p>
              <button type="button" className="btn" onClick={() => void remove(row.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {ready && rows.length === 0 ? (
        <button type="button" className="btn" disabled>
          Delete
        </button>
      ) : null}
      {note ? <p role="alert">{note}</p> : null}
    </div>
  );
}
