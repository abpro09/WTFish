import { getAnswerKey, isCompleteNumber, type PaperQuestion, type PracticeAnswer } from "./mockExam";

export function practiceAnswer(question: PaperQuestion): PracticeAnswer | undefined {
  if (question.practice_answer) return question.practice_answer;
  const answer = getAnswerKey(question);
  if (typeof answer === "string") return { kind: "option", value: [answer] };
  if (typeof answer === "number") return { kind: "number", value: answer };
}

export function matchesAnswer(answer: PracticeAnswer, response: string): boolean {
  switch (answer.kind) {
    case "option": return response.split(",").sort().join(",") === [...answer.value].sort().join(",");
    case "number": return isCompleteNumber(response) && Number(response) === answer.value;
    case "range": return isCompleteNumber(response) && Number(response) >= answer.min && Number(response) <= answer.max;
    case "any_of": return answer.value.some((entry) => matchesAnswer(entry, response));
    case "bonus": return false;
  }
}

export function formatAnswer(answer: PracticeAnswer): string {
  switch (answer.kind) {
    case "option": return answer.value.join(", ");
    case "number": return String(answer.value);
    case "range": return answer.min === answer.max ? String(answer.min) : `${answer.min} to ${answer.max}`;
    case "any_of": return answer.value.map(formatAnswer).join(" or ");
    case "bonus": return answer.note || "Bonus question. Marks awarded to all.";
  }
}
