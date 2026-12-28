"use client";
import {useSolo} from '../lib/solo';
import {Structured} from './Diagnosis'
import {lessonFor} from '../lib/diagnosis'
import {useEffect,useRef,useState} from 'react';
import type {PaperQuestion,PracticeAnswer} from '../lib/mockExam';
import {formatAnswer,practiceAnswer} from '../lib/practiceAnswer';
import {guide} from '../lib/presentation';
import {pref,cards} from '../lib/learning';
import {unitOf,mainUnits} from '../lib/catalogue';
import {archive,tagLine} from '../lib/archive';
import recapTopics from '../lib/recapTopics.json';
import {methods} from '../lib/methods';
import Formula from './Formula';

const flaggedSources:Record<string,string>={
  "main:PQV2yMlJ2TbDIQQWh4fyf": "jee-main/jee-main-2014-online-19th-april-morning-slot/PQV2yMlJ2TbDIQQWh4fyf",
  "main:DIb0AoNlc7wKky6xR3x70": "jee-main/jee-main-2014-online-19th-april-morning-slot/DIb0AoNlc7wKky6xR3x70",
  "main:VJOnv0JPPoQrewLT0FtpW": "jee-main/jee-main-2014-online-9th-april-morning-slot/VJOnv0JPPoQrewLT0FtpW",
  "main:CoMpcdiTb8lbOfkqTcoh9": "jee-main/jee-main-2014-online-9th-april-morning-slot/CoMpcdiTb8lbOfkqTcoh9"
};
type Entry=[PracticeAnswer,string,number,string[]?,string?,string?];
export const hasSteps=(bucket?:number)=>typeof bucket==='number'&&Number.isInteger(bucket)&&bucket>=0&&bucket<64;
export const hasReference=(bucket?:number)=>typeof bucket==='number'&&Number.isInteger(bucket)&&bucket>=64&&bucket<128;
function Scan({url,number,steps}:{url:string;number:number;steps:boolean}){
  return <a className="worked-source" href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
    {steps?'Diagram':'Solution scan'} {number} ↗
  </a>;
}
export function Explanation({entry}:{entry:Entry}){
  const [,text,original,images=[],route,match]=entry;
  const paper=match==='paper';
  const pdf='https://image-static.collegedunia.com/public/questions/jee-main/2026/1793083504_jee-main-2026-paper-1-b-e-b-tech-jan-28-shift-1-question-paper-with-solutions-pdf-solutions.pdf';
  const shuffled=match==='reordered'||match==='stem';
  return <>
    <h4>{text?'Worked solution':route?'External reference':original?'WTFish':'Archived scan'}</h4>
    {text?<div className="worked-steps">{text.split(/(\[FIG_\d+\])/g).map((part,i)=>
      i%2===0?<Formula key={i}>{part}</Formula>:<Scan key={i} steps number={(i+1)/2} url={images[(i-1)/2]}/>)}</div>:
      images.map((url,i)=><Scan key={i} url={url} number={i+1} steps={false}/>)}
    {route&&<div className="worked-reference">
      {!text&&<p>{shuffled?'The options can appear in a different order. Compare the answer text before checking the letter.':'Check the wording and option order against this paper.'}</p>}
      <a className="worked-source" href={paper?pdf+'#page='+route.split('/')[1]:'https://questions.examside.com/past-years/year-wise/jee/'+route}
        rel="noopener noreferrer" referrerPolicy="no-referrer" target="_blank">{paper?'Open paper solutions · PDF, p. '+route.split('/')[1]:'Open question on ExamSIDE'} ↗</a>
    </div>}
    <small>{paper?'Collegedunia · Shift solutions, not independently verified':original?'WTFish · Worked example':text||images.length?'ExamGoal via HostServer001 v007 · Archived explanation, not independently verified':'ExamSIDE via PYQ Studio · External material, not independently verified'}</small>
    {images.length>0&&<small>Images open on ExamGoal in a new tab.</small>}
  </>;
}
type Coverage=Record<string,number>;
let index:Promise<Coverage>|undefined;
const listeners=new Set<(value:Coverage)=>void>();
const inflight=new Map<string,Promise<any>>()
function file(name:string){
 if(!inflight.has(name))inflight.set(name,loadFile(name).finally(()=>inflight.delete(name)))
 return inflight.get(name)!
}
async function loadFile(name:string){
  const response=await fetch('./worked/'+name+'.json',{cache:'no-cache'});
  if(!response.ok)throw Error('Could not load steps');
  return response.json();
}
function solutionIndex():Promise<Coverage>{
  return index??=file('coverage').then((value:Coverage)=>{
    if(!value||typeof value!=='object'||!Object.keys(value).length)throw Error('Empty solution list');
    listeners.forEach(fn=>fn(value));
    return value;
  }).catch(error=>{index=undefined;throw error});
}
export function useSolutionIndex(){
  const [coverage,set]=useState<Coverage>();
  const [failed,fail]=useState(false);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    let active=true;
    function loaded(value:Coverage){if(active){set(value);fail(false)}}
    listeners.add(loaded);
    solutionIndex().then(loaded).catch(()=>{if(active)fail(true)});
    return ()=>{active=false;listeners.delete(loaded)};
  },[attempt]);
  return {coverage,failed,reload:()=>{fail(false);retry(n=>n+1)}};
}
export default function WorkedSolution({question,expanded=false}:{question:PaperQuestion;expanded?:boolean}){
  return <SolutionPanel key={question.bank?.id||question.qid} question={question} expanded={expanded}/>;
}
function Recap({question,id}:{question:PaperQuestion;id:string}){
  const subject=question.subject;
  const section=unitOf({question,chapter:question.bank?.chapter||'',id});
  const topic=archive(id)?.topic;
  // Recap suggestions never change bank tags, scoring or unseen-question matching.
  const suggested=topic&&question.bank?.chapter?.startsWith('Mixed')?(recapTopics as Record<string,number>)[subject+' / '+topic]:undefined;
  const [unit,select]=useState(section?.unit||suggested||0);
  if(!subject)return null;
  const name=mainUnits[subject][unit-1];
  const prompts=cards.filter(c=>c.subject===subject&&c.unit===unit);
  const params=new URLSearchParams({unit:subject+' · '+unit+' · '+name,steps:'1'});
  return <details className="method deck-recap">
    <summary>Unit recap{unit?' · '+name:''}</summary>
    <p>These are broader revision prompts. The question itself has an external solution only.</p>
    {suggested&&unit===suggested&&<small>Suggested from the archive topic. Check the fit below.</small>}
    <select aria-label="Recap unit" value={unit} onChange={e=>select(+e.target.value)}>
      <option value={0}>Choose a {subject} unit</option>
      {mainUnits[subject].map((u,i)=><option key={u} value={i+1}>{i+1} · {u}</option>)}
    </select>
    {prompts.map(c=><details key={c.title}><summary>{c.title}</summary><p>{c.formula}</p><p>{c.trap}</p></details>)}
    {!!unit&&<a className="worked-source" target="_blank" rel="noopener noreferrer" href={'#/pyqs?'+params}>Main PYQs with steps in this unit ↗</a>}
  </details>;
}
function SolutionPanel({question,expanded=false}:{question:PaperQuestion;expanded?:boolean}){
  // The archived steps are bound to the frozen key. Grading may also accept
  // documented alternatives from the final answer key.
  const key=question.practice_answer??practiceAnswer(question);
  const id=question.bank?.id;
  const box=useRef<HTMLDivElement>(null);
  const [external,markExternal]=useState(false);
  const [entry,set]=useState<Entry>();
  const [status,change]=useState<'ready'|'busy'|'failed'>('ready');
  const [open,toggle]=useState(expanded);
  const {update}=useSolo();
  useEffect(()=>{
    if(!open||!id||!box.current||typeof IntersectionObserver==='undefined')return;
    const node=box.current;
    const tracker=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)&&node.querySelector('.worked-steps,.worked-source')){
        tracker.disconnect();observer.disconnect();
        update(p=>({...p,solutions:{...p.solutions,[id]:Date.now()}}));
      }
    });
    const observer=new MutationObserver(()=>{tracker.unobserve(node);tracker.observe(node)});
    observer.observe(node,{childList:true,subtree:true});tracker.observe(node);
    return ()=>{tracker.disconnect();observer.disconnect()};
  },[id,open]);
  const lesson=guide(question),note=lessonFor(question);
  const method=id&&Object.hasOwn(methods,id)?methods[id]:undefined;
  const [retry,refresh]=useState(0);
  const [guided,guideSteps]=useState(()=>pref('guided','off')==='on');
  const [shown,reveal]=useState(1);
  useEffect(()=>{
    if(!id)return;
    const changed=()=>guideSteps(pref('guided','off')==='on');
    window.addEventListener('fish-guide',changed);
    return ()=>window.removeEventListener('fish-guide',changed);
  },[expanded]);
  const parts=entry?.[1]&&guided&&!entry[3]?.length&&(!entry[4]||entry[2]===1)?entry[1].split(/\n+/).filter(Boolean):[];
  const progressive=(!note||note.enhance)&&parts.length>1&&parts.every(s=>!(s.split('$').length%2===0)&&!s.includes('\\begin{')&&!s.includes('$$')&&!s.includes('[FIG_')&&!s.includes('\\[')&&!s.includes('\\('));
  const remaining=progressive&&shown<parts.length;

  useEffect(()=>{
    if(!id||!key||entry||lesson.review)return;
    let active=true;
    if(open)change('busy');
    (async()=>{
      // A tab can outlive a deployment. Revalidate the map once if an entry
      // has moved. Never show an explanation bound to a different answer.
      for(let pass=0;pass<2;pass++){
        const lookup=solutionIndex();
        const bucket=(await lookup)[id];
        if(!active)return;
        if(hasSteps(bucket)||hasReference(bucket)){
          markExternal(hasReference(bucket));
          if(!open)return;
          const found:Entry|undefined=(await file(String(bucket)))[id];
          if(!active)return;
          if(found&&found[0].kind===key.kind&&formatAnswer(found[0])===formatAnswer(key)){
            set(found);change('ready');return;
          }
        }
        if(index===lookup)index=undefined;
      }
      change('failed');
    })().catch(()=>{if(active)change('failed')});
    return ()=>{active=false};
  },[open,retry,id,entry]);
  useEffect(()=>{
    if(!expanded&&open&&entry)box.current?.scrollIntoView({block:'nearest'});
  },[open,entry]);
  if(!id||!practiceAnswer(question))return null;
  if(lesson.review)return <div className="worked"><div className="worked-content" role="note"><h4>Flagged for review</h4><Formula>{lesson.review}</Formula>
    <p>The recorded key remains in the score. Check the wording before relying on this result.</p>
    {flaggedSources[id]&&<a className="worked-source" href={'https://questions.examside.com/past-years/year-wise/jee/'+flaggedSources[id]} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Compare external source ↗</a>}</div></div>;
  return <div className="worked" ref={box}>
    {!expanded&&<button type="button" aria-expanded={open} onClick={()=>toggle(!open)}>{open?(external?'Hide reference':'Hide solution'):(external?'View reference':'View solution')} <span aria-hidden="true">{open?'−':'+'}</span></button>}
    {open&&<div className="worked-content" aria-live="polite">
      {tagLine(id)&&<p className="tide-tag">{tagLine(id)}</p>}
      {note&&<Structured q={question}/>}
      {entry?<><details open={!note} className="source-solution"><summary>{note?.enhance?'Original worked solution':note?'Source and attribution':'Explanation and source'}</summary>
      <Explanation entry={note&&!note.enhance?[entry[0],'',entry[2],entry[3],entry[4],entry[5]]:remaining?[entry[0],parts.slice(0,shown).join('\n'),entry[2],entry[3]]:entry}/>
        {remaining&&<div className="kit-buttons"><button onClick={()=>reveal(shown+1)}>Next step · {shown}/{parts.length}</button><button onClick={()=>reveal(parts.length)}>Show all steps</button></div>}
        </details>
        {external&&!note&&<Recap question={question} id={id}/>}
        {!remaining&&method&&<details className="method"><summary>WTFish · Another approach and answer check</summary>
          <p>{method[0]}</p><b>Quick method</b><p>{method[1]}</p><b>Check your reasoning</b><p>{method[2]}</p></details>}
        {!remaining&&lesson.mistake&&<div className="common-mistake"><b>Common mistake</b><br/>{lesson.mistake}</div>}

      </>:status==='failed'?<><div>{note?'Couldn’t load the archive source.':'Couldn’t load the solution.'}</div><button onClick={()=>refresh(n=>n+1)}>Try again</button></>:<div className="tide-loading" role="status">Loading steps…</div>}
    </div>}
  </div>;
}
