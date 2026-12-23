import {specialStatus,verifiedKey,type PaperQuestion} from '../lib/mockExam';
import {hasRange,practiceAnswer} from '../lib/practiceAnswer';
import omitted from '../lib/omissions.json';
import {hasSteps,hasReference} from './WorkedSolution';
import {guide} from '../lib/presentation';

type Notice=[string,string];
export function QuestionStatus({q,coverage,reveal=false}:{q:PaperQuestion;coverage?:Record<string,number>;reveal?:boolean}){
  const a=practiceAnswer(q),id=q.bank?.id;
  const issue=guide(q).review;
  const source=verifiedKey(q);
  const status=specialStatus(q);
  const kind=!a?status||'No answer key':a.kind==='range'&&a.min===a.max?'Exact value':
    hasRange(a)?'Range accepted':a.kind==='any_of'?'Alternative keys':undefined;
  if(!kind&&!issue&&!coverage&&!(reveal&&source))return null;
  return <div className="key-chips">
    {kind&&<span data-tone={!a?'warning':'range'}>{kind}{!a?' · Excluded from scoring':''}</span>}
    {issue&&<span data-tone="warning">Flagged for review</span>}
    {a&&coverage&&id&&!issue&&(hasSteps(coverage[id])?
      <span data-tone="steps">Worked solution</span>:hasReference(coverage[id])?<span data-tone="plain">External reference</span>:<span data-tone="plain">Answer key only</span>)}
    {reveal&&source&&<span data-tone="plain">{source.basis==='shift'?'NTA key matched by shift and result':source.basis==='provisional'?'NTA provisional final key':'NTA final key'} · ID {source.nta}</span>}
  </div>;
}

export function PaperExceptions({title,rows}:{title:string;rows:{question:PaperQuestion}[]}){
  const excluded:Notice[]=Object.hasOwn(omitted,title)?(omitted as unknown as Record<string,Notice[]>)[title]:[];
  const retained=rows.flatMap(({question:q})=>specialStatus(q)?[[specialStatus(q)!,q.subject+' · '+q.bank?.id]]:[]);
  const all=[...excluded,...retained];
  if(!all.length)return null;
  const counts=new Map<string,number>();
  for(const [label] of all){
    const category=label.split(' · ')[0];
    counts.set(category,(counts.get(category)||0)+1);
  }
  return <details className="key-exceptions">
    <summary>{Array.from(counts,([key,n])=>n+' '+key.toLowerCase()).join(' · ')}</summary>
    <p>Excluded from practice marks and mistakes. Numbers follow the source paper.</p>
    {excluded.map(([label,ref])=><p key={ref}><b>{label}</b> · {ref} · Omitted</p>)}
    {retained.map(([label,ref])=><p key={ref}><b>{label}</b> · {ref} · View only</p>)}
  </details>
}
