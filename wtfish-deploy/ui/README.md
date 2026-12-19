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
