# WTFish learning and recovery review

23 Dec 2026 · Candidate based on `0441e8ccd16ab06fe6d471739935d83b545b14a9` · No production release or live data changes

## What changed

An incorrect answer can now lead to an explanation, a student-confirmed reason, worked calculations, a retry, a different question and delayed review. The first error and later success remain visible together. The two acceptance examples have accessible transcriptions alongside the original NTA scans. Both original stems, the four Maths choices in canonical order and both keys were checked directly.

| Student action | Observed result in the candidate |
| --- | --- |
| Submit 5 on Main 2 April 2026 shift 1 Q73 | The explanation identifies 5 as the carbon count. The student can expand the correction to see C₅H₁₂ and 5 + 12 = 17. Inputs 12 and 8 have separate rules. |
| Select B on Maths Q2 | The feedback explains why 31 is only the real component. Show calculation eliminates x and recovers y = −2.2, x = 0.9 and 75, option D. |
| Confirm Misread and retry correctly | The notebook retains the original response and confirmed reason. An immediate correction does not prove mastery. |
| Correct both after viewing the solutions | Insights showed 0/2 first, 2/2 latest, 0/2 independent, 2/2 recovered and no delayed sample. |
| Answer both incorrectly in a six-minute test | The saved score was −2. The 10-mark hypothetical gain comprised two penalty marks and eight missed positive marks. A recovery answer left the entire submitted record unchanged. |

The React static player, esbuild, npm, KaTeX and original navy, turquoise and whale shark design remain in place. No runtime dependency was added. No changes were made to the bank, keys, source scans, attribution, SEO generator, site routes, time limits or scoring algorithms. Existing papers, chapter and custom tests, search, question saving, notes, drawing, themes, focus, fullscreen, planner, flashcards, personal goals, sharing, printing and test history remain available. There is no new account, remote reporting, paid AI service or offline cache requirement.

## Defects and evidence

| Issue | Investigation and change |
| --- | --- |
| 1. Missing historical reasons | The filter consulted the latest reason, cleared by a correct grade. It now searches older trials, submitted test reasons, preserved older labels and the new journal. Unresolved and corrected are independent filters. |
| 2. Accuracy after retry | The original percentage legitimately measured the latest grade only. It now says latest-answer accuracy. Five metrics and sample sizes appear under Insights. |
| 3. Contradictory counts | The chapter list used test-only grades while the retry list also included later practice. The historical chapter breakdown now labels its basis. Both retry actions use the same unresolved set. Empty retry actions are hidden or disabled. |
| 4. Reviewed count falling | Clearing the checked flag removed a question from the count. A retry draft now counts as reviewed. Completion still requires a checked response. |
| 5. Grammar | Shared singular, plural and verb helpers cover the reported cases. Selected question, minute, miss and PYQ labels also use the count. No claim of an exhaustive copy audit. |
| 6. Dates | New history and review displays use local dates such as 23 Dec 2026 with times where helpful. Day keys use local calendar components. Elapsed review intervals remain 1, 3, 7, 14 and 30 days. The learning view refreshes on visibility and at minute intervals. |
| 7. Overflow | Plain headless widths did not reproduce the reported home scrollbar. At 1280 px, text magnification pushed the wide navigation and search/menu past the right edge to 1292, 1548 and 2074 px. Navigation now responds to its container, and the decorative background no longer uses a 100vw inset. Recheck gave 1280 at all three scales. No new global clipping. |
| 8. Answer bar | A compact bar remains reachable with safe-area spacing. Scroll padding and focus margins protect inputs and results. Short windows and focused decimal inputs release the sticky footer. |
| 9. Irrelevant recap | Q73 now leads with hydrocarbon combustion and oxygen balance. Curated groups cover combustion and complex division. Other broader prompts remain explicitly labelled. |

Items 1–6 and 9 were traced in the original code and data. The before screenshots documented layout, not a complete replay of all historical user sessions.

## How feedback works

The scoring key and original evaluator run first. A dropped, bonus, ungraded, skipped or fully correct response cannot trigger a misconception rule. Each record in `lib/lessons.json` binds an ID, checked key, concept, target, principle, ordered derivation, verification, prevention tip and response rules. Matching uses canonical option values or validated decimals. A stale key, unrelated answer or ambiguous match suppresses specific feedback. Numerical sign and scale comparisons describe differences only. There is no general inference about the student's mental process.

The card separates a possible mistake from the correction and prevention advice. Yes, Different reason and Not sure remain independent from the original suggestion. Subject details are optional. Multi-select feedback separates correct picks, extras and omissions. Submitted reviews use stored Advanced points where available, including partial credit. The ordinary practice breakdown continues to use +4/−1. Hypothetical gain sums each graded item's full credit minus awarded credit once, including skips. Negative marks and unearned positive marks are separate. Original test results remain separate from practice corrections.

Quick, step-by-step and basics modes are available on the two fully developed lessons. Other lessons show only authored content. Preference persists where supported. The 24 records have concept or principle help, with four progressive hints on the two examples. Other records keep their existing help when available. The hint button is confined to practice. The post-submission code is separate from the running CBT. Original solutions and aligned external references remain accessible. Local report downloads include ID, exam, year, source with shift where available, version, issue and optional comment. They send nothing automatically.

## Content audit

| Exclusive category | Baseline | Candidate |
| --- | ---: | ---: |
| Questions | 16,053 | 16,053 |
| All internal worked entries | 13,397 | 13,416 |
| External only | 2,638 | 2,619 |
| Flagged for review | 17 | 17 |
| Excluded NTA drop | 1 | 1 |
| Missing or unclassified | 0 | 0 |

The four coverage categories below the total are disjoint. Internal worked coverage is a measure of availability. Within it, **2 complete and 22 concise lessons** received a derivation and independent check in this pass. These comprise **19 new worked solutions** and **5 enhancements**. The review included balancing, numerical substitution, alternate formulae, domain checks, counting and enumeration. The checks were performed during authoring. No external examiner has certified them. **43 response-specific rules** span 24 IDs. There are 132 recall cards with 39 curated groups and 159 linked IDs, up from 130, 37 and 152.

There are 12,156 imported and 1,236 prior authored worked entries outside this review. **2,636 graded items lack an internal worked entry**, including the 17 flags. The broader editorial queue contains **16,028** IDs when the 13,392 unchecked worked entries are included. No extra missing, hint-only, malformed, overlapping or conflicting key bindings were detected. Four repeated-text candidates across three families concern very similar source questions on contrapositives, teachers' mean age and constant terms. They are included in the queue and were left intact. URL shape was checked offline. Remote availability and the correctness of all older reasoning are unknown.

## Storage, metrics and personalisation

The legacy keys remain readable. A version 2 journal inside `wtfish.practice.v1` is created on the next eligible attempt. The original 12-trial summary remains bounded. Check timestamps are deduplicated within each question. Test entries are read by session ID and new entries carry an evidence version. Unknown fields survive ordinary updates. No first answer is reconstructed from a legacy latest result. Older test grades require identifiable responses. Earlier partial or unknown records may therefore have different sample sizes. A reported guess can revoke an independent success.

| Metric | Definition |
| --- | --- |
| First | Correct first grades divided by known first grades for distinct questions. |
| Latest | Latest correct grades divided by distinct questions with a known grade. |
| Independent | Correct independent attempts divided by eligible independent attempts. Practice excludes recorded help, recent solution exposure, declared guesses and repeat attempts inside 24 hours. Immediate recorded test repeats are also excluded. |
| Recovery | Distinct recorded errors followed by full success divided by distinct questions with a recorded error. An assisted correction counts here. |
| Delayed retention | Independent full successes divided by completed graded due practice reviews. |

Skips, ungraded items and unable-to-start events do not count as grades. Partial credit remains in marks and does not count as full success. Confirmed reason counts use one category per recorded miss including unable-to-start events. Suggestions are shown separately. Subject, chapter, concept, exam, mode and date filters scope the breakdown and follow-up actions. Unrated confidence is separate from low confidence. Post-answer ratings remain retrospective. A correct retry alone cannot earn mastery. Mastery needs a recorded independent transfer and successes on two separate due dates after the latest setback. Future errors reduce the state. The existing daily duration choices and custom time remain, with due work, repeated errors, high-confidence misses and measured pace in recommendations. Similar items are restricted to reviewed groups, excluding seen, identical or ungraded candidates. Same chapter and response format improve rank inside the group.

Progress offers a full local backup and a validated restore as well as the old test export. Import accepts legacy test exports. A conflicting profile is blocked to protect both histories. Identical imports are idempotent. A failed write attempts to undo only new records. Malformed history is preserved for raw export and the app warns before working in a temporary session. Do not clear browser data to repair a record. Use a clean profile to inspect a validated backup. Close concurrent editing tabs before restore. Browser storage remains finite. Read checks and storage events reduce stale writes but do not provide transactional cross-device merging.

No authorised student backend exists in this static deployment. A future opt-in service would need authenticated per-user storage, stable device/event identifiers, access-control tests, encrypted transport, explicit consent and a local export before initial merge. Stage remote changes separately, merge immutable events by ID, present conflicting notes for a decision, use idempotent batches and resume from acknowledged cursors. Show last sync and unresolved errors. Revocation must leave guest history usable. No sync credentials are needed for this branch.

## Verification

- Baseline static build, 43 UI tests, 23 release tests and 306,686 bank checks passed. A supplementary TypeScript check initially found missing static shim declarations and type issues in the chapter query, draft and notice types. There was no dedicated player lint command.
- Candidate static build, strict no-emit TypeScript and repository Next lint passed. Next lint covers the retained legacy app. The player was checked separately with TypeScript 5.9 and React 19 type packages. No dependency or lockfile changes were needed for runtime.
- 99 UI tests including 56 new cases and 23 release tests passed, **122 passed, zero failed or skipped**. A new test originally compared a floating-point value exactly to 75. Its independent substitution now uses a tolerance of 10⁻¹². Grading precision is unchanged.
- The full-bank run rendered 48,159 views, covering 202 sets, 11,217 local assets and 216 range checks. All 306,686 checks passed. The release suite rendered 102,214 worked formula expressions with zero failures.
- Playwright ran six flows with disposable local Chromium profiles. A and B verified diagnoses, calculations, retries, the Misread filter and accuracy. C used all four hints, then completed a two-question Advanced chapter with a bookmark, note, drawing, navigation and reload. D used a custom shared two-question timed set through the preview, a marked response, section navigation, submission, detailed feedback and recovery. E reloaded a legacy profile, checked unknown fields, notes, bookmarks, preferences, history and a paused review, then exported and restored. F covered 10 routes and six question examples at 320, 360, 375, 390, 412, 768, 1024, 1280, 1366, 1440 and 1920 px. It included mathematical text, original scans, figures, multiple selection, fullscreen, modal controls and a short decimal-input viewport. All six flows passed. Magnification used CSS zoom at 125%, 150% and 200% on Insights.
- Before and after screenshots were taken for home, practice, revision, insights and progress at 320, 390 and 1366 px. The whale shark, daily card, mobile bottom navigation and desktop composition remain recognisable. At 390 px the longer home copy adds a line. The practice view now has selectable question text, the scan disclosure, a confidence field and optional calculation layers. Insights places recovery figures above the activity grid.
- Gzipped JavaScript grew from 442,887 to 459,303 bytes. The small authored layer is bundled. The full archive remains split into independently fetched buckets with in-flight request deduplication. Local practice snapshots share parsed values. The larger journal can still increase write cost on very long histories.

## Limits and follow-up

Question-specific feedback is sparse. There are no invented diagnoses for unreviewed assertion–reason relationships, matching pairs, rounding, root or unit mistakes. Outside reviewed cases, option differences and self-classification are available. The matching engine cannot guarantee removal of every paraphrased duplicate. Daily planning does not model all user constraints or predict gains. Full physical-device, browser-native zoom, screen-reader, offline, remote-link, simultaneous write and exhaustive custom-builder permutations remain unverified. No behaviour was tested against a real student's profile.

## Reproduce and maintain

Run in `wtfish-deploy/ui` with Node 22 or later. Browser checks require Python Playwright and Chromium. Set CHROMIUM for a local executable or install the Playwright Chromium build. Use a scratch working directory for screenshots. The local HTTP test server binds to loopback.

```sh
npm ci
npm run build
node ../build.cjs
npm test
node --test --test-concurrency=1 ../discovery.test.cjs ../main-update.test.cjs
NODE_ENV=production node bank-audit.cjs
node content-audit.cjs /tmp/wtfish-queue.json
python browser-check.py
```

For supplemental type checking make TypeScript 5.9, @types/react and @types/react-dom 19 available to the player and run `tsc --incremental false --target es2022`. The bundle script also generates local preview copies under public/study. Review only the deployment client, manifest and intended source diffs before staging. Keep unmodified original data out of the change.

1. Add questions only through the documented import or supplement path in the main-data guide. Retain stable record IDs, canonical options, original numbering, rights, scans and source provenance. Validate the effective key separately from the frozen key.
2. Run the content audit. Select the first unresolved ID, confirm the original wording and work independently before checking the answer. The queue prioritises conflicts and flags, missing entries, external references, possible jumps and other unreviewed records. It uses no fabricated popularity data.
3. Add one checked lesson per ID in `lib/lessons.json`. Include a key, concept, requested quantity, relevant principle, ordered steps, independent check, source, status and prevention tip. Keep unfinished work outside the published map. Use enhance for an existing worked entry. The build preserves original text and checks new bindings. Write original explanations, with delimited KaTeX and no HTML.
4. Add only demonstrable rule outcomes under that lesson. Use stable rule IDs, type, exact number or canonical option, a reason from review.ts, cautious title, explanation and correction. Include the generating calculation in the verification record and test positive, accepted and unrelated values. Ambiguous matches must abstain.
5. Formula and similar-question mappings live in recallRows in learning.ts. Keep existing titles stable. Use a subject-specific unit, prompt, formula with conditions, common trap and at least three distinct checked IDs for transfer. Leave the ID list empty for general revision. Verify every stem, exam, key, options, concepts and variants. Add independent tests in evidence.test.cjs.
6. Rerun the audit after building. Checked entries leave the queue automatically. Review duplicate candidates against the original questions. The audit cannot certify a derivation on its own.

## Rollback

This candidate is isolated from main. To abandon it, keep main untouched. For a later authorised release, back up the browser first. Revert the candidate commit through normal review and rebuild the previous client, HTML, manifest and solution generator together. Restore the previous deployment if necessary. Keep the original production hostname, storage keys and optional journal fields. Do not clear localStorage or downgrade a saved backup. Checks made on an older build will lack version 2 evidence.

## Files in this candidate

### Created

- `wtfish-deploy/ui/ENGINEERING.md`
- `wtfish-deploy/ui/browser-check.py`
- `wtfish-deploy/ui/components/Backup.tsx`
- `wtfish-deploy/ui/components/Diagnosis.tsx`
- `wtfish-deploy/ui/components/Evidence.tsx`
- `wtfish-deploy/ui/components/diagnosis.css`
- `wtfish-deploy/ui/content-audit.cjs`
- `wtfish-deploy/ui/evidence.test.cjs`
- `wtfish-deploy/ui/lib/backup.ts`
- `wtfish-deploy/ui/lib/diagnosis.ts`
- `wtfish-deploy/ui/lib/evidence.ts`
- `wtfish-deploy/ui/lib/format.ts`
- `wtfish-deploy/ui/lib/lessons.json`
- `wtfish-deploy/ui/static.d.ts`

### Modified

- `wtfish-deploy/client/app.css`
- `wtfish-deploy/client/app.js`
- `wtfish-deploy/client/index.html`
- `wtfish-deploy/files.json`
- `wtfish-deploy/ui/bundle.cjs`
- `wtfish-deploy/ui/components/ChapterPractice.tsx`
- `wtfish-deploy/ui/components/ChapterReport.tsx`
- `wtfish-deploy/ui/components/ChapterTestBuilder.tsx`
- `wtfish-deploy/ui/components/Dashboard.tsx`
- `wtfish-deploy/ui/components/Learning.tsx`
- `wtfish-deploy/ui/components/MistakeReview.tsx`
- `wtfish-deploy/ui/components/MockExam.tsx`
- `wtfish-deploy/ui/components/PaperDesk.tsx`
- `wtfish-deploy/ui/components/PracticePaper.tsx`
- `wtfish-deploy/ui/components/PracticePlan.tsx`
- `wtfish-deploy/ui/components/Projection.tsx`
- `wtfish-deploy/ui/components/QuestionPicker.tsx`
- `wtfish-deploy/ui/components/QuestionStatus.tsx`
- `wtfish-deploy/ui/components/RevisionFlags.tsx`
- `wtfish-deploy/ui/components/StudyKit.tsx`
- `wtfish-deploy/ui/components/Timing.tsx`
- `wtfish-deploy/ui/components/WorkedSolution.tsx`
- `wtfish-deploy/ui/components/dashboard.css`
- `wtfish-deploy/ui/lib/learning.ts`
- `wtfish-deploy/ui/lib/mockExam.ts`
- `wtfish-deploy/ui/lib/presentation.ts`
- `wtfish-deploy/ui/lib/review.ts`
- `wtfish-deploy/ui/lib/revision.ts`
- `wtfish-deploy/ui/lib/savedQuestions.ts`
- `wtfish-deploy/ui/lib/solo.ts`
- `wtfish-deploy/ui/lib/studyLog.ts`
- `wtfish-deploy/ui/package.json`
- `wtfish-deploy/worked.cjs`
