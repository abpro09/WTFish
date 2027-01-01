"use client";
import {useSolo} from '../lib/solo';
import {Structured} from './Diagnosis'
import {lessonFor} from '../lib/diagnosis'
import {useEffect,useRef,useState} from 'react';
import type {PaperQuestion,PracticeAnswer} from '../lib/mockExam';
import {answerText,keyLabel,formatAnswer,practiceAnswer} from '../lib/practiceAnswer';
import {guide} from '../lib/presentation';
import {pref,cards} from '../lib/learning';
import {unitOf,mainUnits} from '../lib/catalogue';
import {archive,tagLine} from '../lib/archive';
import recapTopics from '../lib/recapTopics.json';
import {methods} from '../lib/methods';
import Formula from './Formula';
import LocalSteps from './LocalSteps';
import ExamQuestion from './ExamQuestion';

type Entry=[PracticeAnswer,string,number,string[]?,string?,string?];
export const hasSteps=(bucket?:number)=>typeof bucket==='number'&&Number.isInteger(bucket)&&bucket>=0&&bucket<64;
export const hasReference=(bucket?:number)=>typeof bucket==='number'&&Number.isInteger(bucket)&&bucket>=64&&bucket<128;
function Diagram({url,number}:{url:string;number:number}){
  const [failed,fail]=useState(false)
  if(!/^https:\/\/(?:app-content|imagex|gateclass(?:\.static)?)\.cdn\.examgoal\.net\/[a-zA-Z0-9_.?=/&%-]+$/.test(url))return null
  if(failed)return <button type="button" onClick={()=>fail(false)}>Diagram {number} unavailable · Retry</button>
  return <img className="worked-diagram" referrerPolicy="no-referrer" loading="lazy" src={url}
    onError={()=>fail(true)} alt={'Solution diagram '+number}/>
}
function EmbeddedReference({route,match}:{route:string;match?:string}){
  const [opened,show]=useState(false)
  if(!/^jee-(main|advanced)\/jee-\1-\d{4}-[a-z0-9-]+\/[a-zA-Z0-9_-]+$/.test(route))return null
  return <div className="worked-reference">
    <p>{match==='aligned'?'Check the wording against the original paper.':'The reference may reorder questions or options. Use the answer shown above for this paper.'}</p>
    <button type="button" aria-expanded={opened} onClick={()=>show(!opened)}>{opened?'Close reference':'Load ExamSIDE here'}</button>
    {opened&&<><small>The publisher may restrict display. The answer and revision tools remain available here.</small>
      <iframe title="ExamSIDE question reference" referrerPolicy="no-referrer" sandbox="allow-scripts"
        src={'https://questions.examside.com/past-years/year-wise/jee/'+route}/></>}
  </div>
}
export function Explanation({entry}:{entry:Entry}){
  const [,text,original,images=[],route,match]=entry
  if(!text&&original)return <small>WTFish · Original worked example</small>
  return <>
    {text?<><h4>Worked solution</h4>
      <div className="worked-steps">{text.split(/(\[FIG_\d+\])/g).map((part,i)=>
        i%2===0?<Formula key={i}>{part}</Formula>:<Diagram key={i} number={(i+1)/2} url={images[(i-1)/2]}/>)}</div>
      <small>{original?'WTFish · Worked example':'ExamGoal via HostServer001 v007 · Archived explanation, not independently verified'}</small>
    </>:route&&<EmbeddedReference route={route} match={match}/>}
  </>
}

function AnswerCheck({question:q}:{question:PaperQuestion}){
  const key=practiceAnswer(q)!
  const choices=key.kind==='any_of'?key.value:[key]
  const letters=choices.flatMap(a=>a.kind==='option'?a.value:[])
  return <div className="answer-check">
    <h4>{keyLabel(q)} · {answerText(q)}</h4>
    {letters.map(k=>{
      const option=q.options?.[k]
      if(!option)return null
      const text=typeof option==='string'?option:option.text
      const url=typeof option==='string'?null:option.img_url
      return <div key={k}><b>{k}</b>
        {text&&text.split(/\[((?:P?FIG)_[A-Z0-9]+)\]/g).map((part,i)=>{
          const fig=typeof option!=='string'&&option.figures?.[part]
          return i%2===0?<Formula key={i}>{part}</Formula>:fig?<img key={i} src={'.'+fig} alt={'Choice '+k+' diagram'}/>:null
        })}
        {url&&<img src={'.'+url} alt={'Accepted option '+k}/>}
      </div>
    })}
    {q.multiple&&key.kind==='option'&&<p>For full credit select all {letters.length} listed options and no others.</p>}
    {key.kind==='any_of'&&<p>Each listed alternative is accepted separately.</p>}
    <p>{q.scan?(!q.scan.page?'NTA provisional final key · Matched by question ID':'Transcribed from the organising IIT’s printed key')+' · Worked steps unavailable.':'Worked steps for this question are still missing.'}</p>
    <LocalSteps question={q}/>
  </div>
}
function Related({q}:{q:PaperQuestion}){
  const [open,toggle]=useState(false)
  const [row,set]=useState<PaperQuestion>()
  const topic=archive(q.bank!.id)?.topic
  useEffect(()=>{
    let live=true
    const rows=(window as Window&{bank?:{question:PaperQuestion;id:string}[]}).bank
    if(!rows)return
    solutionIndex().then(map=>{
      const same=rows.filter(r=>r.question.subject===q.subject&&hasSteps(map[r.id])&&r.id!==q.bank?.id)
      const match=topic&&same.find(r=>archive(r.id)?.topic===topic)
      const example=match||same.find(r=>q.bank?.chapter&&!q.bank.chapter.startsWith('Mixed')&&q.bank.chapter===r.question.bank?.chapter)
      if(live)set(example?.question)
    }).catch(()=>{})
    return ()=>{live=false}
  },[q.bank?.id])
  if(!row)return null
  return <details onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>See a different solved example · {row.bank?.chapter}</summary>
    {open&&<><p>{row.source}</p><fieldset disabled><ExamQuestion question={row} value="" revealAnswer onChange={()=>{}}/></fieldset>
      <p>{keyLabel(row)} · {answerText(row)}</p><WorkedSolution question={row} expanded example/></>}
  </details>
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
export default function WorkedSolution({question,expanded=false,example=false}:{question:PaperQuestion;expanded?:boolean;example?:boolean}){
  return <SolutionPanel key={question.bank?.id||question.qid} question={question} expanded={expanded} example={example}/>;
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
    <p>These prompts cover the broader unit.</p>
    {suggested&&unit===suggested&&<small>Suggested from the archive topic. Check the fit below.</small>}
    <select aria-label="Recap unit" value={unit} onChange={e=>select(+e.target.value)}>
      <option value={0}>Choose a {subject} unit</option>
      {mainUnits[subject].map((u,i)=><option key={u} value={i+1}>{i+1} · {u}</option>)}
    </select>
    {prompts.map(c=><details key={c.title}><summary>{c.title}</summary><p>{c.formula}</p><p>{c.trap}</p></details>)}
    {!!unit&&<a className="worked-source" href={'#/pyqs?'+params}>Main PYQs with steps in this unit</a>}
  </details>;
}
function SolutionPanel({question,expanded=false,example=false}:{question:PaperQuestion;expanded?:boolean;example?:boolean}){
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
      if(entries.some(e=>e.isIntersecting)&&node.querySelector('.worked-steps,.answer-check')){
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
    if(!id||!key||entry||lesson.review||question.scan)return;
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
  if(!id)return null
  if(!practiceAnswer(question))return <div className="worked-content" role="note">{keyLabel(question)} · Excluded from marks and accuracy.</div>
  if(question.scan)return <div className="worked" ref={box}>
    {!expanded&&<button type="button" aria-expanded={open} onClick={()=>toggle(!open)}>{open?'Hide answer':'Review answer key'}</button>}
    {open&&<div className="worked-content"><AnswerCheck question={question}/></div>}
  </div>
  if(lesson.review)return <div className="worked"><div className="worked-content" role="note"><h4>Flagged for review</h4><Formula>{lesson.review}</Formula>
    <p>The recorded key remains in the score. Check the wording before relying on this result.</p>
</div></div>;
  return <div className="worked" ref={box}>
    {!expanded&&<button type="button" aria-expanded={open} onClick={()=>toggle(!open)}>{open?(external?'Hide answer':'Hide solution'):(external?'Review answer':'View solution')} <span aria-hidden="true">{open?'−':'+'}</span></button>}
    {open&&<div className="worked-content" aria-live="polite">
      {tagLine(id)&&<p className="tide-tag">{tagLine(id)}</p>}
      {note&&<Structured q={question}/>}
      {entry&&external&&!note&&<><AnswerCheck question={question}/>{!example&&<Related q={question}/>}</>}
      {entry?<><details open={!note&&!external} className="source-solution"><summary>{external?'Reference inside WTFish':note?.enhance?'Original worked solution':note?'Source and attribution':'Explanation and source'}</summary>
      <Explanation entry={note&&!note.enhance?[entry[0],'',entry[2],entry[3],entry[4],entry[5]]:remaining?[entry[0],parts.slice(0,shown).join('\n'),entry[2],entry[3]]:entry}/>
        {remaining&&<div className="kit-buttons"><button onClick={()=>reveal(shown+1)}>Next step · {shown}/{parts.length}</button><button onClick={()=>reveal(parts.length)}>Show all steps</button></div>}
        </details>
        {external&&!note&&<Recap question={question} id={id}/>}
        {!remaining&&method&&<details className="method"><summary>WTFish · Another approach and answer check</summary>
          <p>{method[0]}</p><b>Quick method</b><p>{method[1]}</p><b>Check your reasoning</b><p>{method[2]}</p></details>}
        {!remaining&&lesson.mistake&&<div className="common-mistake"><b>Common mistake</b><br/>{lesson.mistake}</div>}

      </>:status==='failed'?<>{!note&&<p>{keyLabel(question)} · {answerText(question)}</p>}<div>{note?'Couldn’t load the archive source.':'Couldn’t load the solution.'}</div><button onClick={()=>refresh(n=>n+1)}>Try again</button></>:<div className="tide-loading" role="status">Loading steps…</div>}
    </div>}
  </div>;
}
