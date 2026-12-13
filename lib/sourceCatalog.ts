import { paperCatalog, type PaperListing } from "./paperCatalog";
import sourcePapers from "./sourcePapers.json";

export type ArchivePaper = Pick<PaperListing, "exam" | "year" | "label"> & {
  id: string;
  shift?: "morning" | "evening";
  local?: Pick<PaperListing, "slug" | "mode" | "count" | "edition">;
  sourceId?: string;
};

const localBySlug = new Map(paperCatalog.map((paper) => [paper.slug, paper]));
const matchedSlugs = new Set(sourcePapers.map((paper) => paper.localSlug));
const datedShift = /\b(Morning|Evening) (?:Shift|Slot)\b/i;

export const archivePapers: ArchivePaper[] = [
  ...sourcePapers.map(({ id, exam, year, label, localSlug }): ArchivePaper => {
    const shift = datedShift.exec(label)?.[1].toLowerCase();
    return {
      id, exam, year, label, sourceId: id,
      shift: shift === "morning" || shift === "evening" ? shift : undefined,
      local: localSlug ? localBySlug.get(localSlug) : undefined,
    };
  }),
  ...paperCatalog.filter((paper) => !matchedSlugs.has(paper.slug)).map((paper) => ({
    id: paper.slug, exam: paper.exam, year: paper.year, label: paper.label, local: paper,
  })),
];

export const sourcePlayerModes = ["practice", "mock-test"] as const;
export type SourcePlayerMode = (typeof sourcePlayerModes)[number];

export function sourcePlayerUrl(id: string, mode: SourcePlayerMode) {
  return `https://jeehub.vercel.app/${mode}/${encodeURIComponent(id)}`;
}
