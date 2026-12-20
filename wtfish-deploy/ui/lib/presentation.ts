import lessons from './quadratic.json';
import type {PaperQuestion} from './mockExam';
type Guide={stem?:string;options?:string[];hint?:string;mistake?:string;review?:string};
export function guide(q:PaperQuestion):Guide{
  const id=q.bank?.id;
  if(id==='main:1ks1k9mag')return {review:'The archive uses a broad range. The reaction consumes 0.1 mol of A in 100 min, so its half-life is about 655 minutes. The shift key needs confirmation.'};
  return id&&Object.hasOwn(lessons,id)?(lessons as Record<string,Guide>)[id]:{};
}
export function shortSource(q:PaperQuestion){
  const paper=(q.source||q.bank?.exam||'').split(/ · (?:Record|Original Q|Q\d|NTA ID|ID |Source:)/)[0];
  const num=q.source?.match(/ · (?:Original )?Q(\d+)/)?.[1];
  return paper+(num?' · Q'+num:'');
}
