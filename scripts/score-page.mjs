import { extractiveSummary } from "../lib/summarize.ts";

const sentences = [
  "The library closes at eight.",
  "Students may renew books online before the library closes.",
  "Late fees start the next morning.",
];
for (let i = 0; i < 80; i += 1) {
  sentences.push(
    `Chapter ${i + 1} of the reading list covers a different decade of public libraries, and the exam asks for one date from each chapter.`,
  );
}
const source = sentences.join(" ");
const result = extractiveSummary(source, "short");
console.log(
  JSON.stringify({
    words: source.split(/\s+/).length,
    ok: result.ok,
    kept: result.ok ? result.sentences.length : 0,
    first: result.ok ? result.sentences[0] : result.reason,
    ms: result.ok ? "scored" : "failed",
  }),
);
