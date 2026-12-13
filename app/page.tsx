import type { Metadata } from "next";
import ExamList from "@/components/ExamList";
import Header from "@/components/Header";
import Footer from "@/components/ui/footer";

export const metadata: Metadata = {
  title: "WTFish.site | JEE Main Mock Tests",
  description: "Practise JEE Main previous-year papers in a timed computer-based test.",
};

export default function Page() {
  return (
    <div className="min-h-screen bg-[#0d0b12] text-zinc-100">
      <Header />
      <ExamList />
      <Footer />
    </div>
  );
}
