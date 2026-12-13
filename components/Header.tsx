import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Jee } from "@/lib/examInfo";

export default function Header() {
  return (
    <header className="relative isolate overflow-hidden border-b border-white/10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,#281545_0%,transparent_65%)]" />
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="text-lg font-bold tracking-tight text-white">
          WTFish<span className="text-violet-300">.site</span>
        </Link>
        <a href="#papers" className="text-sm font-medium text-zinc-300 hover:text-white">Paper library</a>
      </div>
      <div className="mx-auto max-w-5xl px-5 pb-16 pt-12 text-center sm:pb-24 sm:pt-20">
        <h1 className="bg-gradient-to-br from-white via-violet-100 to-violet-400 bg-clip-text text-5xl font-bold leading-[1.08] tracking-tight text-transparent sm:text-7xl">
          Prepare. Practice. Perform.
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-7 text-zinc-300 sm:text-lg">
          Attempt JEE Main previous-year papers in a timed computer-based test.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/mock-test/${Jee[0].RedirectValue}`} className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500">
            Start Practising <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <a href="#papers" className="inline-flex items-center rounded-lg border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">Explore Papers</a>
        </div>
      </div>
    </header>
  );
}
