import {readPractice} from './backup'
import {useEffect,useState} from 'react';
import {mark,type Flag} from './revision';
import {practiceAnswer} from './practiceAnswer';
import {outcome, type Reason} from './review';
import type {PaperQuestion} from './mockExam';

export type RecordItem={ at:number; correct:boolean; misses:number; value:string; reason?:Reason };
export type PracticeLog=import("./learning").Learning&{skippedAt?:Record<string,number>;name:string;goal:number;flags?:Record<string,Flag>;items:Record<string,RecordItem>};
const storage='wtfish.practice.v1';
const changed='wtfish-practice';
const empty:PracticeLog={name:'',goal:5,items:{}};
// All mounted study panels share the same immutable parsed snapshot.
let cachedRaw:string|null=null,cached:PracticeLog=empty
function read():PracticeLog {
  const raw=localStorage.getItem(storage);
  if(!raw)return empty;
  if(raw!==cachedRaw){cached=readPractice(raw);cachedRaw=raw}
  return cached
}
export function checked(log:PracticeLog,q:PaperQuestion,value:string,at:number):PracticeLog{
  const id=q.bank?.id;
  if(!id || !value.trim() || !practiceAnswer(q) || q.practice_answer?.kind==='bonus')return log;
  const correct=outcome(q,{saved:value})==='Correct';
  const prev=log.items[id];
  const current={...prev,at,value,correct,misses:(prev?.misses||0)+(correct?0:1),reason:correct?undefined:prev?.reason};
  return {...mark(log,id),items:{...log.items,[id]:current}};
}
export function useSolo(){
  const [log,set]=useState(empty);
  const [warning,warn]=useState('');
  useEffect(()=>{
    if(warning)return
    const sync=()=>{try{set(read())}catch{warn('Practice history is unavailable. Your work stays in this session.')}};
    sync();
    window.addEventListener('storage',sync);
    window.addEventListener(changed,sync);
    return ()=>{window.removeEventListener('storage',sync);window.removeEventListener(changed,sync)};
  },[warning]);
  function update(change:(prev:PracticeLog)=>PracticeLog){
    if(warning){set(change);return}
    try{
      const previous=localStorage.getItem(storage)
      const next=change(read())
      const value=JSON.stringify(next)
      if(localStorage.getItem(storage)!==previous)throw Error('Concurrent update')
      localStorage.setItem(storage,value)
      cached=next;cachedRaw=value
      window.dispatchEvent(new Event(changed));
    }catch{
      set(change);
      warn('Could not save practice history. Your work stays in this session.');
    }
  }
  return {log,update,warning};
}
