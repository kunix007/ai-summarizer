/** Extractive summary: sentence scoring that runs in the visitor's browser. */

export const FREE_WORD_LIMIT = 1200;

export const STOPWORDS = new Set([
  "a", "an", "the", "of", "and", "or", "to", "in", "on", "for", "with", "at", "by",
  "from", "is", "are", "was", "were", "be", "it", "its", "this", "that", "as",
  "if", "so", "not", "no", "but", "into", "over", "about", "than", "then", "also",
  "which", "who", "what", "when", "where", "how", "can", "will", "would", "could",
  "should", "may", "might", "has", "have", "had", "do", "does", "did", "been",
  "being", "their", "there", "them", "they", "his", "her", "she", "he", "we",
  "you", "your", "our", "i",
]);

export type LengthId = "short" | "medium" | "long";

/** Share of sentences kept. Short/medium/long match the acceptance samples:
 *  three sentences keep 1, 2, and 2. */
export const LENGTHS: { id: LengthId; keep: number }[] = [
  { id: "short", keep: 1 / 3 },
  { id: "medium", keep: 2 / 3 },
  { id: "long", keep: 0.8 },
];

export type Sentence = { index: number; text: string; words: string[]; score: number };

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function splitSentences(text: string): string[] {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (!trimmed) return [];
  const parts = trimmed
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length ? parts : [trimmed];
}

function contentWords(sentence: string): string[] {
  return sentence
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/\s+/)
    .map((word) => word.replace(/^'+|'+$/g, ""))
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

export function scoreSentences(text: string): Sentence[] {
  const raw = splitSentences(text);
  const sentences = raw.map((sentence, index) => ({
    index,
    text: sentence,
    words: contentWords(sentence),
    score: 0,
  }));
  const frequency = new Map<string, number>();
  for (const sentence of sentences) {
    for (const word of sentence.words) {
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
    }
  }
  for (const sentence of sentences) {
    if (!sentence.words.length) {
      sentence.score = 0;
      continue;
    }
    const unique = new Set(sentence.words);
    let sum = 0;
    for (const word of unique) sum += frequency.get(word) ?? 0;
    // A small lead bonus keeps the opening claim when scores are close.
    // A later sentence still wins when its content words are clearly stronger.
    const lead = sentence.index === 0 ? 0.55 : 0;
    sentence.score = sum / Math.sqrt(sentence.words.length) + lead;
  }
  return sentences;
}

export function keepCount(sentenceCount: number, length: LengthId): number {
  if (sentenceCount <= 1) return sentenceCount;
  const ratio = LENGTHS.find((item) => item.id === length)?.keep ?? 2 / 3;
  const raw = Math.round(sentenceCount * ratio);
  return Math.max(1, Math.min(sentenceCount - 1, raw));
}

export type ShapeId = "paragraph" | "points";

export const MIN_WORDS = 10;
export const WORD_LIMIT = FREE_WORD_LIMIT;

/** Copyable text: paragraph is the kept sentences in order; key points prefix each with "- ". */
export function formatSummary(sentences: string[], shape: ShapeId): string {
  if (shape === "points") return sentences.map((sentence) => `- ${sentence}`).join("\n");
  return sentences.join(" ");
}

export type ExtractiveOk = {
  ok: true;
  summary: string;
  kept: Sentence[];
  sentences: string[];
  sourceWords: number;
  summaryWords: number;
  sentenceCount: number;
};

export type ExtractiveFail = { ok: false; reason: "too_short" | "over_limit" | "empty" };

export type ExtractiveResult = ExtractiveOk | ExtractiveFail;

/** First 1,200 words, so a longer paste still shortens on the device. */
export function textWithinFreeLimit(text: string, limit = FREE_WORD_LIMIT): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= limit) return text.trim();
  return words.slice(0, limit).join(" ");
}

export function extractiveSummary(text: string, length: LengthId): ExtractiveResult {
  const sourceWords = countWords(text);
  if (sourceWords < MIN_WORDS) return { ok: false, reason: "too_short" };
  const scored = scoreSentences(textWithinFreeLimit(text));
  if (!scored.length) return { ok: false, reason: "empty" };
  const keep = keepCount(scored.length, length);
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index);
  const kept = ranked.slice(0, keep).sort((a, b) => a.index - b.index);
  const sentences = kept.map((sentence) => sentence.text);
  const summary = sentences.join(" ");
  return {
    ok: true,
    summary,
    kept,
    sentences,
    sourceWords,
    summaryWords: countWords(summary),
    sentenceCount: scored.length,
  };
}

export function markedPassage(text: string, length: LengthId): { index: number; text: string; kept: boolean }[] {
  const scored = scoreSentences(text);
  const keep = keepCount(scored.length, length);
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index);
  const kept = new Set(ranked.slice(0, keep).map((sentence) => sentence.index));
  return scored.map((sentence) => ({ index: sentence.index, text: sentence.text, kept: kept.has(sentence.index) }));
}

export function sentencesForHighlight(text: string, length: LengthId): Set<number> {
  const scored = scoreSentences(text);
  const keep = keepCount(scored.length, length);
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index);
  return new Set(ranked.slice(0, keep).map((sentence) => sentence.index));
}
