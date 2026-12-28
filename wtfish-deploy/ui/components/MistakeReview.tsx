"use client";
import {useEffect, useMemo, useRef, useState} from 'react';
import {Diagnosis,Report} from './Diagnosis'
import {marksLost} from '../lib/evidence'
import {advancedScore} from '../lib/advanced'
import {concept,drillOption} from '../lib/learning'
import {recovery} from '../lib/coaching';
import type {Profile} from '../lib/learning';
import type {TaggedQuestion} from './ChapterTestBuilder';
import {ArrowRight, ChevronDown, Crosshair, RotateCcw, X} from 'lucide-react';
import type {PaperQuestion} from '../lib/mockExam';
import type {Attempt,Entry} from '../lib/studyLog';
import {keyLabel,answerText,practiceAnswer} from '../lib/practiceAnswer';
import {analyse,assigned,feedback,leadingCause,percent,reasons,studyTip,topicId,
  type Chapter,type Reason,type SourceRow,type Topic} from '../lib/review';
import ExamQuestion from './ExamQuestion';
import RevisionFlags from './RevisionFlags';
import WorkedSolution from './WorkedSolution';
import SaveQuestion from './SaveQuestion';
import './review.css';

export type ReviewTools={
  bank:Map<string,TaggedQuestion>;
  profile:Profile;
  recover:(ids:string[])=>void;
  freshResult:boolean;
  entry?:Entry;
  practice:(t:Topic)=>void;
  retry:(ids:string[],title:string)=>void;
  reflect:(id:string,reason?:Reason,decision?:string,detail?:string)=>void;
  previousMisses:Set<string>;
  warning?:string;
};
const filters=['All','Incorrect','Skipped','Correct','Ungraded'] as const;
type Filter=typeof filters[number];
const reminderKey='wtfish.review.nudge';
const titleOf=(c:Topic)=>assigned(c)?c.chapter:'Unassigned chapter';

function Reminder({chapter,practice,review}:{chapter:Chapter;practice:(t:Topic)=>void;review:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=dialog.current!;
    try {if(localStorage.getItem(reminderKey)==='off')return;}catch{}
    el.showModal();
    return ()=>el.close();
  },[]);
  const n=chapter.wrong.length;
  return <dialog className="wt-reminder" ref={dialog} aria-labelledby="wt-priority" aria-describedby="wt-message">
    <button className="wt-close" aria-label="Close recommendation" onClick={()=>dialog.current?.close()}><X size={19}/></button>
    <div className="wt-kicker"><Crosshair size={17}/> Suggested next step</div>
    <h2 id="wt-priority">{chapter.chapter}</h2>
    <p id="wt-message">{chapter.subject} · {n} incorrect out of {n+chapter.correct} attempted.
      {chapter.suggested?' Includes suggested tags.':''}</p>
    <p>{studyTip(chapter)}</p>
    <div className="wt-actions">
      <button className="wt-main" onClick={()=>{dialog.current?.close();review()}}>Review {n===1?'mistake':n+' mistakes'}</button>
      <button onClick={()=>{dialog.current?.close();practice(chapter)}}>Go to chapter <ArrowRight size={15}/></button>
    </div>
    <label><input type="checkbox" onChange={e=>{try{localStorage.setItem(reminderKey,e.target.checked?'off':'on')}catch{}}}/> Hide future reminders on this device</label>
  </dialog>
}

export function ChapterProgress({unresolved,chapters,corrected,practice,retry,locked}:{
  unresolved:Set<string>;chapters:Chapter[];corrected:number;practice:(t:Topic)=>void;retry:(ids:string[],title:string)=>void;locked:boolean;
}){
  const [expanded,expand]=useState(false);
  const [remind,setRemind]=useState(()=>{try{return localStorage.getItem(reminderKey)!=='off'}catch{return true}});
  const open=chapters.filter(c=>c.wrong.length);
  const tags=(Object.keys(reasons) as Reason[]).map(reason=>({
    reason,count:open.reduce((sum,c)=>sum+(c.causes[reason]||0),0)
  })).filter(item=>item.count).sort((a,b)=>b.count-a.count);
  const repeated=open.reduce((n,c)=>n+c.repeated,0);
  return <section className="panel wt-history">
    <h2>Original test performance by chapter</h2>
    <p>{open.length} with historical test mistakes · {repeated} repeat {repeated===1?'miss':'misses'} · {corrected} corrected in a later test</p>
    <p>Each question uses its latest graded test answer. Practice corrections remove retries here and leave test scores intact.</p>
    {!!tags.length&&<div className="wt-pattern">
      <b>Tags on historical test mistakes</b>
      <p>{tags.map(t=>t.reason+' ('+t.count+')').join(' · ')}</p>
      <p>{reasons[tags[0].reason]}</p>
    </div>}
    {!open.length&&<p>{chapters.length?'No outstanding mistakes. Try unseen questions to check what you remember.':'Finish a test to see your chapter breakdown here.'}</p>}
    {open.slice(0,expanded?open.length:4).map((c,i)=>{
      const reason=leadingCause(c), remaining=c.wrong.filter(id=>unresolved.has(id));
      return <article key={topicId(c)}>
        <div>
          <small>{remaining.length?'':'Corrected in practice · '}{c.exam} · {c.subject}</small>
          <h3>{titleOf(c)}{c.suggested?' (suggested)':''}</h3>
          <p>{c.wrong.length} wrong out of {c.correct+c.wrong.length} · {percent(c.correct,c.wrong.length)} accuracy{c.repeated?' · '+c.repeated+' missed more than once':''}</p>
          {reason&&<p>Most common tag · {reason} ({c.causes[reason]})</p>}
          {!!remaining.length&&<p>{studyTip(c)}</p>}
        </div>
        <div className="wt-actions">
          {!!remaining.length&&<button disabled={locked} onClick={()=>retry(remaining,titleOf(c))}><RotateCcw size={14}/> Retry {Math.min(remaining.length,30)}</button>}
          {assigned(c)&&<button disabled={locked} onClick={()=>practice(c)}>Go to chapter <ArrowRight size={15}/></button>}
        </div>
      </article>
    })}
    {open.length>4&&<button onClick={()=>expand(!expanded)}>{expanded?'Show fewer':'Show all '+open.length+' chapters'}</button>}
    <label><input type="checkbox" checked={remind} onChange={e=>{
      const on=e.target.checked;
      try{localStorage.setItem(reminderKey,on?'on':'off');setRemind(on)}catch{}
    }}/> Show chapter reminders after tests</label>
  </section>;
}

export function MistakeReview({questions,attempt,tools}:{
  questions:PaperQuestion[];attempt:Attempt;tools?:ReviewTools;
}){
  const {rows,chapters}=useMemo(()=>analyse(questions,attempt,tools?.bank,tools?.previousMisses),[questions,attempt,tools?.bank,tools?.previousMisses]);
  const [filter,setFilter]=useState<Filter>('All');
  const [scope,selectScope]=useState('');
  const [expanded,expand]=useState(false);
  const [opened, setOpened]=useState<Set<number>>(()=>new Set());
  const [jump,setJump]=useState<number>();
  const list=useRef<HTMLDivElement>(null);
  const revisit=tools?.entry?recovery(tools.entry,tools.bank,tools.profile):[];
  const adv=tools?.entry?.advanced||advancedScore(questions,attempt.responses)
  const points=rows.map(r=>marksLost(r.q,r.state,adv?.points[r.i]))
  const penalty=points.reduce((n,r)=>n+(r?.penalty||0),0),positive=points.reduce((n,r)=>n+(r?.missed||0),0)
  const slips=rows.filter(r=>r.state==='Incorrect'&&['Misread','Careless slip','Calculation'].includes(tools?.entry?.reasons?.[r.id]||''));
  const mistakes=rows.filter(r=>r.state==='Incorrect');
  const correct=rows.filter(r=>r.state==='Correct').length;
  const repeat=mistakes.filter(r=>tools?.previousMisses.has(r.id)).length;
  const weak=chapters.filter(c=>c.wrong.length);
  const focus=weak.find(assigned);
  const subset=rows.filter(r=>!scope||topicId(r.t)===scope);
  const visible=subset.filter(r=>filter==='All'||r.state===filter);
  const tagged=tools?.entry?.reasons||{};
  const types=[...new Set(rows.map(r=>r.kind))];
  const unsaved=rows.filter(r=>r.state!=='Ungraded' && (r.response?.draft?.trim()||'')!==(r.response?.saved||'') && r.response?.draft!==undefined);
  function review(c?:Chapter){
    const key=c?topicId(c):'';
    setFilter('Incorrect');
    selectScope(key);
    setJump(mistakes.find(r=>!key||topicId(r.t)===key)?.i);
  }
  useEffect(()=>{
    if(jump===undefined)return;
    const el=list.current?.querySelector<HTMLDetailsElement>('[data-question="'+jump+'"]');
    if(el){
      el.open=true;
      el.querySelector('summary')?.focus({preventScroll:true});
      list.current?.scrollIntoView({block:'start'});
    }
    setJump(undefined);
  },[jump]);
  return <section className="wt-review">
    {tools?.freshResult && focus && <Reminder chapter={focus} practice={tools.practice} review={()=>review(focus)}/>}
    {tools&&revisit.length>0&&<div className="tide-recovery">
      <h3>{revisit[0].type===4?'Recall check':'Your recovery session'}</h3>
      <p>{revisit[0].type===4?'All graded responses were correct. Revisit the longest attempts without a timer.':'Try these untimed. Repeat misses come first, then other mistakes, skips and flagged answers.'} Your original score stays fixed.</p>
      <p>{revisit.map(r=>'Q'+(r.i+1)+' · '+['Repeat miss','Incorrect','Skipped','Marked','Correct'][r.type]).join('  /  ')}</p>
      {!!slips.length&&<p>Potentially avoidable based on your tags · {slips.map(r=>'Q'+(r.i+1)).join(', ')}. Read the final line and check units before saving.</p>}
      <button className="wt-main" onClick={()=>tools.recover(revisit.map(r=>r.id))}>Start {revisit[0].type===4?'recall':'recovery'} · {revisit.length} PYQ{revisit.length===1?'':'s'}</button>
    </div>}
    <div className="wt-title"><h2>Mistake analysis</h2>
      <strong>{percent(correct,mistakes.length)} accuracy</strong></div>
    <p className="wt-muted">{correct} correct out of {correct+mistakes.length} graded attempts · {repeat} previously missed · {rows.filter(r=>r.response?.guessed&&r.response.saved).length} recorded guesses · {mistakes.filter(r=>r.response?.confidence==='High').length} high-confidence errors.</p>
    <p className="wt-muted">{adv?'Section scoring':'Practice scoring'} · {penalty} negative marks · {positive} missed positive marks including skips · Hypothetical gain if all were fully correct +{penalty+positive}.</p>
    {unsaved.length>0 && <p className="wt-unsaved">{unsaved.length} unsaved {unsaved.length===1?'change':'changes'} · Only saved answers counted.</p>}
    <div className="wt-formats">
      {types.map(k=>{
        const bucket=rows.filter(r=>r.kind===k&&r.state!=='Ungraded');
        if(!bucket.length)return null;
        const good=bucket.filter(r=>r.state==='Correct').length;
        const bad=bucket.filter(r=>r.state==='Incorrect').length;
        return <div key={k}><b>{k}</b><span>{bad} wrong · {good} correct · {bucket.length-good-bad} skipped</span></div>
      })}
    </div>
    {!!mistakes.length && <div className="wt-actions">
      <button className="wt-main" onClick={()=>review()}>Review mistakes ({mistakes.length})</button>
      {tools&&<button onClick={()=>tools.retry(mistakes.map(r=>r.id),'Mistake review')}><RotateCcw size={15}/> Retry {Math.min(30,mistakes.length)} missed</button>}
    </div>}
    {chapters.length>0&&<>
      <h3>Chapter breakdown</h3>
      <p className="wt-muted">Sorted by incorrect answers. Accuracy excludes skips. A single attempt gives limited evidence.</p>
      <div className="wt-breakdown">
        {chapters.slice(0,expanded?chapters.length:3).map(c=>{
          const bad=c.wrong.length, total=c.correct+bad+c.skipped;
          return <article key={topicId(c)}>
            <div className="wt-subject">{c.exam} · {c.subject}{c.suggested?' · Suggested tag':''}</div>
            <div className="wt-title"><b>{titleOf(c)}</b><strong>{percent(c.correct,bad)}</strong></div>
            <div aria-hidden="true" className="wt-bar">
              <i style={{width:c.correct/total*100+'%'}}/><i style={{width:bad/total*100+'%'}}/>
            </div>
            <p className="wt-muted">{c.correct} correct · {bad} wrong · {c.skipped} skipped{c.repeated?' · '+c.repeated+' previously missed':''}</p>
            {!!bad&&<p>{studyTip(c)}</p>}
            {(!!bad||!!c.skipped)&&<div className="wt-actions">
              {!!bad&&<button onClick={()=>review(c)}>Review {bad} wrong</button>}
              {tools&&assigned(c)&&<button onClick={()=>tools.practice(c)}>Go to chapter <ArrowRight size={14}/></button>}
            </div>}
          </article>
        })}
      </div>
      {chapters.length>3&&<button className="wt-more" onClick={()=>expand(!expanded)}>{expanded?'Show fewer chapters':'Show all '+chapters.length+' chapters'}</button>}
    </>}
    <div ref={list} className="wt-list">
      <h2>Review answers</h2>
      {scope&&<button className="wt-more" onClick={()=>selectScope('')}>{titleOf(subset[0].t)} · Clear chapter <X size={14}/></button>}
      <div className="wt-tabs" role="group" aria-label="Filter answers">{filters.map(f=>{
        const n=f==='All'?subset.length:subset.filter(r=>r.state===f).length;
        return n>0?<button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f} {n}</button>:null;
      })}</div>
      {tools?.warning&&<p role="alert">{tools.warning}</p>}
      {visible.map(({i,id,q,t,state,response,suggested})=>{
        const key=practiceAnswer(q), saved=response?.saved;
        const wrong=state==='Incorrect';
        const reason=tagged[id],card=concept(id),similar=card&&tools&&drillOption(card,id,tools.profile,tools.bank)[0];
        return <details key={i} data-question={i} data-state={state} className="wt-answer"
          onToggle={event=>{
            const show=event.currentTarget.open;
            setOpened(prev=>{
              if(prev.has(i)===show)return prev;
              const next=new Set(prev);
              if(show)next.add(i); else next.delete(i);
              return next;
            });
          }}>
          <summary>
            <div className="wt-line"><b>Q{i+1}</b><span className="wt-status">{state}</span>
              {wrong&&tools?.previousMisses.has(id)&&<span>Repeat miss</span>}
              {response?.review&&<span>Marked for review</span>}<ChevronDown size={17}/></div>
            <div className="wt-topic">{t.subject} · {titleOf(t)}{suggested?' (suggested)':''}</div>
            <div className="wt-pair"><span>Yours <b>{saved??'—'}</b></span><span>{keyLabel(q)} <b>{answerText(q)}</b></span></div>
          </summary>
          {opened.has(i)&&<div className="wt-body">
            <p className="wt-advice">{feedback(q,response)}</p>
            {saved!==undefined && response?.draft!==undefined && saved!==response.draft.trim()&&<p className="wt-unsaved">Unsaved change · {response.draft||'blank'}</p>}
            {points[i]&&<p>{points[i]!.earned} / {points[i]!.full} marks · +{points[i]!.full} correct · {points[i]!.wrong} wrong · 0 skipped {points[i]!.partial?' · Proper subsets earn one per correct choice without extras.':''}</p>}
            {wrong&&tools&&<Diagnosis q={q} value={saved||''} reason={reason} decision={tools.entry?.reflections?.[id]?.decision} detail={tools.entry?.reflections?.[id]?.detail}
              onReason={(r,d,s)=>tools.reflect(id,r,d,s)}/>}
            {tools&&key&&<div className="wt-tabs">
             <button onClick={()=>tools.recover([id])}>Retry in practice</button>
             {similar&&<button onClick={()=>tools.recover([similar])}>Try a similar question</button>}
            </div>}
            {card&&<details><summary>Formula · {card.title}</summary><p>{card.formula}</p><p>{card.trap}</p><a target="_blank" rel="noopener" href={'#/formulas?'+new URLSearchParams({card:card.title})}>Open related PYQs in a new tab ↗</a></details>}
            <Report q={q}/>
            <p className="wt-muted">{q.source}</p>
            <fieldset disabled><ExamQuestion revealAnswer question={q} value={saved||''} onChange={()=>{}}/></fieldset>
            {key&&q.bank?.id&&<RevisionFlags id={q.bank.id}/>}
            <WorkedSolution question={q}/>
            <SaveQuestion question={q}/>
          </div>}
        </details>
      })}
    </div>
  </section>;
}
