# JEE Main coverage

The release builder hashes the frozen base bank, applies the answer supplement and adds January 2026 before generating the live assets. Run `node --test --test-concurrency=1 wtfish-deploy/main-update.test.cjs wtfish-deploy/discovery.test.cjs` from the project root.

## January 2026

Each shift in january.json lists the paper source, SHA-256 of the concatenated question graphics, omitted IDs and rows. Row fields are paper position, NTA question ID, subject, displayed option IDs, accepted NTA option IDs or numerical values, and JPEG byte lengths (stem first, then choices). Only the question and choice images are in the .bin files. No candidate responses or page headers are included. The build expands these into individual static JPEGs for lazy loading. Treat IDs as strings. A different copy of a paper may have a different option order.

Nine dropped items and one unrestricted item are omitted, consistent with April. Sets are practice selections. Individual images keep their original formulas. Suggested chapters are assigned separately by question ID for both 2026 sessions.

## Historical keys

Each keys.json record contains the original question ID, evidence category and accepted answers. Archive means a PYQ Studio record matched by ID, session, year and subject. Review covers separate investigation, including official keys, additional paper keys and checks against the actual question and choices. See credits.txt. These are not all independently NTA-certified. For example, the prism problem m9e5j3sx maps to NTA ID 603421274, key 45. A null key is allowed only for the retained NTA drop from 16 March 2021, evening (Hindi ID 8643512186, English ID 8643512276). Do not reuse an option letter from a shuffled paper.

## Coverage audit

coverage.csv compares all represented shifts with the source archive or 2026 paper. The size flag uses 75 questions for 2020 and 2025–26, and 90 otherwise. It identifies possible gaps, not proof of a missing or officially dropped question. Entirely absent historical shifts cannot be inferred from record counts. Never pad a set or remove existing IDs to match an expected size. Three older records excluded by the original importer have repeated option text. Eleven other older exclusions are marked bonus in the source archive. Some 2014 and 2015 labels contain very few questions.

## Practice coverage update

chapters26.json groups January and April IDs by subject and suggested primary chapter. The release builder requires one tag per record and checks subject membership. The 2026 page and the all-year chapter index derive their totals from the same rows as practice. To link to a chapter, use the subject and chapter parameters with an optional year of 2026.

supplement.json includes the SHA-256 of supplement.bin, its ordered WebP file lengths, and rows in the form [id, paper, subject, chapter, accepted letter, stem, A, B, C, D]. The source revision and license are in credits.txt. The supplement only appends new IDs to the six 2014 and 2015 online sets. It retains the source choice order and uses that same edition's key. Other paper copies may shuffle choices. Review flags in review.csv cover skipped candidates and are separate from the older counts in coverage.csv. The source column of coverage.csv includes accepted supplemental records. It does not count unimported candidates as part of the bank.

For review, check the practice key and complete choices against the source before adding a candidate. The broken flag is conservative and includes suspect formula notation. The mismatch flag means the text match with the other paper copy was weak. Neither flag proves that a question was officially dropped.
