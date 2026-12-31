import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowRight,ArrowUpRight,Atom,BookOpen,ChartNoAxesColumn,Check,ChevronRight,Clock,FileText,FlaskConical,Layers,Library,RotateCcw,Settings2,Sigma,Target,X} from 'lucide-react';
import type {TaggedQuestion} from './ChapterTestBuilder';
import type {OpenPractice} from './PracticePlan';
import {useSolo} from '../lib/solo';
import {combined,dateKey} from '../lib/learning';
import {queue,readPlan} from '../lib/revision';
import {subjects} from '../lib/mockExam';
import {chapterRows} from '../lib/chapterPractice';
import {Learning} from './Learning';
import type {Entry} from '../lib/studyLog';
import Ocean from './Ocean';

const format=(n:number)=>n.toLocaleString('en-US');
const icons=[Atom,FlaskConical,Sigma];
const tools=[
  ['Question bank','Find a specific PYQ',Library,1],
  ['Build a test','Set chapters and time',Clock,0],
  ['Papers & mix','Browse years and shifts',Layers,3],
  ['Progress','Marks, accuracy & mistakes',ChartNoAxesColumn,2]
] as const;
function SubjectArt({i}:{i:number}){
  return <svg className="subject-art" viewBox="0 0 138 120" aria-hidden="true" fill="none" stroke="currentColor">
    {i===0?<g transform="rotate(-24 80 65)">
      {Array.from({length:8},(_,j)=><ellipse key={j} cx="80" cy="65" rx="57" ry={14+j*1.1} transform={'rotate('+j*21+' 80 65)'}/>)}
      <circle cx="80" cy="65" r="6" fill="currentColor"/><circle cx="37" cy="54" r="4" fill="currentColor"/>
    </g>:i===1?<g transform="rotate(16 80 65)">
      {[[77,56],[118,79],[77,103],[36,32],[118,32]].map(([x,y],j)=><g key={j} transform={'translate('+x+' '+y+')'}>
        <path d="M0-24L21-12V12L0 24L-21 12V-12Z"/>
        {j%2===0&&<path d="M-16-10L0-19M16-10V10M0 19L-16 10" strokeWidth="2"/>}
        <circle cx="0" cy="-24" r="3" fill="currentColor"/>
      </g>)}
    </g>:<g transform="translate(84,64) rotate(-12)">
      {[-1,1].flatMap(sign=>Array.from({length:17},(_,j)=>{
        const a=(j-8)*6;
        return <polyline key={sign+'-'+j} points={Array.from({length:33},(_,k)=>{
          const b=(k-16)*3;
          return [(.85*(a+b)),sign*(a-b)*.45+(a*a-b*b)/80].join(',');
        }).join(' ')}/>;
      }))}
    </g>}
  </svg>
}

export default function Dashboard({items,all,open,locked,retry,go,historyEntries}:{
  historyEntries:Entry[];items:TaggedQuestion[];all:Map<string,TaggedQuestion>;open:OpenPractice;locked:boolean;retry:string[];
  go:(tab:number,complete?:boolean)=>void;
}){
  const {log,update,warning}=useSolo();
  const prefs=useRef<HTMLDialogElement>(null);
  const pending=readPlan();
  const review=readPlan(undefined,false,true);
  const reviewReady=review&&review.ids.every(id=>all.has(id))?review:undefined;
  const resume=pending&&pending.ids.every(id=>all.has(id))?pending:undefined;
  const [exam,choose]=useState(()=>history.state?.homeExam??(resume?all.get(resume.ids[0])!.exam:'JEE Main'));
  useEffect(()=>{if(!history.state?.homeExam&&log.plan?.exam)choose(log.plan.exam)},[log.plan?.exam]);
  const revision=queue(log,all);
  const wrong=retry.flatMap(id=>all.has(id)?[all.get(id)!]:[]).slice(0,30);
  const rows=Object.entries(log.items).filter(([id])=>all.has(id));
  const profile=useMemo(()=>combined(log,historyEntries,all),[log,historyEntries,all]);
  const done=profile.days.get(dateKey())?.size||0;
  const right=Array.from(profile.latest.values()).filter(r=>r.ok).length;
  const stats=useMemo(()=>subjects.map(s=>{
    const map=chapterRows(items,exam,s);
    return [map.size,Array.from(map.values()).reduce((total,a)=>total+a.length,0)];
  }),[items,exam]);
  const papers=useMemo(()=>new Set(items.map(r=>r.paper)).size,[items]);
  const [edit,setEdit]=useState(false);
  const reached=done>=log.goal;
  const paused=resume&&!locked?resume:undefined;
  return <div className="dash">
    <div className="dash-top">
      <section className="sea-card">
        <Ocean/>
        <div className="sea-copy">
          <div className="sea-tag"><BookOpen size={16}/> JEE Main &amp; Advanced</div>
          <h1>{log.name?'Hi, '+log.name:'Study room'}</h1>
          {paused?<p><b>{paused.title}</b> <br/>Question {(paused.cursor??paused.index)+1} of {paused.ids.length} · Untimed practice</p>:
            <p>{format(all.size)} questions across {papers} paper sets. <br/>Understand your mistakes and revisit weak concepts. Free, with no login.</p>}
          <div className="sea-actions">
            {paused&&<button className="start" aria-label={'Continue '+paused.title+' · Question '+((paused.cursor??paused.index)+1)+' of '+paused.ids.length} onClick={()=>open(paused.ids.map(id=>all.get(id)!),paused.title,paused.chapter,paused)}>Continue practice <ArrowRight size={17}/></button>}
            <button className={paused||profile.latest.size?'more':'start'} onClick={()=>go(4)}>Practice by chapter {!paused&&<ArrowRight size={17}/>}</button>
            {(profile.latest.size>0||revision.ids.length>0||!!Object.keys(log.skippedAt||{}).length)&&<button className="more" onClick={()=>go(2)}>Quick review</button>}
            <button className="more" onClick={()=>go(3,true)}>Take a mock test</button>
          </div>
        </div>
      </section>
      <section className="daily-card" aria-label="Daily practice goal">
        <div className="daily-top"><h2><Target size={18}/>Daily goal</h2><button title="Personalise" aria-label="Personalise" onClick={()=>{setEdit(true);prefs.current?.showModal()}}><Settings2 size={18}/></button></div>
        <div className="daily-centre">
          <div className="meter" data-celebrate={reached&&log.plan?.celebrate!==false} role="progressbar" aria-label="Questions checked today" aria-valuemax={log.goal} aria-valuenow={Math.min(done,log.goal)}>
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="43" pathLength="100" strokeDasharray={Math.min(100,100*done/log.goal)+' 100'}/></svg>
            {reached?<Check size={32}/>:<strong>{Math.round(done/log.goal*100)}%</strong>}
          </div>
          <div><b>{done} <span>/ {log.goal} PYQ{log.goal===1?'':'s'}</span></b><p>{reached?'Daily goal reached':done?'Checked today':rows.length?'Start today’s practice':'Start your first question'}</p></div>
        </div>
        <div className="daily-numbers">
          <div><b>{format(profile.latest.size)}</b>Attempted</div>
          <div><b>{profile.latest.size?Math.round(100*right/profile.latest.size)+'%':'—'}</b>Latest-answer accuracy</div>
          <div><b>{format(profile.due.length)}</b>Due now</div>
        </div>
      </section>
    </div>
    <dialog className="dash-prefs" ref={prefs} onClose={()=>setEdit(false)} aria-label="Personalise your study room">
      {edit&&<form onSubmit={e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        update(prev=>({...prev,goal:Number(data.get('goal')),name:String(data.get('name')||'').trim().slice(0,28)}));
        prefs.current?.close();
      }}>
        <div><h2>Personalise your study room</h2><button type="button" aria-label="Close" onClick={()=>prefs.current?.close()}><X size={19}/></button></div>
        <label>First name (optional)<input autoFocus name="name" maxLength={28} defaultValue={log.name}/></label>
        <label>Daily PYQs<input name="goal" type="number" min={1} max={100} required defaultValue={log.goal}/></label>
        <p>Each question counts once per day. Your preferences and progress stay in this browser.</p>
        <button className="start">Save preferences</button>
      </form>}
    </dialog>
    {warning&&<p role="alert">{warning}</p>}
    {(revision.ids.length>0||wrong.length>0||paused||reviewReady)&&<div className="dash-retry">
      {reviewReady&&<button disabled={locked} onClick={()=>open(reviewReady.ids.map(id=>all.get(id)!),reviewReady.title,false,reviewReady,true)}>Resume review · {reviewReady.title}</button>}
      {revision.ids.length>0&&<button disabled={locked} onClick={()=>open(revision.ids.map(id=>all.get(id)!),'Revision',false,undefined,true)}><RotateCcw size={16}/> Retry {revision.label} <ChevronRight size={15}/></button>}
      {wrong.length>0&&<button disabled={locked} onClick={()=>open(wrong,'Test mistakes · Untimed',false,undefined,true)}><RotateCcw size={16}/> Practise test mistakes ({wrong.length})</button>}
      {paused&&<button onClick={()=>go(3,true)}><FileText size={16}/>Take a full paper</button>}
    </div>}
    {!rows.length&&!historyEntries.length&&!paused&&<div className="first-dive">
      <span>New here? Try one PYQ from each subject.</span>
      <button disabled={locked} onClick={()=>open(subjects.map(subject=>items.find(r=>r.exam===exam&&r.question.subject===subject&&r.question.practice_answer&&!['dropped','bonus'].includes(r.question.practice_answer.kind))!).filter(Boolean),'First dive')}>Try 3 questions →</button>
    </div>}
    <Learning homeExam={exam} all={all} history={historyEntries} open={open} locked={locked} tab={5}/>
    <section className="by-subject">
      <div className="dash-title">
        <h2>Practice by subject</h2>
        <div role="group" aria-label="Exam">
          {['JEE Main','JEE Advanced'].map(name=><button key={name} aria-pressed={exam===name} onClick={()=>{history.replaceState({...history.state,homeExam:name},'');choose(name)}}>{name}</button>)}
        </div>
      </div>
      <div className="subject-deck">
        {subjects.map((subject,i)=>{
          const Icon=icons[i];
          return <a key={subject} href={'#/practice?'+new URLSearchParams({exam,subject})}>
            <SubjectArt i={i}/>
            <span className="s-icon"><Icon size={23}/></span>
            <div><strong>{subject}</strong><span>{stats[i][0]} chapters · {format(stats[i][1])} PYQs</span></div>
            <ChevronRight size={18}/>
          </a>
        })}
      </div>
    </section>

    <section className="dash-tools">
      <div className="dash-title"><h2>Study tools</h2></div>
      <div>{tools.map(([name,detail,Icon,tab])=>
        <button key={name} aria-label={name} onClick={()=>go(tab)}>
          <Icon size={21}/><div><strong>{name}</strong><span>{detail}</span></div><ArrowUpRight size={16}/>
        </button>)}</div>
    </section>
    <p className="dash-note"><Check size={15}/> Progress stays in this browser. Practice and test scores are tracked separately.</p>
  </div>;
}
