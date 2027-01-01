import {dateKey,day} from './learning';
import {events,type EventRow} from './evidence';
import {topicId,topic,assigned,type Topic} from './review';
import {scoringKey,type PaperQuestion} from './mockExam';
import type {Entry} from './studyLog';
import type {PracticeLog} from './solo';

type Bank=Map<string,{question:PaperQuestion}>;
export const monday=(at:number)=>dateKey(at)-(new Date(at).getDay()+6)%7;
export const labelDay=(d:number)=>new Date(day*d).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
export const rate=(ok:number,n:number)=>n?Math.round(100*ok/n):null;

// Practice paper history mirrors the journal. Only include submitted tests here.
export function graded(log:PracticeLog,history:Entry[],bank:Bank){
  const rows=events(log,history.filter(e=>!e.practice&&e.result?.submitted),bank).filter(r=>!r.stuck);
  // Older practice versions retained a short trial list and a latest answer.
  const keys=new Set([...Object.keys(log.trials||{}),...Object.keys(log.items)]);
  for(const id of keys){
    if(!bank.has(id)||!scoringKey(bank.get(id)!.question))continue;
    const seen=new Set(log.journal?.byId[id]?.map(t=>t.at));
    for(const t of log.trials?.[id]||[]){
      if(seen.has(t.at))continue;
      rows.push({at:t.at,ok:t.ok,seconds:t.seconds,value:'',id,mode:'Practice'});
      seen.add(t.at);
    }
    const r=log.items[id];
    if(r&&!seen.has(r.at))rows.push({at:r.at,ok:r.correct,value:r.value,reason:r.reason,id,mode:'Practice'});
  }
  return rows.sort((a,b)=>a.at-b.at);
}

type Group={topic:Topic;total:number;correct:number;missed:string[]};
export function priorities(rows:EventRow[],bank:Bank){
  const latest=new Map<string,EventRow>(),misses=new Map<string,number>();
  for(const r of rows){
    latest.set(r.id,r);
    if(!r.ok)misses.set(r.id,(misses.get(r.id)||0)+1);
  }
  const groups=new Map<string,Group>(),wrong:string[]=[];
  for(const [id,r] of latest){
    if(!r.ok)wrong.push(id);
    const t=topic(bank.get(id)!.question);
    if(!assigned(t))continue;
    const k=topicId(t);
    const g=groups.get(k)||{topic:t,total:0,correct:0,missed:[] as string[]};
    g.total++;
    if(r.ok)g.correct++;
    else g.missed.push(id);
    groups.set(k,g);
  }
  wrong.sort((a,b)=>misses.get(b)!-misses.get(a)!||latest.get(b)!.at-latest.get(a)!.at);
  const repeat=wrong.filter(id=>misses.get(id)!>1);
  const weak=[...groups.values()].filter(g=>g.total>=2&&g.correct/g.total<.7)
    .sort((a,b)=>b.missed.length-a.missed.length||a.correct/a.total-b.correct/b.total);
  return {repeat,weak,wrong,latest,misses};
}

export function report(rows:EventRow[],start:number,bank:Bank,now=Date.now()){
  const slots=Array.from({length:7},()=>({ok:0,n:0}));
  const week:EventRow[]=[],past:EventRow[]=[],previous:EventRow[]=[];
  const today=dateKey(now);
  const length=Math.max(0,Math.min(7,today-start+1));
  const missed=new Set<string>(),recovered=new Set<string>();
  let seconds=0;
  for(const r of rows){
    const d=dateKey(r.at)-start;
    if(d>=length||r.at>now)continue;
    if(d>=-7&&d<length-7)previous.push(r);
    past.push(r);
    if(d>=0){
      week.push(r);slots[d].n++;
      if(r.ok){slots[d].ok++;if(missed.has(r.id))recovered.add(r.id)}
      else recovered.delete(r.id);
      if(Number.isFinite(r.seconds)&&r.seconds!>0)seconds+=r.seconds!;
    }
    if(!r.ok)missed.add(r.id);
  }
  const checked=week.length,correct=week.filter(r=>r.ok).length;
  const accuracy=rate(correct,checked),prior=rate(previous.filter(r=>r.ok).length,previous.length);
  const delta=accuracy===null||prior===null?null:accuracy-prior;
  const focus=priorities(week,bank);
  const recent=new Set(week.map(r=>r.id));
  const again=priorities(past,bank).repeat.filter(id=>recent.has(id));
  return {start,slots,checked,correct,accuracy,delta,length,seconds,recovered:recovered.size,again,
    focus,active:slots.filter(s=>s.n).length,unique:recent.size};
}
