import { paperCatalog, paperTitle } from "@/lib/paperCatalog";
import Link from "next/link";
import { localPapers } from "@/lib/localPapers";
import { subjects } from "@/lib/mockExam";
export default async function ExamList() {
  const rows = await localPapers();
  const cards = [
    [
      "/pyqs",
      "Question bank",
      rows.length.toLocaleString("en-US") + " questions",
      "Choose individual questions, preview diagrams and save your own paper.",
    ],
    [
      "/paper-archive",
      "Previous papers",
      new Set(rows.map((r) => r.paper)).size + " sets",
      "Browse by year and shift or mix three subjects. Some sets are partial.",
    ],
    [
      "/saved-questions",
      "Saved questions",
      "Your revision list",
      "Revisit bookmarked questions and check your answers.",
    ],
  ];
  return (
    <main id="papers" className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map(([url, name, count, detail]) => (
          <Link
            key={url}
            href={url}
            className="rounded-2xl border border-white/10 bg-white/5 p-6 hover:border-violet-400"
          >
            <span className="text-sm font-semibold text-teal-200">{count}</span>
            <h2 className="my-3 text-xl font-bold">{name} →</h2>
            <p className="text-sm leading-6 text-zinc-300">{detail}</p>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-zinc-400">
        Built-in questions ·{" "}
        {subjects
          .map(
            (s) =>
              s + " " + rows.filter((r) => r.question.subject === s).length,
          )
          .join(" · ")}
      </p>
      <details className="mt-10 text-zinc-300">
        <summary className="cursor-pointer">Other local exam sets</summary>
        <div className="mt-4 flex flex-wrap gap-4">
          {paperCatalog
            .filter((p) => !p.exam.startsWith("JEE"))
            .map((p) => (
              <Link
                key={p.slug}
                className="rounded-lg border border-white/20 px-4 py-3"
                href={"/mock-test/" + p.slug}
              >
                {paperTitle(p)}
              </Link>
            ))}
        </div>
      </details>
    </main>
  );
}
