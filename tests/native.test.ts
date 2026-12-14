import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { localPapers } from "../lib/localPapers";
async function run() {
  const qs = await localPapers();
  const papers = new Set(qs.map((r) => r.paper));
  assert(qs.length > 0 && papers.size > 0);
  assert(!/https?:\/\//i.test(JSON.stringify(qs)));
  for (const file of [
    "index",
    "pyqs",
    "chapter-test",
    "paper-archive",
    "saved-questions",
  ]) {
    const html = readFileSync(".next/server/app/" + file + ".html", "utf8");
    assert(
      !/pyqbox|pyqhub|jeehub\.vercel|<iframe|target="_blank"|(?:href|src)="(?:https?:)?\/\//i.test(
        html,
      ),
      file,
    );
    if (file === "pyqs")
      assert(html.includes("Add to test") && html.includes("Search questions"));
    if (file === "paper-archive")
      assert(html.includes("Take set") && html.includes("Mix three subjects"));
  }
  console.log("WTFish-only pages and assets passed", qs.length, papers.size);
}
void run();
