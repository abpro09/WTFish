"use client";
import {useState,useRef,useEffect} from 'react';
import {ArrowRight,SlidersHorizontal} from 'lucide-react';
import {practiceAnswer} from '../lib/practiceAnswer';
import {assigned,topic,topicId,studyTip,reasons,type Topic} from '../lib/review';
import {solutionIndex} from './WorkedSolution';
import {queue,readPlan,type SessionPlan} from '../lib/revision';
import {useSolo} from '../lib/solo';
import type {TaggedQuestion} from './ChapterTestBuilder';

export type OpenPractice=(items:TaggedQuestion[],title:string,chapter?:boolean,resume?:SessionPlan,review?:boolean)=>void;
export default function PracticePlan({all,retry,open,full,locked,home,chapters,papers}:{
  home:boolean;chapters:()=>void;papers:()=>void;
  all:Map<string,TaggedQuestion>;retry:string[];open:OpenPractice;full:boolean;locked:boolean;
}){
  const {log,update,warning}=useSolo();
  const pending=readPlan();
  const resume=pending&&pending.ids.every(id=>all.has(id))?pending:undefined;
  const revision=queue(log,all);
  const revisit=(items:TaggedQuestion[],title:string)=>open(items,title,false,undefined,true);
  const [edit,configure]=useState(false);
  const [busy,wait]=useState(false);
  const live=useRef(true);
  useEffect(()=>{live.current=true;return ()=>{live.current=false}},[]);
  const rows=Object.keys(log.items).flatMap(id=>all.has(id)?[all.get(id)!]:[])
    .sort((a,b)=>log.items[b.id].at-log.items[a.id].at);
  const misses=rows.filter(r=>!log.items[r.id].correct);
  const today=new Date().toDateString();
  const done=rows.filter(r=>new Date(log.items[r.id].at).toDateString()===today).length;
  const testMisses=retry.flatMap(id=>all.has(id)?[all.get(id)!]:[]);
  const groups=new Map<string,{t:Topic;misses:TaggedQuestion[]}>();
  for(const row of (misses.length?misses:testMisses)){
    const t=topic(row.question);
    if(!assigned(t))continue;
    const id=topicId(t);
    if(!groups.has(id))groups.set(id,{t,misses:[]});
    groups.get(id)!.misses.push(row);
  }
  const priority=Array.from(groups.values()).sort((a,b)=>b.misses.length-a.misses.length)[0];
  const focus=priority?.t??(rows.length?topic(rows[0].question):undefined);
  const label=focus&&assigned(focus)?focus.chapter:'Mixed PYQs';
  async function next(){
    wait(true);
    const available=await solutionIndex().catch(()=>undefined);
    if(!live.current)return;
    wait(false);
    const fresh=Array.from(all.values()).filter(r=>!log.items[r.id]&&practiceAnswer(r.question));
    const preferred=focus&&assigned(focus)?fresh.filter(r=>r.exam===focus.exam&&r.chapter===focus.chapter&&r.question.subject===focus.subject):[];
    const candidates=preferred.length?preferred:fresh;
    const solved=candidates.filter(r=>Number.isInteger(available?.[r.id]));
    const pool=solved.length?solved:candidates;
    const n=Math.min(5,pool.length);
    const selected:TaggedQuestion[]=[];
    // Pick across subjects when a student has no history yet.
    for(let i=0;i<n;i++){
      const pick=preferred.length?pool:pool.filter(r=>r.question.subject===['Physics','Chemistry','Mathematics'][i%3]);
      const options=pick.length?pick:pool;
      const r=options[Math.floor(Math.random()*options.length)];
      selected.push(r);pool.splice(pool.indexOf(r),1);
    }
    if(selected.length)open(selected,preferred.length?label:'Mixed PYQs',!!preferred.length);
    else open(rows.slice(-5),'Revisit earlier questions');
  }
  const top=priority?.misses[0];
  const reason=top&&log.items[top.id]?.reason;
  const focusCount=priority&&misses.length?rows.filter(r=>topicId(topic(r.question))===topicId(priority.t)).length:0;
  return <section className="wt-plan">
    <div className="wt-plan-top">
      <small>{log.name?'For '+log.name:'For you'} · Untimed practice</small>
      <button onClick={()=>configure(!edit)} aria-expanded={edit}><SlidersHorizontal size={15}/> Personalise</button>
    </div>
    {edit&&<form onSubmit={e=>{
      e.preventDefault();
      const values=new FormData(e.currentTarget);
      const name=String(values.get('name')||'').trim().slice(0,28);
      const goal=Number(values.get('goal'));
      update(prev=>({...prev,name,goal}));configure(false);
    }}>
      <label>First name (optional)<input name="name" maxLength={28} defaultValue={log.name}/></label>
      <label>Daily PYQs<input type="number" name="goal" min="1" max="100" required defaultValue={log.goal}/></label>
      <button type="submit">Save preferences</button>
      <p>Saved only in this browser.</p>
    </form>}
    <div className="wt-plan-body">
      <div>
        <h2>{priority?'Revisit '+label:focus&&assigned(focus)?'Keep going with '+label:'Solve one question at a time'}</h2>
        <p>{priority?priority.t.exam+' · '+priority.t.subject+' · '+priority.misses.length+(focusCount?' of '+focusCount:'')+' missed in '+(misses.length?'untimed practice':'timed tests')+'.':
          'Check your answer, see the steps and retry anything you guessed.'}</p>
        {full&&focus&&assigned(focus)&&<p>{reason?reasons[reason]:studyTip(focus)}</p>}
      </div>
      <div className="wt-goal">
        <b>{done} / {log.goal} today</b>
        <progress aria-label="Daily practice goal" max={log.goal} value={Math.min(done,log.goal)}/>
        <p>{done>=log.goal?'Goal reached. Well done!':'Each question counts once.'}</p>
      </div>
    </div>
    <div className="wt-plan-choices">
      {resume&&<button className="cta" disabled={locked} onClick={()=>open(resume.ids.map(id=>all.get(id)!),resume.title,resume.chapter,resume)}>
        Continue {resume.title} · Question {resume.index+1} of {resume.ids.length} <ArrowRight size={16}/>
      </button>}
      <button className={!resume?"cta":undefined} disabled={locked||busy} onClick={next}>{busy?'Finding PYQs…':priority?'Practise similar PYQs':'Practice 5 PYQs'} <ArrowRight size={16}/></button>
      {home&&<><button onClick={chapters}>Choose a chapter</button><button onClick={papers}>Take a full paper</button></>}
      {!!revision.ids.length&&<button className="revision-retry" disabled={locked} onClick={()=>revisit(revision.ids.map(id=>all.get(id)!),'Revision')}>Retry {revision.label}</button>}
      {!!testMisses.length&&<button disabled={locked} onClick={()=>revisit(testMisses.slice(0,30),'Test mistakes · Untimed')}>Practise test mistakes ({Math.min(testMisses.length,30)})</button>}
      {!full&&<a href="#/practice">Browse PYQs →</a>}
    </div>
    {warning&&<p role="alert">{warning}</p>}
    {full&&!!rows.length&&<>
      <p className="wt-plan-counts">{rows.length} practised · {revision.total} to revisit · {rows.filter(r=>log.items[r.id].correct&&log.items[r.id].misses).length} corrected</p>
      {misses.length>0&&groups.size>0&&<details><summary>Practice by chapter</summary>
        {Array.from(groups.values()).sort((a,b)=>b.misses.length-a.misses.length).map(group=>{
          const bad=group.misses;
          const repeated=bad.filter(r=>log.items[r.id].misses>1).length;
          return <div className="wt-recent" key={topicId(group.t)}>
            <div><b>{group.t.chapter}</b><p>{group.t.exam} · {group.t.subject}</p>
              <p>{bad.length} to revisit · {repeated} missed more than once</p>
              <p>{studyTip(group.t)}</p></div>
            <button disabled={locked} onClick={()=>revisit(bad.slice(0,30),group.t.chapter)}>Retry {Math.min(30,bad.length)}</button>
          </div>
        })}
      </details>}
      <details><summary>Recent practice</summary>
        {rows.slice(0,10).map(r=><div className="wt-recent" key={r.id}>
          <div><b>{r.chapter}</b><p>{r.paper} · Q{r.question.question_number}</p>
            <p>{log.items[r.id].correct?'Correct':'Incorrect'} · Your answer {log.items[r.id].value} {log.items[r.id].reason&&' · '+log.items[r.id].reason}</p>
          </div>
          <button disabled={locked} onClick={()=>revisit([r],'Recent practice')}>Try again</button>
        </div>)}
      </details>
    </>}
  </section>
}
