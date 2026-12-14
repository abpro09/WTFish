import { readFileSync, readdirSync } from "node:fs";
import { chapterTags } from "../lib/chapterTags";
import { practiceAnswer } from "../lib/practiceAnswer";
import { getSubject, type PaperQuestion } from "../lib/mockExam";
import { paperCatalog } from "../lib/paperCatalog";
import { record } from "../lib/bank/model";
export function inventory() {
  return readdirSync("public/sqp")
    .filter((f) =>
      /^(\d+s[12]|advanced-\d+-p[12]|jee-advance-2023)\.json$/.test(f),
    )
    .flatMap((f) => {
      const slug = f.slice(0, -5),
        p = paperCatalog.find((x) => x.slug === slug),
        legacy = slug === "jee-advance-2023";
      const data: PaperQuestion[] = JSON.parse(
        readFileSync("public/sqp/" + f, "utf8"),
      );
      return data.map((q) => {
        const tag = chapterTags[slug]?.find((t) =>
          t.numbers.includes(q.question_number),
        );
        return record.parse({
          ...q,
          qid: q.qid || "Q" + q.question_number,
          id: slug + ":" + q.question_number + ":" + q.qid,
          paper: p?.label || "Legacy set",
          exam: p?.exam || "JEE Advanced",
          year: p?.year || 2023,
          subject: tag?.subject || q.subject || (legacy ? null : getSubject(q)),
          chapter: tag?.chapter,
          practice_answer: practiceAnswer(q),
          source:
            "public/sqp/" +
            f +
            " • " +
            (q.source || q.qid) +
            " • DATA_SOURCES.md",
        });
      });
    });
}
