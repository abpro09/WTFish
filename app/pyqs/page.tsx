import type { Metadata } from "next";
import ChapterTestBuilder from "@/components/ChapterTestBuilder";
import { localPapers } from "@/lib/localPapers";
export const metadata: Metadata = { title: "Question bank | WTFish.site" };
export default async function ChapterTestPage() {
  return <ChapterTestBuilder initialTab={1} bank={await localPapers()} />;
}
