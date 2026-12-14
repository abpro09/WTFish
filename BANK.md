# WTFish question bank pilot

This branch extends the existing Next.js application. The original paper JSON files, saved questions and archive routes stay in place. The new bank uses PostgreSQL and requires no remote question player. Existing archive entries can still open PyqHub. Keep the pilot private pending editorial, security and deployment review.

## Staging

1. Identify the production revision in the hosting console. The baseline used here is b7f48e93fcb0bb0772999a256d4f36e973a041f3. Verify the production project and domain bindings before any promotion. Do not connect a staging branch to the production database.
2. Back up the current deployment, question files, media, database and configuration. Restore into an isolated environment and compare counts and hashes. Keep database exports and secrets out of Git.
3. Use Node 24 and npm ci. Run npm run bank for a read-only inventory and npm run test:bank for disposable database tests. The 20,000 test records exist only during a capacity test.
4. Provision a dedicated, private PostgreSQL database. Set WTFISH_DATABASE_URL in the shell and hosting secret store. Run npm run bank -- --init --stage once under a migration account. The schema is fish. Stage is insert-only, preserves IDs and skips existing keys. Grant the runtime role only the required access to this schema. Do not expose the schema via a public data API.
5. Configure WTFISH_ORIGIN with the exact HTTPS origin, without a trailing slash, at build and runtime. For local testing use http://127.0.0.1:3000. Run npm run build then npx next start. The homepage link is rendered at build time. Keep both variables unset outside the pilot.
6. Register a dedicated operator on /questions in the private environment. After verifying the user's identity and ID, a database owner can promote that specific account with a parameterised UPDATE fish.users SET admin=true WHERE id=$1. No shared admin password is provided.
7. Open /admin to review records. Confirm source, rights, image completeness, chapter, topic, difficulty, answer and scoring. Check the original wording against the source. Verify explanations separately. Select Publish only after review. Earlier versions are retained in fish.revisions. Saving a draft unpublishes that bank ID for new attempts. Old static routes have their own data.
8. Test /questions with two separate accounts. Check history, expiry, bookmarks, permissions, filters, offline image dependencies and timed answers. Configure gateway rate limits, database backups, retention, monitoring, account recovery and production security review before public access. Test rollback by redeploying the previous application version without dropping the database.

## Imports

Upload a JSON array or CSV with header names matching lib/bank/model.ts. Use JSON cells with escaped quotes for question_value, options and practice_answer. Split files to keep each encoded HTTP request below 4 MB. For option answers use letter keys. For multiple answers set multiple to true. Numerical keys accept number, range and any_of. Use the upload path returned by the admin PNG uploader for img_url. A file preview checks the batch before insertion. An existing ID is skipped. Duplicate detection compares normalized content and sorted options. Changes in transcription or figures can conceal duplicates.

A minimal JSON shape for editing follows. Replace all example values before review.

```json
[{
  "id":"source-paper-unique-id","qid":"source-id","question_number":1,
  "exam":"JEE Main","year":2024,"paper":"27 Jan · Shift 1",
  "subject":"Physics","chapter":"","topic":"","difficulty":"",
  "source":"Source document and page","rights":"",
  "question_value":{"text":"Replace with approved text","img_url":null},
  "options":{"A":"First choice","B":"Second choice"},
  "practice_answer":{"kind":"option","value":["A"]},
  "solution":"","correct":4,"wrong":-1
}]
```

## Limits

All imported rows start as drafts. No new redistribution rights are implied by public availability. The 35 legacy Advanced questions may overlap other papers. Inspect the two missing keys and 111 external-image records. Archive entries count papers, not questions. Complete paper coverage, official section limits and partial-credit rules need reconciliation before representing a practice score as an official exam score. Existing browser bookmarks remain available separately. New attempts use the latest saved responses at the deadline, with finalization on the next request. Recent analytics cover the latest 100 attempts. A full independent rollout still requires authorised content, editorial review and migration of legacy routes.

## Original paper registration

The dashboard counts published questions once per unique normalized fingerprint. It counts a complete paper only when every approved question version remains published. A paper references a list of IDs in original exam order. The same approved question can appear in multiple sessions without creating another question. The original source and official question count require manual confirmation. Do not submit a manifest for reconstructed sets or mock exams.

Use the admin panel to register one JSON object per session. Provide exam (JEE Main or JEE Advanced), date (YYYY-MM-DD), session (Shift 1, Shift 2, Single session, Paper 1 or Paper 2), minutes, expected (official question count), officialSource (public attribution), permissionReference (internal evidence reference), originalChecked (boolean true after checking) and ids (ordered array of published bank IDs). This is an editorial declaration. The software cannot establish copyright or paper authenticity by itself.

To correct a paper, withdraw its session ID, then register the corrected manifest. Session IDs follow JEE-Main-YYYY-MM-DD-Shift-1 or JEE-Advanced-YYYY-MM-DD-Paper-2. A withdrawn paper stops accepting attempts. Already started attempts retain their snapshots. Review any linked papers again after changing the question version. Keep the attribution for every asset. Only use authorised diagrams stored with the project. Do not count third-party player listings, uncategorised legacy sets, or synthetic capacity fixtures as hosted papers.

Run the schema initializer again in staging when upgrading from the bank pilot to add the paper registry and availability view. Set WTFISH_SINGLE_CONNECTION=1 for local single-connection database emulators.
