import { redirect } from "next/navigation";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { paperCatalog, paperTitle } from "@/lib/paperCatalog";
import type { PaperQuestion } from "@/lib/mockExam";
import PracticePaper from "@/components/PracticePaper";
export default async function Page({ params }: { params: { slug: string } }) {
  const paper = paperCatalog.find((p) => p.slug === params.slug);
  if (!paper) redirect("/paper-archive");
  if (paper.exam.startsWith("JEE "))
    redirect("/paper-archive?set=" + encodeURIComponent(paperTitle(paper)));
  const raw: PaperQuestion[] = JSON.parse(
    await readFile(
      join(process.cwd(), "public", "sqp", paper.slug + ".json"),
      "utf8",
    ),
  );
  const questions = raw
    .filter((q) => !JSON.stringify(q).match(/https?:\/\//i))
    .map((q) => ({
      ...q,
      bank: {
        id: paper.slug + ":" + q.question_number,
        exam: paper.exam,
        year: paper.year,
      },
    }));
  if (!questions.length) redirect("/paper-archive");
  return (
    <PracticePaper
      title={
        paperTitle(paper) + (questions.length < raw.length ? " · partial" : "")
      }
      questions={questions}
    />
  );
}
