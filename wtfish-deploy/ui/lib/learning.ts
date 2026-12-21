import type {PracticeLog} from './solo';
import type {Entry} from './studyLog';
import type {TaggedQuestion as Row} from '../components/ChapterTestBuilder';
import {practiceAnswer} from './practiceAnswer';
import {subjects,isCorrectResponse} from './mockExam';

export const day=86400000;
export function dateKey(at=Date.now()){
  const d=new Date(at);
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/day;
}
export function dateLabel(d:number){
  return new Date(d*day).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
}
// Hand matched against the question stems. Only these IDs participate in transfer checks.
export const cards=[
  ['Physics','Prism at minimum deviation','How are the two internal angles related?','In air, i = e and r₁ = r₂ = A/2. Hence μ = sin((A + δₘ)/2) / sin(A/2).','Do not confuse the incidence angle with the total deviation.','m9e5j3sx m6t9xufp jaoe38c1lsc2wpgx lgnz1aoi'],
  ['Physics','Matter waves','Which quantity determines the wavelength?','λ = h/p. For nonrelativistic motion p = mv = √(2mK).','Use momentum, not velocity alone, when masses differ.','lsbmiri2 lsbl1egu lv3vefzw m6qio3ry'],
  ['Chemistry','First-order decay','What fraction of reactant remains?','kt = ln([A]₀/[A]ₜ). After n half-lives the fraction left is 2⁻ⁿ. The unit of k is reciprocal time.','Use the fraction remaining, not the percentage consumed.','m9dowuct jaoe38c1lscs6fle lvc58dzo 1ldv10608'],
  ['Mathematics','Quadratic roots','What are the sum and product of the two roots?','For ax² + bx + c = 0 with a ≠ 0, S = −b/a and P = c/a. The squared difference is S² − 4P.','For real roots also check b² − 4ac ≥ 0.','m6rp5owr m9e5j26s m9e5j6oa lsamarl9'],
  ['Physics','Resistors','Which quantity is shared across parallel branches?','Series resistances add. Parallel conductances add. P = VI = I²R = V²/R for an ohmic resistor.','Choose the power expression using the quantity held constant.',''],
  ['Chemistry','Nernst equation','Which way is the cell reaction written?','E = E° − RT ln Q / (nF). At 298 K, E ≈ E° − (0.05916 V/n) log₁₀Q.','Q uses activities. Omit pure solids and pure liquids.',''],
  ['Chemistry','Cannizzaro reaction','Does the aldehyde have an α hydrogen?','A non-enolisable aldehyde in concentrated base can disproportionate. Two molecules give one alcohol and one carboxylate.','The carboxylic acid appears after acid work-up.',''],
  ['Mathematics','Definite integrals','Can a reflection simplify the integrand?','For integrable f, the integral from a to b of f(x) equals that of f(a + b − x). Add the two forms.','The interval must be reflected about its midpoint.',''],
  ['Mathematics','Arithmetic progressions','Which term is first?','aₙ = a₁ + (n − 1)d and Sₙ = n(a₁ + aₙ)/2.','There are n − 1 gaps between n terms.','']
].map(([subject,title,hint,formula,trap,keys])=>({subject,title,hint,formula,trap,ids:keys?keys.split(' ').map(id=>'main:'+id):[]}));
export const concept=(id:string)=>cards.find(c=>c.ids.includes(id));
export type Task={stage:number; due:number; first:number; status:string; hits:number; last:number};
export type Plan={exam:string;date:string;minutes:number;target:number;weekdays:number[];weak:string[];done:string[];test:string;tests:string;celebrate:boolean};
export const defaults:Plan={exam:'JEE Main',date:'',minutes:15,target:0,weekdays:[1,2,3,4,5,6,0],weak:[],done:[],test:'',tests:'',celebrate:true};
export type Learning={
  solutions?:Record<string,number>; tasks?:Record<string,Task>;notes?:Record<string,string>;viewed?:Record<string,1>;help?:Record<string,1>;
  drills?:Record<string,{id:string;due:number;origin:string;state:string;next?:string}>;
  plan?:Plan; days?:Record<number,{ids:string[];seconds:number}>;pinned?:string[];formulas?:string;
};
export const intervals=[1,3,7,14,30];
export function schedule(old:Task|undefined,now:number,correct=false,help=false):Task{
  const passed=!!old&&correct&&!help&&now>=old.due;
  const stage=passed?Math.min(4,old.stage+1):correct&&!help&&old?old.stage:0;
  return {stage,first:old?.first??now,last:now,hits:(old?.hits||0)+1,
    due:correct&&!help&&!passed&&old?old.due:now+intervals[stage]*day,
    status:help?'Understood with assistance':!correct?'Needs review':passed?'Passed delayed revision':'Correct on retry'};
}
export function tryRow(log:PracticeLog,id:string,correct:boolean,help:boolean,seconds:number,now=Date.now()):PracticeLog{
  const tasks={...log.tasks},drills={...log.drills};
  const c=concept(id);
  if(!correct||help||tasks[id])tasks[id]=schedule(tasks[id],now,correct,help&&correct);
  if(c){
    const d=drills[c.title];
    if(d?.id===id){
      const pass=correct&&!help;
      const delayed=pass&&now>=d.due;
      drills[c.title]={...d,state:!pass?'Needs further practice':delayed?'Passed delayed revision':'Correct on a new question',id:delayed?'':d.next||'',next:undefined};
    }else if(!correct){
      drills[c.title]={origin:id,due:now+day,id:'',state:'Needs review'};
    }
  }
  const key=dateKey(now);
  const activity=log.days?.[key]||{ids:[],seconds:0};
  const ids=activity.ids.includes(id)?activity.ids:[...activity.ids,id];
  return {...log,tasks,drills,days:{...log.days,[key]:{ids,seconds:activity.seconds+Math.max(0,seconds)}}};
}
export function combined(log:PracticeLog,history:Entry[],all:Map<string,Row>){
  const latest=new Map<string,{at:number;ok:boolean;misses:number;reason?:string}>();
  const known=new Set([...Object.keys(log.viewed||{}),...Object.keys(log.flags||{}),...Object.keys(log.notes||{}),...Object.keys(log.solutions||{}),...Object.keys(log.help||{})]);
  const tasks={...log.tasks};
  const days=new Map<number,Set<string>>();
  function activity(id:string,d:number){
    if(!days.has(d))days.set(d,new Set());
    days.get(d)!.add(id);
  }
  for(const [d,entry] of Object.entries(log.days||{}))entry.ids.forEach(id=>activity(id,+d));
  for(const [id,r] of Object.entries(log.items)){
    latest.set(id,{at:r.at,ok:r.correct,misses:r.misses,reason:r.reason});
    known.add(id);activity(id,dateKey(r.at));
  }
  for(const r of history){
    if(r.path)continue;
    r.ids?.forEach(id=>known.add(id));
    const wrong=new Set(r.mistakes);
    for(const id of r.seen||[]){
      known.add(id);
      const row=all.get(id);
      if(!row||!practiceAnswer(row.question))continue;
      if(!wrong.has(id)&&r.seen!.length>r.correct+r.incorrect){
        const value=r.result?.responses[r.ids?.indexOf(id)??-1]?.saved;
        if(!value||!isCorrectResponse(row.question,value))continue;
      }
      activity(id,dateKey(r.at));
      const prior=latest.get(id), missed=wrong.has(id);
      const misses=(prior?.misses||0)+Number(missed);
      if(!prior||prior.at<r.at)latest.set(id,{at:r.at,ok:!missed,reason:r.reasons?.[id],misses});
      else prior.misses=misses;
    }
  }
  for(const [id,r] of latest){
    if(!r.ok&&(!tasks[id]||tasks[id].last<r.at))tasks[id]=schedule(undefined,r.at);
    else if(r.ok&&r.misses&&!tasks[id])tasks[id]={...schedule(undefined,r.at),status:'Correct on retry'};
  }
  for(const id of Object.keys(log.flags||{})){
    if(!tasks[id]&&latest.has(id))tasks[id]={...schedule(undefined,latest.get(id)!.at),status:log.flags![id]};
  }
  const now=Date.now();
  const pending=Object.keys(tasks).filter(id=>all.has(id)).sort((a,b)=>tasks[a].due-tasks[b].due);
  const due=pending.filter(id=>tasks[id].due<=now);
  let longest=0,run=0,last=-Infinity;
  for(const d of Array.from(days.keys()).sort((a,b)=>a-b)){
    run=last===d-1?run+1:1;last=d;longest=Math.max(longest,run);
  }
  const streak=last>=dateKey()-1?run:0;
  return {latest,known,tasks,pending,due,days,streak,longest};
}
export type Profile=ReturnType<typeof combined>;
export const chapterKey=(r:Row)=>r.question.subject+' · '+r.chapter;
export function syllabus(all:Map<string,Row>,profile:Profile,exam:string){
  const groups=new Map<string,{label:string;subject:string;chapter:string;rows:Row[];done:number;right:number;misses:number;last:number}>();
  for(const r of all.values()){
    if(r.exam!==exam||!practiceAnswer(r.question)||r.chapter.startsWith('Mixed ·'))continue;
    const label=chapterKey(r);
    if(!groups.has(label))groups.set(label,{label,subject:r.question.subject,chapter:r.chapter,rows:[],done:0,right:0,misses:0,last:0});
    const g=groups.get(label)!;
    g.rows.push(r);
    const recent=profile.latest.get(r.id);
    if(recent){g.done++;g.right+=Number(recent.ok);g.misses+=recent.misses;g.last=Math.max(g.last,recent.at)}
  }
  return [...groups.values()].map(g=>{
    const accuracy=g.done?g.right/g.done:0;
    const state=!g.done?'Not started':g.done<5?'Building evidence':accuracy<.5?'Needs attention':accuracy<.7?'Developing':accuracy<.85?'On track':'Strong';
    return {...g,accuracy,state};
  }).sort((a,b)=>a.label.localeCompare(b.label));
}
export function planFor(groups:ReturnType<typeof syllabus>,plan:Plan,when:number){
  const rotation=subjects[when%3];
  const score=(g:typeof groups[number])=>(plan.weak.includes(g.label)?7:0)+(plan.done.includes(g.label)?-6:0)+
    (g.done>=5?(1-g.accuracy)*6:0)+(g.subject===rotation?4:0)+Math.min(1,g.misses/5)+
    (g.last?Math.min(1,(when-dateKey(g.last))/14):1)+Math.min(.8,g.rows.length/500);
  return groups.slice().sort((a,b)=>score(b)-score(a))[0];
}
export function drillOption(c:typeof cards[number],origin:string,profile:Profile,all:Map<string,Row>,exclude:string[]=[]){
  return c.ids.filter(id=>id!==origin&&!profile.known.has(id)&&!exclude.includes(id)&&
    all.has(id)&&!!practiceAnswer(all.get(id)!.question));
}
export const options=['Dark','Light','System'] as const;
export function pref(key:string,fallback:string){try{return localStorage.getItem('wtfish.'+key)||fallback}catch{return fallback}}
export function remember(key:string,v:string){try{localStorage.setItem('wtfish.'+key,v)}catch{}}
