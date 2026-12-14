import assert from "node:assert/strict";
import { parseBank } from "../lib/pyqImport";
import { localPapers } from "../lib/localPapers";
import {
  scorePaper,
  isCorrectResponse,
  type PracticeAnswer,
} from "../lib/mockExam";
import { practiceAnswer } from "../lib/practiceAnswer";
function sample(k: PracticeAnswer): string {
  switch (k.kind) {
    case "option":
      return k.value.join(",");
    case "range":
      return String(k.min);
    case "any_of":
      return sample(k.value[0]);
    case "number":
      return String(k.value);
    default:
      throw Error("Bonus should be excluded");
  }
}
async function run() {
  const bank = await localPapers();
  assert.equal(bank.length, new Set(bank.map((r) => r.id)).size);
  for (const { question: q } of bank) {
    const k = practiceAnswer(q)!;
    const value = sample(k);
    assert(isCorrectResponse(q, value), q.qid);
    if (q.options && Object.keys(q.options).length) {
      const choices = value.split(",");
      assert(
        choices.every((x) => Object.keys(q.options!).includes(x)),
        q.qid,
      );
      assert(choices.length === 1 || q.multiple, q.qid);
    }
  }
  const rows = Array.from({ length: 20000 }, (_, i) => ({
    exam: "JEE Main",
    year: 2024,
    subject: ["Physics", "Chemistry", "Mathematics"][i % 3],
    chapter: "Capacity test",
    paper: "fixture " + Math.floor(i / 80),
    number: (i % 80) + 1,
    text: "Temporary parser check " + i,
    answer: i,
    source: "in-memory test only",
    permission: "unit test fixture",
    verified: true,
  }));
  const data = parseBank(rows, bank);
  assert.equal(data.rows.length, 20000);
  assert.equal(new Set(data.rows.map((x) => x.paper)).size, 250);
  assert.equal(parseBank(rows, data.rows).duplicates, 20000);
  for (const invalid of [
    { verified: false },
    { permission: "pending" },
    { year: 2010 },
    { options: ["A", "B"] },
    { answer: "wrong" },
    { exam: "Mock" },
    { number: 0 },
    { text: "" },
  ])
    assert.throws(() => parseBank([{ ...rows[0], ...invalid }], bank));
  assert.throws(() =>
    parseBank([rows[0], { ...rows[0], text: "different text" }], bank),
  );
  const mcq = {
    ...rows[0],
    answer: ["A", "C"],
    options: ["one", "two", "three", "four"],
  };
  const qs = parseBank([mcq, { ...rows[1], answer: [3, 5] }], []).rows.map(
    (r) => r.question,
  );
  assert.equal(
    scorePaper(qs, { 0: { saved: "C,A" }, 1: { saved: "5" } }).total.score,
    8,
  );
  assert.equal(
    scorePaper(qs, { 0: { saved: "A" }, 1: { saved: "6" } }).total.score,
    -2,
  );
  console.log(
    "Passed 20k-row parsing, repeat import, 250 paper groups, input rejection, scoring. Existing records:",
    bank.length,
  );
}
void run();
