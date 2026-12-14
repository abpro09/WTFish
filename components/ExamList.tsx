import Link from "next/link";
import ExamCard from "./ExamCard";
import { Jee, OtherExams } from "@/lib/examInfo";

export default function ExamList() {
  return (
    <main id="papers" className="mx-auto max-w-6xl space-y-10 px-5 py-12 sm:px-8">
      <nav aria-label="JEE practice" className="flex flex-wrap gap-3">
        {process.env.WTFISH_DATABASE_URL && process.env.WTFISH_ORIGIN && <Link href="/questions" className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-violet-950">Question library & dashboard</Link>}
        <Link href="/chapter-test" className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500">Create a chapter test</Link>
        <Link href="/paper-archive" className="rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Browse papers</Link>
        <Link href="/saved-questions" className="rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Saved questions</Link>
      </nav>
      <section aria-labelledby="jee-papers">
        <h2 id="jee-papers" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">JEE Main 2024</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Jee.map((paper) => <ExamCard key={paper.RedirectValue} {...paper} />)}
        </div>
      </section>
      <section aria-labelledby="other-papers">
        <h2 id="other-papers" className="text-xl font-bold tracking-tight text-white">Other practice papers</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OtherExams.map((paper) => <ExamCard key={paper.RedirectValue} {...paper} />)}
        </div>
      </section>
    </main>
  );
}
