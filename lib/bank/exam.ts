import { formatAnswer, matchesAnswer } from "../practiceAnswer";
import type { Item } from "./model";
export function publicItem(i: Item) {
  const {
    id,
    exam,
    year,
    paper,
    subject,
    chapter,
    topic,
    difficulty,
    qid,
    question_number,
    question_value,
    options,
    multiple,
    correct,
    wrong,
  } = i;
  return {
    id,
    exam,
    year,
    paper,
    subject,
    chapter,
    topic,
    difficulty,
    qid,
    question_number,
    question_value,
    options,
    multiple,
    correct,
    wrong,
  };
}
export function grade(items: Item[], responses: Record<string, string>) {
  return items.map((q) => {
    const a = q.practice_answer!,
      value = responses[q.id]?.trim() || "";
    const status =
      a.kind === "bonus"
        ? "Bonus"
        : !value
          ? "Skipped"
          : matchesAnswer(a, value)
            ? "Correct"
            : "Incorrect";
    return {
      ...publicItem(q),
      value,
      status,
      points:
        status === "Skipped" ? 0 : status === "Incorrect" ? q.wrong : q.correct,
      answer: formatAnswer(a),
      solution: q.solutionVerified ? q.solution : "",
      source: q.source,
    };
  });
}
