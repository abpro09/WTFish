import { redirect } from "next/navigation";
import legacy from "@/lib/sourcePapers.json";
import { paperCatalog, paperTitle } from "@/lib/paperCatalog";
export default function LegacyPaper({ params }: { params: { id: string } }) {
  const slug = legacy.find((p) => p.id === params.id)?.localSlug ?? params.id;
  const paper = paperCatalog.find((p) => p.slug === slug);
  if (paper?.exam.startsWith("JEE "))
    redirect("/paper-archive?set=" + encodeURIComponent(paperTitle(paper)));
  if (paper) redirect("/mock-test/" + paper.slug);
  redirect("/paper-archive");
}
