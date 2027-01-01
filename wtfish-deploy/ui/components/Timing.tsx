import {TestPlots} from './Reports';
import {Timer} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {getSubject,subjects,type PaperQuestion} from '../lib/mockExam';
import {outcome} from '../lib/review';
import type {Attempt} from '../lib/studyLog';

// Only the running CBT owns the deadline. This observer measures visible
// question time without changing the submitted responses or the countdown.
export function useTiming(attempt:Attempt|null,save?:(v:Attempt)=>void){
  const checkpoint=useRef(save);
  const previous=useRef<{ms:number;index:number}|null>(null);
  const totals=useRef({...attempt?.times});
  const visits=useRef([...(attempt?.visits||[])]);
  useEffect(()=>{checkpoint.current=save},[save]);
  useEffect(()=>{
    if(!attempt){visits.current=[];totals.current={};previous.current=null;return}
    function record(a:Attempt){
      const old=previous.current,now=Math.min(Date.now(),a.deadline);
      if(old){
        const delta=Math.max(0,now-old.ms);
        totals.current[old.index]=(totals.current[old.index]||0)+delta;
      }
      previous.current=a.submitted||document.hidden?null:{ms:now,index:a.index};
      if(!a.submitted&&visits.current.at(-1)!==a.index)visits.current.push(a.index);
      checkpoint.current?.({...a,visits:[...visits.current],times:{...totals.current}});
    }
    record(attempt);
    if(attempt.submitted)return;
    const flush=()=>record(attempt);
    document.addEventListener('visibilitychange',flush);
    window.addEventListener('pagehide',flush);
    return ()=>{document.removeEventListener('visibilitychange',flush);window.removeEventListener('pagehide',flush)};
  },[attempt]);
  return ()=>{
    if(!attempt)return 0;
    const active=previous.current;
    const delta=active?.index===attempt.index?Math.max(0,Math.min(Date.now(),attempt.deadline)-active.ms):0;
    return Math.floor(((totals.current[attempt.index]||0)+delta)/1000);
  };
}

// Only this small component ticks. The underlying session owns all timing.
export function QuestionClock({read,initial=0,frozen=false}:{read:()=>number;initial?:number;frozen?:boolean}){
  const latest=useRef(read);
  latest.current=read;
  const [seconds,set]=useState(initial);
  useEffect(()=>{
    if(frozen)return;
    const tick=()=>set(latest.current());
    const timer=setInterval(tick,250);
    return ()=>clearInterval(timer);
  },[frozen]);
  const value=frozen?initial:seconds;
  return <time role="timer" aria-label="Time on this question" aria-live="off" className="q-clock" title="Time on this question">
    <Timer size={16} aria-hidden="true"/><small>Question</small> {Math.floor(value/60)}:{String(value%60).padStart(2,'0')}
  </time>;
}

const duration=(ms:number)=>Math.floor(ms/60000)+'m '+Math.floor(ms/1000%60)+'s';
export function Timing({attempt,questions,minutes}:{attempt:Attempt;questions:PaperQuestion[];minutes:number}){
  const times=attempt.times;
  if(!times||!Object.keys(times).length)return null;
  const budget=minutes*60000/questions.length;
  const rows=questions.map((q,i)=>{
    const time=times[i]||0,state=outcome(q,attempt.responses[i]);
    const label=!time?'No recorded time':state==='Skipped'&&time>budget?'Skipped · over pace':state==='Correct'?(time>budget?'Correct · over pace':'Correct · within pace'):
      state==='Incorrect'&&time<budget*.35?'Incorrect · quick attempt':
      state==='Incorrect'&&time>budget?'Incorrect · over pace':state;
    return {time,state,label,subject:getSubject(q),i};
  });
  const visited=rows.filter(r=>r.time>0);
  if(!visited.length)return null;
  const lost=rows.filter(r=>r.state==='Incorrect').sort((a,b)=>b.time-a.time);
  return <details className="timing">
    <summary>Time by question · {duration(visited.reduce((t,r)=>t+r.time,0)/visited.length)} average</summary>
    <p>Visible time on each question, excluding hidden tabs. A quick attempt uses under 35% of the equal-time budget of {Math.round(budget/1000)}s. Interruptions and reloads can affect times.</p>
    {subjects.map(s=>{
      const set=rows.filter(r=>r.subject===s);
      const sum=set.reduce((n,r)=>n+r.time,0);
      const errors=set.filter(r=>r.state==='Incorrect');
      return set.length?<p key={s}><b>{s} · {duration(sum)}</b> · {duration(errors.reduce((n,r)=>n+r.time,0))} on {errors.length} wrong answers</p>:null;
    })}
    {!!lost.length&&<p>Review Q{lost[0].i+1} first. It used {duration(lost[0].time)}, the longest of your incorrect attempts.</p>}
    <TestPlots questions={questions} attempt={attempt}/>
    <div>{rows.map(r=><div key={r.i}><b>Q{r.i+1} · {r.subject}</b><span>{r.label} · {duration(r.time)}</span>
      <progress max={Math.max(budget,...visited.map(v=>v.time))} value={r.time} aria-label={'Time on question '+(r.i+1)}/></div>)}</div>
  </details>
}
