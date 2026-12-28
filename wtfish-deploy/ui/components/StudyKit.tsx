import {Report} from './Diagnosis'
import {RoughWork} from './RoughWork';
import {useState,useRef,useEffect} from 'react';
import {BookOpen,Timer,PenLine,Maximize2,Minimize2} from 'lucide-react';
import {useSolo} from '../lib/solo';
import {options,pref,remember,schedule} from '../lib/learning';
import type {PaperQuestion} from '../lib/mockExam';
import './learn.css';

export function Appearance(){
  const [theme,change]=useState(()=>pref('theme','Dark'));
  useEffect(()=>{
    const media=matchMedia('(prefers-color-scheme: light)');
    function apply(){
      const v=pref('theme',theme);
      change(v);
      document.documentElement.dataset.studyTheme=v==='Light'||(v==='System'&&media.matches)?'light':'dark';
    }
    apply();media.addEventListener('change',apply);window.addEventListener('fish-theme',apply);
    return ()=>{media.removeEventListener('change',apply);window.removeEventListener('fish-theme',apply)};
  },[theme]);
  return <label className="appearance">Appearance<select value={theme} onChange={e=>{
    remember('theme',e.target.value);change(e.target.value);dispatchEvent(new Event('fish-theme'));
  }}>{options.map(v=><option key={v}>{v}</option>)}</select></label>;
}
export function Share({ids,minutes=0}:{ids:string[];minutes?:number}){
  const [link,show]=useState('');
  if(!ids.length||ids.length>100||ids.some(id=>id.startsWith('pyq:')))return null;
  const url=location.origin+'/#/pyqs?'+new URLSearchParams({set:JSON.stringify(ids),minutes:String(minutes)});
  return <span className="learn-share"><button type="button" onClick={async()=>{
    try{await navigator.clipboard.writeText(url);show('Copied')}catch{show(url)}
  }}>{link==='Copied'?'Link copied':ids.length===1&&!minutes?'Share question':minutes?'Share timed challenge':'Share practice set'}</button>
    {link&&link!=='Copied'&&<input readOnly aria-label="Copy link" value={link} onFocus={e=>e.target.select()}/>}</span>;
}

export function Kit({q,focus,toggle,elapsed,submitted}:{q:PaperQuestion;focus:boolean;toggle:()=>void;elapsed:()=>number;submitted:boolean}){
  const {log,update,warning}=useSolo();
  const id=q.bank?.id;
  const [timer,time]=useState(()=>pref('timer','off')==='on');
  const [seconds,tick]=useState(0);
  const [size,scale]=useState(()=>Number(pref('size','17')));
  const [guided,steps]=useState(()=>pref('guided','off')==='on');
  const [canvas,draw]=useState(false);
  const box=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    box.current?.closest<HTMLElement>('.solo')?.style.setProperty('--q-size',size+'px');
  },[size]);
  useEffect(()=>{
    if(!timer)return;
    tick(elapsed());
    if(!submitted){const handle=setInterval(()=>tick(elapsed()),1000);return ()=>clearInterval(handle)}
  },[timer,submitted]);
  const [full,screen]=useState(!!document.fullscreenElement);
  useEffect(()=>{
    const sync=()=>screen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange',sync);
    return ()=>document.removeEventListener('fullscreenchange',sync);
  },[]);
  const [message,notify]=useState('');
  if(!id)return null;
  return <div className="learn-kit">
    <div className="kit-buttons">
      <button aria-label="Show timer" aria-pressed={timer} onClick={()=>{remember('timer',timer?'off':'on');time(!timer)}}><Timer size={15}/>{timer?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Timer'}</button>
      <button onClick={toggle} aria-pressed={focus}>{focus?<Minimize2 size={15}/>:<Maximize2 size={15}/>}Focus</button>
      {document.fullscreenEnabled&&<button aria-pressed={full} onClick={async()=>{
        try{
          if(document.fullscreenElement)await document.exitFullscreen();
          else await document.documentElement.requestFullscreen();
        }catch{notify('Full screen unavailable. Use Focus to hide the sidebar.')}
      }}>{full?'Exit full screen':'Full screen'}</button>}
      <button data-rough aria-expanded={canvas} onClick={()=>draw(!canvas)}><PenLine size={15}/>Rough work</button>
    </div>
    {canvas&&<RoughWork id={id}/>}
    <details ref={box}>
      <summary><BookOpen size={15}/>Notes, revision &amp; reading tools</summary>
      <label>Private note<textarea value={log.notes?.[id]||''} maxLength={1500} onChange={e=>{
        const value=e.target.value;
        update(p=>({...p,notes:{...p.notes,[id]:value}}));
      }} placeholder="What will you check next time?"/></label>
      {warning&&<p role="alert">{warning}</p>}
      <div className="kit-buttons">
        <button onClick={()=>{update(p=>({...p,tasks:{...p.tasks,[id]:{...schedule(p.tasks?.[id],Date.now()),status:'Marked for revision'}}}));notify('Scheduled for tomorrow')}}>Revise tomorrow</button>
        <Share ids={[id]}/>
        {!id.startsWith('pyq:')&&<a href={'https://github.com/abpro09/WTFish/issues/new?title='+encodeURIComponent('Check question '+id)} rel="noreferrer" target="_blank">Report on GitHub ↗</a>}
      </div>
      <Report q={q}/>
      {message&&<p role="status">{message}</p>}
      <div className="kit-buttons"><Appearance/><label>Text size<select value={size} onChange={e=>{scale(+e.target.value);remember('size',e.target.value)}}>
        {[16,17,19,21,24].map(n=><option key={n} value={n}>{n}px</option>)}</select></label></div>
      <label className="step-choice"><input type="checkbox" checked={guided} onChange={e=>{steps(e.target.checked);remember('guided',e.target.checked?'on':'off');dispatchEvent(new Event('fish-guide'))}}/> Reveal worked steps one at a time where available</label>
      <p>1–4 select options · Enter checks · B bookmarks · R toggles rough work · Esc closes an overlay · H shows a hint when available · F toggles focus · ← → navigate.</p>
    </details>
  </div>
}
