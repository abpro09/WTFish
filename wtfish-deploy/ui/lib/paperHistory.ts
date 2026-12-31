import {scoringKey,type PaperQuestion} from './mockExam'
import {checkpoint,type Log,type Entry,type Attempt} from './studyLog'
import type {SessionPlan,Draft} from './revision'
import type {TaggedQuestion} from '../components/ChapterTestBuilder'
import type {PracticeLog} from './solo'
import {percent} from './review'
import {marks} from './projection'

export type PaperRun={version:1;finished:boolean;checked:number;drafts:Record<number,Draft>}
export function sameSet(a:readonly string[],b:readonly string[]){
  if(!a.length||a.length!==b.length)return false
  const wanted=new Set(a)
  return wanted.size===a.length&&new Set(b).size===a.length&&b.every(id=>wanted.has(id))
}
// A chapter drill or a custom mix that touched this shift isn't a paper attempt.
export function paperIndex(entries:Entry[],bank:Map<string,TaggedQuestion>){
  const sets=new Map<string,string[]>(),byPaper=new Map<string,Entry[]>()
  for(const r of bank.values()){
    if(!sets.has(r.paper))sets.set(r.paper,[])
    sets.get(r.paper)!.push(r.id)
  }
  for(const e of entries){
    if(!e.ids?.length||e.path||!e.result?.submitted)continue
    const title=bank.get(e.ids[0])?.paper
    if(!title||!sameSet(sets.get(title)!,e.ids))continue
    if(!byPaper.has(title))byPaper.set(title,[])
    byPaper.get(title)!.push(e)
  }
  return byPaper
}
export const runLabel=(e:Entry)=>e.practice?(e.practice.finished?'Practice':'Paused practice'):'Timed'
export function runScore(e:Entry){
  const m=e.advanced||marks(e)
  return m.score+'/'+m.max+' · '+percent(e.correct,e.incorrect)+' accuracy'
}
export function resumeRun(e:Entry):SessionPlan{
  const drafts=e.practice!.drafts
  const next=e.ids!.findIndex((_,i)=>!drafts[i]?.checked)
  return {title:e.title,ids:e.ids!,chapter:false,drafts,index:Math.max(0,next),
    cursor:e.result!.index,runId:e.id}
}
// Keep timed evidence separate. Each checked practice answer already has one
// journal event. Store the first checked answer, even when retried after a reveal.
export function recordPaper(log:Log,runId:string,title:string,questions:PaperQuestion[],drafts:Record<number,Draft>,
  cursor:number,finish:boolean,now:number,solo:PracticeLog):Log{
  const prior=log.practicePapers?.find(x=>x.id===runId)
  const ids=questions.map(q=>q.bank!.id)
  if(prior?.ids&&(prior.ids.length!==ids.length||prior.ids.some((id,i)=>ids[i]!==id)))return log
  const frozen={...prior?.practice?.drafts}
  const responses:Attempt['responses']={},times:Record<number,number>={}
  const reasons={...prior?.reasons},reflections={...prior?.reflections}
  let checked=0,remaining=0
  questions.forEach((q,i)=>{
    const d=frozen[i]?.checked||prior?.practice?.finished?frozen[i]:drafts[i]
    if(!scoringKey(q))return
    if(!d?.checked){
      remaining++
      if(d?.value||d?.seconds||d?.skippedAt)frozen[i]=d
      else delete frozen[i]
      return
    }
    checked++
    frozen[i]=d
    const id=ids[i],t=solo.journal?.byId[id]?.find(a=>a.at===d.at)
    if(t?.reason)reasons[id]=t.reason
    if(t?.detail||t?.decision)reflections[id]={detail:t.detail,decision:t.decision}
    responses[i]={saved:d.stuck?undefined:d.value,confidence:d.confidence,guessed:d.confidence==='Guess'}
    times[i]=(d.seconds||0)*1000
  })
  if(!checked&&!prior&&!Object.values(frozen).some(d=>d.value||d.skippedAt))return log
  const finished=finish||!remaining||!!prior?.practice?.finished
  const result:Attempt={index:cursor,deadline:0,times,responses,submitted:'manual'}
  const entry=checkpoint({history:[]},{id:runId,title,ids,minutes:180},questions,result,now).history[0]
  entry.practice={version:1,finished,checked,drafts:frozen}
  entry.reasons=reasons
  entry.reflections=reflections
  if(prior&&prior.practice?.checked===checked&&prior.practice?.finished===finished)entry.at=prior.at
  if(prior&&JSON.stringify(prior)===JSON.stringify(entry))return log
  return {...log,practicePapers:[entry,...(log.practicePapers||[]).filter(e=>e.id!==runId)]}
}
