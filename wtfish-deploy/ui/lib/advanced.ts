import {matchesAnswer,scoringKey,type PaperQuestion,type PracticeAnswer,type ResponseState} from './mockExam';

// Transcribed section rules from https://jeeadv.ac.in/archive.html.
// Each tuple ends at a SUBJECT-LOCAL original question number, followed by
// full marks, incorrect marks and whether proper option subsets earn marks.
// Never derive a section from the shuffled CBT position or a user-supplied title.
type Section=[number,number,number,boolean?];
const sections:Record<string,Section[]>={
  '2017-1':[[7,4,-2,true],[12,3,0],[18,3,-1]],
  '2017-2':[[7,3,-1],[14,4,-2,true],[18,3,0]],
  '2018-1':[[6,4,-2,true],[14,3,0],[18,3,-1]],
  '2018-2':[[6,4,-2,true],[14,3,0],[18,3,-1]],
  '2019-1':[[4,3,-1],[12,4,-1,true],[18,3,0]],
  '2019-2':[[8,4,-1,true],[14,3,0],[18,3,-1]],
  '2020-1':[[6,3,-1],[12,4,-2,true],[18,4,0]],
  '2020-2':[[6,3,-1],[12,4,-2,true],[18,4,0]],
  '2021-1':[[4,3,-1],[10,2,0],[16,4,-2,true],[19,4,0]],
  '2021-2':[[6,4,-2,true],[12,2,0],[16,3,-1],[19,4,0]],
  '2022-1':[[8,3,0],[14,4,-2,true],[18,3,-1]],
  '2022-2':[[8,3,-1],[14,4,-2,true],[18,3,-1]],
  '2023-1':[[3,4,-2,true],[7,3,-1],[13,4,0],[17,3,-1]],
  '2023-2':[[4,3,-1],[7,4,-2,true],[13,4,0],[17,3,0]],
  '2024-1':[[4,3,-1],[7,4,-2,true],[13,4,0],[17,3,-1]],
  '2024-2':[[4,3,-1],[7,4,-2,true],[13,4,0],[17,3,0]],
  '2025-1':[[4,3,-1],[7,4,-2,true],[13,4,0],[16,4,-1]],
  '2025-2':[[4,3,-1],[8,4,-2,true],[16,4,0]],
  '2026-1':[[4,3,-1],[8,4,-1,true],[12,4,0],[16,4,-1]],
  '2026-2':[[4,3,-1],[9,4,-1,true],[14,4,0],[18,2,0]]
};
export function rule(q:PaperQuestion){
  const m=q.source?.match(/^JEE Advanced (\d{4}) · Paper ([12]) · (Physics|Mathematics|Chemistry) Q(\d+)$/);
  if(!m||q.subject!==m[3]||!q.bank?.id.startsWith('advanced-'+m[1]+'-p'+m[2]+':')||+m[4]<1)return;
  const rules=sections[m[1]+'-'+m[2]];
  const section=rules?.findIndex(([end])=>+m[4]<=end);
  if(section===undefined||section<0)return;
  const [,full,wrong,partial]=rules[section];
  return {full,wrong,partial,section:section+1};
}
function credit(key:PracticeAnswer,saved:string):number{
  if(key.kind==='any_of')return Math.max(0,...key.value.map(k=>credit(k,saved)));
  if(key.kind!=='option')return 0;
  const picks=saved.split(',');
  return picks.length<key.value.length&&new Set(picks).size===picks.length&&picks.every(s=>key.value.includes(s))?picks.length:0;
}
export function advancedScore(qs:PaperQuestion[],answers:Partial<Record<number,ResponseState>>){
  if(!qs.length||qs.some(q=>q.bank?.exam!=='JEE Advanced'||!rule(q)))return;
  let score=0,max=0,partial=0,negative=0;
  const points=qs.map((q,i)=>{
    const s=rule(q)!,key=scoringKey(q);
    if(!key)return null;
    max+=s.full;
    const saved=answers[i]?.saved;
    if(!saved)return 0;
    const exact=matchesAnswer(key,saved);
    const earned=exact?s.full:(s.partial?credit(key,saved):0)||s.wrong;
    score+=earned;
    if(!exact&&earned>0)partial+=earned;
    if(earned<0)negative+=earned;
    return earned;
  });
  return {score,max,partial,negative,points};
}
