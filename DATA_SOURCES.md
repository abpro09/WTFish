# Question bank sources

The original JeeHub papers stay in `public/sqp`. See the project's MIT license for JeeHub code.

The English JEE Advanced 2017–2026 practice papers are adapted from **propar2750, JEE Advanced 2017–2026**, revision `a6960d6a2fef58622bd98781533f990ad9187601`. The dataset applies the MIT license to its transcriptions, structure and annotations. The original exam questions, answer keys and figures are the work of the organising IITs.

Dataset source: https://huggingface.co/datasets/propar2750/jee-advanced

The import reformats each question for the practice player, keeps its source numbering in the question label and places figures under `public/jee-advanced`. The upstream source notes that most transcriptions were checked by automated comparisons or models. The site uses untimed answer checking for these papers.

To add a reusable paper, put its questions in `public/sqp/<slug>.json` and add the exam, year, display label, mode and question count to `lib/importedPapers.json`. Use the question types in `lib/mockExam.ts`. Add chapter mappings in `lib/chapterTags.ts` using the paper slug and original question numbers. Keep answer provenance and asset permissions with the source files.

## PyqHub catalog

The paper library includes the 253 public paper listings from [PyqHub](https://jeehub.vercel.app/home).
`lib/sourcePapers.json` records exam metadata and the identifiers for PyqHub’s public practice and timed-test pages.
WTFish opens those pages in an embedded player and offers a direct link. The player loads the questions, scoring and history from PyqHub.
Where a catalog entry matches an existing WTFish paper, the library includes the local practice option on the same row.

## NEET practice papers

NEET UG 2024 booklet T3 and 2025 booklet 45 use question images from the [Reja1/jee-neet-benchmark dataset](https://huggingface.co/datasets/Reja1/jee-neet-benchmark/tree/f67a7321af70f7dde75a6fb4cad22475a65d881d), which labels its dataset MIT. Original questions and figures are credited to the National Testing Agency. The local answer checks use NTA’s revised final key dated 26 July 2024 for booklet T3 and the final 2025 key for booklet 45.
