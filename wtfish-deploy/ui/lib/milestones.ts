// Anonymous counts per fresh browser. No ID, name, response, chapter or score leaves the browser.
const storage='wtfish.milestones.v1';
const day=86400000;
type Visit={joined:number;first?:number;returned?:boolean};
type Signal='New study browser'|'First answer checked'|'Retry within seven days';
let arrived=0;
export function signals(v:Visit,arrival:number,now:number,revisit:boolean):Signal[]{
  const events:Signal[]=[];
  if(!v.first){
    v.first=now;
    events.push('First answer checked');
  }else if(!v.returned&&revisit&&arrival>v.first&&now-v.first<=7*day&&now>v.first&&
    new Date(arrival).toDateString()!==new Date(v.first).toDateString()){
    v.returned=true;
    events.push('Retry within seven days');
  }
  return events;
}
function emit(name:Signal){
  try{
    const w=window as Window & {va?:(type:string,payload:{name:string})=>void};
    w.va?.('event',{name});
  }catch{/* Analytics never blocks practice. */}
}
export function enterStudy(){
  arrived=Date.now();
  try{
    if(localStorage.getItem(storage))return;
    const timed=JSON.parse(localStorage.getItem('wtfish.chapter.v1')||'{}');
    const solo=JSON.parse(localStorage.getItem('wtfish.practice.v1')||'{}');
    const existing=timed.history?.length||timed.active||Object.keys(solo.items||{}).length;
    localStorage.setItem(storage,JSON.stringify({joined:existing?0:arrived}));
    if(!existing)emit('New study browser');
  }catch{}
}
export function answerChecked(revisit:boolean){
  try{
    const v=JSON.parse(localStorage.getItem(storage)||'null');
    if(!v?.joined)return;
    const events=signals(v,arrived,Date.now(),revisit);
    localStorage.setItem(storage,JSON.stringify(v));
    for(const event of events)emit(event);
  }catch{}
}
