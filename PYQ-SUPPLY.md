# WTFish • JEE question bank

## Draft enquiry for content providers

Subject — Licence and structured export for JEE previous-year papers on WTFish.site

Hello,

We are seeking 15,000–20,000 distinct, authentic JEE Main B.E./B.Tech and JEE Advanced questions from 2013 onwards. Our target is 250–300 original sessions where available. Please quote only for material you can document and license. Exclude reconstructed, simulated, translated duplicates and model questions.

Please send a coverage table by exam, year, date, shift, paper and subject. Include original question IDs, the source paper, question sequence, chapter, final and revised keys, withdrawn items, scoring rules and completeness for each paper. Please supply one complete sample paper for checking, including diagrams, before we commit.

Can you grant written permission for independent hosting, question-level extraction, typesetting, search, timed tests, mixing questions from different papers, answer review and display of figures and solutions on our public site? Please identify which rights you hold, exclusions, required credits, commercial restrictions, permitted territories, fees, licence term and renewal arrangements.

We prefer JSON with LaTeX, original diagrams supplied separately, and answer keys linked to the corresponding question IDs. Please confirm the total after removing duplicates and any restrictions on public browser delivery of data.

Regards,
WTFish.site

## Publishing guide

1. Compare the supplied session list and final keys with the exam authorities. Verify licensing evidence separately. A supplier claim or a verified flag alone does not establish rights. Keep private contracts out of the public folder.
2. Open /chapter-test and choose Papers & mix. The import panel accepts JSON arrays up to 25,000 rows and 100 MB per file. This saves to IndexedDB in the current browser. Keep a separate original export. The parser cannot turn a PDF into structured data.
3. For shared use only when the licence allows public downloads, provide public/approved-pyqs.json at deployment and build with NEXT_PUBLIC_WTFISH_PYQS=enabled. The JSON is publicly readable including answer keys, source references and permission labels. Use non-sensitive references only. The file is ignored by Git. Never use this route for a restricted or confidential dataset.
4. Check counts and review conflicts before enabling a release. Matching text and sorted options are deduplicated, even when a question was repeated in another session. Confirm any missing numbers before claiming a full paper. The built-in archive and imported sets may use different labels. Reconcile aliases upstream.
5. Keep original ordering and scoring evidence. The study room uses +4, −1, 0 and exact option sets. No official partial-credit or optional-section rules are implied. The previous-year archive remains separate. For local progress, use the same browser and origin. A changed ID cannot restore an old response.

## Text import contract

Each item carries the following fields. Use stable paper labels. Only submit questions with complete stems and fully usable options. Exclude anything depending on a missing figure, table, passage or option image. Retain separate original media for later integration.

| Key | Value |
| --- | --- |
| exam | JEE Main or JEE Advanced |
| year | Integer from 2013 through the current year |
| paper | Date and shift for Main, or Paper 1 or Paper 2 for Advanced |
| number | Integer from 1 to 250, unique across all subjects in this session |
| subject | Physics, Chemistry or Mathematics |
| chapter | Reviewed chapter name |
| text | Stem, including any shared passage, with LaTeX delimiters where needed |
| options | Four non-empty strings in A–D order, omitted for numerical items |
| answer | Letter, array of correct letters, number, or inclusive two-number interval for numerical items |
| source | Traceable original paper reference with question ID or page |
| permission | Non-confidential licence reference |
| verified | Boolean true after human verification |

## Checks

Run node --import tsx tests/pyqBank.test.ts and node --import tsx tests/studyLog.test.ts in a development environment with tsx installed. The 20,000 parser fixtures are ephemeral. No question text from test fixtures is included in the production bank.
