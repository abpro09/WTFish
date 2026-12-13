"use client";

import Link from "next/link";
import { useState } from "react";
import { paperTitle } from "@/lib/paperCatalog";
import type { ArchivePaper } from "@/lib/sourceCatalog";

const field = "mt-1.5 block w-full rounded-md border border-white/20 bg-[#191424] px-3 py-2 text-white [color-scheme:dark]";

export default function PaperDirectory({ papers }: { papers: ArchivePaper[] }) {
  const [exam, setExam] = useState("");
  const [year, setYear] = useState("");
  const [shift, setShift] = useState("");
  const [search, setSearch] = useState("");
  const exams = Array.from(new Set(papers.map((paper) => paper.exam)));
  const years = Array.from(new Set(papers.flatMap((paper) =>
    (!exam || paper.exam === exam) && paper.year !== null ? [paper.year] : []))).sort((a, b) => b - a);
  const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = papers.filter((paper) => {
    if (exam && paper.exam !== exam || year && String(paper.year) !== year) return false;
    if (shift && paper.shift !== shift) return false;
    const shiftTerms = paper.shift === "morning" ? "shift 1" : paper.shift === "evening" ? "shift 2" : "";
    const title = `${paperTitle(paper)} ${shiftTerms}`.toLowerCase();
    return words.every((word) => title.includes(word));
  });

  return (
    <section className="mt-6">
      <div className="grid gap-3 rounded-xl border border-white/10 bg-[#14111c] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_8rem_9rem_minmax(0,1.5fr)]">
        <div>
          <label htmlFor="paper-exam" className="text-sm font-semibold">Exam</label>
          <select id="paper-exam" className={field} value={exam} onChange={(event) => { setExam(event.target.value); setYear(""); setShift(""); }}>
            <option value="">All exams</option>
            {exams.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="paper-year" className="text-sm font-semibold">Year</label>
          <select id="paper-year" className={field} value={year} onChange={(event) => setYear(event.target.value)}>
            <option value="">All years</option>
            {years.map((value) => <option key={value}>{value}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="paper-shift" className="text-sm font-semibold">Shift</label>
          <select id="paper-shift" className={field} value={shift} onChange={(event) => setShift(event.target.value)}>
            <option value="">All shifts</option>
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
          </select>
        </div>
        <div>
          <label htmlFor="paper-search" className="text-sm font-semibold">Search papers</label>
          <input id="paper-search" type="search" placeholder="e.g. 2024 shift 2" className={field} value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </div>
      <p aria-live="polite" className="my-3 text-sm text-zinc-400">{matches.length} of {papers.length} papers and practice sets</p>
      {matches.length === 0 && <p className="mt-4 text-sm text-zinc-200">No papers match these filters.</p>}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {exams.map((name) => {
          const entries = matches.filter((paper) => paper.exam === name).sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
          if (!entries.length) return null;
          const groups = Array.from(new Set(entries.map((paper) => paper.year)));
          return (
            <section key={name} aria-label={name} className="rounded-xl border border-white/10 bg-[#14111c] p-5">
              <h2 className="mb-3 text-xl font-bold">{name}</h2>
              {groups.map((value, i) => {
                const group = entries.filter((paper) => paper.year === value);
                return (
                  <details key={`${value}:${Boolean(search || year || shift)}`} open={i === 0 || Boolean(search || year || shift)} className="border-t border-white/10 py-2">
                    <summary className="cursor-pointer font-semibold">{value ?? "Other years"} <span className="ml-1 text-xs font-normal text-zinc-400">({group.length})</span></summary>
                    <ul className="mt-1 grid divide-y divide-white/10">
                      {group.map((paper) => <PaperRow key={paper.id} paper={paper} />)}
                    </ul>
                  </details>
                );
              })}
            </section>
          );
        })}
      </div>
    </section>
  );
}

function PaperRow({ paper }: { paper: ArchivePaper }) {
  const { local, sourceId, label } = paper;
  const coverage = local?.edition === "partial" ? "Local partial paper" : local?.edition === "practice-set" ? "Local practice set" : undefined;
  const localUrl = local ? `/mock-test/${local.slug}` : undefined;
  const sourceUrl = sourceId ? `/paper-archive/${sourceId}` : undefined;
  const completeLocalPaper = local?.edition === "full";

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
      <div>
        <p>{label}</p>
        <p className="text-xs text-zinc-400">
          {[local?.count && `${local.count} local questions`, coverage, sourceUrl && !completeLocalPaper && "PyqHub player"].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 font-semibold text-violet-300">
        {sourceUrl && !completeLocalPaper && <>
          <Link href={`${sourceUrl}?mode=mock-test`} prefetch={false} aria-label={`Start timed test for ${label}`} className="hover:underline">Timed test</Link>
          <Link href={sourceUrl} prefetch={false} aria-label={`Practise ${label} on PyqHub`} className="hover:underline">Practise</Link>
        </>}
        {localUrl && local?.mode === "mock" && <Link href={localUrl} aria-label={`Start local timed mock for ${label}`} className="hover:underline">Local mock</Link>}
        {localUrl && <Link href={`${localUrl}?mode=practice`} aria-label={`Practise ${label} locally`} className="hover:underline">
          {sourceUrl && !completeLocalPaper ? "Local practice" : "Practise"}
        </Link>}
        {sourceUrl && completeLocalPaper && <Link href={`${sourceUrl}?mode=mock-test`} prefetch={false} aria-label={`Start timed test for ${label}`} className="hover:underline">Timed test</Link>}
      </div>
    </li>
  );
}
