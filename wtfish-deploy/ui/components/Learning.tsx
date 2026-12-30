import {lessonFor} from '../lib/diagnosis';
import ExamQuestion from './ExamQuestion'
import {Evidence} from './Evidence'
import {calendar,countText,be,localDate} from '../lib/format';
import {historical,events,groupById,mastery,transferred} from '../lib/evidence';
import {answerText} from '../lib/practiceAnswer';
import {useMemo,useState,useEffect} from 'react';
import RecallDeck from './RecallDeck';
import {CalendarDays,NotebookPen,FlaskConical,ChartNoAxesCombined,ArrowRight} from 'lucide-react';
import {cards,combined,defaults,dateKey,dateLabel,day,planFor,syllabus,concept,drillOption,schedule,type Plan} from '../lib/learning';
import {useSolo} from '../lib/solo';
import {subjects} from '../lib/mockExam';
import {reasons} from '../lib/review';
import type {Entry} from '../lib/studyLog';
import type {TaggedQuestion as Row} from './ChapterTestBuilder';
import type {OpenPractice} from './PracticePlan';
import {Share} from './StudyKit';
import {Calendar,Trends} from './Reports';
import {dailyMix,budget,session,patterns,recentSessions,targetGap,planWindow,lastChecks} from '../lib/coaching';
import {mainUnit,unitNames,syllabusUrl} from '../lib/catalogue';
import {marks} from '../lib/projection';
import {practiceAnswer} from '../lib/practiceAnswer';

export const labs=[
  ['Revision','revision',NotebookPen],['Planner','planner',CalendarDays],['Insights','insights',ChartNoAxesCombined],['Formulas','formulas',FlaskConical]
] as const;
export function LabLinks({tab}:{tab:number}){
  return <div className="lab-links">{labs.map(([name,path,Icon],i)=><a href={'#/'+path} key={name} aria-current={tab===7+i?'page':undefined}><Icon size={17}/>{name}</a>)}</div>;
}
type Inputs={homeExam?:string;all:Map<string,Row>;history:Entry[];open:OpenPractice;locked:boolean;tab:number;start?:(ids:string[],label:string,minutes:number)=>void};
const pc=(n:number)=>Math.round(100*n)+'%';
const until=(date:string)=>date?Date.parse(date)/day-dateKey():null;
const weekday=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export function Learning({homeExam,all,history,open,locked,tab,start}:Inputs){
  const {log,update,warning}=useSolo();
  const plan=homeExam?{...(log.plan||defaults),exam:homeExam}:log.plan||defaults;
  const [minute,refresh]=useState(0)
  useEffect(()=>{
    const tick=()=>refresh(n=>n+1)
    const timer=setInterval(tick,60000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[])
  const p=useMemo(()=>combined(log,history,all),[log,history,all,minute]);
  const groups=useMemo(()=>syllabus(all,p,plan.exam),[all,p,plan.exam]);
  const today=dateKey();
  const [custom,time]=useState<number>();
  const minutes=custom??plan.minutes;
  const [search,find]=useState('');
  const [shown,more]=useState(100);
  const [sort,order]=useState('Due first');
  const [fromDate,from]=useState('');

  const [filter,choose]=useState('');
  const [subject,select]=useState('Physics');
  const [revealed,reveal]=useState('')
  const [picked,pick]=useState<string[]>([]);

  function save(patch:Partial<Plan>){update(l=>({...l,plan:{...(l.plan||defaults),...patch}}))}
  const days=until(plan.date);
  const take=(ids:string[],title:string,review=false)=>open(ids.flatMap(id=>all.has(id)?[all.get(id)!]:[]),title,false,undefined,review||/revision|notebook|due for/i.test(title));
  const [horizon,range]=useState(7);
  const milestones=Object.entries(log.challenges||{}).filter(([name])=>name.startsWith(plan.exam+' / '));
  const checks=lastChecks(p,all,plan.exam);
  const evidence=patterns(all,p,plan.exam);
  const sessions=recentSessions(history,all,plan.exam);
  const gap=targetGap(sessions.find(t=>marks(t).max===300),plan);
  const latest=checks.filter(([,r])=>r.ok).length;
  const goal=plan.target?' · Target '+plan.target+' marks':'';
  const planLine=plan.exam+(days===null?'':days<0?' · Update your exam date':days===0?' · Exam today':' · '+days+' days left')+goal;
  const [mixSubject,setMixSubject]=useState(''),[mixChapter,setMixChapter]=useState('');
  const [mixOpen,mixToggle]=useState(false);
  const daily=planFor(groups,plan,today);
  const dueCards=cards.filter(c=>(log.recall?.[c.title]?.due??Infinity)<=today);
  const reminders=(log.reminders||[]).filter(t=>!t.done).sort((a,b)=>a.date.localeCompare(b.date));
  const target=plan.weekdays.length*log.goal;
  const [other,customise]=useState(false);
  const [manual,adjust]=useState('20');
  const transfers=cards.flatMap(card=>{
    const drill=log.drills?.[card.title];
    const old=card.ids.filter(id=>p.latest.get(id)?.ok===false).sort((a,b)=>p.latest.get(b)!.at-p.latest.get(a)!.at)[0];
    if(!old&&!drill)return [];
    if(old&&drill?.state==='Passed delayed revision'&&drill.passedBy&&p.latest.get(old)!.at>(p.latest.get(drill.passedBy)?.at||0)){
      const id=drillOption(card,old,p,all)[0];
      return [{card,origin:old,when:p.latest.get(old)!.at+day,id,state:'Needs review'}];
    }
    const origin=drill?.origin||old!;
    const when=drill?.due??p.latest.get(origin)!.at+day;
    const options=drillOption(card,origin,p,all);
    const id=drill?.id&&options.includes(drill.id)?drill.id:options[0];
    return [{card,origin,when,id,state:drill?.state||'Needs review'}];
  });
  function prove(d:typeof transfers[number]){
    update(l=>({...l,drills:{...l.drills,[d.card.title]:{origin:d.origin,id:d.id,due:d.when,state:d.state}}}));
    take([d.id],d.card.title,true);
  }
  const dueProof=transfers.sort((a,b)=>a.when-b.when).find(d=>all.get(d.id)?.exam===plan.exam&&d.when<=Date.now()&&d.id&&d.state!=='Passed delayed revision');
  const available=other?Math.max(1,Math.min(360,+manual||0)):minutes;
  const times=checks.map(([,a])=>a.seconds||0).filter(v=>v>=10&&v<=900).sort((a,b)=>a-b)
  const estimate=times.length<5?180:Math.min(360,Math.max(60,times[Math.floor(times.length/2)]))
  const count=Math.max(1,Math.min(120,Math.floor(available*60/estimate)));
  const due=p.due.filter(id=>all.get(id)?.exam===plan.exam);
  const high=useMemo(()=>new Set(tab===5?events(log,history,all).filter(t=>!t.ok&&t.confidence==='High').map(t=>t.id):[]),[tab,log,history,all]);
  const urgent=[...p.latest].filter(([id,a])=>all.get(id)?.exam===plan.exam&&!a.ok&&(a.misses>1||high.has(id))).sort((a,b)=>b[1].misses-a[1].misses||Number(high.has(b[0]))-Number(high.has(a[0]))).map(([id])=>id).slice(0,count);
  const mix=useMemo(()=>mixOpen&&tab===5?dailyMix(groups,p,plan,available,today,high,mixSubject,mixChapter):undefined,[mixOpen,tab,groups,p,plan.exam,available,today,high,mixSubject,mixChapter]);
  const reviews=p.pending.filter(id=>all.get(id)?.exam===plan.exam);
  const weak=evidence.filter(g=>g.accuracy<.6);
  const pace=daily?budget(daily,p,available):undefined;
  const focus=weak[0];
  const near=days!==null&&days>=0&&days<=7;
  const review=near||gap>0||daily?.repeat>0||daily?.state==='Needs attention';
  const revisit=focus&&(!daily||!plan.weak.includes(daily.label));
  const direct=daily&&pace?session(daily,p,pace.n,review):[];
  const streak=p.streak+' day'+(p.streak===1?'':'s')+' in a row';
  const lastWeek=[...Array(7)].reduce((sum,_,i)=>sum+(p.days.get(today-i)?.size||0),0);
  if(tab===5){
    const name=dueProof?dueProof.card.title:due.length?'Due for revision':urgent.length?'Fix recent mistakes':revisit?focus.name:daily?.chapter;
    const options=dueProof?[dueProof.id]:due.length?due.slice(0,count):urgent.length?urgent:revisit?focus.wrong.slice(0,count):direct;
    const reason=dueProof?'Test the same idea on a different question without a hint.':due.length?countText(due.length)+' '+be(due.length)+' ready for another attempt.':urgent.length?'You missed these repeatedly or rated your confidence high. Try them again without help.':
      revisit?focus.subject+' · '+focus.right+' of '+focus.ids.length+' correct on this topic. Start with the misses.':
      daily&&plan.weak.includes(daily.label)?'You marked this chapter for extra practice.':
      daily&&daily.state==='Needs attention'?daily.right+' of '+daily.done+' correct. Revisit this chapter.':
      daily?.repeat?countText(daily.repeat)+' missed more than once. Rebuild the method before checking the solution.':
      near?'Final week · Revisit previous mistakes before new material.':
      gap?'Your last test out of 300 was '+gap+' marks below your target. Start with earlier misses.':
      daily?.unsure?daily.unsure+' answers marked for review or with low confidence or help. Check retention.':
      daily?.subject+' · '+countText(daily?.rows.length||0,'archived question')+'. New questions come first.';
    const sprint=groups.flatMap(g=>g.rows.filter(r=>!p.known.has(r.id)).slice(0,1));
    const challenge=(amount:number,offset:number)=>Array.from({length:Math.min(amount,sprint.length)},(_,i)=>sprint[(offset+i)%sprint.length].id);
    return <div className="learn-home">
      <LabLinks tab={tab}/>
      <section className="learn-block learn-today">
        <div><small>Today · {planLine}</small><h2>{name}</h2><p>{reason}</p>
          {!dueProof&&!due.length&&!urgent.length&&!revisit&&pace?.measured&&<p>Timed for your pace · median {Math.round(pace.pace)} seconds per question in this chapter, capped at 1–6 minutes.</p>}
          {!!checks.length&&<p><a href="#/insights">{latest}/{checks.length} correct on your most recent distinct PYQs</a>{weak.length>0?' · Revisit '+weak[0].name:''}</p>}
          {reminders[0]&&<p><a href="#/planner">{reminders[0].title} · {dateLabel(Date.parse(reminders[0].date)/day)}</a></p>}
          <p>{streak} · {lastWeek} in 7 days · {due.length} due in {plan.exam}{plan.test&&plan.tests&&until(plan.test)!>=0?' · '+plan.tests+' on '+dateLabel(Date.parse(plan.test)/day):''}</p></div>
        <div>
          {(!dueProof||mixOpen)&&<label>Available time <select value={other?'custom':minutes} onChange={e=>{customise(e.target.value==='custom');if(e.target.value!=='custom')time(+e.target.value)}}>
            {[...new Set([5,10,15,30,60,plan.minutes])].sort((a,b)=>a-b).map(v=><option key={v} value={v}>{v} min</option>)}<option value="custom">Custom</option></select></label>}
          {(!dueProof||mixOpen)&&other&&<label>Minutes <input type="number" min="1" max="360" value={manual} onChange={e=>adjust(e.target.value)}/></label>}
          <button className="learn-go" disabled={locked||!options.length||(!dueProof&&other&&(!Number.isInteger(+manual)||+manual<1||+manual>360))} onClick={()=>dueProof?prove(dueProof):take(options,name||'Today')}>{dueProof?'Prove it today':'Practise '+countText(options.length,'PYQ')}<ArrowRight size={16}/></button>
        </div>
      </section>
      <details className="learn-filters" onToggle={e=>mixToggle(e.currentTarget.open)}>
        <summary>Personalise today’s mix</summary>
        <div className="learn-line">
          <label>Subject <select aria-label="Subject" value={mixSubject} onChange={e=>{setMixSubject(e.target.value);setMixChapter('')}}>
            <option value="">Balance all subjects</option>{subjects.map(s=><option key={s}>{s}</option>)}
          </select></label>
          <label>Chapter <select aria-label="Chapter" value={mixChapter} onChange={e=>setMixChapter(e.target.value)}>
            <option value="">All tagged chapters</option>
            {groups.filter(g=>!mixSubject||g.subject===mixSubject).map(g=><option key={g.label} value={g.label}>{g.label}</option>)}
          </select></label>
        </div>
        {mix&&<><p>{plan.exam} · {available} min · {mix.measured?'Your median pace':'Estimated pace'} · {Math.round(mix.pace)} s per question</p>
          <p>{mix.reasons.join(' · ')||'No eligible questions here. Try another chapter or wait for your next review.'}</p>
          {!!mix.ids.length&&<button className="start" disabled={locked||other&&(!Number.isInteger(+manual)||+manual<1||+manual>360)} onClick={()=>take(mix.ids,'Daily mix · '+(mixChapter||mixSubject||plan.exam))}>Practise mix · {countText(mix.ids.length,'PYQ')}</button>}
        </>}
      </details>
      {dueCards.length>0&&<div className="learn-line"><a href={'#/formulas?'+new URLSearchParams({due:dueCards[0].subject})}>Review due cards · {dueCards[0].subject} ({dueCards.filter(c=>c.subject===dueCards[0].subject).length}) →</a></div>}
      {plan.celebrate&&<details className="learn-filters"><summary>Practice challenges</summary>
        <div className="learn-line">
          {!!sprint.length&&<button disabled={locked} onClick={()=>take(challenge(3,today),'Daily challenge')}>Daily mix · {Math.min(3,sprint.length)}</button>}
          {!!sprint.length&&<button disabled={locked} onClick={()=>take(challenge(12,Math.floor(today/7)),'Weekly challenge')}>Weekly mix · {Math.min(12,sprint.length)}</button>}
          {reviews.length>0&&<button disabled={locked} onClick={()=>take(reviews.slice(0,5),'Revision challenge')}>Revision challenge · {Math.min(5,reviews.length)}</button>}
        </div><p>{sprint.length?'Mixed practice chooses unseen questions from different chapters.':'No fresh tagged questions left in this exam.'} Early revision keeps the original due date.</p>
        {milestones.map(([name,t])=><p key={name}>✓ {name.split(' / ')[1]} · {dateLabel(dateKey(t.at))} · {t.correct}/{t.size} correct</p>)}
      </details>}
    </div>;
  }
  const exam=<label>Exam<select value={plan.exam} onChange={e=>save({exam:e.target.value})}><option>JEE Main</option><option>JEE Advanced</option></select></label>;
  const tabs=<div className="learn-line">{subjects.map(s=><button key={s} aria-pressed={subject===s} onClick={()=>{select(s)}}>{s}</button>)}</div>;
  if(tab===8){
    const week=planWindow(today,horizon,plan,groups,p,planFor);
    const studyDays=week.slice(0,7).filter(t=>t.active||t.mock).length;
    return <section className="learn-block"><h2>{planLine}</h2>
    <p>Optional plan · Settings save on this device. Allow about three minutes per practice question.</p>
    <div className="learn-fields">{exam}
      <label>Exam date<input type="date" value={plan.date} onChange={e=>save({date:e.target.value})}/></label>
      <label>Target marks<input type="number" value={plan.target||''} min={1} max={720} onChange={e=>save({target:Math.min(720,Math.max(0,Math.floor(+e.target.value)))})}/></label>
      <label>Daily minutes<input type="number" value={plan.minutes} min={1} max={360} onChange={e=>save({minutes:Math.min(360,Math.max(1,Math.floor(+e.target.value)))})}/></label>
      <label>Coaching test<input value={plan.tests} maxLength={60} placeholder="Topic or title" onChange={e=>save({tests:e.target.value})}/></label>
      <label>Test date<input type="date" value={plan.test} onChange={e=>save({test:e.target.value})}/></label>
    </div>
    <div className="learn-line">{weekday.map((name,i)=><button key={name} aria-pressed={plan.weekdays.includes(i)} onClick={()=>save({weekdays:plan.weekdays.includes(i)?plan.weekdays.filter(v=>v!==i):[...plan.weekdays,i]})}>{name}</button>)}</div>
    <details><summary>Choose weak and completed chapters ({plan.weak.length} priority · {plan.done.length} completed)</summary>
      {groups.map(g=><label className="learn-row" key={g.label}>{g.label}<select value={plan.weak.includes(g.label)?'weak':plan.done.includes(g.label)?'done':''} onChange={e=>{
        const v=e.target.value;
        save({weak:plan.weak.filter(x=>x!==g.label).concat(v==='weak'?[g.label]:[]),done:plan.done.filter(x=>x!==g.label).concat(v==='done'?[g.label]:[])});
      }}><option value="">Automatic</option><option value="weak">Priority</option><option value="done">Completed</option></select></label>)}
    </details>
    <Calendar/>
    <h2>Study calendar</h2>
    <div className="learn-line">{[7,30].map(n=><button key={n} aria-pressed={horizon===n} onClick={()=>range(n)}>Next {n} days</button>)}</div>
    <p>Next 7 days · {studyDays*log.goal} question goal · {studyDays*plan.minutes} study minutes · {due.length} due for revision in {plan.exam}</p>
    {days!==null&&days>=0&&days<=30&&<p>{days<=7?'Final week · Prioritise recall and short review sets.':'Final month · Use Wednesdays and Sundays for revision on study days.'}</p>}<p>Overdue reviews stay in Revision. Priorities use your settings, recent accuracy, last practice and subject rotation. A chapter needs five attempts before we flag low accuracy.</p>
    {week.map(({d,wd,delta,coaching,mock,active,review,g,ids,due:scheduled})=>
      <div className="learn-row" key={d}><b>{weekday[wd]} · {dateLabel(d)}</b>
        {reminders.filter(r=>Date.parse(r.date)===d*day).map((t,i)=><span key={i}>{t.title}</span>)}
        {delta<=0?delta===0?'Exam day':'Plan complete':coaching?plan.tests||'Coaching test':mock?
          <a href="#/paper-archive?full=1">Mock day · Choose a paper →</a>:!active?'Rest day':
          ids.length?<button disabled={locked} onClick={()=>take(ids,scheduled.length?'Revision':g.chapter)}>
            {scheduled.length?'Scheduled revision':(review?'Revisit ':'Practise ')+g.chapter} · {countText(ids.length,'PYQ')}</button>:'No eligible PYQs'}
      </div>)}
    {warning&&<p role="alert">{warning}</p>}
  </section>;
  }
  if(tab===7){
    const recorded=groupById(events(log,history,all));
    const options=Array.from(new Set([...p.pending,...Object.keys(log.trials||{}).filter(id=>log.trials![id].some(t=>t.reason)),...Array.from(recorded).filter(([,list])=>list.some(t=>t.stuck||t.neededStart||!t.ok||t.confidence==='Guess')).map(([id])=>id),...Object.keys(log.notes||{}).filter(id=>log.notes?.[id]),...Object.keys(log.important||{}).filter(id=>log.important?.[id]),...Object.keys(log.flags||{}),...Array.from(p.latest.keys()).filter(id=>p.latest.get(id)!.misses)])).filter(id=>all.has(id));
    const visible=options.filter(id=>{
      const v=p.latest.get(id);
      return (!fromDate||dateKey(p.tasks[id]?.last||v?.at||0)===Date.parse(fromDate)/day)
        &&(!filter||(filter==='Important'?log.important?.[id]:filter==='Due'?p.due.includes(id):filter==='Repeated'?(v?.misses||0)>1:filter==='Guessed'?log.flags?.[id]==='Guessed':filter==='Unresolved'?v?.ok===false||log.flags?.[id]==='Couldn’t start':
          filter==='Corrected'?v?.ok&&!!v.misses:filter==='Due today'?p.tasks[id]&&localDate(p.tasks[id].due)===localDate(Date.now()):
          filter==='Overdue'?p.tasks[id]?.due<Date.now():filter==='High-confidence mistake'?recorded.get(id)?.some(t=>!t.ok&&t.confidence==='High'):
          filter==='Guessed correctly'?recorded.get(id)?.some(t=>t.ok&&(t.reportedGuess||t.confidence==='Guess'))||(v?.ok&&log.flags?.[id]==='Guessed'):
          filter==='Could not start'&&(log.flags?.[id]==='Couldn’t start'||recorded.get(id)?.some(t=>t.stuck||t.neededStart))?true:historical(log,history,id,filter)))
        &&[id,all.get(id)!.chapter,all.get(id)!.question.subject,log.notes?.[id]].join(' ').toLowerCase().includes(search.toLowerCase());
    });
    if(sort==='Latest first')visible.sort((a,b)=>(p.tasks[b]?.last||p.latest.get(b)?.at||0)-(p.tasks[a]?.last||p.latest.get(a)?.at||0));
    if(sort==='Chapter')visible.sort((a,b)=>all.get(a)!.chapter.localeCompare(all.get(b)!.chapter));
    const selection=(picked.length?picked:visible).slice(0,100);
    return <section className="learn-block revision-book">
      <h2>Prove it tomorrow</h2><p>Try a different PYQ on the same idea after 24 hours. We currently match {cards.filter(c=>c.ids.length).length} hand-picked concepts. A retry alone cannot pass the new-question check.</p>
      {transfers.map(d=><div className="learn-row" key={d.card.title}><div><b>{d.card.title}</b><p>{d.state}</p></div>
        {d.state!=='Passed delayed revision'&&(d.id?d.when>Date.now()?<span>Due {calendar(d.when,true)}</span>:<button disabled={locked} onClick={()=>prove(d)}>Try the follow-up</button>:<span>No fresh match available</span>)}</div>)}
      <h2>Mistake notebook · {p.due.length} due</h2>
      <p>Timed and practice mistakes appear together. Reviews after 1, 3, 7, 14 and 30 days advance only after a correct, unaided attempt on or after the due date.</p>
      <div className="learn-line no-print">
        <input aria-label="Find a mistake" placeholder="Chapter, ID or note" value={search} onChange={e=>{find(e.target.value);pick([])}}/>
        <select aria-label="Revision order" value={sort} onChange={e=>order(e.target.value)}><option>Due first</option><option>Latest first</option><option>Chapter</option></select>
        <label>Last review <input type="date" value={fromDate} onChange={e=>{from(e.target.value);pick([])}}/></label>
        <select aria-label="Mistake filter"  value={filter} onChange={e=>{choose(e.target.value);pick([])}}><option value="">All reasons</option>{['Unresolved','Corrected','Important','Due','Due today','Overdue','Repeated','Guessed','Guessed correctly','High-confidence mistake',...Object.keys(reasons)].map(s=><option key={s}>{s}</option>)}</select>
        <button disabled={locked||!selection.length} onClick={()=>take(selection,'Notebook')}>{selection.length?'Retry '+selection.length:'Retry'}</button>
        <button disabled={locked||!selection.length} onClick={()=>start?.(selection,'Notebook test',Math.min(180,selection.length*3))}>{selection.length?'Test '+selection.length:'Test'}</button>
        <Share key={selection.join()} ids={selection}/><button disabled={!visible.length} onClick={()=>print()}>Print</button>
      </div>
      {!visible.length&&<p>No matching entries. Mistakes and questions you mark for review will appear here.</p>}
      <p>Showing {Math.min(shown,visible.length)} of {visible.length}. Select up to 100 questions. With no selection, practice and tests use the first 100.</p>
      {visible.slice(0,shown).map(id=>{
        const r=all.get(id)!,v=p.latest.get(id),task=p.tasks[id];
        const list=recorded.get(id)||[],error=list.find(t=>!t.ok&&!t.stuck),card=concept(id)
        const transfer=card&&transferred(id,card.ids,recorded)
        return <div className={'learn-row'+(picked.length&&!picked.includes(id)?' no-print':'')} key={id}>
          <label><input type="checkbox" disabled={picked.length>=100&&!picked.includes(id)} checked={picked.includes(id)} onChange={()=>pick(picked.includes(id)?picked.filter(k=>k!==id):[...picked,id])}/> {r.chapter}
            <p>{r.paper} · {id}</p><p>{countText(v?.misses||0,'miss','misses')} · {v?.reason||log.flags?.[id]||task?.status||'Note'} {task?' · Due '+calendar(task.due,true):''}</p>
            {log.notes?.[id]&&<p>{log.notes[id]}</p>}</label>
          <details className="reef-log"><summary>History and notes</summary>
            <button disabled={locked} onClick={()=>reveal(revealed===id?'':id)}>{revealed===id?'Hide question':'Original question'}</button>
            {revealed===id&&!locked&&<fieldset disabled><ExamQuestion question={r.question} value={error?.value||''} onChange={()=>{}} revealAnswer/></fieldset>}
            <p>{mastery(list,p.due.includes(id),transfer)} · Key {answerText(r.question)} · {countText(list.filter(t=>t.retry).length,'recorded retry','recorded retries')}</p>
            {error&&<p>First recorded error · {error.value}</p>}
            {card?<p>{card.title} · {card.formula}</p>:lessonFor(r.question)&&<p>{lessonFor(r.question)!.concept} · {lessonFor(r.question)!.formula}</p>}
            {log.priorReasons?.[id]?.length&&<p>Previous reasons · {log.priorReasons[id].join(', ')}</p>}
            {log.levels?.[id]&&<p>Difficulty · {log.levels[id]}</p>}
            {log.confidence?.[id]&&<p>Retrospective confidence · {log.confidence[id]}</p>}
            {list.slice().reverse().map((t,j)=><p key={j}>{calendar(t.at,true)} · {t.mode} · {t.stuck?'Couldn’t start':t.value+(t.ok?' ✓ Correct':' × Incorrect')}{t.neededStart?' · Needed help starting':''}{t.hints?' · Hints '+t.hints:''}{t.exposed?' · Solution viewed':''}{t.reportedGuess?' · Guess reported afterwards':''}{t.confidence?' · '+t.confidence:''}{t.suggestion?' · Suggested '+t.suggestion:''}{t.reason?' · Confirmed '+t.reason:''}{t.detail?' · '+t.detail:''}{t.decision?' · '+t.decision:''}</p>)}
            <p>Older records may have only a summary.</p>
            {(log.trials?.[id]||[]).filter(t=>!list.some(r=>r.at===t.at)).slice().reverse().map((t,j)=><p key={j}>{calendar(t.at,true)} · {t.ok?'Correct':'Needs practice'}{t.help?' · Assisted':''} · {t.seconds}s {t.reason||''}</p>)}
            {history.filter(t=>t.mistakes?.includes(id)&&!list.some(r=>r.test===t.id)).map(t=><p key={t.id}>{calendar(t.at)} · {t.title} · {t.reasons?.[id]||'Missed'}</p>)}
            <label>Private note<textarea maxLength={1500} value={log.notes?.[id]||''} onChange={e=>{const value=e.target.value;update(l=>({...l,notes:{...l.notes,[id]:value}}))}}/></label>
            <button aria-pressed={!!log.important?.[id]} onClick={()=>update(l=>({...l,important:{...l.important,[id]:!l.important?.[id]}}))}>Important</button>
          </details>
          <button disabled={locked} onClick={()=>take([id],r.chapter)}>Revisit</button></div>;
      })}
      {visible.length>shown&&<button className="no-print" onClick={()=>more(n=>n+100)}>Show more</button>}
    </section>;
  }
  if(tab===10){
    return <RecallDeck profile={p} all={all} take={take} locked={!!locked}/>;
  }

  const areas=groups.filter(g=>g.done>=5&&g.accuracy<.6).sort((a,b)=>a.accuracy-b.accuracy);
  const targeted=areas.slice(0,3).flatMap(g=>session(g,p,5,true));
  const tests=history.filter(t=>!t.path&&marks(t).max===300&&t.ids?.every(id=>all.get(id)?.exam==='JEE Main'));
  const units=new Map<string,{total:number;done:number;right:number}>();
  if(plan.exam==='JEE Main')for(const row of all.values()){
    if(row.exam!=='JEE Main'||!practiceAnswer(row.question))continue;
    const key=mainUnit(row),record=p.latest.get(row.id);
    const s=units.get(key)||{total:0,done:0,right:0};
    s.total++;s.done+=Number(!!record);s.right+=Number(!!record?.ok);units.set(key,s);
  }
  const studied=Array.from(p.latest.entries()).filter(([id])=>all.has(id));
  return <section className="learn-block">
    <h2>Subject accuracy</h2>
    <div className="insight-subjects">{subjects.map(s=>{
      const rs=studied.filter(([id])=>all.get(id)?.question.subject===s)
      const good=rs.filter(([,r])=>r.ok).length
      return <div key={s}><b>{s}</b><strong>{rs.length?pc(good/rs.length):'—'}</strong>
        <progress max={rs.length||1} value={good} aria-label={s+' correct'}/><p>{good} of {rs.length} correct</p></div>
    })}</div>
    <details className="paper-fold"><summary>Retries, confidence and mistake causes</summary>
    <Evidence {...{log,history,all,p,locked,take}}/></details>
    <details className="paper-fold"><summary>Study activity and goals</summary>
    <h2>Activity · 12 weeks</h2>
    <p>Each day counts distinct questions checked or submitted. Older practice records retain only the latest check.</p>
    <div className="learn-heat">{Array.from({length:84},(_,i)=>{
      const d=today-83+i,n=p.days.get(d)?.size||0;
      const title=dateLabel(d)+' · '+countText(n);
      return <button key={d} title={title} aria-label={title} onClick={()=>find(title)} data-level={n>15?3:n>5?2:n?1:0}/>;
    })}</div>
    <p aria-live="polite">{search||'Choose a day for the exact count. Brighter squares mean more activity.'}</p>
    <div className="learn-kpis">{[[p.days.get(today)?.size||0,'Today'],[lastWeek,'Last 7 days'],[Array.from(p.days).reduce((n,[d,s])=>n+(d>today-30?s.size:0),0),'Last 30 days'],[p.streak,'Day streak'],[p.longest,'Best streak'],[studied.length,'Unique PYQs'],[Math.round(Object.values(log.days||{}).reduce((n,v)=>n+v.seconds,0)/60),'Practice min tracked'],[p.pending.filter(id=>p.tasks[id].stage>0).length,'Delayed passes'],[tests.length?Math.max(...tests.map(t=>marks(t).score)):'—','Best / 300']].map(([v,k])=><div key={k}><strong>{v}</strong>{k}</div>)}</div>
    <label><input type="checkbox" checked={plan.celebrate} onChange={()=>save({celebrate:!plan.celebrate})}/> Show milestones</label>
    {plan.celebrate&&<p className="badges">{[studied.length&&'First Dive',p.longest>=7&&'Deep Diver · 7 days',target>0&&lastWeek>=target&&'Weekly goal reached',p.pending.some(id=>p.tasks[id].stage>0)&&'Delayed recall',evidence.some(g=>g.accuracy>=.85)&&'Accuracy Hunter',checks.length===10&&latest>=9&&'Steady hand · 9+ of 10',Object.values(log.drills||{}).some(d=>d.state==='Passed delayed revision')&&'Master of the Deep'].filter(Boolean).join(' · ')||'Check your first answer to earn First Dive.'}</p>}
    {plan.celebrate&&<div className="tide-goals">
      <h3>Weekly goal</h3>
      {target?<><progress value={Math.min(target,lastWeek)} max={target} aria-label="Weekly practice target"/><p>{lastWeek} / {countText(target)} · Last seven days</p></>:<p>Select study days in Planner to set a weekly goal.</p>}
      {milestones.map(([name,t])=><p key={name}>✓ {name} · {dateLabel(dateKey(t.at))} · {t.correct} of {t.size} correct</p>)}
    </div>}
    </details>
    {!!targeted.length&&<><h2>Weak chapter test</h2><p>Under 60% accuracy on at least five distinct questions. Start with repeat misses in {areas.slice(0,3).map(g=>g.chapter).join(', ')}.</p>
      <button disabled={locked} onClick={()=>start?.(targeted,'Weak chapter test',targeted.length*3)}>Preview {countText(targeted.length,'PYQ')} · {targeted.length*3} min</button></>}
    <h2>Revision progress</h2>
    <p>{reviews.filter(id=>p.tasks[id].stage>0).length} of {reviews.length} scheduled questions have a delayed pass in {plan.exam}. {due.length} {be(due.length)} due now.</p>
    <div className="learn-line"><a href="#/revision">Open revision</a></div>
    <details className="paper-fold"><summary>Topics and chapter map · {plan.exam}</summary>
    <h2>Concepts and topics · {plan.exam}</h2>
    <p>Latest response on at least five distinct PYQs. Below 60% suggests review. At least 85% is strong. Archive labels are approximate.</p>
    {!evidence.length&&<p>Keep practising to build enough evidence for a comparison.</p>}
    {evidence.slice(0,4).concat(evidence.slice(4).filter(g=>g.accuracy>=.85).slice(-3)).map(g=><div key={g.subject+g.name} className="learn-row"><div><b>{g.name}</b><p>{g.subject} · {g.right}/{g.ids.length} correct · {g.accuracy<.6?'Review':g.accuracy>=.85?'Strong':'Developing'}</p></div>
      {!!g.wrong.length&&<button disabled={locked} onClick={()=>take(g.wrong.slice(0,5),'Revision · '+g.name)}>Retry {Math.min(g.wrong.length,5)}</button>}</div>)}
    <h2>Chapter map</h2>
    <p>Latest graded answer per PYQ. With five or more attempts, below 50% needs attention, 50–69% is developing, 70–84% is on track and 85% or more is strong. Includes suggested tags.</p>
    <div className="learn-line">{exam}{tabs}</div>
    {plan.exam==='JEE Main'&&<details className="unit-map"><summary>2027 Main syllabus · {subject}</summary>
      <p>Broad associations to the <a href={syllabusUrl} target="_blank" rel="noreferrer">official syllabus ↗</a>. Check older topics individually. {units.get('')?.total||0} scored Main records across subjects have no clear unit match.</p>
      <div className="learn-grid">{unitNames.filter(k=>k.startsWith(subject+' · ')).map(key=>{
        const {total,done,right}=units.get(key)||{total:0,done:0,right:0};
        const state=!done?'Not started':done<5?'Building evidence':right/done<.5?'Needs attention':right/done<.7?'Developing':right/done<.85?'On track':'Strong';
        return <button key={key} disabled={!total||locked} data-state={state} onClick={()=>location.hash='/pyqs?'+new URLSearchParams({unit:key})}>
          <b>{key.slice(subject.length+3)}</b><span>{done}/{total} attempted · {state}</span>
          <span>{done?pc(right/done)+' accuracy · ':''}Open bank →</span></button>;
      })}</div></details>}
    <div className="learn-grid">{groups.filter(g=>g.subject===subject).map(g=><button key={g.label} data-state={g.state} disabled={locked} onClick={()=>{window.location.hash='/practice?'+new URLSearchParams({subject:g.subject,exam:plan.exam,chapter:g.chapter})}}>
      <b>{g.chapter}</b><span>{g.state} · {g.done}/{g.rows.length} attempted</span><span>{g.done?pc(g.accuracy)+' accuracy · ':''}{pc(g.done/g.rows.length)} complete</span>
    </button>)}</div>
    </details>
    <details className="paper-fold"><summary>Test history and trends</summary>
    <h2>Recent sessions · {plan.exam}</h2>
    {sessions.slice(0,5).map(t=><div className="learn-row" key={t.id}><b>{dateLabel(dateKey(t.at))} · {t.title}</b><span>{t.advanced? t.advanced.score+' / '+t.advanced.max+' section marks':marks(t).score+' / '+marks(t).max+' practice marks'} · {pc(t.correct/(t.correct+t.incorrect))} exact</span></div>)}
    {!sessions.length&&<p>Complete a graded test to see your results here.</p>}
    <Trends history={history} all={all} profile={p}/>
    {plan.celebrate&&groups.filter(g=>g.done===g.rows.length).map(g=><p className="badges" key={g.label}>Chapter complete · {g.label}</p>)}
    </details>
  </section>;
}
