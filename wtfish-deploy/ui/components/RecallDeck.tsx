import {useState,useMemo} from 'react';
import {cards,rateRecall,dateKey,dateLabel,type Profile} from '../lib/learning';
import {mainUnits,mainUnit} from '../lib/catalogue';
import {subjects} from '../lib/mockExam';
import {useSolo} from '../lib/solo';
import {useSolutionIndex,hasSteps} from './WorkedSolution';
import RecallFigure from './RecallFigure';
import type {TaggedQuestion} from './ChapterTestBuilder';

type Card=typeof cards[number];
const label=(c:Card)=>c.unit+' · '+mainUnits[c.subject][c.unit-1];
const key=(c:Card)=>c.subject+' · '+label(c);
type Props={profile:Profile;all:Map<string,TaggedQuestion>;take:(ids:string[],title:string)=>void;locked:boolean};
export default function RecallDeck({profile,all,take,locked}:Props){
  const {log,update,warning}=useSolo();
  const {coverage,failed,reload}=useSolutionIndex();
  const [start]=useState(()=>subjects.find(s=>s===new URLSearchParams(location.hash.split('?')[1]).get('due')));
  const [linked]=useState(()=>cards.find(c=>c.title===new URLSearchParams(location.hash.split('?')[1]).get('card')));
  const [subject,select]=useState<string>(linked?.subject||start||'Physics');
  const [search,find]=useState('');
  const [unit,choose]=useState(0);
  const [pinnedOnly,setPinned]=useState(false);
  const [dueOnly,setDue]=useState(!!start);
  const [first,focus]=useState(linked?.title||'');
  const [message,announce]=useState('');
  const pins=log.pinned||[],history=log.recall||{},today=dateKey();
  const due=(c:Card)=>history[c.title]?.due<=today;
  const pool=cards.filter(c=>c.subject===subject);
  const dueCount=pool.filter(due).length;
  const reviewed=pool.filter(c=>history[c.title]).length;
  const recommendation=useMemo(()=>{
    const misses=new Set<string>();
    const direct=new Set<string>();
    const dueIds=new Set(profile.due);
    for(const [id,v] of profile.latest){
      if(v.ok&&!dueIds.has(id))continue;
      const row=all.get(id);
      if(!row)continue;
      direct.add(id);
      const name=mainUnit(row);
      if(name)misses.add(name);
    }
    return cards.filter(c=>c.ids.some(id=>direct.has(id))||misses.has(key(c)));
  },[profile,all]);
  const counts=useMemo(()=>{
    const map=new Map<string,number>();
    if(coverage)for(const row of all.values()){
      if(!hasSteps(coverage[row.id]))continue;
      const name=mainUnit(row);
      if(name)map.set(name,(map.get(name)||0)+1);
    }
    return map;
  },[coverage,all]);
  const list=pool.filter(c=>(!unit||c.unit===unit)&&(!pinnedOnly||pins.includes(c.title))&&(!dueOnly||due(c))&&
    [label(c),c.title,c.hint,c.formula,c.trap,["Carbonyl conversion map","Diazonium conversions","Aldol reaction","Hofmann bromamide rearrangement"].includes(c.title)?"organic conversion map":""].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  const index=Math.max(0,list.findIndex(c=>c.title===first));
  function reset(name=subject){select(name);choose(0);focus('');find('');setPinned(false);setDue(false);announce('')}
  function rate(c:Card,recalled:boolean){
    const date=rateRecall(history[c.title],today,recalled).due;
    update(l=>({...l,recall:{...l.recall,[c.title]:rateRecall(l.recall?.[c.title],today,recalled)}}));
    announce(c.title+' · Review '+dateLabel(date));
  }
  return <section className="learn-block flashcards">
    <div className="deck-overview">
      <div><h2>Quick recall</h2><p>{subject} · {mainUnits[subject].length} Main units · {pool.length} cards</p></div>
      <div className="no-print"><small>{reviewed} reviewed · {dueCount} due</small>
        <progress aria-label="Cards reviewed" max={pool.length} value={reviewed}/></div>
    </div>
    <p className="no-print">Answer from memory, then reveal and rate your recall. Choose tomorrow for a difficult card. A first successful recall schedules it in 3 days, then 7, 14 and 30 days. Ratings stay separate from test scores.</p>
    {recommendation.length>0&&<details className="deck-prompt no-print"><summary>From your mistakes and due units · {recommendation.length} cards</summary>
      <div className="learn-line">{recommendation.map(c=><button key={c.title} onClick={()=>{reset(c.subject);choose(c.unit);focus(c.title)}}>{c.title}</button>)}</div>
    </details>}
    <div className="learn-line no-print">{subjects.map(s=><button key={s} aria-pressed={subject===s} onClick={()=>reset(s)}>{s}</button>)}</div>
    <div className="deck-tools no-print">
      {subject==='Chemistry'&&<button aria-pressed={search==='organic conversion map'} onClick={()=>{reset();if(search!=='organic conversion map')find('organic conversion map')}}>Conversion maps</button>}
      <select value={unit} aria-label="Revision unit" onChange={e=>{choose(+e.target.value);focus('')}}>
        <option value={0}>All units</option>
        {mainUnits[subject].map((u,i)=><option key={u} value={i+1}>{i+1} · {u}</option>)}
      </select>
      <input type="search" aria-label="Find a formula" placeholder="Find a formula" value={search} onChange={e=>{find(e.target.value);focus('')}}/>
      <button aria-pressed={pinnedOnly} onClick={()=>{setPinned(!pinnedOnly);focus('')}}>Saved only</button>
      <button aria-pressed={dueOnly} onClick={()=>{setDue(!dueOnly);focus('')}}>Due only</button>
      <button disabled={list.length<2} onClick={()=>focus(list[(index+1+Math.floor(Math.random()*(list.length-1)))%list.length].title)}>Random card</button>
      <button onClick={()=>print()}>Print sheet</button>
    </div>
    <p className="no-print" role="status">{list.length} shown{message?' · '+message:''}</p>
    {failed&&<p className="no-print">Practice links unavailable. <button onClick={reload}>Retry links</button></p>}
    {!list.length&&<div className="learn-line no-print"><p>{dueOnly?'No reviews due for this selection.':'No matching cards.'}</p><button onClick={()=>reset()}>Show all cards</button></div>}
    {[...list.slice(index),...list.slice(0,index)].map(c=>{
      const saved=pins.includes(c.title),last=history[c.title],count=counts.get(key(c))||0;
      const body=<><p className="deck-formula">{c.formula}</p><RecallFigure title={c.title}/><p className="deck-trap">{c.trap}</p></>;
      return <article className="flash" key={c.title+'-'+first}>
        <div className="deck-unit">{label(c)}{last&&<span className="no-print deck-due"> · {due(c)?'Due now':'Review '+dateLabel(last.due)}</span>}</div>
        <small>{c.title}{saved?' · Saved':''}</small><h3>{c.hint}</h3>
        <details><summary>Reveal answer</summary>{body}
          <div className="learn-line">
            <button aria-pressed={last?.last===today&&!last.remembered} onClick={()=>rate(c,false)}>Review tomorrow</button>
            <button aria-pressed={last?.last===today&&last.remembered} onClick={()=>rate(c,true)}>Recalled</button>
          </div>
        </details>
        <div className="print-only">{body}</div>
        <div className="learn-line no-print">
          <button onClick={()=>update(l=>({...l,pinned:saved?pins.filter(x=>x!==c.title):[...pins,c.title]}))}>{saved?'Unpin':'Pin card'}</button>
          {!!c.ids.length&&<button disabled={locked} onClick={()=>take(c.ids,c.title)}>Practise {c.ids.length} related PYQs</button>}
          {count>0&&!locked&&<a href={'#/pyqs?'+new URLSearchParams({unit:key(c),steps:'1'})}>Unit practice · {count} with steps →</a>}
        </div>
      </article>;
    })}
    {log.formulas&&<p className="print-only">{log.formulas}</p>}
    <label className="no-print">My formula notebook<textarea rows={5} value={log.formulas||''} maxLength={10000} onChange={e=>{const value=e.target.value;update(l=>({...l,formulas:value}))}}/></label>
    {warning&&<p role="alert">{warning}</p>}
  </section>;
}
