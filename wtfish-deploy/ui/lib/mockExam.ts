import accepted from './accepted.json';
export type QuestionContent = {
  text: string | null;
  img_url: string | null;
  figures?: Record<string, string>;
};

export type PracticeAnswer =
  | { kind: "number"; value: number }
  | { kind: "option"; value: string[] }
  | { kind: "range"; min: number; max: number }
  | { kind: "any_of"; value: PracticeAnswer[] }
  | { kind: "bonus"; note?: string }
  | { kind: "dropped"; note?: string };
export type PaperQuestion = {
  qid: string;
  question_number: number;
  question_value: QuestionContent;
  options?: Record<string, string | QuestionContent> | null;
  correct_answer?: number | null;
  subject?: Subject;
  source?: string;
  bank?: { id: string; exam: string; year: number | null; chapter?: string };
  multiple?: boolean;
  practice_answer?: PracticeAnswer;
  answer_format?: string;
  scan?: {file:string;number:number;page?:number;slot?:number;columns?:string;parts?:[number,number,number][]};
};

export const subjects = ["Physics", "Chemistry", "Mathematics"] as const;
export type Subject = (typeof subjects)[number];

export function getSubject(question: PaperQuestion): Subject {
  if (question.subject) return question.subject;
  const number = question.question_number;
  // The 2024 archive numbers Chemistry 1–30, Mathematics 31–60, and Physics 61–90.
  if (number <= 30) return "Chemistry";
  if (number <= 60) return "Mathematics";
  return "Physics";
}

export function getOptions(question: PaperQuestion) {
  return Object.entries(question.options ?? {});
}

export function isTextOnly(question: PaperQuestion) {
  return !question.scan && Boolean(question.question_value.text?.trim()) && !question.question_value.img_url && !Object.keys(question.question_value.figures ?? {}).length &&
    getOptions(question).every(([, option]) => typeof option === "string"
      ? Boolean(option.trim()) : Boolean(option.text?.trim()) && !option.img_url && !Object.keys(option.figures ?? {}).length);
}

export function isCompleteNumber(value: string) {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim()) &&
    Number.isFinite(Number(value));
}

export function getAnswerKey(question: PaperQuestion) {
  const answer = question.correct_answer;
  const options = getOptions(question);
  if (typeof answer !== "number" || !Number.isFinite(answer)) return undefined;
  if (options.length) return options[answer]?.[0];
  return answer;
}

// A status may exclude a question even when an older record has a fallback answer.
export function specialStatus(q:PaperQuestion){
  if(q.practice_answer?.kind==='dropped'||q.bank?.id==='main:RKOYBPFhHRD07iuEMO1kmipsnfx')return 'Dropped';
  if(q.practice_answer?.kind==='bonus')return 'Bonus';
}
export function verifiedKey(q:PaperQuestion){
  const id=q.bank?.id;
  return id&&Object.hasOwn(accepted,id)?(accepted as Record<string,{nta:string;answer:PracticeAnswer;basis?:'shift'|'provisional'}>)[id]:undefined;
}
export function scoringKey(q:PaperQuestion):PracticeAnswer|undefined{
  if(specialStatus(q))return;
  const published=verifiedKey(q);
  if(published)return published.answer;
  if(q.practice_answer)return q.practice_answer;
  const answer=getAnswerKey(q);
  if(typeof answer==='string')return {kind:'option',value:[answer]};
  if(typeof answer==='number')return {kind:'number',value:answer};
}
export function matchesAnswer(answer: PracticeAnswer, response: string): boolean {
  switch (answer.kind) {
    case "option": return response.split(",").sort().join(",") === [...answer.value].sort().join(",");
    case "number": return isCompleteNumber(response) && Number(response) === answer.value;
    case "range": return isCompleteNumber(response) && Number(response) >= answer.min && Number(response) <= answer.max;
    case "any_of": return answer.value.some((entry) => matchesAnswer(entry, response));
    case "dropped": case "bonus": return false;
  }
}

export function isCorrectResponse(question: PaperQuestion, response: string) {
  const key=scoringKey(question);
  return !!key&&matchesAnswer(key,response);
}

export type ResponseState = {
  draft?: string;
  confidence?:string; guessed?:boolean;
  saved?: string;
  review?: boolean;
};

export const statusLabels = {
  answered: "Answered",
  unanswered: "Not answered",
  unvisited: "Not visited",
  review: "Marked for review",
  answeredReview: "Answered and marked for review",
} as const;

export type QuestionStatus = keyof typeof statusLabels;

export function getStatus(response?: ResponseState): QuestionStatus {
  if (!response) return "unvisited";
  if (response.review) return response.saved ? "answeredReview" : "review";
  return response.saved ? "answered" : "unanswered";
}

type Summary = {
  correct: number;
  incorrect: number;
  skipped: number;
  ungraded: number;
  score: number;
  maxScore: number;
};

export function scorePaper(questions: PaperQuestion[], responses: Partial<Record<number, ResponseState>>) {
  const bySubject: Record<Subject, Summary> = {
    Physics: emptySummary(),
    Chemistry: emptySummary(),
    Mathematics: emptySummary(),
  };
  const total = emptySummary();

  questions.forEach((question, index) => {
    const response = responses[index]?.saved;
    const subject = bySubject[getSubject(question)];
    if (!scoringKey(question)) {
      subject.ungraded++;
    } else if (response === undefined) {
      subject.skipped++;
    } else if (isCorrectResponse(question, response)) {
      subject.correct++;
    } else {
      subject.incorrect++;
    }
  });

  for (const result of Object.values(bySubject)) {
    result.score = 4 * result.correct - result.incorrect;
    result.maxScore = 4 * (result.correct + result.incorrect + result.skipped);
    for (const key of Object.keys(result) as (keyof Summary)[]) {
      total[key] += result[key];
    }
  }
  return { total, bySubject };
}

function emptySummary(): Summary {
  return { correct: 0, incorrect: 0, skipped: 0, ungraded: 0, score: 0, maxScore: 0 };
}
