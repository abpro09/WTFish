import type {TaggedQuestion} from '../components/ChapterTestBuilder';
import {practiceAnswer} from './practiceAnswer';
import type {PracticeLog} from './solo';
import {readPlan} from './revision';

export function chapterRows(rows:TaggedQuestion[],exam:string,subject:string){
  const chapters=new Map<string,TaggedQuestion[]>();
  for(const row of rows){
    if(row.exam!==exam||row.question.subject!==subject)continue;
    const answer=practiceAnswer(row.question);
    if(!answer||answer.kind==='bonus')continue;
    if(!chapters.has(row.chapter))chapters.set(row.chapter,[]);
    chapters.get(row.chapter)!.push(row);
  }
  return chapters;
}

// Stable within each group. A new round starts with questions the student hasn't tried.
export function chapterRun(rows:TaggedQuestion[],log:PracticeLog,seen:Set<string>,stepsOnly=false){
  const byId=new Map(rows.map(r=>[r.id,r]));
  const plan=readPlan(rows[0].question,stepsOnly);
  if(plan&&plan.ids.length===rows.length&&plan.ids.every(id=>byId.has(id))){
    return {items:plan.ids.map(id=>byId.get(id)!),resume:plan};
  }
  const fresh:TaggedQuestion[]=[],previous:TaggedQuestion[]=[];
  for(const r of rows){
    const attempted=log.items[r.id]||seen.has(r.id)||log.flags?.[r.id];
    (attempted?previous:fresh).push(r);
  }
  return {items:[...fresh,...previous],resume:undefined};
}

// Treat vertical reading, diagonal motion and small taps as normal browser interaction.
export function swipeStep(dx:number,dy:number,width:number){
  if(Math.abs(dx)<Math.max(48,Math.min(92,width*.16))||Math.abs(dx)<1.7*Math.abs(dy))return 0;
  return dx<0?1:-1;
}
