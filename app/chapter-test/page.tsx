import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import ChapterTestBuilder, { type TaggedQuestion } from "@/components/ChapterTestBuilder";
import { chapterTags } from "@/lib/chapterTags";
import { Jee } from "@/lib/examInfo";
import { getAnswerKey, getOptions, isTextOnly, type PaperQuestion } from "@/lib/mockExam";

export const metadata: Metadata = { title: "Create a Chapter Test | WTFish.site" };

export default async function ChapterTestPage() {
  const allPapers = await Promise.all(Object.entries(chapterTags).map(async ([slug, tags]) => {
    const raw = await readFile(join(process.cwd(), "public", "sqp", `${slug}.json`), "utf8");
    const paper: PaperQuestion[] = JSON.parse(raw);
    const questionsByNumber = new Map(paper.map((question) => [question.question_number, question]));
    const exam = slug === "jee-advance-2023" ? "JEE Advanced" : "JEE Main";
    const shift = Jee.find((entry) => entry.RedirectValue === slug)?.Title;
    const label = exam === "JEE Advanced" ? "JEE Advanced 2023" : `JEE Main 2024 · ${shift}`;
    return tags.flatMap(({ subject, chapter, numbers }) => numbers.flatMap((number): TaggedQuestion[] => {
      const question = questionsByNumber.get(number);
      if (!question || !isTextOnly(question) || getAnswerKey(question) === undefined) return [];
      // The old Advanced archive does not encode multiple correct choices reliably.
      if (exam === "JEE Advanced" && getOptions(question).length) return [];
      return [{
        id: `${slug}:${number}`,
        exam,
        chapter,
        question: {
          ...question, subject, source: `${label} · Original Q${number}`,
          bank: { id: `${slug}:${number}`, exam, year: exam === "JEE Main" ? 2024 : 2023, chapter },
        },
      }];
    }));
  }));
  return <ChapterTestBuilder bank={allPapers.flat()} />;
}
