# WTFish study room

This folder holds the source for the static test player. The deployment uses the checked-in browser bundles, so dependency installation is only needed when changing the UI.

Run these commands from `wtfish-deploy/ui` with Node 22 or later.

```sh
npm ci
npm test
npm run build
node ../prepare.cjs
```

The bundle step updates the player in both `public/study` and `wtfish-deploy/client` and refreshes the script and stylesheet integrity values. Fonts and the existing base utility CSS are shared release assets. Check in the updated bundles, manifest and source together. The preview script verifies the data and serves the generated site on port 4173.

For a manual check, select a chapter in Physics, a chapter in Chemistry and another in Maths. Verify the badges and section sizes, customize the split, start a test and reload to resume. Try clearing just the visible chapters, then clearing all subjects. Verify a one-subject test still works.

### Practice and worked steps

Open `/#/practice` to check a single PYQ without creating a test. Personal preferences and the latest checked answers live in `wtfish.practice.v1` on the device. Timed history and the test selection are separate. The player unlocks feedback after Check answer or on the submitted test review page.

The five gzip-compressed JSON files in `../worked/` contain entries keyed by the existing bank ID. Each value is a tuple of the exact practice key, plain text with KaTeX delimiters and a source marker. Marker 0 identifies selected text explanations from the HostServer001 v007 ExamGoal archive. Marker 1 identifies original WTFish notes. Entries requiring unavailable solution images, ambiguous keys or unsupported math were omitted from the import. Run `node --test ../main-update.test.cjs` to check the key bindings and the generated solution index. For editorial updates review the explanation against the stem, options and key, keep one entry per ID, and recompress the edited JSON file. No HTML is rendered from these files. The build emits small JSON groups for loading on demand.

### Chapter practice and revision

Open `/#/practice` and tap a chapter. This starts all gradable PYQs in that exam, subject and chapter, with unseen questions first. Swipe left and right, use the arrow keys or tap the navigation buttons. Moving on keeps an unchecked response as a draft. The last question offers a return to earlier unanswered questions. Back leaves the session. `wtfish.resume.v1` stores the most recent unfinished session. Chapter-specific keys preserve each chapter's order, place and drafts independently in this browser. Revision leaves the paused sessions intact. The bank still opens a selected question first. Use `/#/build-test` for timed setup. Guessed and unanswered flags stay in the practice log until cleared or checked again. A wrong guess counts once as missed. The revision shortcut opens up to 30 items. Timed scores stay in their own history.

For the quadratic chapter, `lib/quadratic.json` supplies transcriptions, hints and review notes. The original scans remain accessible. Check each option against the scan in A–D order. `../worked/quadratic.json` adds or replaces solutions by ID while preserving the existing solution groups. Run both test suites after edits.

For a phone usability check, give five students separate fresh browser profiles. Ask each to practise five questions and find one to revise tomorrow. Record the first tap, where they hesitate, whether they check an answer unaided, and whether they can find the same question after reopening the site. Use a separate test profile for timed submission.

The existing Vercel integration queues three anonymous events when available. “New study browser” counts a fresh study profile without saved attempts. “First answer checked” counts its first untimed check. “Retry within seven days” counts a check of a previously attempted or flagged question on a later visit and calendar day within 168 hours of that first check. Each event fires at most once per stored profile. Local storage resets, shared browsers and blocked analytics affect the counts. These are browser event totals. Ratios across different date windows are not exact cohort retention.

### Answer audit

Run `node --test --test-concurrency=1 ../discovery.test.cjs ../main-update.test.cjs` from this directory and then `npm test`. The audit checks that the key fits the response controls, tests inclusive endpoints, confirms existing answers still count, compares worked-entry IDs and frozen keys, and renders all marked-up solution formulas. These checks cannot prove that every derivation is mathematically sound.

The frozen bank remains unchanged. `lib/accepted.json` extends eleven numerical keys from the 2020 JEE Main final keys. The NTA IDs are recorded alongside each change. January entries cover 40503648, 4050361289, 4050361514, 4050361517, 4050361714 and 4050361965. September entries cover 4050368646, 4050368648, 4050368746, 40503611630 and 4050369046. Keep the effective key in sync across the player, scoring and review. Never infer an interval from two separate accepted numbers. Scores already stored in history are not rewritten.

The 2026 NTA records were checked against the January and April final keys by question ID and option ID. The Advanced 2026 checks use the organising IIT’s Paper 1 and Paper 2 final PDFs by subject and question number. `lib/omissions.json` records items already excluded from the study edition. Evidence comes from the Main archive bonus field, Advanced source paper bonus notes, and the two 2026 Main final keys. Archive labels are identified separately. The retained March 2021 drop stays viewable. Additional reviewed explanations in `../worked/reviewed.json` use the existing frozen-key format. Questions with a review notice should be investigated before adding new worked steps.

### Checking the whole bank

After building, run `NODE_ENV=production node bank-audit.cjs` from this directory. It renders each record with a blank response, with a draft and in review. It checks figure paths, response choices, scoring boundaries and whole-paper totals.

The build appends `worked/additions.json` and the three compressed `worked/more*.json.gz` files. The new fields following the answer, text and origin are an ordered list of archive image URLs, a reference path and the matching method. The worked index contains text entries only. The coverage index adds buckets 64–127 for external references. A reference never qualifies for the worked-only filter. Diagrams and external references open on request with the referrer suppressed. No third-party scripts or remote images are embedded.

The diagram links and text use the same HostServer001 v007 archive as the existing steps. ExamSIDE links come from PYQ Studio revision a31c59a14643d8285ed60d34bf591b11fc13f3ed, credited in main-data/credits.txt. Aligned entries match the stored key. Ordinal matches also use the question number within a subject. Reordered entries compare answer content. Stem-only matches use a distinctive question from the same January shift and subject, and may have different answer letters. The January 28 morning PDF uses the original paper question number and page. External sources do not provide scoring keys. A matching answer or a successful formula render does not establish mathematical correctness.

### New worked solutions and grading corrections

The build applies `worked/solutions.json` by record ID after the archive and reference imports. Each entry stores the frozen bank key, the authored explanation and an origin marker of 1. The build checks the frozen key and keeps previously assigned worked buckets stable. A new derivation can replace a reference. The separate notes in `lib/concerns.json` explain disputed or incomplete questions after submission. They are excluded from worked-only practice and have their own question bank filter.

Six entries in `lib/accepted.json` have a `replaces` field. This documents a superseded numeric answer. The published key applies to new grading in practice, mock tests and review. Earlier attempts retain their saved history. The test suite recomputes each of the six answers and checks both responses in practice and CBT.

| Bank record | Previous | Effective | NTA published key | Calculation |
|---|---:|---:|---|---|
| main:1krz31m2x | 1400 | 1396 | [86435118874](https://www.nta.ac.in/Download/Notice/Notice_20210806221131.pdf) | Physical equilibrium root |
| main:1l6npi0xr | 57 | 56 | [154771545289](https://www.nta.ac.in/Download/Notice/Notice_20220807072316.pdf) | Variance without replacement |
| main:1lgrgicm5 | 1260 | 944 | [7155054334](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2023/04/2023042948.pdf) | Enumeration with ascending and descending triples |
| main:1lgq5dsyf | 400 | 800 | [3666947265](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2023/04/2023042948.pdf) | Two moles of product |
| main:lv7v3qu3 | 198 | 72 | [87827055634](https://www.nta.ac.in/Download/Notice/Notice_20240422121837.pdf) | Integral between parabolas |
| main:lvc57i6o | 658 | 661 | [68019114144](https://www.nta.ac.in/Download/Notice/Notice_20240422121837.pdf) | Frequency with the stated constants |

The July 2022 document is labelled provisional final. The 2021 equilibrium and 2023 permutation mappings use the unique numerical result in the subject and shift, supported by independent calculations. The bank lacks native NTA IDs for those records. Retain this distinction when comparing further releases. Automated checks cover key binding, calculations listed above, formula rendering and interactions. They do not certify the academic content of other archived explanations.

### Practice, planning and analytics

The existing version-one practice log accepts optional fields for private notes, ratings, revision tasks, reminders and trial summaries. Keep these optional when changing the format. A trial contains time, outcome, help and optional reason. Keep the last twelve per record. The calendar counts each question once per local day across practice and submitted tests. Latest-answer accuracy uses the latest graded attempt per distinct question. A chapter needs at least five distinct attempts for a strength label. Older activity without timestamps cannot be reconstructed.

The exam deadline remains authoritative. Timing records visible milliseconds and the question visit sequence separately from saved answers. The timing chart reads this information only after submission. The friend comparison uses a temporary manually entered score. Share links include only public question IDs and duration. Achievement cards are generated locally.

The broad class groups in lib/catalogue.ts are suggestions. Check Main unit numbers against https://jeemain.nta.nic.in/document/syllabus-2027/ before updating. A chapter association cannot certify an individual PYQ. Keyword cues and personal difficulty ratings are search aids. Only reviewed groups of distinct record IDs in lib/learning.ts may generate concept follow-ups. Check actual stems, subject, answer and scope before adding a group. Keep supplemental solution notes separate from the archive and update the expected keys in review.test.cjs when extending lib/methods.ts.

For the release audit, build the website before running the tests so the complete question bank is available.

```sh
npm run build
node --test --test-concurrency=1 ../discovery.test.cjs ../main-update.test.cjs
npm test
node bank-audit.cjs
```

### Question index, study calendar and recovery

The source of difficulty and subtopic is the existing ExamGoal archive. The compact groups in `lib/labels.json` store a topic, difficulty code (1 easy, 2 moderate, 3 hard), historical exclusion flag and space-delimited IDs. Unprefixed IDs are exact Main archive records. Prefixed 2026 scan and Advanced IDs are suggested matches. They require the same paper, subject, a normalised stem similarity of at least 80% using twice the longest common subsequence over the combined lengths, an 18-point lead over the runner-up and a unique match. These labels do not set answers or qualify a question for concept transfer. The 1,413 scan keyword sets in `../main-data/scan-terms.json` are OCR search aids loaded by the bank. The original question remains the reading copy. The preview and release must both serve the generated file.

The Main map covers all 54 broad Paper 1 units from the [2027 syllabus](https://jeemain.nta.nic.in/document/syllabus-2027/). Its counts are chapter associations with topic overrides for measuring instruments, kinetic theory and organic purification. Older archive flags and subject groupings do not verify individual syllabus eligibility. Review ambiguous items against the current bulletin.

Five distinct responses are needed before flagging a low-accuracy topic. With at least five usable times between 10 and 900 seconds, the chapter session uses the middle observation with a 60–360 second limit. Otherwise the default is 180 seconds. The calendar carries pending reviews over rest days, avoids duplicate scheduled review IDs, and stops at the exam date. Exact-test recovery uses up to five graded records, prioritising repeat misses and then time within each category. If all responses are correct and unflagged, it offers recall of the longest attempts.

The optional cursor field remembers a checked item while the older index still points to unfinished work. The separate review key is `wtfish.resume.v1.review`. Rough work is stored as strokes under `wtfish.pad.v1.<id>`. The practice log can also store confidence, challenge summaries and the particular question that earned a transfer pass. Shared links contain none of these details. A later guess flag revokes credit on that question. The personal records and drawings depend on browser storage. They cannot follow the student across devices automatically.

### Revision sheets and worked-solution coverage

The 130 recall cards in `lib/learning.ts` use subject-specific unit numbers from `lib/catalogue.ts`. At least two prompts and one worked practice question are required per unit. The 37 curated concept groups have 152 distinct linked questions. Keep saved titles stable. A card may link to its broad Main unit without being eligible for concept transfer. The unit practice link opens the question bank with the worked-only filter enabled.

Self-ratings are recorded under the optional `recall` property of the local practice log, keyed by card title. The schedule uses local calendar day numbers. Difficult cards are due the next day. A first independent recall starts at three days. Subsequent due successes extend the interval to seven, fourteen and thirty days. Reviewing early cannot advance the due date. Ratings never alter question scores or count as independent proof. The dashboard opens the first subject with due cards. The print sheet uses the current subject and filters.

The six partial online paper sets in 2014 and 2015 now include local explanations or discrepancy notes for all 226 available questions. The 185 new solutions retain aligned source links. Four questionable items receive explicit review notes instead of a worked-solution badge. Original keys, IDs and test history are unchanged. Test coverage verifies key binding and presentation. Further independent academic review remains necessary.

The question bank computes its coverage totals from the current index. External-only records can display broader unit prompts alongside the source. For unassigned chapters, `lib/recapTopics.json` suggests a unit only where four or more exact Main tags within the same subject and topic point to a single unit. These suggestions do not enter the syllabus map or proof scheduling. Unknown topics offer manual unit selection.
