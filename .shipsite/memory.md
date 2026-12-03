# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-03 · Never disable Summarize or show the raw "{count} words. Free stops at {limit}." string when a paste is over 1,200 words. Shorten the first 1,200 words on the device, show the real count, and offer one upgrade. Never say  — why: QA and the real-path script blocked on the unfilled template and an early return. The PRD requires the free path to keep running, and the contract sells Plus at 8,000 and Studio at 15,000. (from run_63a064e2-c5b-infra-qa)

## Product decisions
- 2026-12-03 · Maker chose build: Make the built site match the approved plan and backend contract without changing the product or waiting on keys the owner has not added. Free extractive path: — why: The block is a build that never implemented the approved contract, not a wrong product. PRD and backend-contract already require: free path still summarizes the first 1,200 words; a cloud-summary surface that calls Gemini only when LLM_API_ (from run_63a064e2-c5b-infra-qa)
- 2026-12-03 · Missing Google, payment, and LLM keys stay the owner's step. Do not drop cloud summary or replace it with the in-browser extract. While sign-in is not ready, paid plans show a disabled Sign-in coming soon control and com — why: Owner keys are unadded, but the launch block was a build that never implemented the backend contract. owner-accounts.md and backend-contract.md already define the honest not-connected states. (from run_63a064e2-c5b-infra-qa)

## Open issues
_(none yet)_

## Lessons
- 2026-12-03 · 首页冻结标题是 AI Summarizer for pasted text，品牌句不能替换 h1。正文字号不得小于 15px；跑动时主按钮保持可见并禁用，标签写 Scoring sentences。 — why: 渲染量到 14px 的字数行和提示，且草稿曾把品牌句放进 h1。 (from run_2879acae-d92-design)
