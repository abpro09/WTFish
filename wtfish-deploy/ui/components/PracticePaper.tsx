"use client";
import {createPortal} from 'react-dom';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,RotateCcw,Check,BookOpen} from 'lucide-react';
import ExamQuestion from './ExamQuestion';
import SaveQuestion from './SaveQuestion';
import {guide} from '../lib/presentation';
import {Source} from './QuestionIntro';
import {mark,savePlan,type SessionPlan,type Draft} from '../lib/revision';
import {answerChecked} from '../lib/milestones';
import RevisionFlags from './RevisionFlags';
import WorkedSolution from './WorkedSolution';
import {getOptions,isCompleteNumber,type PaperQuestion} from '../lib/mockExam';
import {formatAnswer,practiceAnswer} from '../lib/practiceAnswer';
import {feedback,outcome,reasons,type Reason} from '../lib/review';
import {checked,useSolo} from '../lib/solo';


export default function PracticePaper({title,questions,onBack,chapter=false,resume,review=false}:{
  title:string;questions:PaperQuestion[];onBack:()=>void;chapter?:boolean;resume?:SessionPlan;review?:boolean;
}){
  const [index,go]=useState(resume?.index??0);
  const [responses,set]=useState<Record<number,Draft>>(resume?.drafts??{});
  const [invalid,flag]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const result=useRef<HTMLDivElement>(null);
  const {log,update,warning}=useSolo();
  const q=questions[index];
  const id=q.bank?.id;
  const record=id?log.items[id]:undefined;
  const lesson=guide(q);
  const answer=practiceAnswer(q);
  const draft=responses[index]||{value:''};
  const {value}=draft;
  const submitted=!!draft.checked;
  const status=submitted?outcome(q,{saved:value}):undefined;
  const wrong=status==='Incorrect';
  const missed=questions.flatMap((_,i)=>responses[i]?.missed?[i]:[]);
  const completed=Object.values(responses).filter(d=>d.checked).length;
  const integer=q.answer_format==='integer'||q.answer_format==='single_digit_integer';
  const incomplete=!getOptions(q).length&&!isCompleteNumber(value);
  const invalidInteger=integer&&(!Number.isInteger(Number(value))||
    (q.answer_format==='single_digit_integer'&&(Number(value)<0||Number(value)>9)));
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    const prev=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{el.close();document.body.style.overflow=prev};
  },[]);
  useEffect(()=>{
    if(submitted)result.current?.focus({preventScroll:true});
    if(submitted)result.current?.scrollIntoView({block:'nearest'});
  },[submitted]);
  useEffect(()=>{
    if(!review)savePlan(questions,title,chapter,index,responses);
  },[index,responses,title,chapter,questions,review]);
  function stuck(){
    if(!id||!answer)return;
    set(prev=>({...prev,[index]:{value:'',checked:true,stuck:true}}));
    update(prev=>mark(prev,id,'Couldn’t start'));
  }
  function move(next:number){
    go(next);flag(false);dialog.current?.scrollTo(0,0);
  }
  function edit(value:string){
    flag(false);
    set(prev=>({...prev,[index]:{value,missed:draft.missed}}));
  }
  function check(){
    if(!answer||submitted||!value.trim())return;
    if(incomplete||invalidInteger){flag(true);return}
    const saved=value.trim();
    const missed=outcome(q,{saved})==='Incorrect';
    set(prev=>({...prev,[index]:{value:saved,checked:true,missed}}));
    answerChecked(!!(record||id&&log.flags?.[id]));
    update(prev=>checked(prev,q,saved,Date.now()));
  }
  function reflect(reason:Reason){
    if(!id)return;
    update(prev=>{
      const old=prev.items[id];
      if(!old||old.correct)return prev;
      return {...prev,items:{...prev.items,[id]:{...old,reason:old.reason===reason?undefined:reason}}};
    });
  }
  return createPortal(<dialog className="solo" ref={dialog} onCancel={e=>{e.preventDefault();onBack()}} aria-label="Untimed practice">
    <header><div><button onClick={onBack}><ArrowLeft size={17}/> Back</button>
      <b><BookOpen size={17}/> Untimed practice</b><span>{completed} / {questions.length} checked</span>
    </div></header>
    <div className="solo-shell">
      <main>
        <div className="solo-heading">
          <div><small>{title}</small><h1>Question {index+1} of {questions.length}</h1></div>
          <SaveQuestion key={id||index} question={q}/>
        </div>
        <div className="solo-meta">{q.subject} · {q.bank?.chapter}<Source q={q}/></div>
        {!submitted&&record&&!record.correct&&<p className="solo-note">You missed this before. Try it again from scratch.</p>}
        <fieldset disabled={submitted} className="solo-question">
          <ExamQuestion key={index} question={q} value={value} invalid={invalid&&incomplete} revealAnswer={submitted} onChange={edit}/>
        </fieldset>
        {!submitted&&lesson.hint&&<details key={index} className="lesson-hint"><summary>Hint</summary><p>{lesson.hint}</p></details>}
        {invalid&&!incomplete&&invalidInteger&&<p role="alert">{q.answer_format==='single_digit_integer'?'Enter a digit from 0 to 9.':'Enter an integer.'}</p>}
        {!answer?<p className="solo-note">No answer key is available. This question is excluded from practice scores.</p>:
          !submitted?<div className="solo-controls">
            <button className="solo-primary" disabled={!value.trim()} onClick={check}><Check size={17}/> Check answer</button>
            {id&&!value.trim()&&<button onClick={stuck}>Couldn’t start</button>}
          </div>:<>
            <div className="solo-result wt-check" data-state={draft.stuck?undefined:status} role="status" tabIndex={-1} ref={result}>
              {draft.stuck?<b>Unanswered · Key {formatAnswer(answer)}</b>:<>
              <b>{status} · Your answer {value} · Key {formatAnswer(answer)}</b>
              <p>{feedback(q,{saved:value})}</p>
              {!wrong&&!!record?.misses&&<p>You corrected an earlier practice mistake.</p>}</>}
            </div>
            {id&&<RevisionFlags id={id}/>}
            <WorkedSolution key={index} question={q} expanded/>
            {!draft.stuck&&wrong&&id&&<div className="wt-reflect">
              <div className="wt-tabs" role="group" aria-label="Reason for this mistake"><b>What went wrong?</b>
                {(Object.keys(reasons) as Reason[]).map(r=><button key={r} aria-pressed={record?.reason===r} onClick={()=>reflect(r)}>{r}</button>)}
              </div>
              {record?.reason&&<p>{reasons[record.reason]}</p>}
            </div>}

          </>}
        {warning&&<p role="alert">{warning}</p>}
        <div className="solo-controls solo-bottom">
          <button disabled={!index} onClick={()=>move(index-1)}>Previous</button>
          {submitted&&<button onClick={()=>{edit('');dialog.current?.scrollTo(0,0)}}><RotateCcw size={15}/> Retry</button>}
          {index<questions.length-1?<button className="solo-primary" onClick={()=>move(index+1)}>{chapter?'Next from this chapter':'Next'} <ArrowRight size={15}/></button>:
            <button className="solo-primary" onClick={onBack}>Done</button>}
        </div>
      </main>
      <aside>
        <h2>Practice progress</h2>
        <progress value={completed} max={questions.length} aria-label="Checked questions"/>
        <p>Your practice stays separate from timed test scores.</p>
        {!!missed.length&&<button onClick={()=>move(missed.find(i=>i>index)??missed[0])}>Review mistakes ({missed.length})</button>}
        <div className="solo-jump">{questions.map((item,i)=>{
          const response=responses[i];
          const state=response?.stuck?'Skipped':response?.checked?outcome(item,{saved:response.value}):undefined;
          return <button key={i} aria-label={'Question '+(i+1)+(state?' · '+state:'')} aria-current={index===i?'step':undefined}
            data-state={state} className="wt-check" onClick={()=>move(i)}>{i+1}{state==='Incorrect'?' ×':state==='Correct'?' ✓':''}</button>
        })}</div>
      </aside>
    </div>
  </dialog>,document.body);
}
