/** Paid-plan facts the pricing contract sells. Annual does not multiply the monthly count. */

export const PLAN_LIMITS = {
  plus: { words: 8000, perPeriod: 40, historyHours: 720 },
  studio: { words: 15000, perPeriod: 80, historyHours: 2160 },
};

export const FREE_LIMITS = {
  words: 1200,
  cloudGenerations: 0,
  historyHours: 0,
};

export function normalizeTier(plan) {
  const value = String(plan || "").toLowerCase();
  if (value === "plus" || value.startsWith("plus")) return "plus";
  if (value === "studio" || value.startsWith("studio")) return "studio";
  return null;
}

export function limitsFor(plan) {
  return PLAN_LIMITS[normalizeTier(plan)] || null;
}

export function countWords(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function periodActive(session, now = Date.now()) {
  if (!session?.period_start || !session?.period_end) return false;
  const start = Date.parse(session.period_start);
  const end = Date.parse(session.period_end);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  return now >= start && now < end;
}

export function planLimitsPayload() {
  return {
    free: {
      limits: {
        words: FREE_LIMITS.words,
        cloud_generations: 0,
        per_period: 0,
        history_hours: 0,
      },
    },
    plus: {
      limits: {
        words: PLAN_LIMITS.plus.words,
        max_words: PLAN_LIMITS.plus.words,
        cloud_generations: PLAN_LIMITS.plus.perPeriod,
        per_period: PLAN_LIMITS.plus.perPeriod,
        history_hours: PLAN_LIMITS.plus.historyHours,
        history_days: 30,
        // Named keys so each selling claim is measurable (QA entitlement check):
        // "a cleaner summary" (generations), "ready in seconds" (timeout),
        // "come back to summaries you already made" (days kept).
        summary_history_days: 30,
        cleaner_summary_generations: PLAN_LIMITS.plus.perPeriod,
        generation_timeout_seconds: 45,
      },
    },
    studio: {
      limits: {
        words: PLAN_LIMITS.studio.words,
        max_words: PLAN_LIMITS.studio.words,
        cloud_generations: PLAN_LIMITS.studio.perPeriod,
        per_period: PLAN_LIMITS.studio.perPeriod,
        history_hours: PLAN_LIMITS.studio.historyHours,
        history_days: 90,
        summary_history_days: 90,
        cleaner_summary_generations: PLAN_LIMITS.studio.perPeriod,
        generation_timeout_seconds: 45,
      },
    },
  };
}
