import {useMemo,useState} from 'react';
import type {TaggedQuestion as Row} from './ChapterTestBuilder';
import type {Entry} from '../lib/studyLog';
import {combined} from '../lib/learning';
import {useSolo} from '../lib/solo';
import {unitOf,syllabusUrl,cue,breakdown} from '../lib/catalogue';
import {hasSteps} from './WorkedSolution';

export function ChapterReport({groups,shown,history,index,locked,run}:{groups:Map<string,Row[]>;shown:string[];history:Entry[];index?:Record<string,number>;locked:boolean;run:(rows:Row[],title:string)=>void}){
  const [choice,pick]=useState('');
  const [expanded,expand]=useState(false);
  const {log}=useSolo();
  const all=useMemo(()=>new Map([...groups.values()].flat().map(r=>[r.id,r])),[groups]);
  const p=useMemo(()=>expanded?combined(log,history,all):undefined,[expanded,all,log,history]);
  if(!shown.length)return null;
  const name=shown.includes(choice)?choice:shown[0];
  const rows=groups.get(name)!;
  const done=rows.filter(r=>p?.latest.has(r.id));
  const misses=done.filter(r=>!p!.latest.get(r.id)!.ok).sort((a,b)=>p!.latest.get(b.id)!.at-p!.latest.get(a.id)!.at);
  const pool=misses.length?misses:rows.filter(r=>!p?.latest.has(r.id));
  const lesson=unitOf(rows[0]);
  return <details className="learn-filters chapter-report" onToggle={e=>expand(e.currentTarget.open)}>
    <summary>Chapter report · {name}</summary>
    {p&&<>
      <select aria-label="Report chapter" value={name} onChange={e=>pick(e.target.value)}>{shown.map(c=><option key={c}>{c}</option>)}</select>
      <p>{rows.length} selected PYQs · {done.length} attempted ({Math.round(done.length*100/rows.length)}%) · {done.length?Math.round(100*(done.length-misses.length)/done.length)+'% accuracy':'No attempts yet'}{index?' · '+rows.filter(r=>hasSteps(index[r.id])).length+' with steps':''}</p>
      {lesson&&<p>Class {lesson.grade}{rows[0].exam==='JEE Main'&&<> · <a href={syllabusUrl} target="_blank" rel="noreferrer">2027 Main unit {lesson.unit} ↗</a> · Check individual topics</>}</p>}
      <button disabled={locked} onClick={()=>run((pool.length?pool:rows).slice(0,5),name)}>{misses.length?'Retry recent mistakes':pool.length?'Practise unattempted questions':'Review chapter'} · {Math.min(5,pool.length||rows.length)}</button>
      {misses.slice(0,3).map(r=><p key={r.id}>{r.paper} · Q{r.question.question_number} · {p.latest.get(r.id)?.misses} missed attempts</p>)}
      <h3>Questions by year</h3>
      {breakdown(rows,r=>String(r.question.bank?.year||'Other')).sort((a,b)=>b[0].localeCompare(a[0])).map(([y,n])=><div className="reef-bar" key={y}><span>{y}</span><progress value={n} max={rows.length}/><b>{n}</b></div>)}
      <p>Counts reflect the selected archive and its suggested tags. Future exam weightage can change.</p>
      <h3>Concepts and stem keywords</h3>
      <p>{breakdown(rows,r=>cue(r)||'Other or scan').map(([k,n])=>k+' '+n).join(' · ')}</p>
    </>}
  </details>
}
