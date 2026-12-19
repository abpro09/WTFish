import {useSolo} from '../lib/solo';
import {mark} from '../lib/revision';
export default function RevisionFlags({id}:{id:string}){
  const {log,update}=useSolo();
  const active=log.flags?.[id];
  return <div className="revision-flags" role="group" aria-label="Save for revision">
    <b>Revisit later</b>
    {(['Guessed','Couldn’t start'] as const).map(label=><button key={label} aria-pressed={active===label}
      onClick={()=>update(prev=>mark(prev,id,prev.flags?.[id]===label?undefined:label))}>{label}</button>)}
    {active&&<span role="status">Saved for your next practice.</span>}
  </div>
}
