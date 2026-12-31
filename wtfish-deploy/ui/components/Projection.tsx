import {useState} from 'react';
import {ChartNoAxesCombined} from 'lucide-react';
import {shifts,exactPaper,shiftEstimate,type Shift} from '../lib/projection';
import type {Entry} from '../lib/studyLog';
import type {SourceRow} from '../lib/review';
import {calendar} from '../lib/format';
import './projection.css';

type Bank=ReadonlyMap<string,SourceRow>
type RecordRow=NonNullable<ReturnType<typeof exactPaper>>
function Forecast({shift,score,row,compact}:{compact?:boolean;shift:Shift;score?:number;row?:RecordRow}){
  const [raw,change]=useState('')
  const value=raw===''?score:/^-?\d{1,3}$/.test(raw)&&+raw>=-75&&+raw<=300?Number(raw):undefined
  const target=shift.points.find(([m])=>value!==undefined&&m>value)
  const next=target&&value!==undefined?Math.ceil(target[0]-value):0
  const top=shift.points.at(-1)![0]
  const april=shift.date.includes('April 2026')
  return <>
    <div className="fc-row">
      <div><b>{shift.date}</b><p>{raw?'Trial score':row?'Your score':'Marks out of 300'}{value!==undefined?' · '+Number(value.toFixed(1))+'/300':''}</p></div>
      <div className="shift-pct" aria-live="polite"><span>Estimated percentile</span>
        <strong>{value===undefined?raw?'Invalid marks':'—':shiftEstimate(value,shift)}</strong></div>
    </div>
    {row&&row.max!==300&&<p>{row.score}/{row.max} scaled to {Number(row.scaled.toFixed(1))}/300 for comparison. This set has fewer than 75 graded questions.</p>}
    {target&&<p className="shift-gap">About <b>{next} more {next===1?'mark':'marks'}</b> for {target[1]} percentile at {target[0]} marks.</p>}
    <details className="score-trial" open={!compact}><summary>Marks vs percentile · Try a score</summary>
    <div className="shift-ladder" aria-label="Marks needed by percentile">
      {shift.points.map(([m,p])=><button key={p} type="button" onClick={()=>change(String(m))} aria-pressed={value===m} aria-label={p+' percentile at '+m+' marks'}>
        <span>{p}<small> pct</small></span><i><i style={{width:m/top*100+'%'}} data-met={value!==undefined&&value>=m}/></i><b>{m} marks</b>
      </button>)}
    </div>
    <div className="fc-row">
      <label>Try marks <input inputMode="numeric" aria-label="Try marks out of 300" placeholder={score===undefined?'0–300':String(Math.round(score))} value={raw} onChange={e=>change(e.target.value.trim())}/></label>
      {raw&&<button onClick={()=>change('')}>{row?'Restore my score':'Reset'}</button>}
    </div>
    <p>Estimates only · {april?'Midpoints of published ranges. ':''}NTA uses actual scores from this shift. {row?'Trial marks leave your history unchanged.':''}</p>
    </details>
    <details><summary>How this is estimated</summary>
      <p>Each bar is a published benchmark for this date and shift. We interpolate between adjacent marks and show only a bound beyond the data. Untimed practice, hints and retakes can raise your score.</p>
      <div className="fc-refs"><p>Source · {shift.year===2025?'Shiksha':'Careers360'} shift benchmarks for {shift.date}. These estimates are unofficial.</p></div>
    </details>
  </>
}

export function ResultForecast({entry,bank,score,max}:{entry:Entry;bank:Bank;score:number;max:number}){
  const row=exactPaper(entry,bank)
  if(!row||row.score!==score||row.max!==max)return <p className="fc-unavailable">{entry.practice&&!entry.practice.finished?'Finish practice to check shift eligibility.':'Percentile estimates require a complete, matching 2025 or 2026 JEE Main set and at least one graded attempt.'}</p>
  return <section className="fc-card" aria-label="Shift percentile">
    <Forecast compact shift={row.shift} score={row.scaled} row={row}/>
  </section>
}

export function ScoreHistory({entries,bank,papers}:{entries:Entry[];bank:Bank;papers:()=>void}){
  const [selected,select]=useState<string>()
  const [manual,choose]=useState('')
  const list:RecordRow[]=[]
  for(const entry of entries){
    const r=exactPaper(entry,bank)
    if(r)list.push(r)
    if(list.length===10)break
  }
  const row=selected==='manual'?undefined:list.find(r=>r.id===selected)??list[0]
  const shift=row?.shift??shifts.find(s=>s.date===manual)
  return <section className="fc-card" aria-label="Marks by shift">
    <div className="fc-title"><ChartNoAxesCombined size={20}/><h2>JEE Main · Marks vs percentile</h2></div>
    <div className="fc-row">
      {!!list.length&&<label>Recent papers <select value={row?.id||'manual'} onChange={e=>{select(e.target.value);choose(row?.shift.date||'')}}>
        {list.map(r=><option key={r.id} value={r.id}>{r.shift.date} · {r.score}/{r.max} · {calendar(r.at,true)}</option>)}
        <option value="manual">Select a shift manually</option>
      </select></label>}
      {!row&&<label>Shift <select aria-label="Select shift" value={manual} onChange={e=>choose(e.target.value)}>
        <option value="">Select a date and shift</option>
        {[...shifts].reverse().map(s=><option key={s.date}>{s.date}</option>)}
      </select></label>}
      <button type="button" onClick={papers}>Take a full paper</button>
    </div>
    {shift&&<Forecast key={row?.id||shift.date} shift={shift} score={row?.scaled} row={row}/>}
  </section>
}
