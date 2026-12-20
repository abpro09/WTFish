"use client";
import {useEffect,useRef,useState} from 'react';
import type {PaperQuestion,PracticeAnswer} from '../lib/mockExam';
import {formatAnswer,practiceAnswer} from '../lib/practiceAnswer';
import {studyTip,topic} from '../lib/review';
import {guide} from '../lib/presentation';
import Formula from './Formula';

type Entry=[PracticeAnswer,string,number];
let index:Promise<Record<string,number>>|undefined;
async function file(name:string){
  const response=await fetch('./worked/'+name+'.json');
  if(!response.ok)throw Error('Could not load steps');
  return response.json();
}
export function solutionIndex():Promise<Record<string,number>>{
  return index??=file('index').catch(error=>{index=undefined;throw error});
}
export default function WorkedSolution({question,expanded=false}:{question:PaperQuestion;expanded?:boolean}){
  // The archived steps are bound to the frozen key. Grading may also accept
  // documented alternatives from the final answer key.
  const key=question.practice_answer??practiceAnswer(question);
  const id=question.bank?.id;
  const box=useRef<HTMLDivElement>(null);
  const [entry,set]=useState<Entry>();
  const [status,change]=useState<'ready'|'busy'|'missing'|'failed'>('ready');
  const [open,toggle]=useState(expanded);
  const lesson=guide(question);
  const [retry,refresh]=useState(0);
  useEffect(()=>{
    if(!id||!key||entry)return;
    let active=true;
    if(open)change('busy');
    (async()=>{
      const bucket=(await solutionIndex())[id];
      if(!Number.isInteger(bucket)){if(active)change('missing');return}
      if(!active||!open)return;
      const found:Entry=(await file(String(bucket)))[id];
      if(!active)return;
      if(!found||!key||found[0].kind!==key.kind||formatAnswer(found[0])!==formatAnswer(key)){
        change('missing');return;
      }
      set(found);change('ready');
    })().catch(()=>{if(active)change('failed')});
    return ()=>{active=false};
  },[open,retry,id,entry]);
  useEffect(()=>{
    if(!expanded&&open&&entry)box.current?.scrollIntoView({block:'nearest'});
  },[open,entry]);
  if(!id||!practiceAnswer(question))return null;
  if(lesson.review)return <div className="worked"><div className="worked-content" role="note"><h4>Flagged for review</h4><Formula>{lesson.review}</Formula></div></div>;
  if(status==='missing')return <div className="worked">
    <div className="worked-content">
      <h4>Answer key only</h4>
      <p>Worked steps aren’t available for this question yet.</p><div><b>Study tip · </b>{studyTip(topic(question))}</div>
    </div>
  </div>;
  return <div className="worked" ref={box}>
    {!expanded&&<button type="button" aria-expanded={open} onClick={()=>toggle(!open)}>{open?'Hide solution':'View solution'} <span aria-hidden="true">{open?'−':'+'}</span></button>}
    {open&&<div className="worked-content" aria-live="polite">
      {entry?<><h4>Worked solution</h4>
        <div className="worked-steps"><Formula>{entry[1]}</Formula></div>
        {lesson.mistake&&<div className="common-mistake"><b>Common mistake</b><br/>{lesson.mistake}</div>}
        <small>{entry[2]?'WTFish · Worked example':'ExamGoal via HostServer001 v007 · Archived explanation, not independently verified'}</small>
      </>:status==='failed'?<><div>Couldn’t load the solution.</div><button onClick={()=>refresh(n=>n+1)}>Try again</button></>:<div>Loading steps…</div>}
    </div>}
  </div>;
}
