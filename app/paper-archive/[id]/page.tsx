import Link from "next/link";
import { notFound } from "next/navigation";

import { paperTitle } from "@/lib/paperCatalog";
import { archivePapers, sourcePlayerUrl, type SourcePlayerMode } from "@/lib/sourceCatalog";

export default function SourcePaperPage({ params, searchParams }: {
  params: { id: string };
  searchParams: { mode?: string };
}) {
  const paper = archivePapers.find(({ sourceId }) => sourceId === params.id);
  if (!paper?.sourceId) notFound();
  const mode: SourcePlayerMode = searchParams.mode === "mock-test" ? "mock-test" : "practice";
  const otherMode = mode === "practice" ? "mock-test" : "practice";
  const title = paperTitle(paper);
  const url = sourcePlayerUrl(paper.sourceId, mode);

  return (
    <main className="flex min-h-screen flex-col gap-4 bg-[#0d0b12] px-3 py-4 text-zinc-100 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/paper-archive" className="text-sm font-semibold text-violet-300 hover:underline">Back to papers</Link>
          <h1 className="mt-2 text-xl font-bold sm:text-2xl">{title}</h1>
          <p className="mt-1 text-sm text-zinc-400">Hosted by PyqHub</p>
        </div>
        <nav aria-label="Paper actions" className="flex flex-wrap gap-4 text-sm font-semibold text-violet-300">
          <Link href={`/paper-archive/${paper.id}?mode=${otherMode}`} className="hover:underline">
            {otherMode === "practice" ? "Switch to practice" : "Switch to timed test"}
          </Link>
          <a href={url} target="_blank" rel="noopener noreferrer" className="hover:underline">Open on PyqHub</a>
        </nav>
      </header>
      <iframe
        key={mode}
        title={`${title} · ${mode === "practice" ? "Practice" : "Timed test"} on PyqHub`}
        src={url}
        sandbox="allow-same-origin allow-scripts"
        referrerPolicy="no-referrer"
        className="min-h-[70vh] w-full flex-1 rounded-xl border border-white/15 bg-[#14111c]"
      />
    </main>
  );
}
