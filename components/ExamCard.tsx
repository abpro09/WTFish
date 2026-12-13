import { ArrowUpRight, Moon, Sun } from "lucide-react";
import Link from "next/link";

type ExamCardProps = {
  Title: string;
  RedirectValue: string;
  Day: boolean;
};

export default function ExamCard({ Title, RedirectValue, Day }: ExamCardProps) {
  const ShiftIcon = Day ? Sun : Moon;
  return (
    <Link href={`/mock-test/${RedirectValue}`} className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#14111c] px-4 py-4 hover:border-violet-400/60 hover:bg-[#1a1426]">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-400/10 text-violet-200">
        <ShiftIcon size={17} aria-hidden="true" />
      </span>
      <span className="flex-1 text-sm font-semibold text-zinc-100">{Title}</span>
      <ArrowUpRight size={17} aria-hidden="true" className="shrink-0 text-zinc-400 group-hover:text-violet-200" />
    </Link>
  );
}
