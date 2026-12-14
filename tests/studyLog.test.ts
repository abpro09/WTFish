import assert from "node:assert/strict";
import {
  checkpoint,
  due,
  readLog,
  type Session,
  type Attempt,
} from "../lib/studyLog";
import type { PaperQuestion } from "../lib/mockExam";
import links from "../lib/chapterLinks.json";
const s: Session = {
  id: "one",
  title: "Physics",
  ids: ["b", "a", "c"],
  minutes: 1,
};
const a: Attempt = {
  deadline: 60000,
  index: 1,
  responses: {
    0: { saved: "0", review: true },
    1: { saved: "9", draft: "1" },
    2: { draft: "2" },
  },
};
const questions: PaperQuestion[] = s.ids.map((qid, i) => ({
  qid,
  question_number: i + 1,
  subject: "Physics",
  correct_answer: i,
  question_value: { text: "test", img_url: null },
}));
const saved = checkpoint(readLog(null), s, questions, a, 0);
const restored = readLog(JSON.stringify(saved));
assert.deepEqual(restored.active, { ...s, attempt: a });
assert.throws(() => readLog('{"active":{},"history":[]}'));
const done = checkpoint(
  restored,
  s,
  questions,
  { ...a, submitted: "timeout" },
  60001,
);
assert.equal(done.active, undefined);
assert.deepEqual(
  done.history.map((r) => [r.correct, r.incorrect, r.skipped]),
  [[1, 1, 1]],
);
assert.deepEqual(Array.from(due(done.history).wrong), ["a"]);
assert.equal(
  checkpoint(done, s, questions, { ...a, submitted: "manual" }, 65000).history
    .length,
  1,
);
const retry = checkpoint(
  done,
  { ...s, id: "two" },
  questions,
  { ...a, responses: { 1: { saved: "1" } }, submitted: "manual" },
  80000,
);
assert.equal(due(retry.history).wrong.size, 0);
assert.equal(due(retry.history).seen.size, 2);
assert.equal(new Set(links.map((x) => x.path)).size, 93);
assert.equal(
  links.reduce((n, x) => n + x.count, 0),
  14436,
);
assert.ok(
  links.every((x) => /^(physics|chemistry|maths)\/[a-z0-9-]+$/.test(x.path)),
);
console.log(
  "Checkpoint, reload, scoring, timeout, duplicate submit, retry and link manifest passed",
);
