import {useState} from 'react';
import {ChartNoAxesCombined,ArrowUpRight} from 'lucide-react';
import {candidates,comparable,percentile,project,crlRank,recent,scenarios,type Scenario,type Recorded} from '../lib/projection';
import type {Entry} from '../lib/studyLog';
import type {SourceRow} from '../lib/review';
import './projection.css';

const fmt=(n:number)=>n.toLocaleString('en-IN');
const scoreText=(n:number)=>Number(n.toFixed(1));
const pct=(n:number)=>n.toFixed(n>=99?2:1);
const roundRank=(n:number)=>{
  const step=n>100000?1000:n>10000?500:100;
  return fmt(Math.max(1,Math.round(n/step)*step));
};
const span=(a:string,b:string)=>a===b?'≈ '+a:a+' – '+b;
const rules='Use a 180-minute JEE Main test with 72–75 graded questions and 22–25 per subject. Submit at least one graded answer.';
const refs=[
  ['NTA scoring','https://www.nta.ac.in/Download/Notice/Notice_20260216182125.pdf'],
  ['2026 participation','https://www.nta.ac.in/Download/Notice/Notice_20260420194021.pdf'],
  ['2025 shifts','https://www.shiksha.com/engineering/articles/jee-main-2025-shift-wise-marks-vs-percentile-vs-rank-blogId-218422'],
  ['2026 shifts','https://engineering.careers360.com/articles/jee-main-marks-vs-percentile'],
  ['Score trends','https://engineering.careers360.com/articles/marks-vs-percentile-vs-rank-in-jee-main-2026'],
  ['2026 CRL','https://www.collegepravesh.com/insights/jee-main-2026-rank-vs-percentile/']
];

const pctRange=(low:number,high:number)=>low>=99.9?'99.9+':span(pct(low),high>=99.9?'99.9+':pct(high));

function Forecast({row,value}:{row?:Recorded;value:number}){
  const [pick,setPick]=useState<Scenario>(row?.shift?.difficulty??'All shifts');
  const [pool,setPool]=useState(candidates);
  const result=project(value,pick,pool);
  if(!result||value<10)return <p className="fc-hint">This score is below the range we can estimate reliably. Review missed questions before the next mock.</p>;
  const {low,high,best,worst,min99,max99,count}=result;
  const ceiling=crlRank(99.9,pool);
  const range=pctRange(low,high);
  const crl=high>=99.9?'Top ~'+roundRank(Math.max(ceiling,worst)):span(roundRank(best),roundRank(worst));
  return <>
    {row&&<p className="fc-context">{row.shift?row.shift.date+' · '+row.shift.difficulty+' group':'Mixed or unmatched paper'}
      {row.max!==300&&<> · {row.score}/{row.max} scaled to {scoreText(value)}/300</>}</p>}
    <div className="fc-metrics" aria-live="polite" aria-atomic="true">
      <div><span>Projected percentile</span><strong>{range}</strong></div>
      <div><span>Estimated AIR · CRL</span><strong>{crl}</strong></div>
    </div>
    <div className="fc-switch" role="group" aria-label="Paper difficulty">
      {scenarios.map(s=><button type="button" key={s} aria-pressed={s===pick} onClick={()=>setPick(s)}>{s}</button>)}
    </div>
    <p className="fc-note">{count} historical shifts · 99th percentile around <b>{min99}–{max99} marks</b>.
      {value<min99?' Aim for '+Math.ceil(min99-value)+' more marks to reach the lower end.':''}</p>
    <p className="fc-note">Rough estimate for JEE Main 2027 assuming similar performance and {fmt(pool)} candidates. Actual results depend on your shift and best session.</p>
    <details>
      <summary>Compare years and see assumptions</summary>
      <p>Estimated percentile at {scoreText(value)}/300 · {pick}</p>
      <div className="fc-years">
        {[2025,2026].map(year=>{
          const part=project(value,pick,pool,year);
          return part&&<div key={year}>
            <span>{year} · {part.count} shifts</span>
            <b>{pctRange(part.low,part.high)}</b>
          </div>;
        })}
      </div>
      <label>Assumed unique candidates
        <select value={pool} onChange={e=>setPool(Number(e.target.value))}>
          {[1400000,candidates,1600000,1700000,1800000].map(n=><option key={n} value={n}>{fmt(n)}{n===candidates?' · 2026 actual':''}</option>)}
        </select>
      </label>
      {row?.shift&&<p>For this original shift, published estimates put the 95th percentile near {row.shift.p95} marks, the 98th near {row.shift.p98} and the 99th near {row.shift.p99}. {percentile(value,row.shift)>=99.9?'Your shift estimate is 99.9+.':'Your shift estimate is about '+pct(percentile(value,row.shift))+'.'}</p>}
      <p>WTFish groups 38 shifts from 2025 and 2026 by the estimated marks needed for the 99th percentile. Tougher shifts fall below 165, typical shifts span 165–180 and easier shifts start at 181. These are our groupings.</p>
      <p>We interpolate between each shift’s 95th, 98th and 99th percentile marks. For April 2026 we use midpoints of published ranges. Outside those anchors we scale a general marks curve, so estimates are less certain.</p>
      <p>The band spans the selected historical shifts at the same marks. We scale 2026 overall ranks to the assumed candidate count and round them. Near the top we show only a broad rank limit.</p>
      <p>NTA calculates percentiles from actual scores in each shift. Final ranks use the better session score and tie rules. This projection cannot predict a category rank, qualification or admission.</p>
      <p>{rules} Incomplete sets are scaled by 300 divided by the available marks. Retakes can inflate estimates.</p>
      <div className="fc-refs">{refs.map(([text,href])=><a key={href} href={href} target="_blank" rel="noreferrer">{text} <ArrowUpRight size={12}/></a>)}</div>
    </details>
  </>;
}

type Bank=ReadonlyMap<string,SourceRow>;
function Title(){
  return <div className="fc-title"><ChartNoAxesCombined size={20}/><h2>Next attempt · JEE Main 2027</h2></div>;
}
export function ResultForecast({entry,bank,score,max}:{entry:Entry;bank:Bank;score:number;max:number}){
  const row=comparable(entry,bank);
  if(!row||row.score!==score||row.max!==max)return <details className="fc-unavailable">
    <summary>Why is there no rank estimate?</summary>
    <p>{rules} Short tests, JEE Advanced and changed scores are excluded. Find the estimator in Progress.</p>
  </details>;
  return <section className="fc-card" aria-label="Next attempt projection"><Title/>
    <Forecast value={row.scaled} row={row}/>
  </section>;
}

export function ScoreHistory({entries,bank,papers}:{entries:Entry[];bank:Bank;papers:()=>void}){
  const list=recent(entries,bank);
  const [selected,select]=useState<string>();
  const [manual,setManual]=useState('');
  const row=selected==='manual'?undefined:list.find(r=>r.id===selected)??list[0];
  const value=row?.scaled??Number(manual);
  const valid=!!row||(/^\d{1,3}$/.test(manual)&&value<=300);
  return <section className="fc-card" aria-label="Rank estimator and marks history">
    <Title/>
    {list.length>0&&<>
      <p className="fc-context">Recent comparable tests · newest first · Select a score to see its estimate.</p>
      <div className="fc-tests">
        {list.map(r=><button key={r.id} type="button" aria-pressed={r.id===row?.id} onClick={()=>select(r.id)} title={r.title}>
          <span>{new Date(r.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</span>
          <strong>{r.score}/{r.max}</strong>
          <progress max={300} value={Math.max(0,r.scaled)} aria-label={r.title}/>
        </button>)}
      </div>
    </>}
    {row?<div className="fc-row"><b>{row.title}</b><button type="button" onClick={()=>select('manual')}>Try another score</button></div>:
      <div className="fc-row"><label>Try a score out of 300
        <input inputMode="numeric" placeholder="e.g. 150" value={manual} onChange={e=>setManual(e.target.value.trim())}/>
      </label><button type="button" onClick={papers}>Take a full paper →</button></div>}
    {valid?<Forecast key={row?.id??'manual'} value={value} row={row}/>:<p className="fc-note">{manual?'Enter a whole number from 0 to 300.':rules}</p>}
    <p className="fc-note">Test marks stay in this browser. Clearing site data removes them. The five latest comparable results appear here. Trying a score leaves your history unchanged.</p>
  </section>;
}
