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
