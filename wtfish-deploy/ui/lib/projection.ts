import type {Entry} from './studyLog';
import {subjects,scoringKey,type PaperQuestion} from './mockExam';

export const candidates=1538468;
export const scenarios=['All shifts','Tougher','Typical','Easier'] as const;
export type Scenario=typeof scenarios[number];
export type Shift={date:string; year:number; difficulty:Scenario; p95:number; p98:number; p99:number; points:number[][]; source:string}
// Each row is a percentile followed by the marks in chronological shift order.
// Shiksha 2025, Careers360 January 2026 and midpoints of April 2026 ranges.
function session(year:number,month:string,rows:number[][]):Shift[]{
  const jan=month==='January'
  const days=year===2025?(jan?[22,23,24,28,29]:[2,3,4,7,8]):(jan?[21,22,23,24,28]:[2,4,5,6,8])
  const source=year===2025?'https://www.shiksha.com/engineering/articles/jee-main-2025-shift-wise-marks-vs-percentile-vs-rank-blogId-218422':
    'https://engineering.careers360.com/articles/'+(jan?'jee-mains-2026-marks-vs-percentile':'jee-main-marks-vs-percentile')
  return rows[0].slice(1).map((_,i)=>{
    const points=rows.map(row=>[row[i+1],row[0]])
    const at=(p:number)=>points.find(pair=>pair[1]===p)![0]
    const slot=!jan&&i===8?2:i%2+1,p99=at(99)
    return {year,source,points,date:days[Math.floor(i/2)]+' '+month+' '+year+' · Shift '+slot,
      p95:at(95),p98:at(98),p99,difficulty:p99<165?'Tougher':p99>=181?'Easier':'Typical'}
  })
}
export const shifts=[
  ...session(2025,'January',[
    [90,74,98,89,101,85,112,70,90,94,101],
    [92,85,108,101,111,97,121,85,104,109,113],
    [95,101,129,120,132,121,142,96,118,123,127],
    [97,120,149,140,152,144,162,114,136,140,144],
    [98,133,163,154,165,158,177,126,149,153,154],
    [98.5,143,173,167,175,168,186,136,158,162,165],
    [99,158,186,178,188,183,200,148,170,174,176]
  ]),
  ...session(2025,'April',[
    [92,100,125,111,121,109,107,111,117,113],
    [95,117,147,127,142,126,125,128,134,133],
    [97,137,169,141,163,145,141,147,151,150],
    [98,150,182,152,174,155,156,161,165,162],
    [98.5,159,190,162,186,166,163,169,173,172],
    [99,173,203,174,201,175,177,177,183,185]
  ]),
  ...session(2026,'January',[
    [90,85,84,74,81,77,79,80,73,82,85],
    [92,94,93,84,88,86,88,92,81,91,91],
    [95,110,113,101,104,103,106,109,101,109,108],
    [97,130,132,120,120,121,126,127,121,126,126],
    [98,144,147,134,131,135,139,141,137,138,140],
    [98.5,154,157,144,143,145,150,150,146,149,150],
    [99,167,171,158,155,158,163,162,160,161,162],
    [99.5,188,193,180,176,180,184,180,183,181,182],
    [99.9,227,234,224,223,221,228,219,231,228,226]
  ]),
  ...session(2026,'April',[
    [90,88,93,98,103,83,78,63,73,68],
    [95,123,128,133,138,118,113,98,108,103],
    [98,158,163,168,173,153,148,133,143,138],
    [99,178,183,188,193,173,168,153,163,158]
  ])
]
export function shiftEstimate(score:number,s:Shift){
  const first=s.points[0],last=s.points.at(-1)!
  if(!Number.isFinite(score))return 'Unavailable'
  if(score<first[0])return 'Below '+first[1]
  if(score>last[0])return last[1]+'+'
  return '≈ '+interpolate(score,s.points).toFixed(2)
}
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
  if((e.practice&&!e.practice.finished)||e.path||!e.result?.submitted||!e.ids||e.ids.length<72||e.ids.length>75||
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

// Never derive a percentile from a title, another shift, or a subset of a paper.
export function exactPaper(e:Entry,bank:Bank){
  const row=comparable(e,bank)
  if(!row?.shift||!e.ids||e.ids.some(id=>id.startsWith('pyq:')))return
  const first=bank.get(e.ids[0]) as {paper?:string}|undefined
  if(!first?.paper)return
  const ids=new Set(e.ids)
  for(const [id,r] of bank){
    if(((r as {paper?:string}).paper===first.paper)!==ids.has(id))return
  }
  return {...row,shift:row.shift}
}
