# WTFish · Learning cycle and verification

28 Dec 2026 · Preview branch `study/learning-cycle-20261228` · Compared with [the published build](https://github.com/abpro09/WTFish/commit/28dc22f05364f4bcbe9198f9e2984173894f8148)

This review covers the 19 sections of the implementation brief. It extends the [23 Dec engineering report](ENGINEERING.md), which documents the first round of fixes, baseline screenshots, acceptance cases and metric definitions. This change does not authorise a production deployment. Tests used disposable profiles.

## What students can now do

For a wrong temperature answer of 475 on `main:lv5gt1ps`, the feedback identifies the correct Celsius reading and shows how to convert it to kelvin. A student who needs help starting can reveal four hints before seeing the result. They can also skip to the solution. On `advanced-2025-p1:22`, choosing A alone earns one of four marks under the original section rule. The review shows why B also qualifies and why each remaining pair fails. An untimed practice attempt still records whether the complete response was correct.

In Revision, the first error, assistance, subsequent transfer and delayed successes remain separate evidence. A correct answer on a different question can demonstrate transfer. Mastery requires two independent successful reviews on different due dates as well. A later setback can demote the state. Original submitted scores remain unchanged.

## Scope and evidence

| Brief | Implementation and verification |
| --- | --- |
| 1–2 · Preserve and inspect | Matched the working tree to the published commit and established a clean local baseline. Inspected the deploy project, retained Next project, generators, grading, state, components and archives. The existing 99 player and 23 release tests passed before edits. Captured the same five pages at three widths for comparison. No questions, keys, diagrams, licences, scoring tables, routes, dependencies, design tokens or original worked files were replaced. |
| 3–4 · Diagnosis and feedback | Official scoring runs first. Exact checked outcomes precede structural comparisons. The expandable card shows the submitted choice, correction, prevention tip and confirmation controls. The two acceptance examples retain their intermediate calculations and explanations. Unknown reasoning remains unclassified until the student identifies it. |
| 5 · Solutions | All 22 previously concise lessons gained a quick method, prerequisite explanation and four hints. Thirty external-only items gained internal derivations and independent checks. All 30 original aligned external routes remain available. The audit and resumable queue implement the batch option in §5.6. Full editorial verification is ongoing. |
| 6 · Mastery | Five new reviewed families cover nuclear decay, series resonance, errors, denticity and sigma/pi counting. New follow-ups use the same exam, a graded key and a reviewed group. Exact scans, previously viewed items, same stems and long numerical variants are excluded where detectable. Chapter, format and available topic and difficulty tags refine rank. The notebook derives transfer from recorded events independently of the current drill slot. |
| 7 · Nine observed issues | The historical filter, accuracy after retry, conflicting counts and falling reviewed count were fixed in the prior build. Regression tests cover these and shared plural, local date and due helpers. This pass also corrected a raw reminder date and singular hint label. The prior navigation width, sticky controls and combustion recap fixes remain. See the earlier defect table for the reproduction limits. |
| 8 · Insights | The five all-history measures retain their sample sizes. Filtered confidence cells distinguish high and low, right and wrong. Medium, guesses and unrated responses are separate. Actions use distinct question IDs. A targeted set needs at least two confirmed misses of the same kind among the last 20 scoped graded attempts. Suggested categories are not confirmations. |
| 9–10 · Daily work and interface | The existing hero, planner, timed papers, chapter study and daily choices remain. Personalise today’s mix limits practice to selected tagged chapters and subjects in the current exam. Overdue items come first, then repeated and high-confidence misses, weak areas and new material. With five usable times, the median of 10–900 second observations is capped at 60–360 seconds. Otherwise the estimate is three minutes. Students choose when to begin. Escape closes rough work before leaving practice. |
| 11–12 · Formula and test review | A formula link opens the matching recall card in a new tab, leaving the practice session intact. Post-test review has the same direct link. Test reflections appear in the notebook. Exposure within the prior 24 hours is captured at submission so a later solution view cannot rewrite it. Real section points remain separate from hypothetical gain. |
| 13 · Local safety | Validated backup, non-overwriting restore, quota rollback and legacy import remain. Progress can now check this browser or recover a damaged version 2 export as a separate download. Rejected paths are listed. The source is never repaired in place. |
| 14–16 · Reporting, accessibility and AI | Downloadable reports carry the updated content version, question ID, exam, year, source and optional comment. No report is sent. Original scans remain accessible. Invalid formula markup is replaced by a visible rendering warning. Core tasks use deterministic local data. No external AI, credentials or student-data transfer is needed. |
| 17–19 · Tests and maintenance | Added automated checks for structural comparisons, independently calculated answers, mastery, timing, confidence, backup salvage and browser workflows. Reproduction, limits, changed files and rollback follow. |

## Content ledger

The four availability rows below the total are mutually exclusive. Availability does not certify mathematical correctness.

| Measure | Before first improvement | Published | This preview |
| --- | ---: | ---: | ---: |
| Questions | 16,053 | 16,053 | 16,053 |
| Internal worked entries | 13,397 | 13,416 | 13,446 |
| External reference only | 2,638 | 2,619 | 2,589 |
| Disputed items flagged separately | 17 | 17 | 17 |
| Official drop | 1 | 1 | 1 |
| Missing or unclassified | 0 | 0 | 0 |
| Complete checked lessons in this annotation layer | 0 | 2 | 54 |
| Concise checked lessons in this layer | 0 | 22 | 0 |
| Authored response rules in this layer | 0 | 43 | 106 |
| Recall cards | 130 | 132 | 135 |
| Reviewed transfer groups | 37 | 39 | 44 |
| IDs linked to transfer groups | 152 | 159 | 175 |

**This pass added 57 rules, 30 worked solutions and 22 expansions.** Across both passes, 49 previously external entries gained original solutions, and five existing internal entries gained structured teaching material. The 22 expansions overlap the previous batch. The 54 complete records have a named principle, a derivation, distinct modes, four hints, answer checks, prevention advice, rules and provenance. Examples of cross-checks include valence sums, charge conservation, enumeration, independent substitution and numerical integration. They were checked during authoring, without external examiner certification.

**What remains.** There are 2,606 graded items without an internal worked entry including the disputed 17. The broader editorial queue contains 15,998 items. It includes 12,156 imported and 1,236 prior authored entries awaiting review. Four duplicated-text candidates across three families are already in the queue. No additional missing, conflicting, malformed, orphaned or overlapping entry was detected. Remote link shape was checked locally. Reachability and rights to reproduce external explanations cannot be inferred from a URL.

### Diagnosis boundaries

The parser requires four distinct, unambiguous text choices, a compatible stem and a single accepted canonical key. It compares truth values, causal links or individual pairings. It rejects unsupported grammar, mixed labels, duplicate mappings, image choices and alternate-key sets. The audit exercised **1,833 incorrect choices on 611 questions** comprising 128 assertion–reason, 230 two-statement and 253 matching questions. These are structural comparisons, separate from the 106 authored rules. They establish where the response differs, without claiming to know why a student chose it. The six multi-select lessons provide four individually explained choices each. Elsewhere the scorer can show correct, missing and extra selections without inventing subject explanations.

### Data compatibility and optional services

The practice journal remains version 2 under `wtfish.practice.v1`. New optional `neededStart` fields distinguish a request for help from an unanswered skip. Submitted tests may contain `recentSolutions` with the exposed IDs. The app writes no mass migration. Legacy results, timestamps, bookmarks, notes, unknown fields, drawings, drafts and test rules stay in place. Solving again does not change past marks. First-attempt statistics exclude unknown first grades. Skips and ungraded responses stay outside graded accuracy. Recovery can include assisted corrections. Delayed retention requires an independent correct response.

Recovery validates surviving records before offering a copy. A damaged question journal is set aside as a unit to avoid manufacturing a first attempt by removing earlier events. Keep the original for manual repair. A malformed outer JSON document cannot reliably be split. Browser storage remains finite and simultaneous writes are not transactional.

There is no authorised account, reporting or AI backend for this static player. A future isolated sync adapter should start disabled, require sign-in and explicit consent, export a local checkpoint, use per-user access controls and TLS, then merge immutable events by stable event ID. Stage note conflicts for user selection. Use idempotent batches with acknowledged cursors, show the last successful sync and errors, and resume interrupted batches without deleting the guest profile. No server secrets belong in the bundle.

## Maintaining and validating content

Use the existing npm and esbuild setup in `wtfish-deploy/ui`. The production build reads the checked-in client. Rebuild its HTML integrity values and manifest whenever client code changes. Run browser tests from a scratch directory to keep screenshots and private test fixtures out of source control. Python Playwright needs a compatible Chromium installation or a CHROMIUM executable path.

```sh
npm ci
npm run build
node ../build.cjs
TZ=Asia/Kolkata npm test
node --test --test-concurrency=1 ../discovery.test.cjs ../main-update.test.cjs
NODE_ENV=production node bank-audit.cjs
node content-audit.cjs /tmp/wtfish-queue.json
player="$PWD"
checks="$(mktemp -d)"
(cd "$checks" && python "$player/browser-check.py")
```

1. Keep the source question, licence, original numbering, canonical choices, scans and frozen key together. Add new records only through the documented data import or supplement process. Verify the effective scoring key, including corrections and alternative responses. Leave disputed keys in `lib/concerns.json` for independent adjudication.
2. Resume from the first eligible ID in the generated queue. It orders flags and conflicts first, then missing or incomplete entries, external-only entries, possible missing steps and the remaining review pool. No aggregate popularity data is available. Cross-check the source and solve independently. Keep unsupported work out of the checked lesson map.
3. Add a record in `lib/lessons.json` keyed by stable ID. Include the key, concept, target, principle, steps, distinguishing quick and basics explanations, hints, independent check, tip, status and source. Include calculations or a second method where useful. Use a number for numerical answers and canonical letters in sorted comma-separated form for a multi-answer key. Set `enhance` on existing worked entries to preserve the older text.
4. Add a uniquely identified rule for each defensible outcome. Include the match value, type, valid reason, title, derivation of the wrong outcome and fix. Use `options` for individual canonical choice explanations. Add a positive match, accepted-response control and unrelated response test in `evidence.test.cjs`. Keep structural comparisons in `lib/relationships.ts` separate from authored diagnoses.
5. For formula or revision mappings add a stable title, subject, unit, recall prompt, conditions, variables, units and trap to `recallRows` in `lib/learning.ts`. Leave the ID list empty for broad recall. For transfer, verify three or more distinct worked questions with the same concept, subject and exam. Avoid variants of the same problem. Existing titles identify saved progress.
6. Rebuild, repeat the checks and review the queue diff. The audit checks IDs, keys, options, modes, hints, rule reachability, duplicate candidates, markup, reference formats, coverage buckets and transfer links. A completed annotation leaves the queue. Human review of the reasoning remains necessary.

## Change inventory

All paths below are relative to `wtfish-deploy`. The generated local preview copies under `public/study` are excluded from the commit.

- Created `ui/COMPLETION.md` and `ui/lib/relationships.ts`.
- Updated `worked.cjs`, `client/app.js`, `client/index.html` and `files.json`.
- Updated `ui/browser-check.py`, `ui/content-audit.cjs` and `ui/evidence.test.cjs`.
- Updated modules in `ui/lib` include `backup.ts`, `coaching.ts`, `diagnosis.ts`, `evidence.ts`, `learning.ts`, `lessons.json`, `revision.ts` and `studyLog.ts`.
- Updated views in `ui/components` include `Backup.tsx`, `ChapterTestBuilder.tsx`, `Diagnosis.tsx`, `Evidence.tsx`, `Formula.tsx`, `Learning.tsx`, `MistakeReview.tsx`, `PracticePaper.tsx`, `RecallDeck.tsx`, `StudyKit.tsx` and `WorkedSolution.tsx`.

## Rollback

Until release, leave main unchanged and stop using this preview. A preview origin has separate browser storage. To inspect real history there, first export a full private backup and use a clean browser profile. Never clear the original profile or share private exports.

After any separately authorised release, export local progress before reverting. Restore the known published deployment or revert the release commit through normal review. Rebuild the client, HTML integrity hashes, manifest and solution indexes together. Recheck both acceptance cases and a representative export in an isolated profile. Keep the original production hostname and all storage keys. Earlier clients lack the new optional history fields and may not record equivalent evidence.

## Verification results

| Check | Result |
| --- | --- |
| Baseline | 99 player and 23 deployment tests passed, no existing failures observed in these suites. |
| Build | Strict TypeScript check with `tsc --incremental false --target es2022`, esbuild and static release build passed. No runtime package change. |
| Lint | Retained Next app passed `npm run lint` without warnings or errors. The separate static player has no lint script. It was type-checked and tested directly. |
| Player | 117 passed, including 18 additions. No failures or skips. |
| Deployment | 23 passed, no failures or skips. Includes discovery, sitemap, integrity, source matching, accepted keys and formula checks. |
| Bank | 16,053 records, 202 paper sets, 11,217 local assets, 48,159 render views and 216 range checks. 306,686 checks and 102,214 additional worked formula checks with zero failures. |
| Editorial audit | No fatal issues. Four repeated-text candidates remain in the review queue. |
| Browser A and B | Chemistry 5 → 17 and Maths B → D. Confirmed diagnosis, calculation, retries, preserved first accuracy and Misread history. |
| Browser C–E | Chapter session, hints, save, private note, drawing, reload, timed submission and recovery with the original marks intact. Older local profiles and backup round trips retained the tested records. |
| Browser F | Ten routes across 320, 360, 375, 390, 412, 768, 1024, 1280, 1366, 1440 and 1920 px. Six practice examples, scanned figures, equations, multi-select, short input viewport, zoom and fullscreen. No measured page overflow. Insights CSS magnification at 125%, 150% and 200% stayed within the viewport. |
| Additional flows | Four hints before revealing a key, Advanced subset marks, per-choice feedback, focused formula links, filtered daily practice and a recovered backup download. With a simulated clock, a miss followed by independent transfer reached mastery only after due successes on days one and four. |

An early regression run found that the first transfer family had moved in the list and two new follow-ups lacked internal steps. Restored the existing order and supplied independently checked solutions to the two nuclear questions. The original assertions remain in place. A Playwright label selector also needed the accessible combobox role. The final test checks the daily action at 320 px.

**Visual comparison.** Compared 15 pairs of Chromium screenshots across home, practice, revision, insights and progress at 320, 390 and 1366 px. The opening practice, insights and progress frames were pixel-identical in the initial before/after comparison. Revision changed the number of reviewed groups from 39 to 44. The desktop study room added a folded mix selector below the daily recommendation. The mobile hero, whale shark, navigation and goal card retained their layout. A follow-up check of the expanded mix caught a 21 px action. Applying the existing primary style raised it to 44 px. A 390 px run selected 5, 10, 15, 30, 60 and a custom 22 minutes for Physics, returning 1, 3, 5, 10, 20 and 7 PYQs with the three-minute fallback.

**Performance and limits.** Client JavaScript changed from 1,229,176 to 1,315,027 bytes, or 457,385 to 484,465 bytes with the same level-9 gzip measurement. CSS was unchanged. The small checked layer remains bundled for instant and offline feedback. The full archive is fetched by indexed bucket, with duplicate in-flight requests coalesced. Direct checks confirmed Escape closed rough work, a second-tab note edit propagated and Q73 still showed its diagnosis and structured solution after disconnecting the already loaded page. Full cold-start offline support, hardware keyboards on physical phones, all screen readers, native browser zoom, every possible conflicting write, all custom test combinations and every remote link were not verified. Study estimates are based on observed pace or the stated fallback. No exam improvement is guaranteed.
