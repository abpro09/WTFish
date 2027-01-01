import {isCorrectResponse,type PaperQuestion} from './mockExam';

// Don't give the model the key. A matching result is a minimum check, never
// evidence that the reasoning is sound. These drafts stay out of the index.
export function matchedDraft(q:PaperQuestion,raw:string){
  if(raw.length>5000||/(https?:|<[^>]+>|!\[|data:)/i.test(raw))return;
  const match=raw.trim().match(/^([\s\S]{65,})\n\s*ANSWER:\s*([A-Z](?:\s*,\s*[A-Z])*|[+-]?(?:\d+(?:\.\d*)?|\.\d+))$/i);
  if(!match||!isCorrectResponse(q,match[2].replace(/\s/g,'').toUpperCase()))return;
  return match[1].trim();
}
