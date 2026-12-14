import type { Metadata } from "next";
import ChapterTestBuilder from "@/components/ChapterTestBuilder";
import { localPapers } from "@/lib/localPapers";
export const metadata: Metadata = { title: "JEE Study Room | WTFish.site" };
export default async function ChapterTestPage() {
  return <ChapterTestBuilder bank={await localPapers()} />;
}
