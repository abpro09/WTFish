import type {PracticeLog} from './solo';
import type {PaperQuestion} from './mockExam';
export type Flag='Guessed'|'Couldn’t start';
export type Draft={skippedAt?:number;neededStart?:boolean;retrying?:boolean;confidence?:string;hints?:number;at?:number;exposed?:boolean;value:string;seconds?:number;hinted?:boolean;checked?:boolean;missed?:boolean;stuck?:boolean};
export type SessionPlan={runId?:string;title:string;ids:string[];index:number;cursor?:number;review?:boolean;drafts:Record<number,Draft>;chapter:boolean;stepsOnly?:boolean};
const resumeKey='wtfish.resume.v1';
function chapterKey(q:PaperQuestion,stepsOnly=false){
  return resumeKey+(stepsOnly?'.steps.':'.')+JSON.stringify([q.bank?.exam,q.subject,q.bank?.chapter]);
}
export function readPlan(question?:PaperQuestion,stepsOnly=false,review=false):SessionPlan|undefined{
  try{
    const p=JSON.parse(localStorage.getItem(question?chapterKey(question,stepsOnly):review?resumeKey+'.review':resumeKey)||'null');
    if(!p||!Array.isArray(p.ids)||!p.ids.length||new Set(p.ids).size!==p.ids.length||!p.ids.every((id:unknown)=>typeof id==='string')||
      typeof p.title!=='string'||!Number.isInteger(p.index)||p.index<0||p.index>=p.ids.length||
      !p.drafts||Object.values(p.drafts).some((d:any)=>!d||typeof d.value!=='string'))return;
    return p;
  }catch{return}
}
export function savePlan(questions:PaperQuestion[],title:string,chapter:boolean,index:number,drafts:SessionPlan['drafts'],stepsOnly=false,review=false,runId?:string,finish=false){
  const ids=questions.map(q=>q.bank?.id);
  if(!ids.every(Boolean))return;
  try{
    const place=review?resumeKey+'.review':resumeKey;
    const remaining=ids.map((_,i)=>i).filter(i=>!drafts[i]?.checked);
    const key=chapter?chapterKey(questions[0],stepsOnly):undefined;
    if(!remaining.length||finish){
      localStorage.removeItem(place);
      if(key)localStorage.removeItem(key);
    }else{
      const next=remaining.find(i=>i>=index)??remaining[0];
      const data=JSON.stringify({ids,title,chapter,runId,drafts,index:next,cursor:index,stepsOnly,review});
      localStorage.setItem(place,data);
      if(key)localStorage.setItem(key,data);
    }
    return true;
  }catch{return false}
}
export function mark(log:PracticeLog,id:string,flag?:Flag):PracticeLog{
  const flags={...log.flags};
  if(flag)flags[id]=flag;
  else delete flags[id];
  return {...log,flags};
}
export function queue(log:PracticeLog,allowed:Map<string,unknown>){
  const missed:string[]=[],guessed:string[]=[],stuck:string[]=[];
  const ids=new Set([...Object.keys(log.items),...Object.keys(log.flags||{})]);
  for(const id of ids){
    if(!allowed.has(id))continue;
    const flag=log.flags?.[id];
    if(flag==='Couldn’t start')stuck.push(id);
    else if(log.items[id]&&!log.items[id].correct)missed.push(id);
    else if(flag==='Guessed')guessed.push(id);
  }
  // Oldest first so a repeatedly missed item cannot block a large queue.
  const all=[...missed,...guessed,...stuck].sort((a,b)=>(log.items[a]?.at||0)-(log.items[b]?.at||0)).slice(0,30);
  const part=(ids:string[],label:string)=>{
    const n=ids.filter(id=>all.includes(id)).length;
    return n?n+' '+label:'';
  };
  return {ids:all,total:missed.length+guessed.length+stuck.length,
    label:[part(missed,'missed'),part(guessed,'guessed'),part(stuck,'couldn’t start')].filter(Boolean).join(' + ')};
}
