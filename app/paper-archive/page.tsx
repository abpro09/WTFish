import type { Metadata } from "next";
import Link from "next/link";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import PaperDirectory from "@/components/PaperDirectory";
import { archivePapers } from "@/lib/sourceCatalog";

export const metadata: Metadata = { title: "Exam Paper Library | WTFish.site" };

export default async function PaperArchivePage() {
  const papers = await Promise.all(archivePapers.map(async (paper) => {
    if (!paper.local || paper.local.count) return paper;
    const path = join(process.cwd(), "public", "sqp", `${paper.local.slug}.json`);
    const questions = JSON.parse(await readFile(path, "utf8"));
    return { ...paper, local: { ...paper.local, count: questions.length } };
  }));

  return (
    <main className="min-h-screen bg-[#0d0b12] px-5 py-8 text-zinc-100">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-semibold text-violet-300">Back to home</Link>
        <h1 className="mt-5 text-3xl font-bold">Exam paper library</h1>
        <nav aria-label="More practice" className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-violet-300">
          <Link href="/pyqs" className="underline">PYQBox · 193 papers</Link>
          <Link href="/chapter-test" className="underline">Create a chapter test</Link>
          <Link href="/saved-questions" className="underline">Saved questions</Link>
        </nav>
        <PaperDirectory papers={papers} />
      </div>
    </main>
  );
}
