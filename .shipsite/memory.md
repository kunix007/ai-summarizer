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
- 2026-12-05 · Maker chose build: The cloud-summary card on / contains a real example control marked data-shipsite-example that fills the paste (and length/shape to their defaults) with one clic — why: QA's real-use script failed exactly one cloud-summary check this round: the example marker (real-use-example:cloud-summary:marker, "缺示例标记", reproduced with 0 elements matching [aria-label="Cloud summary"] [data-shipsite-example]). Done crit (from run_7adf5897-30f-infra-qa)
- 2026-12-03 · Maker chose build: Make the home cloud-summary control finish the tool spec's two samples, and fix the comparison page so a phone visitor can use both actions and read the true pa — why: The surface is already on the home page. What blocks is a build that never made the declared cloud-summary control the tool primary, never left idle, and answered both the ready sample and the empty sample with the unsigned 401 line. That i (from run_91c254a6-483)
- 2026-12-03 · The comparison page must say paid cloud summaries are saved 30 days on Plus and 90 days on Studio, and that the free extract is not kept. It must not say this site keeps no history of pastes. — why: The tester found /vs-summarizer-org/ teaching no history while the contract and home sell 30- and 90-day saved summaries. (from run_91c254a6-483)
- 2026-12-03 · Maker chose build: Mount the declared cloud-summary tool on the home route as a real visible surface, and make paid word-cap copy match the contract (Plus 8,000, Studio 15,000). D — why: The only blocker is a page surface, not a wrong product and not a server route. tool-specs.json already declares cloud-summary (server execution, paste + length + shape, output “Cleaner cloud summary”). The previous repair went to build_bac (from run_2fdf8c20-37c-infra-qa)
- 2026-12-03 · Paid paste caps stay Plus 8,000 and Studio 15,000. Pages must not teach that paid pastes stop at 1,200. The free extract still shortens the first 1,200 words on the device. — why: The pricing contract and backend already sell those caps. Home and the comparison page were still saying paid pastes stop at 1,200. (from run_2fdf8c20-37c-infra-qa)
- 2026-12-03 · Maker chose build: Make the built site match the approved plan and backend contract without changing the product or waiting on keys the owner has not added. Free extractive path: — why: The block is a build that never implemented the approved contract, not a wrong product. PRD and backend-contract already require: free path still summarizes the first 1,200 words; a cloud-summary surface that calls Gemini only when LLM_API_ (from run_63a064e2-c5b-infra-qa)
- 2026-12-03 · Missing Google, payment, and LLM keys stay the owner's step. Do not drop cloud summary or replace it with the in-browser extract. While sign-in is not ready, paid plans show a disabled Sign-in coming soon control and com — why: Owner keys are unadded, but the launch block was a build that never implemented the backend contract. owner-accounts.md and backend-contract.md already define the honest not-connected states. (from run_63a064e2-c5b-infra-qa)

## Open issues
_(none yet)_

## Lessons
- 2026-12-04 · The site's D1 databases hold the first-generation contact table under the name `shipsite_contact` (id INTEGER, email, message, page_url, created_at); migration 0002 renames it into `shipsite_contact_messages` (id TEXT "m — why: Post-launch re-check of ver_fc2d4d7e-ddc found contact messages never stored because 0002 had never been applied and the table name differed; the fix needed a migration rewrite that tolerates the legacy schema. (from run_35e08f0c-410)
- 2026-12-04 · A “Checked” date belongs only on a table whose every row links an outside source. site.example is not one. The word-limit table “Words accepted per paste” must not carry Checked 2026-12-02. — why: Post-launch re-check of ver_5e9078ee-594. The date was printed because the table caption named 2 December 2026 and the renderer printed lastCheckedAt whenever any row had a non-site.example URL. The competitor price table still qualifies and keeps the date. (from run_fc2d4d7e-ddc)
- 2026-12-04 · A checked date prints only on a table that links an outside source. The site's own word-limit table must not carry lastCheckedAt or a site.example source URL. — why: QA flagged "Words accepted per paste" for showing Checked 2026-12-02 with no outside source. The competitor price table still links summarizer.org and keeps its date. (from run_5e9078ee-594)
- 2026-12-03 · Cloud summary's plan-state control is a preview fixture, not the live session. Runs remaining must finish a copyable summary that keeps a word from the paste, and move data-state off idle, even when Google and LLM keys a — why: QA blocked because the button was not the tool primary, stayed idle, and every click returned the 401 sign-in line, including the empty-plan sample. The tool spec's paid-run sample expects a non-empty summary containing a word from the paste. (from run_91c254a6-483)
- 2026-12-03 · The cloud-summary check is a visible home-page surface with data-capability="cloud-summary" and a data-state that leaves idle, including the sign-in or not-connected answer. A server route alone does not mount it. — why: build_backend once left the attribute absent; QA and the real-use script still failed because the control lived inside the extractive tool and data-state stayed idle. (from run_2fdf8c20-37c-infra-qa)
- 2026-12-03 · 首页冻结标题是 AI Summarizer for pasted text，品牌句不能替换 h1。正文字号不得小于 15px；跑动时主按钮保持可见并禁用，标签写 Scoring sentences。 — why: 渲染量到 14px 的字数行和提示，且草稿曾把品牌句放进 h1。 (from run_2879acae-d92-design)
