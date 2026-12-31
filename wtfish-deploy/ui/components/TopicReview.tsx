import {useEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowRight,ChevronLeft,ChevronRight,Layers,RotateCcw,X} from 'lucide-react'
import {typeOf,states,counts,practiceSelection,groupTypes,prioritise,type Graded,type Result,type Results,type Totals} from '../lib/topicReview'
import {useStudyLayer} from '../lib/useStudyLayer'
import {shortSource} from '../lib/presentation'
import {answerText,keyLabel} from '../lib/practiceAnswer'
import {percent} from '../lib/review'
import type {TaggedQuestion} from './ChapterTestBuilder'
import type {PaperQuestion} from '../lib/mockExam'
import WorkedSolution,{useSolutionIndex,hasSteps} from './WorkedSolution'
import ExamQuestion from './ExamQuestion'
import SaveQuestion from './SaveQuestion'
import './topicReview.css'

type Bank=Map<string,TaggedQuestion>
export type Deck={label:string;rows:Result[]}
type View=(deck:Deck)=>void
const names={Correct:'Correct',Incorrect:'Wrong',Skipped:'Skipped'}

export function Segments({n}:{n:Totals}){
  const total=n.Correct+n.Incorrect+n.Skipped
  return <span className="tr-segments" aria-hidden="true">{states.map(s=>n[s]>0&&<i data-grade={s} key={s} style={{width:100*n[s]/total+'%'}}/>)}</span>
}
function Numbers({n}:{n:Totals}){
  return <span className="tr-numbers">{states.map(s=><span key={s} data-grade={s}><i/>{n[s]} {names[s].toLowerCase()}</span>)}</span>
}

export function ReviewDeck({deck,bank,results,close,retry}:{deck:Deck;bank:Bank;results:Results;close:()=>void;retry?:(r:TaggedQuestion)=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const [pos,go]=useState(0)
  const back=useStudyLayer(close)
  const r=deck.rows[pos],q=bank.get(r.id)!.question
  const t=typeOf(q),latest=results.get(r.id)
  const groups=useMemo(()=>groupTypes(results,bank),[results,bank])
  const group=t&&groups.get(t.key)
  const others=group?.rows.filter(row=>row.id!==r.id)
  useEffect(()=>{
    const dialog=ref.current!,overflow=document.body.style.overflow
    dialog.showModal();document.body.style.overflow='hidden'
    return ()=>{dialog.close();document.body.style.overflow=overflow}
  },[])
  useEffect(()=>{ref.current?.scrollTo(0,0)},[pos])
  function move(d:number){go(i=>Math.min(deck.rows.length-1,Math.max(0,i+d)))}
  return createPortal(<dialog ref={ref} className="tr-deck wt-results" aria-label="Quick review"
    onCancel={e=>{e.preventDefault();back()}} onKeyDown={e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||(e.target as Element).closest('input,select,textarea,summary'))return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
    }}>
    <header>
      <div><small>Quick review</small><h2>{deck.label}</h2></div>
      <button aria-label="Close review" onClick={back}><X size={18}/></button>
    </header>
    <section key={r.id} className="wt-review">
      <div className="tr-top"><p aria-live="polite">{shortSource(q)||bank.get(r.id)?.paper}</p><SaveQuestion question={q}/></div>
      <div className="tr-answer" data-grade={r.state}><b>{names[r.state]}</b>{r.value&&<span>Your answer <strong>{r.value}</strong></span>}<span>{keyLabel(q)} <strong>{answerText(q)}</strong></span></div>
      {latest&&latest.at>r.at&&latest.state!==r.state&&<p>Latest result · {names[latest.state]}</p>}
      {group&&!!others?.length&&<div className="tr-compare">
        <span>{group.suggested?'Suggested topic':'Same topic'} · {group.topic}</span>
        <div>Other questions <Numbers n={counts(others)}/></div>
      </div>}
      <fieldset disabled><ExamQuestion question={q} value={r.value||''} revealAnswer onChange={()=>{}}/></fieldset>
      <WorkedSolution question={q} expanded/>
    </section>
    <footer>
      <button disabled={!pos} aria-label="Previous review question" onClick={()=>move(-1)}><ChevronLeft size={19}/></button>
      <b aria-live="polite">{pos+1} / {deck.rows.length}</b>
      {retry&&<button onClick={()=>retry(bank.get(r.id)!)}><RotateCcw size={15}/>Retry</button>}
      {pos+1<deck.rows.length?<button className="tr-primary" aria-label="Next review question" onClick={()=>move(1)}>Next <ChevronRight size={18}/></button>:
        <button className="tr-primary" onClick={back}>Done</button>}
    </footer>
  </dialog>,document.body)
}

export function TopicPanel({results,bank,view,session=false,locked=false}:{results:Results;bank:Bank;view:View;session?:boolean;locked?:boolean}){
  const [more,show]=useState(false)
  const [query,search]=useState('')
  const [only,filter]=useState<Graded>()
  const types=useMemo(()=>prioritise(groupTypes(results,bank)),[results,bank])
  const n=useMemo(()=>counts(results.values()),[results])
  if(!results.size||session&&!types.length)return null
  const visible=types.filter(t=>(!only||t.n[only])&&(!more||(t.subject+' '+t.topic).toLowerCase().includes(query.toLowerCase().trim())))
  function inspect(s:Graded){
    view({label:names[s]+' questions',rows:practiceSelection([...results.values()],s)})
  }
  return <section className="tr-panel" aria-label={session?'Repeated topics in this attempt':'Quick review by topic'}>
    {!session&&<>
      <div className="tr-top"><h2>Quick review</h2><span>{results.size} questions</span></div>
      <p>Choose a group to review. Each question counts once.</p>
      <Segments n={n}/>
      <div className="tr-select">{states.map(s=><button key={s} disabled={!n[s]||locked} data-grade={s}
        onClick={()=>inspect(s)}><i/>{names[s]} <b>{n[s]}</b><ChevronRight size={16}/></button>)}</div>
    </>}
    {!!types.length&&<>
      <div className="tr-top"><h3><Layers size={16}/> Repeated topics{session?' in this attempt':''}</h3>
        {types.length>3&&<button className="tr-more" onClick={()=>{show(!more);filter(undefined);search('')}}>{more?'Show less':'All '+types.length}</button>}
      </div>
      {more&&<div className="tr-filter">
        <input aria-label="Find a repeated topic" type="search" value={query} placeholder="Search subject or topic" onChange={e=>search(e.target.value)}/>
        <select aria-label="Filter topic outcomes" value={only||''} onChange={e=>filter(e.target.value as Graded||undefined)}>
          <option value="">All results</option>{states.map(s=><option key={s} value={s}>{names[s]}</option>)}
        </select></div>}
      <div className={'tr-groups'+(more?' tr-all':'')}>
        {visible.slice(0,more?undefined:3).map(g=><button className="tr-row" key={g.key} disabled={locked}
          onClick={()=>view({label:g.topic,rows:practiceSelection(g.rows,only)})}>
          <span><small>{g.subject}{g.suggested?' · Suggested':''}</small><strong>{g.topic}</strong></span>
          <span><Segments n={g.n}/><Numbers n={g.n}/></span>
          <ChevronRight size={17}/>
        </button>)}
        {!visible.length&&<p>No topics match these filters.</p>}
      </div>
    </>}
  </section>
}

export function SameType({q,bank,results,view,tryOne,avoid}:{q:PaperQuestion;bank:Bank;results:Results;view:View;tryOne?:(row:TaggedQuestion)=>void;avoid?:Set<string>}){
  const {coverage}=useSolutionIndex()
  const type=typeOf(q)
  const key=type?.key
  const peers=useMemo(()=>{
    if(!key)return []
    const list:TaggedQuestion[]=[]
    for(const row of bank.values()){
      if(row.id!==q.bank?.id&&row.question.subject===q.subject&&typeOf(row.question)?.key===key)list.push(row)
    }
    return list
  },[bank,key,q.bank?.id,q.subject])
  if(!type||!peers.length)return null
  const past=peers.flatMap(p=>results.has(p.id)?[results.get(p.id)!]:[])
  const unused=peers.filter(r=>!results.has(r.id)&&!avoid?.has(r.id)&&r.exam===q.bank?.exam)
  const next=unused.find(r=>hasSteps(coverage?.[r.id]))||unused[0]
  if(!past.length&&(!tryOne||!next))return null
  const n=counts(past)
  return <section className="tr-similar">
    <small>{type.suggested||peers.some(r=>results.has(r.id)&&typeOf(r.question)?.suggested)?'Suggested topic':'Same topic'}</small>
    <h3>{type.topic}</h3>
    {past.length>0&&<>
      <p>{past.length} other {past.length===1?'question':'questions'} in your history{n.Correct+n.Incorrect?' · '+percent(n.Correct,n.Incorrect)+' accuracy':''}</p>
      <Segments n={n}/><Numbers n={n}/>
    </>}
    <div className="tr-actions">
      {!!past.length&&<button onClick={()=>view({label:type.topic,rows:practiceSelection(past)})}>Review {past.length} similar</button>}
      {tryOne&&next&&<button onClick={()=>tryOne(next)}>Try another <ArrowRight size={15}/></button>}
    </div>
  </section>
}
