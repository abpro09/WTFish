import {lessonFor} from './diagnosis';
import concerns from './concerns.json';
import lessons from './quadratic.json';
import type {PaperQuestion} from './mockExam';
type Guide={stem?:string;options?:string[];hint?:string;mistake?:string;review?:string};
export function guide(q:PaperQuestion):Guide{
  const id=q.bank?.id;
  if(id&&Object.hasOwn(concerns,id))return {review:(concerns as Record<string,string>)[id]};
  const note=lessonFor(q)
  if(note?.stem)return {stem:note.stem,options:note.choices?Object.keys(q.options||{}).map(k=>note.choices![k]):undefined}
  return id&&Object.hasOwn(lessons,id)?(lessons as Record<string,Guide>)[id]:{};
}
export function shortSource(q:PaperQuestion){
  const paper=(q.source||q.bank?.exam||'').split(/ · (?:Record|Original Q|Q\d|NTA ID|ID |Source:)/)[0];
  const num=q.source?.match(/ · (?:Original )?Q(\d+)/)?.[1];
  return paper+(num?' · Q'+num:'');
}
