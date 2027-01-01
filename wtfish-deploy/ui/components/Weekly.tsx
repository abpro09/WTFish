import {useEffect,useMemo,useState} from 'react';
import {ArrowRight,ChevronLeft,ChevronRight,Download,RotateCcw} from 'lucide-react';
import type {PracticeLog} from '../lib/solo';
import type {Entry} from '../lib/studyLog';
import {graded,priorities,monday,report,labelDay,rate} from '../lib/week';
import {dateKey,dateLabel} from '../lib/learning';
import {reasons} from '../lib/review';
import type {TaggedQuestion} from './ChapterTestBuilder';
import type {OpenPractice} from './PracticePlan';

const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const pct=(n:number|null)=>n===null?'—':n+'%';
type Props={log:PracticeLog;history:Entry[];bank:Map<string,TaggedQuestion>;open:OpenPractice;locked:boolean;home?:()=>void};
export function Weekly({log,history,bank,open,locked,home}:Props){
  const [offset,shift]=useState(0);
  const [today,setDay]=useState(()=>dateKey());
  useEffect(()=>{
    const refresh=()=>setDay(dateKey());
    const t=setInterval(refresh,60000);
    window.addEventListener('focus',refresh);
    return ()=>{clearInterval(t);window.removeEventListener('focus',refresh)};
  },[]);
  const start=monday(Date.now())-offset*7;
  const rows=useMemo(()=>graded(log,history,bank),[log,history,bank]);
  const all=useMemo(()=>priorities(rows,bank),[rows,bank]);
  const w=useMemo(()=>report(rows,start,bank),[rows,start,bank,today]);
  if(!rows.length)return home?null:<div className="weekly"><h2>Weekly report</h2><p>Check a practice answer or submit a test to start your Monday–Sunday report.</p></div>;
  const peak=Math.max(1,...w.slots.map(s=>s.n));
  const range=labelDay(start)+' – '+dateLabel(start+6);
  const trend=w.delta===null?'':(w.delta>0?'+':'')+w.delta+' percentage '+(Math.abs(w.delta)===1?'point':'points')+' vs '+(w.length===7?'last week':'same days last week');
  const minutes=w.seconds>0?(w.seconds<60?'<1':Math.round(w.seconds/60))+' min':'—';
  const focus=home?all:w.focus;
  const repeats=home?all.repeat:w.again;
  const weak=focus.weak.slice(0,home?2:3);
  const ids=repeats.length?repeats:focus.wrong;
  const retry=(ids:string[],title:string)=>open(ids.slice(0,15).map(id=>bank.get(id)!),title,false,undefined,true);
  const first=focus.latest.get(ids[0]);
  const cause=first?.reason;
  const tip=cause&&Object.hasOwn(reasons,cause)?reasons[cause]:weak.length?'Start with '+weak[0].topic.chapter+'. Try the missed questions without hints.':
    ids.length?'Try the missed questions once more before checking the solution.':'Try an unseen question to check whether you can use the same method again.';
  const daily=w.slots.map(({n,ok},i)=>days[i]+' · '+ok+' correct, '+(n-ok)+' wrong');
  function download(){
    const body=['WTFish · Weekly report'+(log.name?' for '+log.name:''),range,
      w.checked+' graded answers on '+w.unique+' questions · '+w.correct+' correct · '+pct(w.accuracy)+' accuracy',
      trend,w.active+' active days · '+minutes+' recorded · '+w.recovered+' corrected','',...daily,'',
      'Repeated mistakes · '+repeats.length,...repeats.map(id=>bank.get(id)!.question.source+' · '+id),
      ...weak.map(g=>g.topic.exam+' · '+g.topic.subject+' · '+g.topic.chapter+' · '+g.correct+'/'+g.total+' latest answers correct'),tip];
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([body.join('\n')],{type:'text/plain;charset=utf-8'}));
    a.download='WTFish-week-'+dateLabel(start).replaceAll(' ','-')+'.txt';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  return <section className="weekly" aria-label={home?'Review priorities':'Weekly performance report'}>
    {home?<div className="week-head"><h2>{ids.length?'Review first':'This week'}</h2>
      <button onClick={home}>Weekly report <ArrowRight size={15}/></button></div>:
    <div className="week-head">
      <h2>Weekly report</h2>
      <div><button aria-label="Previous week" disabled={start<=monday(rows[0].at)} onClick={()=>shift(offset+1)}><ChevronLeft size={17}/></button>
        <strong aria-live="polite">{range}</strong>
        <button aria-label="Next week" disabled={!offset} onClick={()=>shift(offset-1)}><ChevronRight size={17}/></button></div>
      <button onClick={download} disabled={!w.checked} aria-label="Download weekly report"><Download size={15}/> Save</button>
    </div>}
    {home?<p>This week · {w.checked} graded answers · {pct(w.accuracy)} accuracy · {w.recovered} corrected</p>:
    w.checked?<div className="week-body">
      <div className="week-metrics">
        <div><strong>{pct(w.accuracy)}</strong>Accuracy</div><div><strong>{w.correct}/{w.checked}</strong>Correct</div>
        <div><strong>{w.recovered}</strong>Corrected</div><div><strong>{minutes}</strong>Time recorded</div>
        <p>{trend&&<>{trend}<br/></>}{w.unique} distinct questions · {w.active} active {w.active===1?'day':'days'}</p>
      </div>
      <div className="week-chart">
        <div className="week-columns">{w.slots.map(({n,ok},i)=><div key={i} aria-label={daily[i]} title={daily[i]} role="img">
          <strong>{i<w.length?n:'·'}</strong><div><i style={{height:100*(n-ok)/peak+'%'}}/><i style={{height:100*ok/peak+'%'}}/></div><small>{days[i]}</small>
        </div>)}</div>
        <div className="week-key"><i/>Correct {w.correct}<i/>Wrong {w.checked-w.correct}</div>
      </div>
    </div>:<p>No graded answers this week. Use the arrows to browse earlier reports.</p>}
    {(!!ids.length||!home&&!!w.checked)&&<div className="week-focus">
      <div>
        <h3>{repeats.length?'Repeated mistakes · '+repeats.length:ids.length?'Missed questions · '+ids.length:'All caught up'}</h3>
        <p>{tip}</p>
        {!!ids.length&&<button className="week-action" disabled={locked} onClick={()=>retry(ids,repeats.length?'Repeated mistakes':'Missed questions')}><RotateCcw size={14}/> Retry {Math.min(15,ids.length)} {repeats.length?'repeated':'missed'}</button>}
      </div>
      {!!weak.length&&<div>
        <h3>Weak chapters</h3>
        {weak.map(({topic:t,correct,total,missed})=><button className="week-topic" key={JSON.stringify(t)} disabled={locked} onClick={()=>retry(missed,t.chapter+' · Review')}>
          <small>{t.exam} · {t.subject}</small><span>{t.chapter}</span><strong>{correct}/{total} <ChevronRight size={14}/></strong>
          <progress aria-label={t.chapter+' accuracy'} value={correct} max={total} title={pct(rate(correct,total))}/>
        </button>)}
      </div>}
    </div>}
    {!home&&!!w.checked&&<details><summary>How this report works</summary>
      <p>Accuracy counts all graded tries, including retries. Skips and ungraded questions are excluded. A correction means a previously missed question ended the week correct. Time includes recorded work on graded answers. The change is in percentage points.</p>
      <p>Chapter bars use the last answer per question in this week. Chapters below 70% with at least two questions appear here. Repeated mistakes were missed at least twice by the end of this week and were still wrong. Home shows current priorities across all weeks.</p>
    </details>}
  </section>;
}
