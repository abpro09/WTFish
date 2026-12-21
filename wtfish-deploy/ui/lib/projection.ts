import type {Entry} from './studyLog';
import {subjects,scoringKey,type PaperQuestion} from './mockExam';

export const candidates=1538468;
export const scenarios=['All shifts','Tougher','Typical','Easier'] as const;
export type Scenario=typeof scenarios[number];
type Shift={date:string; year:number; difficulty:Scenario; p95:number; p98:number; p99:number};

// Published shift estimates, in date/shift order. April 2026 uses the midpoints
// of reported mark bands. Each row is [day, shift, P95, P98, P99] out of 300.
// Links and limitations are displayed with the estimate in Projection.tsx.
function session(year:number,month:string,rows:number[][]):Shift[]{
  return rows.map(([day,slot,p95,p98,p99])=>({
    year,date:day+' '+month+' '+year+' · Shift '+slot,p95,p98,p99,
    difficulty:p99<165?'Tougher':p99>=181?'Easier':'Typical'
  }));
}
export const shifts=[
  ...session(2025,'January',[
    [22,1,101,133,158],[22,2,129,163,186],[23,1,120,154,178],[23,2,132,165,188],
    [24,1,121,158,183],[24,2,142,177,200],[28,1,96,126,148],[28,2,118,149,170],
    [29,1,123,153,174],[29,2,127,154,176]
  ]),
  ...session(2025,'April',[
    [2,1,117,150,173],[2,2,147,182,203],[3,1,127,152,174],[3,2,142,174,201],
    [4,1,126,155,175],[4,2,125,156,177],[7,1,128,161,177],[7,2,134,165,183],[8,2,133,162,185]
  ]),
  ...session(2026,'January',[
    [21,1,110,144,167],[21,2,113,157,171],[22,1,101,134,158],[22,2,104,131,155],
    [23,1,103,135,158],[23,2,106,139,163],[24,1,109,141,162],[24,2,101,137,160],
    [28,1,109,149,161],[28,2,108,150,162]
  ]),
  ...session(2026,'April',[
    [2,1,123,158,178],[2,2,128,163,183],[4,1,133,168,188],[4,2,138,173,193],
    [5,1,118,153,173],[5,2,113,148,168],[6,1,98,133,153],[6,2,108,143,163],[8,2,103,138,158]
  ])
];

function interpolate(x:number,points:number[][]){
  if(x<=points[0][0])return points[0][1];
  for(let i=1;i<points.length;i++){
    const [b,y]=points[i], [a,z]=points[i-1];
    if(x<=b)return z+(y-z)*((x-a)/(b-a));
  }
  return points[points.length-1][1];
}
// Use rounded pooled marks/percentile landmarks outside the three shift
// anchors. Rescale both tails continuously and censor the extremes in the UI.
export function percentile(score:number,s:Shift){
  if(score<s.p95)return interpolate(score*110/s.p95,[
    [0,6],[10,18],[20,37],[30,56],[40,70],[50,78],[60,84],[80,90],[100,93.8],[110,95]
  ]);
  if(score>s.p99)return interpolate(174+(score-s.p99)*126/(300-s.p99),[
    [174,99],[196,99.5],[220,99.78],[237,99.9],[250,99.95],[270,99.99],[300,100]
  ]);
  return interpolate(score,[[s.p95,95],[s.p98,98],[s.p99,99]]);
}
// 2026 Paper 1 Common Rank List landmarks, not a category list. This captures
// the aggregate effect of best-of-two sessions better than 1-p/100 alone.
export function crlRank(p:number,pool=candidates){
  const base=interpolate(p,[
    [0,candidates],[9.59,1409292],[20.51,1262947],[30.51,1115311],[40.64,963609],
    [50.59,806430],[60.60,640925],[75.48,389118],[85.51,225431],[90.52,147272],
    [93.49,101370],[95.06,77520],[97.06,46472],[98.04,31045],[99,16015],
    [99.5,7997],[99.9,1581],[99.95,774],[99.98,263],[100,1]
  ]);
  return Math.max(1,Math.min(pool,Math.round(base*pool/candidates)));
}
export function project(score:number,scenario:Scenario,pool=candidates,year?:number){
  if(!Number.isFinite(score)||score<0||score>300||!Number.isInteger(pool)||pool<=0)return;
  const group=shifts.filter(s=>(!year||s.year===year)&&(scenario==='All shifts'||s.difficulty===scenario));
  if(!group.length)return;
  const ps=group.map(s=>percentile(score,s));
  const low=Math.min(...ps),high=Math.max(...ps);
  const targets=group.map(s=>s.p99);
  return {low,high,best:crlRank(high,pool),worst:crlRank(low,pool),count:group.length,
    min99:Math.min(...targets),max99:Math.max(...targets)};
}
export function marks(entry:Entry){
  return {score:entry.score??4*entry.correct-entry.incorrect,
    max:entry.maxScore??4*(entry.correct+entry.incorrect+entry.skipped)};
}
type Bank=ReadonlyMap<string,{question:PaperQuestion}>;
function shiftOf(q:PaperQuestion){
  const m=q.source?.match(/^JEE Main (202[56])(?: \(Online\)| ·) (\d+)(?:st|nd|rd|th)? (January|April)(?: · Shift ([12])| (Morning|Evening) Shift)/);
  if(!m)return;
  const key=Number(m[2])+' '+m[3]+' '+m[1]+' · Shift '+(m[4]||(m[5]==='Morning'?1:2));
  return shifts.find(s=>s.date===key);
}
export function comparable(e:Entry,bank:Bank){
  const {score,max}=marks(e);
  if(e.path||!e.result?.submitted||!e.ids||e.ids.length<72||e.ids.length>75||
     e.minutes!==180||new Set(e.ids).size!==e.ids.length||e.result.invalid||
     !Number.isInteger(score)||score>max||score< -max/4||e.correct+e.incorrect===0)return;
  const graded:PaperQuestion[]=[];
  for(const id of e.ids){
    const q=bank.get(id)?.question;
    if(!q||q.bank?.exam!=='JEE Main')return;
    if(scoringKey(q))graded.push(q);
  }
  if(graded.length<72||graded.length*4!==max||subjects.some(name=>{
    const n=graded.filter(q=>q.subject===name).length;
    return n<22||n>25;
  }))return;
  const shift=shiftOf(graded[0]);
  return {id:e.id,title:e.title,at:e.at,score,max,scaled:score*300/max,
    shift:shift&&graded.every(q=>shiftOf(q)===shift)?shift:undefined};
}
export type Recorded=NonNullable<ReturnType<typeof comparable>>;
export function recent(entries:Entry[],bank:Bank){
  const list:Recorded[]=[];
  for(const entry of entries){
    const row=comparable(entry,bank);
    if(row)list.push(row);
    if(list.length===5)break;
  }
  return list;
}
