import {useEffect,useRef,useSyncExternalStore} from 'react';
import {Cloud} from 'lucide-react';
import {connect} from '../lib/sync';

type Picker={
  showSaveFilePicker?:(options:object)=>Promise<FileSystemFileHandle>;
  showOpenFilePicker?:(options:object)=>Promise<FileSystemFileHandle[]>;
};
type Handle=FileSystemFileHandle&{requestPermission?:(options:{mode:string})=>Promise<string>};
const picker=globalThis as Picker;
let linked:(()=>Promise<boolean>)|undefined,paused=true,busy=false,generation=0;
let message='Off · History stays in this browser';
const subscribe=(fn:()=>void)=>{
  window.addEventListener('fish-sync',fn);
  return ()=>window.removeEventListener('fish-sync',fn);
};
const publish=(text:string)=>{message=text;window.dispatchEvent(new Event('fish-sync'))};
function stop(reason='Disconnected. The encrypted file stays in your folder.'){
  generation++;linked=undefined;busy=false;publish(reason);
}
function fail(e:unknown){
  stop(e instanceof DOMException?e.name==='AbortError'?'File selection cancelled.':'No access to the sync file or browser storage. Check permissions and available space.':
    e instanceof Error&&e.constructor===Error?e.message:'Could not read progress. Check the file and reconnect.');
}
async function run(){
  if(paused||busy||!linked)return;
  const token=generation;
  busy=true;
  try{
    const ok=await linked();
    if(token!==generation)return;
    busy=false;
    publish(ok?'Synced with file at '+new Date().toLocaleTimeString('en-IN'):'Changes pending. Waiting for a quiet moment to retry.');
  }catch(e){if(token===generation)fail(e)}
}
// A link lives only in this tab and survives client-side route changes.
export function useSyncGate(blocked:boolean){
  useEffect(()=>{
    paused=blocked;
    if(blocked)return;
    const resume=()=>{if(!document.hidden)void run()};
    const defer=setTimeout(resume,500);
    const timer=setInterval(resume,25000);
    window.addEventListener('focus',resume);
    return ()=>{
      paused=true;clearInterval(timer);clearTimeout(defer);
      window.removeEventListener('focus',resume);
    };
  },[blocked]);
}
export function CloudSync({locked}:{locked:boolean}){
  const status=useSyncExternalStore(subscribe,()=>message,()=>message);
  const pass=useRef<HTMLInputElement>(null);
  async function link(create:boolean){
    const field=pass.current!;
    if(!field.reportValidity())return;
    const password=field.value;
    if(password.trim().length<12){publish('Please use 12 or more characters.');return}
    const token=++generation;
    busy=true;publish('Waiting for file access…');
    try{
      const options={types:[{description:'WTFish encrypted history',accept:{'application/octet-stream':['.wtfish']}}]};
      const file:Handle=create?await picker.showSaveFilePicker!({...options,suggestedName:'WTFish-history.wtfish'}):
        (await picker.showOpenFilePicker!(options))[0];
      if(file.requestPermission&&await file.requestPermission({mode:'readwrite'})!=='granted')throw Error('Read and write permission is required for this file.');
      if(token!==generation)return;
      field.value='';
      publish('Checking the encrypted history…');
      const sync=await connect(file,password,create,()=>!paused&&generation===token);
      if(token!==generation)return;
      linked=sync;busy=false;publish('Connected · Sync pending');
      await run();
    }catch(e){if(token===generation)fail(e)}
  }
  return <details id="sync" className="sync-box">
    <summary><Cloud size={17} aria-hidden="true"/> Cloud folder sync · {linked?'Connected':'Optional'}</summary>
    <p>Choose a private folder your desktop already syncs through Drive, OneDrive or Dropbox. On another computer, wait for the file to arrive and open it here with the same passphrase.</p>
    <p>Practice answers, mistake reflections, review schedules and completed paper results merge automatically while this tab is open and idle. Use one device at a time. Deletions do not sync. Keep the passphrase safe. You’ll need it to reconnect after a reload.</p>
    {picker.showOpenFilePicker&&picker.showSaveFilePicker&&window.crypto?.subtle?
      <>
        {!linked&&<label>File passphrase <input type="password" autoComplete="off" minLength={12} required ref={pass} disabled={locked||busy} placeholder="At least 12 characters"/></label>}
        <div className="sync-actions">
          {linked?<button disabled={locked||busy} onClick={run}>Sync now</button>:<>
            <button disabled={locked||busy} onClick={()=>link(true)}>Create encrypted file</button>
            <button disabled={locked||busy} onClick={()=>link(false)}>Connect existing file</button>
          </>}
          {(linked||busy)&&<button onClick={()=>stop()}>{linked?'Disconnect':'Cancel'}</button>}
        </div>
        <p role="status">{locked?'Paused until the active session closes.':status}</p>
      </>:<p>File sync needs a compatible desktop browser such as Chrome or Edge. You can also use the full backup below.</p>}
  </details>;
}
