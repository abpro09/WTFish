"use client";

import Link from "next/link";
import { useState } from "react";

import MockExam from "@/components/MockExam";
import { subjects, type PaperQuestion, type Subject } from "@/lib/mockExam";

export type TaggedQuestion = {
  id: string;
  exam: "JEE Main" | "JEE Advanced";
  chapter: string;
  question: PaperQuestion & { subject: Subject };
};

const field = "mt-2 block w-full rounded-md border border-white/20 bg-[#191424] px-3 py-2 text-white [color-scheme:dark]";

export default function ChapterTestBuilder({ bank }: { bank: TaggedQuestion[] }) {
  const [exam, setExam] = useState<TaggedQuestion["exam"]>("JEE Main");
  const [subject, setSubject] = useState<Subject>("Physics");
  const [pickedChapters, setPickedChapters] = useState<string[]>([]);
  const [count, setCount] = useState("10");
  const [minutes, setMinutes] = useState("20");
  const [test, setTest] = useState<{ questions: PaperQuestion[]; minutes: number }>();

  const subjectQuestions = bank.filter((record) => record.exam === exam && record.question.subject === subject);
  const chapterCounts = new Map<string, number>();
  const uniqueQuestions = new Map<string, TaggedQuestion>();
  for (const record of subjectQuestions) {
    if (uniqueQuestions.has(record.id)) continue;
    uniqueQuestions.set(record.id, record);
    chapterCounts.set(record.chapter, (chapterCounts.get(record.chapter) ?? 0) + 1);
  }
  const candidates = Array.from(uniqueQuestions.values()).filter((record) => pickedChapters.includes(record.chapter));
  const requestedCount = Math.min(Number(count), candidates.length);
  const requestedMinutes = Number(minutes);
  const valid = Number.isInteger(requestedCount) && requestedCount > 0 &&
    Number.isInteger(requestedMinutes) && requestedMinutes >= 1 && requestedMinutes <= 180;

  function createTest() {
    if (!valid) return;
    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const other = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[other]] = [shuffled[other], shuffled[i]];
    }
    setTest({
      minutes: requestedMinutes,
      questions: shuffled.slice(0, requestedCount).map(({ question }, i) => ({ ...question, question_number: i + 1 })),
    });
  }

  if (test) {
    return <MockExam title={`${exam} · ${subject} chapter test`} questions={test.questions} minutes={test.minutes} onBack={() => setTest(undefined)} />;
  }

  return (
    <main className="min-h-screen bg-[#0d0b12] px-5 py-8 text-zinc-100">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-semibold text-violet-300">Back to home</Link>
        <h1 className="mt-5 text-3xl font-bold">Create a chapter test</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-300">Choose an exam, a subject, and one or more chapters. The questions are shuffled each time you build a test.</p>
        <form className="mt-6 space-y-5 rounded-xl border border-white/10 bg-[#14111c] p-5 sm:p-6" onSubmit={(event) => { event.preventDefault(); createTest(); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="chapter-exam" className="text-sm font-semibold">Exam</label>
              <select id="chapter-exam" className={field} value={exam} onChange={(event) => {
                setExam(event.target.value as TaggedQuestion["exam"]);
                setPickedChapters([]);
              }}>
                <option>JEE Main</option>
                <option>JEE Advanced</option>
              </select>
            </div>
            <div>
              <label htmlFor="chapter-subject" className="text-sm font-semibold">Subject</label>
              <select id="chapter-subject" className={field} value={subject} onChange={(event) => {
                setSubject(event.target.value as Subject);
                setPickedChapters([]);
              }}>
                {subjects.map((name) => <option key={name}>{name}</option>)}
              </select>
            </div>
          </div>
          <fieldset className="min-w-0">
            <legend className="text-sm font-semibold">Chapters</legend>
            {chapterCounts.size > 0 ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {Array.from(chapterCounts.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([chapter, available]) => (
                  <label key={chapter} className="flex min-w-0 cursor-pointer items-start gap-2 rounded-md border border-white/15 px-3 py-2 text-sm">
                    <input type="checkbox" className="mt-0.5 shrink-0 accent-violet-500" checked={pickedChapters.includes(chapter)} onChange={(event) => {
                      const checked = event.target.checked;
                      setPickedChapters((previous) => checked ? [...previous, chapter] : previous.filter((name) => name !== chapter));
                    }} />
                    <span className="flex-1">{chapter}</span>
                    <span className="text-zinc-400">{available}</span>
                  </label>
                ))}
              </div>
            ) : <p className="mt-2 text-sm text-zinc-300">No chapter-tagged questions are available for this selection.</p>}
          </fieldset>
          <div className="grid grid-cols-2 gap-4">
            <label className="text-sm font-semibold">
              Questions
              <input className={field} type="number" min={1} max={75} value={count} onChange={(event) => setCount(event.target.value)} required />
            </label>
            <label className="text-sm font-semibold">
              Time (minutes)
              <input className={field} type="number" min={1} max={180} value={minutes} onChange={(event) => setMinutes(event.target.value)} required />
            </label>
          </div>
          <p aria-live="polite" className="text-sm text-zinc-300">
            {candidates.length ? `${candidates.length} available · ${requestedCount} will be used` : "Select a chapter to see how many questions are available."}
          </p>
          <button type="submit" disabled={!valid} className="rounded-md bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50">
            Create test
          </button>
          <p className="text-xs leading-5 text-zinc-400">Current bank covers selected 2024 Main and 2023 Advanced questions that can be solved without diagrams. Both use practice scoring of +4, −1 and 0.</p>
        </form>
      </div>
    </main>
  );
}
