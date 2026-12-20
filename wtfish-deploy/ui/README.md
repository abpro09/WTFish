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
