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

export const LENGTHS: { id: LengthId; keep: number }[] = [
  { id: "short", keep: 0.2 },
  { id: "medium", keep: 0.35 },
  { id: "long", keep: 0.5 },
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
    sentence.score = sum / Math.sqrt(sentence.words.length);
  }
  return sentences;
}

export function keepCount(sentenceCount: number, length: LengthId): number {
  if (sentenceCount <= 1) return sentenceCount;
  const ratio = LENGTHS.find((item) => item.id === length)?.keep ?? 0.35;
  return Math.max(1, Math.min(sentenceCount - 1, Math.round(sentenceCount * ratio)));
}

export type ExtractiveResult = {
  summary: string;
  kept: Sentence[];
  sourceWords: number;
  summaryWords: number;
  sentenceCount: number;
};

export function extractiveSummary(text: string, length: LengthId): ExtractiveResult {
  const sourceWords = countWords(text);
  const scored = scoreSentences(text);
  if (!scored.length) {
    return { summary: "", kept: [], sourceWords, summaryWords: 0, sentenceCount: 0 };
  }
  const keep = keepCount(scored.length, length);
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index);
  const kept = ranked.slice(0, keep).sort((a, b) => a.index - b.index);
  const summary = kept.map((sentence) => sentence.text).join(" ");
  return {
    summary,
    kept,
    sourceWords,
    summaryWords: countWords(summary),
    sentenceCount: scored.length,
  };
}

export function sentencesForHighlight(text: string, length: LengthId): Set<number> {
  const scored = scoreSentences(text);
  const keep = keepCount(scored.length, length);
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index);
  return new Set(ranked.slice(0, keep).map((sentence) => sentence.index));
}
