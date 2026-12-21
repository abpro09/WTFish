import {useEffect,useState} from 'react';
import {mark,type Flag} from './revision';
import {practiceAnswer} from './practiceAnswer';
import {outcome, type Reason} from './review';
import type {PaperQuestion} from './mockExam';

export type RecordItem={ at:number; correct:boolean; misses:number; value:string; reason?:Reason };
export type PracticeLog=import("./learning").Learning&{name:string;goal:number;flags?:Record<string,Flag>;items:Record<string,RecordItem>};
const storage='wtfish.practice.v1';
const changed='wtfish-practice';
const empty:PracticeLog={name:'',goal:5,items:{}};
function read():PracticeLog {
  const raw=localStorage.getItem(storage);
  if(!raw)return empty;
  const data=JSON.parse(raw);
  if(!data?.items || typeof data.name!=='string'||!Number.isInteger(data.goal))throw Error();
  return data;
}
export function checked(log:PracticeLog,q:PaperQuestion,value:string,at:number):PracticeLog{
  const id=q.bank?.id;
  if(!id || !value.trim() || !practiceAnswer(q) || q.practice_answer?.kind==='bonus')return log;
  const correct=outcome(q,{saved:value})==='Correct';
  const prev=log.items[id];
  const current={at,value,correct,misses:(prev?.misses||0)+(correct?0:1),reason:correct?undefined:prev?.reason};
  return {...mark(log,id),items:{...log.items,[id]:current}};
}
export function useSolo(){
  const [log,set]=useState(empty);
  const [warning,warn]=useState('');
  useEffect(()=>{
    const sync=()=>{try{set(read())}catch{warn('Practice history is unavailable. Your work stays in this session.')}};
    sync();
    window.addEventListener('storage',sync);
    window.addEventListener(changed,sync);
    return ()=>{window.removeEventListener('storage',sync);window.removeEventListener(changed,sync)};
  },[]);
  function update(change:(prev:PracticeLog)=>PracticeLog){
    if(warning){set(change);return}
    try{
      const next=change(read());
      localStorage.setItem(storage,JSON.stringify(next));
      window.dispatchEvent(new Event(changed));
    }catch{
      set(change);
      warn('Could not save practice history. Your work stays in this session.');
    }
  }
  return {log,update,warning};
}
