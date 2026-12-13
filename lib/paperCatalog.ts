import { Jee } from "./examInfo";
import importedPapers from "./importedPapers.json";

export type PaperListing = {
  slug: string;
  exam: string;
  year: number | null;
  label: string;
  mode: "mock" | "practice";
  count?: number;
  edition?: "full" | "partial" | "practice-set";
  source?: string;
};

const legacyPracticeSets: PaperListing[] = [
  { slug: "neet-2023", exam: "NEET", year: 2023, label: "7 May", mode: "practice", edition: "partial" },
  { slug: "bitsat-2022", exam: "BITSAT", year: 2022, label: "Practice collection", mode: "practice", edition: "practice-set" },
  { slug: "comedk-2023", exam: "COMEDK", year: 2023, label: "Legacy collection", mode: "practice", edition: "practice-set" },
  { slug: "mht-cet-2023", exam: "MHT-CET", year: 2023, label: "Legacy collection", mode: "practice", edition: "practice-set" },
];

export const paperCatalog: PaperListing[] = [
  ...Jee.map((paper): PaperListing => ({
    slug: paper.RedirectValue,
    exam: "JEE Main",
    year: 2024,
    label: `${paper.RedirectValue.startsWith("1s") ? "1 Feb" : paper.RedirectValue.slice(0, 2) + " Jan"} · Shift ${paper.Day ? 1 : 2}`,
    mode: "mock",
    edition: "partial",
  })),
  ...importedPapers.map((entry): PaperListing => {
    const edition = entry.edition === "partial" || entry.edition === "practice-set" ? entry.edition : "full";
    return { ...entry, edition, mode: entry.mode === "mock" ? "mock" : "practice" };
  }),
  ...legacyPracticeSets,
];

export function paperTitle(paper: Pick<PaperListing, "exam" | "year" | "label">) {
  return [paper.exam, paper.year].filter(Boolean).join(" ") + " · " + paper.label;
}
