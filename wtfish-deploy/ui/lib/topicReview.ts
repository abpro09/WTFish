import {archive} from './archive'
import {outcome, type Outcome} from './review'
import {scoringKey, type PaperQuestion} from './mockExam'
import type {PracticeLog} from './solo'
import type {Entry,Attempt} from './studyLog'

export type Graded=Exclude<Outcome,'Ungraded'>
export type Result={id:string; at:number; state:Graded; value?:string}
export type Results=Map<string,Result>
type Bank=ReadonlyMap<string,{question:PaperQuestion}>
export type Group={key:string;topic:string;subject:string;suggested:boolean;rows:Result[]}
export type Totals={Correct:number;Incorrect:number;Skipped:number}
export const states=['Correct','Incorrect','Skipped'] as const
export function counts(rows:Iterable<Result>):Totals{
  const n={Correct:0,Incorrect:0,Skipped:0}
  for(const r of rows)n[r.state]++
  return n
}

// Only a specific topic in the same subject is a match. A whole chapter,
// a common format or two questions without labels do not prove similarity.
export function typeOf(q:PaperQuestion){
  const id=q.bank?.id
  const tag=id&&archive(id)
  if(!tag||!tag.topic.trim()||!q.subject||!scoringKey(q))return
  return {key:q.subject+'|'+tag.topic.trim().toLowerCase(),topic:tag.topic,subject:q.subject,suggested:tag.matched}
}
export function groupTypes(results:Results,bank:Bank){
  const groups=new Map<string,Group>()
  for(const r of results.values()){
    const q=bank.get(r.id)?.question
    const t=q&&typeOf(q)
    if(!t)continue
    let g=groups.get(t.key)
    if(!g){g={...t,rows:[]};groups.set(t.key,g)}
    g.rows.push(r)
    if(t.suggested)g.suggested=true
  }
  return groups
}

export function prioritise(groups:Map<string,Group>){
  return [...groups.values()].filter(g=>g.rows.length>=2)
    .map(g=>({...g,n:counts(g.rows),last:Math.max(...g.rows.map(r=>r.at))}))
    .sort((a,b)=>b.n.Incorrect-a.n.Incorrect||
      Number(!!b.n.Correct)-Number(!!a.n.Correct)||b.last-a.last||b.n.Skipped-a.n.Skipped||b.rows.length-a.rows.length)
}
export function latestResults(log:PracticeLog,entries:Entry[],bank:Bank){
  const latest:Results=new Map(),unanswered:Results=new Map()
  function put(id:string,at:number,state:Outcome,value?:string){
    const q=bank.get(id)?.question
    if(!q||!scoringKey(q)||state==='Ungraded'||!Number.isFinite(at))return
    const prev=latest.get(id)
    if(prev&&(prev.at>at||(prev.at===at&&prev.state!=='Skipped')))return
    latest.set(id,{id,at,state,value})
  }
  for(const [id,r] of Object.entries(log.items))put(id,r.at,r.correct?'Correct':'Incorrect',r.value)
  for(const [id,a] of Object.entries(log.journal?.byId||{})){
    const last=a.at(-1)
    if(last)put(id,last.at,last.stuck?'Skipped':last.ok?'Correct':'Incorrect',last.value)
  }
  for(const [id,at] of Object.entries(log.skippedAt||{}))put(id,at,'Skipped')
  for(const e of entries){
    if(e.path||!e.ids||!e.result?.submitted||e.result.invalid)continue
    const wrong=new Set(e.mistakes),seen=new Set(e.seen)
    e.ids.forEach((id,i)=>{
      const r=e.result!.responses[i],d=e.practice?.drafts[i]
      // Use the actual answer time so finishing a paper cannot undo a later retry.
      if(d?.checked||d?.skippedAt){
        const at=d.checked?d.at:d.skippedAt
        if(!d.checked||d.stuck){put(id,at??e.at,'Skipped');return}
        const q=bank.get(id)?.question
        if(q)put(id,at??e.at,outcome(q,r),r?.saved)
      }else if(!e.practice&&seen.has(id)){
        put(id,e.at,wrong.has(id)?'Incorrect':'Correct',r?.saved)
      }else if(!e.practice||e.practice.finished){
        const q=bank.get(id)?.question
        if(!q||!scoringKey(q))return
        // Untouched blanks on a retake count in that paper. They must not
        // erase a previous solution or mistake in cross-session review.
        if(!r?.saved&&!d?.value&&!r?.draft&&!e.result!.visits?.includes(i)){
          if(!unanswered.has(id)||unanswered.get(id)!.at<e.at)unanswered.set(id,{id,at:e.at,state:'Skipped'})
        }else put(id,e.at,outcome(q,r),r?.saved)
      }
    })
  }
  for(const [id,r] of unanswered)if(!latest.has(id))latest.set(id,r)
  return latest
}
export function sessionResults(questions:PaperQuestion[],attempt:Attempt,entry?:Entry){
  const results:Results=new Map()
  questions.forEach((q,i)=>{
    const id=q.bank?.id,d=entry?.practice?.drafts[i]
    if(!id||(entry?.practice&&!entry.practice.finished&&!d?.checked&&!d?.skippedAt))return
    const r=attempt.responses[i],state=outcome(q,r)
    if(state!=='Ungraded')results.set(id,{id,state,at:d?.at??entry?.at??0,value:r?.saved})
  })
  return results
}
export function practiceSelection(rows:Result[],filter?:Graded){
  const order={Incorrect:0,Skipped:1,Correct:2}
  return rows.filter(r=>!filter||r.state===filter).sort((a,b)=>order[a.state]-order[b.state]||b.at-a.at)
}
