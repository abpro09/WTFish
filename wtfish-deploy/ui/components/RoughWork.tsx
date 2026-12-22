import {useLayoutEffect,useRef,useState} from 'react';
import {Undo2,Trash2} from 'lucide-react';
type Stroke=number[];

// Keep drawings out of the progress log. Normalised coordinates survive a
// rotation or a different viewport without storing a large bitmap.
export function RoughWork({id}:{id:string}){
  const key='wtfish.pad.v1.'+id;
  const pad=useRef<HTMLCanvasElement>(null);
  const lines=useRef<Stroke[]>([]);
  const active=useRef<number | undefined>(undefined);
  const [count,change]=useState(0);
  const [error,warn]=useState(false);
  function draw(){
    const c=pad.current!,ctx=c.getContext('2d')!;
    ctx.clearRect(0,0,c.width,c.height);
    ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#154572';
    for(const line of lines.current){
      ctx.beginPath();ctx.moveTo(line[0],line[1]);
      if(line.length===2)ctx.lineTo(line[0]+.1,line[1]);
      for(let i=2;i<line.length;i+=2)ctx.lineTo(line[i],line[i+1]);
      ctx.stroke();
    }
    change(lines.current.length);
  }
  function save(){
    try{
      if(lines.current.length)localStorage.setItem(key,JSON.stringify(lines.current));
      else localStorage.removeItem(key);
      warn(false);
    }catch{warn(true)}
  }
  useLayoutEffect(()=>{
    try{
      const data=JSON.parse(localStorage.getItem(key)||'[]');
      if(!Array.isArray(data)||!data.every(l=>Array.isArray(l)&&l.length>=2&&l.length%2===0&&l.every(Number.isFinite)))throw Error();
      lines.current=data;draw();
    }catch{warn(true)}
    const flush=()=>{if(active.current!=null)save()};
    window.addEventListener('pagehide',flush);
    return ()=>{window.removeEventListener('pagehide',flush);flush()};
  },[key]);
  function point(e:React.PointerEvent<HTMLCanvasElement>){
    const box=e.currentTarget.getBoundingClientRect();
    return [Math.round((e.clientX-box.left)*1200/box.width),Math.round((e.clientY-box.top)*640/box.height)];
  }
  function finish(e:React.PointerEvent<HTMLCanvasElement>){
    if(e.pointerId!==active.current)return;
    active.current=undefined;draw();save();
  }
  return <div className="fish-pad">
    <canvas ref={pad} width="1200" height="640" aria-label="Rough work for this question" onPointerDown={e=>{
      if(active.current!=null||e.button!==0)return;
      active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);
      lines.current.push(point(e));draw();
    }} onPointerMove={e=>{
      if(e.pointerId!==active.current)return;
      const line=lines.current.at(-1)!,ctx=e.currentTarget.getContext('2d')!;
      const [x,y]=point(e);
      ctx.beginPath();ctx.moveTo(line.at(-2)!,line.at(-1)!);ctx.lineTo(x,y);ctx.stroke();line.push(x,y);
    }} onPointerUp={finish} onLostPointerCapture={finish} onPointerCancel={finish}/>
    <div className="kit-buttons">
      <button disabled={!count} onClick={()=>{lines.current.pop();draw();save()}}><Undo2 size={16}/>Undo</button>
      <button disabled={!count} onClick={()=>{if(confirm('Clear all strokes for this question?')){lines.current=[];draw();save()}}}><Trash2 size={16}/>Clear canvas</button>
    </div>
    {error?<small role="alert">Drawing storage unavailable. Copy your work before leaving.</small>:<small>Saved for this question on this device.</small>}
  </div>;
}
