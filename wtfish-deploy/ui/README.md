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
