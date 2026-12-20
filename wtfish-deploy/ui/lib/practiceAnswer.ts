import {scoringKey, specialStatus, type PaperQuestion, type PracticeAnswer} from './mockExam';
export const practiceAnswer=scoringKey;
export function hasRange(a?:PracticeAnswer):boolean{
  return a?.kind==='range'||(a?.kind==='any_of'&&a.value.some(hasRange));
}
export function keyLabel(q:PaperQuestion){
  const a=practiceAnswer(q);
  if(!a)return specialStatus(q)||'No key';
  if(a.kind==='range')return a.min===a.max?'Exact value':'Accepted range';
  if(a.kind==='any_of')return hasRange(a)?'Accepted ranges':'Accepted answers';
  return 'Key';
}
export function answerText(q:PaperQuestion){
  const a=practiceAnswer(q);
  if(!a)return 'Excluded from scoring';
  return formatAnswer(a)+(hasRange(a)&&!(a.kind==='range'&&a.min===a.max)?' (inclusive)':'');
}
export {matchesAnswer} from "./mockExam";

export function formatAnswer(answer: PracticeAnswer): string {
  switch (answer.kind) {
    case "option": return answer.value.join(", ");
    case "number": return String(answer.value);
    case "range": return answer.min === answer.max ? String(answer.min) : `${answer.min} to ${answer.max}`;
    case "any_of": return answer.value.map(a=>a.kind==='option'&&a.value.length>1?'('+a.value.join(' + ')+')':formatAnswer(a)).join(" or ");
    case "dropped": return "Dropped";
    case "bonus": return answer.note || "Bonus";
  }
}
