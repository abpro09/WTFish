import {archive} from './archive';
import {dateKey,day,concept,type Profile,type Plan,type syllabus} from './learning';
import type {Entry} from './studyLog';
import type {TaggedQuestion as Row} from '../components/ChapterTestBuilder';
import {practiceAnswer} from './practiceAnswer';
import {marks} from './projection';
type Group=ReturnType<typeof syllabus>[number];
export function daysLeft(plan:Plan,d:number){
  return plan.date?Date.parse(plan.date)/day-d:Infinity;
}
export function budget(g:Group,p:Profile,minutes:number){
  const observed=g.rows.map(r=>p.latest.get(r.id)?.seconds||0).filter(t=>t>=10&&t<=900).sort((a,b)=>a-b);
  const pace=observed.length>=5?Math.max(60,Math.min(360,observed[Math.floor(observed.length/2)])):180;
  return {n:Math.min(120,g.rows.length,Math.max(1,Math.floor(minutes*60/pace))),measured:observed.length>=5,pace};
}
export function session(g:Group,p:Profile,n:number,review=false){
  const score=(r:Row)=>{
    const a=p.latest.get(r.id);
    if(!a)return p.known.has(r.id)?0:2;
    if(!review)return -1;
    return (!a.ok?10:0)+(a.uncertain?4:0)+Math.min(a.misses,3)+(p.tasks[r.id]?2:0);
  };
  return g.rows.slice().sort((a,b)=>score(b)-score(a)||(p.latest.get(a.id)?.at||0)-(p.latest.get(b.id)?.at||0)).slice(0,n).map(r=>r.id);
}
export function patterns(all:Map<string,Row>,p:Profile,exam:string){
  const map=new Map<string,{name:string;subject:string;ids:string[];wrong:string[];repeats:number;right:number}>();
  for(const [id,r] of p.latest){
    const row=all.get(id);
    if(!row||row.exam!==exam)continue;
    const name=concept(id)?.title||archive(id)?.topic;
    if(!name)continue;
    const subject=row.question.subject,key=subject+' / '+name;
    if(!map.has(key))map.set(key,{name,subject,ids:[],wrong:[],repeats:0,right:0});
    const g=map.get(key)!;g.ids.push(id);
    if(r.ok)g.right++;else {g.wrong.push(id);if(r.misses>=2)g.repeats++}
  }
  return [...map.values()].filter(g=>g.ids.length>=5).map(g=>({...g,accuracy:g.right/g.ids.length}))
    .sort((a,b)=>a.accuracy-b.accuracy||b.repeats-a.repeats||b.ids.length-a.ids.length);
}
export function recentSessions(history:Entry[],all:Map<string,Row>,exam:string){
  return history.filter(t=>!t.path&&t.ids?.length&&t.ids.every(id=>all.get(id)?.exam===exam)&&t.correct+t.incorrect>0);
}
export function targetGap(t:Entry|undefined,plan:Plan){
  if(!t||!plan.target||plan.exam!=='JEE Main'||marks(t).max!==300||plan.target>300)return 0;
  return Math.max(0,plan.target-marks(t).score);
}
export function recovery(entry:Entry,all:Map<string,Row>,p:Profile){
  const wrong=new Set(entry.mistakes),seen=new Set(entry.seen);
  const candidates=(entry.ids||[]).flatMap((id,i)=>{
    const row=all.get(id);
    if(!row||!practiceAnswer(row.question))return [];
    const time=entry.result?.times?.[i]||0;
    const flag=entry.result?.responses[i]?.review;
    const type=wrong.has(id)?(p.latest.get(id)?.misses||0)>1?0:1:!seen.has(id)?2:flag?3:4;
    return [{id,i,type,time}];
  }).sort((a,b)=>a.type-b.type||b.time-a.time||a.i-b.i);
  const priority=candidates.filter(r=>r.type!==4);
  return (priority.length?priority:candidates).slice(0,5);
}
export function spacedWeekdays(d:number,plan:Plan){
  return plan.weekdays.includes(new Date(d*day).getUTCDay())&&daysLeft(plan,d)>0;
}
export function planWindow(from:number,length:number,plan:Plan,groups:Group[],p:Profile,select:(groups:Group[],plan:Plan,d:number)=>Group){
  const eligible=new Set(groups.flatMap(g=>g.rows.map(r=>r.id)));
  const pending=p.pending.filter(id=>eligible.has(id));
  const used=new Set<string>(),scheduled=new Set<string>();
  return Array.from({length},(_,i)=>{
    const d=from+i,delta=daysLeft(plan,d),wd=new Date(day*d).getUTCDay();
    const coaching=Date.parse(plan.test)===d*day;
    const mock=wd===6&&plan.minutes>=180&&delta>2&&spacedWeekdays(d,plan)&&!coaching;
    const active=spacedWeekdays(d,plan)&&!mock&&!coaching;
    const due=active?pending.filter(id=>!scheduled.has(id)&&dateKey(p.tasks[id].due)<=d).slice(0,Math.max(1,Math.floor(plan.minutes/3))):[];
    due.forEach(id=>scheduled.add(id));
    const review=delta<=7||wd===0||(delta<=30&&wd===3);
    const choices=groups.filter(g=>!used.has(g.label));
    const g=select(choices.length?choices:groups,plan,d);
    if(active&&g&&!due.length)used.add(g.label);
    const ids=due.length?due:active&&g?session(g,p,budget(g,p,plan.minutes).n,review):[];
    return {d,wd,delta,coaching,mock,active,review,g,ids,due};
  });
}
export function lastChecks(p:Profile,all:Map<string,Row>,exam:string){
  return [...p.latest].filter(([id])=>all.get(id)?.exam===exam).sort((a,b)=>b[1].at-a[1].at).slice(0,10);
}

// Use the selected exam's syllabus, without changing the saved study plan.
// A review already fixed today waits for its scheduled date. Rotate new items
// by local day, and interleave subjects within each priority group.
export function dailyMix(groups:Group[],p:Profile,plan:Plan,minutes:number,dayNumber:number,
  confident:Set<string>,subject='',chapter=''){
  const scope=groups.filter(g=>(!subject||g.subject===subject)&&(!chapter||g.label===chapter));
  const due=new Set(p.due);
  const stages=['Due','Repeated mistakes','High-confidence misses','Weak areas','Unseen','Other practice'];
  const queues=stages.map(()=>new Map<string,string[]>());
  const seconds:number[]=[];
  const add=(stage:number,g:Group,id:string)=>{
    const queue=queues[stage];
    if(!queue.has(g.subject))queue.set(g.subject,[]);
    queue.get(g.subject)!.push(id);
  };
  for(const g of scope){
    const weak=plan.weak.includes(g.label)||g.done>=5&&g.accuracy<0.6;
    for(let i=0;i<g.rows.length;i++){
      const r=g.rows[(dayNumber+i)%g.rows.length],id=r.id,a=p.latest.get(id);
      if(a?.seconds&&a.seconds>=10&&a.seconds<=900)seconds.push(a.seconds);
      if(due.has(id))add(0,g,id);
      else if(a&&!a.ok&&a.misses>1)add(1,g,id);
      else if(a&&!a.ok&&confident.has(id))add(2,g,id);
      else if(a&&!a.ok||weak&&!p.known.has(id))add(3,g,id);
      else if(!p.known.has(id))add(plan.done.includes(g.label)?5:4,g,id);
      else if(!a&&!p.tasks[id])add(5,g,id);
    }
  }
  seconds.sort((a,b)=>a-b);
  const mid=Math.floor(seconds.length/2);
  const pace=seconds.length<5?180:Math.max(60,Math.min(360,(seconds[mid]+seconds[Math.floor((seconds.length-1)/2)])/2));
  const limit=Math.min(120,Math.max(1,Math.floor(minutes*60/pace)));
  const ids:string[]=[],reasons:string[]=[];
  queues.forEach((bucket,stage)=>{
    if(ids.length>=limit||!bucket.size)return;
    const start=ids.length;
    const lists=[...bucket.values()];
    if(stage===0){
      ids.push(...lists.flat().sort((a,b)=>p.tasks[a].due-p.tasks[b].due).slice(0,limit));
    }else{
      if(stage===1)for(const list of lists)list.sort((a,b)=>p.latest.get(b)!.misses-p.latest.get(a)!.misses);
      for(let i=0;ids.length<limit&&lists.some(list=>i<list.length);i++){
        for(let j=0;j<lists.length&&ids.length<limit;j++){
          const id=lists[(dayNumber+j)%lists.length][i];
          if(id)ids.push(id)
        }
      }
    }
    if(ids.length>start)reasons.push(stages[stage]+' '+(ids.length-start));
  });
  return {ids,reasons,pace,measured:seconds.length>=5};
}
