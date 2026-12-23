import {concept,schedule,day} from '../lib/learning';
import {levels} from '../lib/catalogue';
import {useSolo} from '../lib/solo';
import {mark} from '../lib/revision';
export default function RevisionFlags({id,at}:{id:string;at?:number}){
  const {log,update}=useSolo();
  const active=log.flags?.[id];
  function flag(label:'Guessed'|'Couldn’t start'){
    update(prev=>{
      if(prev.flags?.[id]===label)return mark(prev,id);
      let next=mark(prev,id,label)
      if(at&&label==='Guessed'&&prev.journal?.byId[id]){
        next={...next,journal:{...prev.journal,byId:{...prev.journal.byId,[id]:prev.journal.byId[id].map(t=>t.at===at?{...t,reportedGuess:true,independent:false}:t)}}}
      }
      const card=concept(id),last=prev.trials?.[id]?.at(-1);
      const d=card&&prev.drills?.[card.title];
      const now=Date.now();
      const task=prev.tasks?.[id];
      const tasks={...prev.tasks,[id]:{...schedule(task,now),status:label}};
      // A student can disclose a guess immediately after a successful check.
      // Revoke the pass only for the question that earned it.
      if(card&&d&&last?.ok&&d.passedBy===id){
        return {...next,tasks,drills:{...prev.drills,[card.title]:{...d,state:'Needs further practice',due:now+day,passedBy:undefined}}};
      }
      return {...next,tasks};
    });
  }
  return <div className="revision-flags" role="group" aria-label="Save for revision">
    <b>Revisit later</b>
    {(['Guessed','Couldn’t start'] as const).map(label=><button key={label} aria-pressed={active===label}
      onClick={()=>flag(label)}>{label}</button>)}
    {active&&<span role="status">Saved for your next practice.</span>}
    <label>Confidence after checking <select value={log.confidence?.[id]||''} onChange={e=>{
      const value=e.target.value;
      update(p=>({...p,confidence:{...p.confidence,[id]:value}}));
    }}><option value="">Unrated</option><option>Low</option><option>Medium</option><option>High</option></select></label>
  <label>My difficulty <select value={log.levels?.[id]||''} onChange={e=>{
      const value=e.target.value;
      update(p=>({...p,levels:{...p.levels,[id]:value}}));
    }}><option value="">Unrated</option>{levels.map(v=><option key={v}>{v}</option>)}</select></label>
    <button aria-pressed={!!log.important?.[id]} onClick={()=>update(p=>({...p,important:{...p.important,[id]:!p.important?.[id]}}))}>Important</button>
  </div>;
}
