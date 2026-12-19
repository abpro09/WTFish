import type {PaperQuestion} from '../lib/mockExam';
import {guide,shortSource} from '../lib/presentation';
import Formula from './Formula';

export function Source({q}:{q:PaperQuestion}){
  return <div className="source-row">
    <span>{shortSource(q)}</span>
    <details><summary>Source</summary><div>{q.source}{q.bank?.id?.startsWith('nta26:')&&!q.source?.includes('Source:')?' · National Testing Agency, Government of India':''}</div></details>
  </div>;
}

export function QuestionIntro({q}:{q:PaperQuestion}){
  const content=q.question_value;
  const stem=guide(q).stem||content.text||'';
  const text=stem.split(/\[(?:P?FIG)_|│|\blist\s*(?:-|–|:)?\s*(?:I|1|A)\b/i)[0].trim()||(/\blist\s*[-–:]?\s*(?:I|1|A)\b/i.test(stem)?'Match the following lists.':'');
  const image=content.img_url||Object.values(content.figures||{})[0];
  return <div className="question-intro">
    {text?<Formula>{text}</Formula>:image&&/^\/[\w/-]+\.(?:jpg|png|webp|svg)$/i.test(image)?
      <img src={'.'+image} loading="lazy" alt={'Scanned question · '+shortSource(q)}/>:null}
  </div>
}
