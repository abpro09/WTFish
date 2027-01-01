import {useState,useEffect,useRef} from 'react';
import {getOptions,isTextOnly,type PaperQuestion,type QuestionContent} from '../lib/mockExam';
import {borrow,paint} from '../lib/reader';
import {matchedDraft} from '../lib/draft';
import Formula from './Formula';

type Input={type:'text';value:string}|{type:'image';value:HTMLCanvasElement|HTMLImageElement};
type Session={prompt:(messages:{role:'user';content:Input[]}[],opts:{signal:AbortSignal})=>Promise<string>;destroy():void};
type API={availability:(opts:object)=>Promise<string>;create:(opts:object)=>Promise<Session>};
const api=(globalThis as {LanguageModel?:API}).LanguageModel;
const english={type:'text',languages:['en']};
function options(q:PaperQuestion){
  return {expectedInputs:isTextOnly(q)?[english]:[english,{type:'image'}],expectedOutputs:[english]};
}
async function inputs(q:PaperQuestion,signal:AbortSignal){
  const parts:Input[]=[];
  const text=(value:string)=>parts.push({type:'text',value});
  async function picture(src:string){
    if(!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:png|webp|jpe?g)$/i.test(src))throw Error();
    const image=new Image();
    image.src='.'+src;
    await image.decode();
    signal.throwIfAborted();
    parts.push({type:'image',value:image});
  }
  async function read(value:QuestionContent|string){
    if(typeof value==='string'){text(value);return}
    if(value.text)text(value.text);
    if(value.img_url)await picture(value.img_url);
    for(const [label,src] of Object.entries(value.figures||{})){
      text(label);
      await picture(src);
    }
  }
  text('Solve this JEE question in English. Derive the result in 2 to 5 concise steps, with units where relevant. Use plain text and $ delimiters for math. Do not guess. If unclear, say UNREADABLE. Finish on a separate line with ANSWER: followed only by option letters separated by commas, or a decimal number without units. No links or markup.');
  if(q.scan){
    const s=q.scan,ref=borrow(s.file);
    try{
      const book=await ref.task;
      text('Use question '+s.number+' in this excerpt.');
      for(const part of s.parts||[undefined]){
        signal.throwIfAborted();
        const page=document.createElement('canvas');
        await paint(book,part?.[0]||s.page||1,page,s.slot,part?[part[1]/10000,part[2]/10000]:undefined);
        parts.push({type:'image',value:page});
      }
    }finally{ref.release()}
  }else{
    await read(q.question_value);
    for(const [label,value] of getOptions(q)){text('Option '+label);await read(value)}
  }
  return parts;
}
// Available after answer reveal only. The model receives the public question
// and local images. No key, student response or history is in the prompt.
export default function LocalSteps({question:q}:{question:PaperQuestion}){
  const [ready,setReady]=useState('');
  const [busy,setBusy]=useState(false);
  const [draft,show]=useState('');
  const [error,warn]=useState('');
  const control=useRef<AbortController|null>(null);
  useEffect(()=>{
    if(!api)return;
    let active=true;
    api.availability(options(q)).then(status=>{
      if(active&&['available','downloadable','downloading'].includes(status))setReady(status);
    }).catch(()=>{});
    return ()=>{active=false;control.current?.abort();control.current=null};
  },[q]);
  if(!api||!ready)return null;
  async function run(){
    if(control.current)return;
    const current=new AbortController();
    control.current=current;
    const signal=current.signal;
    let session:Session|undefined;
    setBusy(true);warn('');
    try{
      session=await api!.create({...options(q),signal});
      signal.throwIfAborted();
      setReady('available');
      const content=await inputs(q,signal);
      signal.throwIfAborted();
      const answer=await session.prompt([{role:'user',content}],{signal});
      signal.throwIfAborted();
      const result=matchedDraft(q,answer);
      if(result)show(result);
      else warn('The draft did not produce a clear answer matching the key, so it was hidden.');
    }catch{
      if(!signal.aborted)warn('Couldn’t generate a local explanation. The answer key is still available.');
    }finally{
      session?.destroy();
      if(control.current===current){control.current=null;setBusy(false)}
    }
  }
  return <div className="draft-help">
    <strong>On-device AI · Unverified</strong>
    <p>{ready==='available'?'': 'Your browser may download a model of several GB. '}The model runs on this device. Its reasoning can be wrong even when the answer matches.</p>
    {draft?<div className="worked-steps"><Formula>{draft}</Formula></div>:<>
      {busy?<button type="button" onClick={()=>control.current?.abort()}>Cancel draft</button>:
      <button type="button" onClick={run}>{ready==='available'?'Draft steps here':'Download model and draft steps'}</button>}
      <p role="status">{busy?'Preparing a local draft…':error}</p>
    </>}
  </div>;
}
