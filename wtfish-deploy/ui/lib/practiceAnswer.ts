import { getAnswerKey, isCompleteNumber, type PaperQuestion, type PracticeAnswer } from "./mockExam";

export function practiceAnswer(question: PaperQuestion): PracticeAnswer | undefined {
  if (question.practice_answer) return question.practice_answer;
  const answer = getAnswerKey(question);
  if (typeof answer === "string") return { kind: "option", value: [answer] };
  if (typeof answer === "number") return { kind: "number", value: answer };
}

export {matchesAnswer} from "./mockExam";

export function formatAnswer(answer: PracticeAnswer): string {
  switch (answer.kind) {
    case "option": return answer.value.join(", ");
    case "number": return String(answer.value);
    case "range": return answer.min === answer.max ? String(answer.min) : `${answer.min} to ${answer.max}`;
    case "any_of": return answer.value.map(formatAnswer).join(" or ");
    case "bonus": return answer.note || "Bonus question. Marks awarded to all.";
  }
}
