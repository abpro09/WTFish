import {levels} from '../lib/catalogue';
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
  <label>My difficulty <select value={log.levels?.[id]||''} onChange={e=>{
      const value=e.target.value;
      update(p=>({...p,levels:{...p.levels,[id]:value}}));
    }}><option value="">Unrated</option>{levels.map(v=><option key={v}>{v}</option>)}</select></label>
    <button aria-pressed={!!log.important?.[id]} onClick={()=>update(p=>({...p,important:{...p.important,[id]:!p.important?.[id]}}))}>Important</button>
  </div>;
}
