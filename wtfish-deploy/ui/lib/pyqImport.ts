import type { TaggedQuestion } from "../components/ChapterTestBuilder";
import { subjects, type PaperQuestion, type PracticeAnswer } from "./mockExam";

const normalize = (s: string) => s.trim().replace(/\s+/g, " ");
function fingerprint(q: PaperQuestion) {
  const item = (v: string | PaperQuestion["question_value"]) =>
    normalize(typeof v === "string" ? v : v.text || "") +
    (typeof v === "string" ? "" : Object.values(v.figures || {}).join("|"));
  return JSON.stringify([
    item(q.question_value),
    Object.values(q.options || {})
      .map(item)
      .sort(),
  ]);
}
// Only accept data from an identified, authorised source. Provenance still needs human verification.
export function parseBank(input: unknown, existing: TaggedQuestion[]) {
  if (!Array.isArray(input) || !input.length || input.length > 25000)
    throw Error("Choose a JSON array of 1–25,000 PYQ rows.");
  const ids = new Set(existing.map((q) => q.id));
  const hashes = new Set(existing.map((q) => fingerprint(q.question)));
  const rows: TaggedQuestion[] = [];
  let duplicates = 0;
  for (let i = 0; i < input.length; i++) {
    const r = input[i];
    const invalid = (field: string): never => {
      throw Error(
        "Row " + (i + 1) + " · Check " + field + ". No records imported.",
      );
    };
    const field = (k: string, max = 200) => {
      const v = r?.[k];
      if (typeof v !== "string" || !v.trim() || v.length > max) invalid(k);
      return v.trim() as string;
    };
    const exam = field("exam"),
      subject = r?.subject,
      year = r?.year,
      n = r?.number;
    if (exam !== "JEE Main" && exam !== "JEE Advanced") return invalid("exam");
    if (!subjects.includes(subject)) invalid("subject");
    if (
      !Number.isInteger(year) ||
      year < (exam === "JEE Advanced" ? 2007 : 2013) ||
      year > new Date().getFullYear()
    )
      invalid("year");
    if (!Number.isInteger(n) || n < 1 || n > 250) invalid("number");
    const chapter = normalize(field("chapter")),
      label = normalize(field("paper")),
      source = field("source", 1000);
    const rights = field("permission", 500);
    if (
      /^(no|none|false|pending|unknown|n\/a|tbd)$/i.test(rights) ||
      r.verified !== true
    )
      invalid("verification and permission");
    const paper = exam + " " + year + " · " + label;
    const id = "pyq:" + encodeURIComponent(paper.toLowerCase()) + ":" + n;
    const text = field("text", 30000);
    const opts = r.options ?? [];
    if (
      !Array.isArray(opts) ||
      (opts.length !== 0 && opts.length !== 4) ||
      opts.some(
        (x: unknown) => typeof x !== "string" || !x.trim() || x.length > 6000,
      ) ||
      new Set(opts.map(normalize)).size !== opts.length
    )
      invalid("four distinct options or a numerical question");
    if (r.image || r.figures || /\[(P?FIG)_/.test(text + opts.join(" ")))
      invalid("figure-dependent item (text-only import)");
    let answer: PracticeAnswer;
    if (opts.length) {
      const keys = typeof r.answer === "string" ? [r.answer] : r.answer;
      if (
        !Array.isArray(keys) ||
        !keys.length ||
        keys.some((k) => typeof k !== "string" || !/^[ABCD]$/.test(k)) ||
        new Set(keys).size !== keys.length
      )
        invalid("option letters");
      answer = { kind: "option", value: keys };
    } else if (Number.isFinite(r.answer))
      answer = { kind: "number", value: r.answer };
    else if (
      Array.isArray(r.answer) &&
      r.answer.length === 2 &&
      r.answer.every(Number.isFinite) &&
      r.answer[0] <= r.answer[1]
    )
      answer = { kind: "range", min: r.answer[0], max: r.answer[1] };
    else return invalid("numeric key or interval");
    const question: TaggedQuestion["question"] = {
      qid: id,
      question_number: n,
      subject,
      source: paper + " · Q" + n + " · " + source,
      question_value: { text, img_url: null },
      options: Object.fromEntries(
        opts.map((x: string, j: number) => ["ABCD"[j], x]),
      ),
      practice_answer: answer,
      multiple: answer.kind === "option" && answer.value.length > 1,
      bank: { id, exam, year, chapter },
    };
    const hash = fingerprint(question);
    if (hashes.has(hash)) {
      duplicates++;
      continue;
    }
    if (ids.has(id)) invalid("conflicting paper and question number");
    hashes.add(hash);
    ids.add(id);
    rows.push({ id, chapter, exam, paper, question, permission: rights });
  }
  return { rows, duplicates };
}

export function privateBank(add?: TaggedQuestion[]): Promise<TaggedQuestion[]> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("wtfish-pyqs", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("items", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("items", add ? "readwrite" : "readonly");
      const store = tx.objectStore("items");
      if (add) for (const row of add) store.add(row);
      const result = store.getAll();
      tx.oncomplete = () => {
        db.close();
        resolve(result.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
