import {readPractice,validate} from './backup';
import {readLog,key,type Entry} from './studyLog';
import type {PracticeLog} from './solo';

const practice='wtfish.practice.v1';
const keys=[practice,key];
type Values=(string|null)[];
const read=(store:Storage)=>keys.map(k=>store.getItem(k));
const same=(a:Values,b:Values)=>a.every((v,i)=>v===b[i]);
const json=JSON.stringify;
const invalid='Invalid progress file. Sync stopped.';
const conflict='Conflicting versions of the same attempt. Keep both files and check your backup.';
const parse=(s:string)=>JSON.parse(s,(k,v)=>{
  if(['__proto__','prototype','constructor'].includes(k))throw Error(invalid);
  return v;
});
const canonical=(obj:unknown)=>JSON.stringify(obj,(_,v)=>
  v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);

// Only graded history and review scheduling travel between browsers.
// Local drafts, active timers, login state, names, notes and drawings stay local.
export function syncProgress(values:Values){
  const p=values[0]?readPractice(values[0]):{name:'',goal:5,items:{}} as PracticeLog;
  const s=readLog(values[1]);
  return {
    practice:{items:p.items,journal:{version:2 as const,byId:p.journal?.byId||{}},
      trials:p.trials||{},tasks:p.tasks||{},skippedAt:p.skippedAt||{},solutions:p.solutions||{}},
    history:s.history.filter(e=>!e.path&&e.result?.submitted),
    practicePapers:(s.practicePapers||[]).filter(e=>e.practice?.finished)
  };
}
type Progress=ReturnType<typeof syncProgress>;
function checked(v:Progress){
  const raw=[json({...v.practice,name:'',goal:5}),json({history:v.history,practicePapers:v.practicePapers})];
  validate(json({version:2,records:{[practice]:raw[0],[key]:raw[1]}}));
  const clean=syncProgress(raw);
  if(canonical(v)!==canonical(clean))throw Error(invalid);
  return clean;
}
function mergeLists<T extends {at:number;ok:boolean;value?:string}>(a:Record<string,T[]>,b:Record<string,T[]>,limit?:number){
  const out={...a};
  for(const [id,list] of Object.entries(b)){
    const rows=new Map(list.map(r=>[r.at,r]));
    for(const t of a[id]||[]){
      const old=rows.get(t.at);
      if(old&&(t.ok!==old.ok||t.value!==old.value))throw Error(conflict);
      rows.set(t.at,{...old,...t});
    }
    out[id]=[...rows.values()].sort((x,y)=>x.at-y.at).slice(limit?-limit:0);
  }
  return out;
}
function entries(a:Entry[],b:Entry[]){
  const rows=new Map(b.map(r=>[r.id,r]));
  for(const row of a){
    const old=rows.get(row.id);
    if(old&&(canonical(old.result)!==canonical(row.result)||canonical(old.ids)!==canonical(row.ids)))throw Error(conflict);
    rows.set(row.id,old?{...old,...row,reasons:{...old.reasons,...row.reasons},reflections:{...old.reflections,...row.reflections}}:row);
  }
  return [...rows.values()].sort((x,y)=>y.at-x.at||x.id.localeCompare(y.id));
}
function latest<T>(a:Record<string,T>,b:Record<string,T>,at:(r:T)=>number){
  const out={...a};
  for(const [id,r] of Object.entries(b))if(!Object.hasOwn(out,id)||at(r)>at(out[id]))out[id]=r;
  return out;
}
export function mergeProgress(values:Values,remote:Progress){
  const self=syncProgress(values),other=checked(remote),a=self.practice,b=other.practice;
  const byId=mergeLists(a.journal.byId,b.journal.byId);
  const items=latest(a.items,b.items,r=>r.at);
  for(const id of Object.keys(items)){
    const misses=Math.max(a.items[id]?.misses||0,b.items[id]?.misses||0,byId[id]?.filter(r=>!r.ok&&!r.stuck).length||0);
    items[id]={...items[id],misses};
  }
  const practiceLog={items,journal:{version:2 as const,byId},trials:mergeLists(a.trials,b.trials,12),
    skippedAt:latest(a.skippedAt,b.skippedAt,t=>t),tasks:latest(a.tasks,b.tasks,t=>t.last),solutions:latest(a.solutions,b.solutions,t=>t)};
  const merged=checked({practice:practiceLog,history:entries(self.history,other.history),practicePapers:entries(self.practicePapers,other.practicePapers)});
  if(canonical(merged)===canonical(self))return values;
  const p:PracticeLog=values[0]?readPractice(values[0]):{name:'',goal:5,items:{}};
  const s=readLog(values[1]);
  const paused=s.practicePapers?.filter(e=>!e.practice?.finished)||[];
  if(paused.some(e=>merged.practicePapers.some(m=>m.id===e.id)))throw Error(conflict);
  const untouched=s.history.filter(e=>e.path||!e.result?.submitted);
  const result=[json({...p,...merged.practice}),json({...s,history:[...untouched,...merged.history],practicePapers:[...paused,...merged.practicePapers]})];
  validate(json({version:2,records:{[practice]:result[0],[key]:result[1]}}));
  return result;
}
const encode=(bytes:Uint8Array)=>{
  let str='';
  for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(str);
};
const decode=(s:string)=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));
const random=(n:number)=>crypto.getRandomValues(new Uint8Array(n));
const format='WTFish-sync-1';
const utf=new TextEncoder();
export async function unlock(password:string,raw:string){
  if(password.trim().length<12)throw Error('Use a passphrase of at least 12 characters.');
  const envelope=raw?parse(raw):null;
  if(raw&&envelope?.format!==format)throw Error(invalid);
  const salt=envelope?decode(envelope.salt):random(16);
  if(salt.length!==16)throw Error(invalid);
  const material=await crypto.subtle.importKey('raw',utf.encode(password),'PBKDF2',false,['deriveKey']);
  const secret=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return {
    async seal(data:Progress){
      const iv=random(12);
      const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,utf.encode(canonical(checked(data))));
      return json({format,salt:encode(salt),iv:encode(iv),payload:encode(new Uint8Array(payload))});
    },
    async open(text:string){
      const v=parse(text);
      if(v?.format!==format||v.salt!==encode(salt))throw Error(invalid);
      try{
        const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(v.iv)},secret,decode(v.payload));
        return checked(parse(new TextDecoder().decode(bytes)));
      }catch{throw Error('Check the passphrase and file. The encrypted history could not be read.')}
    }
  };
}

// Abort on concurrent edits. Roll back the first key if storage fills on the second.
export function apply(store:Storage,before:Values,after:Values){
  if(!same(before,read(store)))throw Error('Another tab changed your progress. Please reconnect.');
  const written:number[]=[];
  try{
    after.forEach((v,i)=>{
      if(v===before[i]||!v)return;
      store.setItem(keys[i],v);
      written.push(i);
    });
  }catch(e){
    for(const i of written){
      const v=before[i];
      if(store.getItem(keys[i])===after[i])v===null?store.removeItem(keys[i]):store.setItem(keys[i],v);
    }
    throw e;
  }
  for(const i of written)window.dispatchEvent(new StorageEvent('storage',{key:keys[i],oldValue:before[i],newValue:after[i]}));
}
async function readFile(file:FileSystemFileHandle){
  const blob=await file.getFile();
  if(blob.size>16*1024*1024)throw Error('Sync file is too large. Use a private backup instead.');
  return blob.text();
}
export async function connect(file:FileSystemFileHandle,password:string,create:boolean,allowed:()=>boolean){
  const initial=await readFile(file);
  if(create&&initial)throw Error('Choose a new, empty file to avoid overwriting data.');
  if(!create&&!initial)throw Error(invalid);
  const vault=await unlock(password,initial);
  let previous:Values|undefined,last:string|undefined;
  return async function sync(){
    const before=read(localStorage),raw=await readFile(file);
    if(!allowed())return false;
    if(last===raw&&previous&&same(previous,before))return true;
    if(!raw&&(last!==undefined||!create))throw Error(invalid);
    const remote=raw?await vault.open(raw):undefined;
    const result=remote?mergeProgress(before,remote):before;
    const data=syncProgress(result);
    const text=remote&&canonical(data)===canonical(remote)?raw:await vault.seal(data);
    const unchanged=()=>allowed()&&same(before,read(localStorage));
    if(!unchanged())return false;
    if(text!==raw){
      const stream=await file.createWritable();
      try{
        await stream.write(text);
        if(raw!==await readFile(file)||!unchanged()){await stream.abort();return false}
        await stream.close();
      }catch(e){await stream.abort().catch(()=>{});throw e}
    }
    if(!unchanged())return false;
    apply(localStorage,before,result);
    previous=result;last=text;
    return true;
  };
}
