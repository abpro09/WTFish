import { suggest } from "./autoChapter";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";
import { paperCatalog, paperTitle } from "./paperCatalog";
import { chapterTags } from "./chapterTags";
import {
  getSubject,
  isTextOnly,
  subjects,
  type PaperQuestion,
} from "./mockExam";
import { practiceAnswer } from "./practiceAnswer";
import type { TaggedQuestion } from "../components/ChapterTestBuilder";

export async function localPapers() {
  const result = await Promise.all(
    paperCatalog.map(async (p) => {
      if ((p.exam !== "JEE Main" && p.exam !== "JEE Advanced") || !p.year)
        return [];
      const exam = p.exam;
      const tags = chapterTags[p.slug] ?? [];
      const raw: PaperQuestion[] = JSON.parse(
        await readFile(
          join(process.cwd(), "public", "sqp", p.slug + ".json"),
          "utf8",
        ),
      );
      const rows: TaggedQuestion[] = [];
      for (const q of raw) {
        const key = practiceAnswer(q);
        if (
          !key ||
          key.kind === "bonus" ||
          (!isTextOnly(q) && exam === "JEE Main")
        )
          continue;
        const values = [q.question_value, ...Object.values(q.options || {})];
        let missing = false;
        for (const v of values) {
          if (typeof v === "string") continue;
          if (v.img_url || !v.text?.trim()) {
            missing = true;
            break;
          }
          for (const token of v.text.match(/\[(?:P?FIG)_[A-Z0-9]+\]/g) || []) {
            const path = v.figures?.[token.slice(1, -1)];
            if (!path?.startsWith("/jee-advanced/") || path.includes("..")) {
              missing = true;
              break;
            }
            try {
              await access(join(process.cwd(), "public", path));
            } catch {
              missing = true;
            }
          }
        }
        if (missing) continue;
        const subject = getSubject(q);
        if (!subjects.includes(subject)) continue;
        const manual = tags.find(
          (t) => t.subject === subject && t.numbers.includes(q.question_number),
        )?.chapter;
        const hint = manual
          ? undefined
          : suggest(subject, q.question_value.text || "");
        const chapter = manual || hint || "Mixed · chapter unassigned";
        const id = p.slug + ":" + q.question_number;
        rows.push({
          id,
          suggested: !!hint,
          exam,
          chapter,
          paper: paperTitle(p),
          question: {
            ...q,
            subject,
            source: q.source || paperTitle(p) + " · Q" + q.question_number,
            bank: { id, exam, year: p.year, chapter },
          },
        });
      }
      return rows;
    }),
  );
  return result.flat();
}
