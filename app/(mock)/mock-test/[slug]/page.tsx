"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import MockExam from "@/components/MockExam";
import PracticePaper from "@/components/PracticePaper";
import { chapterTags } from "@/lib/chapterTags";
import { getSubject, type PaperQuestion } from "@/lib/mockExam";
import { paperCatalog, paperTitle } from "@/lib/paperCatalog";

export default function Page({ params, searchParams }: {
  params: { slug: string };
  searchParams: { mode?: string };
}) {
  const practice = searchParams.mode === "practice";
  return <Paper key={`${params.slug}:${practice}`} slug={params.slug} practice={practice} />;
}

function Paper({ slug, practice }: { slug: string; practice: boolean }) {
  const [load, setLoad] = useState<{ questions: PaperQuestion[] } | { error: true } | null>(null);
  const [retry, setRetry] = useState(0);
  const paper = paperCatalog.find((entry) => entry.slug === slug);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPaper() {
      try {
        const response = await fetch(`/sqp/${encodeURIComponent(slug)}.json`, { signal: controller.signal });
        if (!response.ok) throw new Error("Paper unavailable");
        const data: PaperQuestion[] = await response.json();
        if (!Array.isArray(data) || !data.length) throw new Error("Empty paper");
        const tags = chapterTags[slug] ?? [];
        const title = paper ? paperTitle(paper) : "Paper practice";
        const questions = data.map((question) => {
          const originalNumber = question.question_number;
          const tag = tags.find(({ numbers }) => numbers.includes(originalNumber));
          return {
            ...question,
            subject: question.subject ?? tag?.subject ?? (paper?.exam === "JEE Main" ? getSubject(question) : undefined),
            source: question.source ?? `${title} · Original Q${originalNumber}`,
            bank: { id: `${slug}:${originalNumber}`, exam: paper?.exam ?? "Practice", year: paper?.year ?? null, chapter: tag?.chapter },
          };
        });
        if (!controller.signal.aborted) setLoad({ questions });
      } catch {
        if (!controller.signal.aborted) setLoad({ error: true });
      }
    }

    void loadPaper();
    return () => controller.abort();
  }, [slug, retry, paper]);

  if (!load || "error" in load) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
        {load ? (
          <div role="alert" className="rounded-xl border bg-white p-8 text-center">
            <h1 className="text-xl font-bold">Couldn’t load this paper</h1>
            <div className="mt-5 flex flex-wrap justify-center gap-4 text-sm font-semibold text-blue-800">
              <button onClick={() => { setLoad(null); setRetry((value) => value + 1); }}>Try again</button>
              <Link href="/paper-archive">Back to papers</Link>
            </div>
          </div>
        ) : <p role="status">Loading paper…</p>}
      </main>
    );
  }

  const title = paper ? paperTitle(paper) : "Paper practice";
  if (paper?.mode === "mock" && !practice) {
    return <MockExam title={title} questions={load.questions} allowTextOnly />;
  }
  return <PracticePaper title={title} questions={load.questions} />;
}
