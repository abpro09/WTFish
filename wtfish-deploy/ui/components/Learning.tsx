import {useMemo,useState} from 'react';
import RecallFigure from './RecallFigure';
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
import {budget,session,patterns,recentSessions,targetGap,planWindow,lastChecks} from '../lib/coaching';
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
  const p=useMemo(()=>combined(log,history,all),[log,history,all]);
  const groups=useMemo(()=>syllabus(all,p,plan.exam),[all,p,plan.exam]);
  const today=dateKey();
  const [custom,time]=useState<number>();
  const minutes=custom??plan.minutes;
  const [search,find]=useState('');
  const [shown,more]=useState(100);
  const [sort,order]=useState('Due first');
  const [fromDate,from]=useState('');
  const [pinnedOnly,setPinned]=useState(false);
  const [filter,choose]=useState('');
  const [subject,select]=useState('Physics');
  const [picked,pick]=useState<string[]>([]);
  const [flash,show]=useState(0);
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
  const daily=planFor(groups,plan,today);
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
  const dueProof=transfers.sort((a,b)=>a.when-b.when).find(d=>plan.exam==='JEE Main'&&d.when<=Date.now()&&d.id&&d.state!=='Passed delayed revision');
  const available=other?Math.max(1,Math.min(360,+manual||0)):minutes;
  const count=Math.max(1,Math.min(120,Math.floor(available/3)));
  const due=p.due.filter(id=>all.get(id)?.exam===plan.exam);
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
    const name=dueProof?dueProof.card.title:due.length?'Due for revision':revisit?focus.name:daily?.chapter;
    const options=dueProof?[dueProof.id]:due.length?due.slice(0,count):revisit?focus.wrong.slice(0,count):direct;
    const reason=dueProof?'Test the same idea on a different question without a hint.':due.length?due.length+' questions are ready for another attempt.':
      revisit?focus.subject+' · '+focus.right+' of '+focus.ids.length+' correct on this topic. Start with the misses.':
      daily&&plan.weak.includes(daily.label)?'You marked this chapter for extra practice.':
      daily&&daily.state==='Needs attention'?daily.right+' of '+daily.done+' correct. Revisit this chapter.':
      daily?.repeat?daily.repeat+' questions missed more than once. Rebuild the method before checking the solution.':
      near?'Final week · Revisit previous mistakes before new material.':
      gap?'Your last test out of 300 was '+gap+' marks below your target. Start with earlier misses.':
      daily?.unsure?daily.unsure+' answers marked for review or with low confidence or help. Check retention.':
      daily?.subject+' · '+daily?.rows.length+' archived questions. New questions come first.';
    const sprint=groups.flatMap(g=>g.rows.filter(r=>!p.known.has(r.id)).slice(0,1));
    const challenge=(amount:number,offset:number)=>Array.from({length:Math.min(amount,sprint.length)},(_,i)=>sprint[(offset+i)%sprint.length].id);
    return <div className="learn-home">
      <LabLinks tab={tab}/>
      <section className="learn-block learn-today">
        <div><small>Today · {planLine}</small><h2>{name}</h2><p>{reason}</p>
          {!dueProof&&!due.length&&!revisit&&pace?.measured&&<p>Timed for your pace · median {Math.round(pace.pace)} seconds per question in this chapter, capped at 1–6 minutes.</p>}
          {!!checks.length&&<p><a href="#/insights">{latest}/{checks.length} correct on your most recent distinct PYQs</a>{weak.length>0?' · Revisit '+weak[0].name:''}</p>}
          {reminders[0]&&<p><a href="#/planner">{reminders[0].title} · {reminders[0].date}</a></p>}
          <p>{streak} · {lastWeek} in 7 days · {due.length} due in {plan.exam}{plan.test&&plan.tests&&until(plan.test)!>=0?' · '+plan.tests+' on '+plan.test:''}</p></div>
        <div>
          {!dueProof&&<label>Available time <select value={other?'custom':minutes} onChange={e=>{customise(e.target.value==='custom');if(e.target.value!=='custom')time(+e.target.value)}}>
            {[...new Set([5,10,15,30,60,plan.minutes])].sort((a,b)=>a-b).map(v=><option key={v} value={v}>{v} min</option>)}<option value="custom">Custom</option></select></label>}
          {!dueProof&&other&&<label>Minutes <input type="number" min="1" max="360" value={manual} onChange={e=>adjust(e.target.value)}/></label>}
          <button className="learn-go" disabled={locked||!options.length||(!dueProof&&other&&(!Number.isInteger(+manual)||+manual<1||+manual>360))} onClick={()=>dueProof?prove(dueProof):take(options,name||'Today')}>{dueProof?'Prove it today':'Practise '+options.length+' PYQs'}<ArrowRight size={16}/></button>
        </div>
      </section>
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
  const tabs=<div className="learn-line">{subjects.map(s=><button key={s} aria-pressed={subject===s} onClick={()=>{select(s);show(0)}}>{s}</button>)}</div>;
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
            {scheduled.length?'Scheduled revision':(review?'Revisit ':'Practise ')+g.chapter} · {ids.length} PYQs</button>:'No eligible PYQs'}
      </div>)}
    {warning&&<p role="alert">{warning}</p>}
  </section>;
  }
  if(tab===7){
    const options=Array.from(new Set([...p.pending,...Object.keys(log.notes||{}).filter(id=>log.notes?.[id]),...Object.keys(log.important||{}).filter(id=>log.important?.[id]),...Object.keys(log.flags||{}),...Array.from(p.latest.keys()).filter(id=>p.latest.get(id)!.misses)])).filter(id=>all.has(id));
    const visible=options.filter(id=>{
      const v=p.latest.get(id);
      return (!fromDate||dateKey(p.tasks[id]?.last||v?.at||0)===Date.parse(fromDate)/day)
        &&(!filter||(filter==='Important'?log.important?.[id]:filter==='Due'?p.due.includes(id):filter==='Repeated'?(v?.misses||0)>1:filter==='Guessed'?log.flags?.[id]==='Guessed':v?.reason===filter))
        &&[id,all.get(id)!.chapter,all.get(id)!.question.subject,log.notes?.[id]].join(' ').toLowerCase().includes(search.toLowerCase());
    });
    if(sort==='Latest first')visible.sort((a,b)=>(p.tasks[b]?.last||p.latest.get(b)?.at||0)-(p.tasks[a]?.last||p.latest.get(a)?.at||0));
    if(sort==='Chapter')visible.sort((a,b)=>all.get(a)!.chapter.localeCompare(all.get(b)!.chapter));
    const selection=(picked.length?picked:visible).slice(0,100);
    return <section className="learn-block revision-book">
      <h2>Prove it tomorrow</h2><p>Try a different PYQ on the same idea after 24 hours. We currently match {cards.filter(c=>c.ids.length).length} hand-picked concepts. A retry alone cannot pass the new-question check.</p>
      {transfers.map(d=><div className="learn-row" key={d.card.title}><div><b>{d.card.title}</b><p>{d.state}</p></div>
        {d.state!=='Passed delayed revision'&&(d.id?d.when>Date.now()?<span>Due {new Date(d.when).toLocaleString('en-IN')}</span>:<button disabled={locked} onClick={()=>prove(d)}>Try the follow-up</button>:<span>No fresh match available</span>)}</div>)}
      <h2>Mistake notebook · {p.due.length} due</h2>
      <p>Timed and practice mistakes appear together. Reviews after 1, 3, 7, 14 and 30 days advance only after a correct, unaided attempt on or after the due date.</p>
      <div className="learn-line no-print">
        <input aria-label="Find a mistake" placeholder="Chapter, ID or note" value={search} onChange={e=>{find(e.target.value);pick([])}}/>
        <select aria-label="Revision order" value={sort} onChange={e=>order(e.target.value)}><option>Due first</option><option>Latest first</option><option>Chapter</option></select>
        <label>Last review <input type="date" value={fromDate} onChange={e=>{from(e.target.value);pick([])}}/></label>
        <select aria-label="Mistake filter"  value={filter} onChange={e=>{choose(e.target.value);pick([])}}><option value="">All reasons</option>{['Important','Due','Repeated','Guessed',...Object.keys(reasons)].map(s=><option key={s}>{s}</option>)}</select>
        <button disabled={locked||!selection.length} onClick={()=>take(selection,'Notebook')}>Retry {selection.length}</button>
        <button disabled={locked||!selection.length} onClick={()=>start?.(selection,'Notebook test',Math.min(180,selection.length*3))}>Test {selection.length}</button>
        <Share key={selection.join()} ids={selection}/><button disabled={!visible.length} onClick={()=>print()}>Print</button>
      </div>
      {!visible.length&&<p>No matching entries. Mistakes and questions you mark for review will appear here.</p>}
      <p>Showing {Math.min(shown,visible.length)} of {visible.length}. Select up to 100 questions. With no selection, practice and tests use the first 100.</p>
      {visible.slice(0,shown).map(id=>{
        const r=all.get(id)!,v=p.latest.get(id),task=p.tasks[id];
        return <div className={'learn-row'+(picked.length&&!picked.includes(id)?' no-print':'')} key={id}>
          <label><input type="checkbox" disabled={picked.length>=100&&!picked.includes(id)} checked={picked.includes(id)} onChange={()=>pick(picked.includes(id)?picked.filter(k=>k!==id):[...picked,id])}/> {r.chapter}
            <p>{r.paper} · {id}</p><p>{v?.misses||0} misses · {v?.reason||log.flags?.[id]||task?.status||'Note'} {task?' · Due '+new Date(task.due).toLocaleDateString('en-IN'):''}</p>
            {log.notes?.[id]&&<p>{log.notes[id]}</p>}</label>
          <details className="reef-log"><summary>History and notes</summary>
            <p>Up to 12 tracked practice attempts, newest first. Older attempts may have only a summary.</p>
            {(log.trials?.[id]||[]).slice().reverse().map((t,j)=><p key={j}>{new Date(t.at).toLocaleString('en-IN')} · {t.ok?'Correct':'Needs practice'}{t.help?' · Assisted':''} · {t.seconds}s {t.reason||''}</p>)}
            {history.filter(t=>t.mistakes?.includes(id)).map(t=><p key={t.id}>{new Date(t.at).toLocaleDateString('en-IN')} · {t.title} · {t.reasons?.[id]||'Missed'}</p>)}
            <label>Private note<textarea maxLength={1500} value={log.notes?.[id]||''} onChange={e=>{const value=e.target.value;update(l=>({...l,notes:{...l.notes,[id]:value}}))}}/></label>
            <button aria-pressed={!!log.important?.[id]} onClick={()=>update(l=>({...l,important:{...l.important,[id]:!l.important?.[id]}}))}>Important</button>
          </details>
          <button disabled={locked} onClick={()=>take([id],r.chapter)}>Revisit</button></div>;
      })}
      {visible.length>shown&&<button className="no-print" onClick={()=>more(n=>n+100)}>Show more</button>}
    </section>;
  }
  if(tab===10){
    const recommended=cards.filter(c=>c.ids.some(id=>p.latest.get(id)?.ok===false||p.due.includes(id)));
    const list=cards.filter(c=>c.subject===subject&&(!pinnedOnly||log.pinned?.includes(c.title))&&[c.title,c.formula,c.trap].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
    const pins=log.pinned||[];
    return <section className="learn-block flashcards">
      <h2>Quick recall</h2><p>Try to answer each prompt before opening the card. Links use hand-matched questions.</p>
      {!!recommended.length&&<div className="learn-line no-print"><b>From your mistakes</b>{recommended.map(c=><button key={c.title} onClick={()=>{find('');setPinned(false);select(c.subject);show(cards.filter(v=>v.subject===c.subject).indexOf(c))}}>{c.title}</button>)}</div>}
      {tabs}<div className="learn-line no-print"><input type="search" aria-label="Find a formula" placeholder="Find a formula" value={search} onChange={e=>{find(e.target.value);show(0)}}/><button aria-pressed={pinnedOnly} onClick={()=>{setPinned(!pinnedOnly);show(0)}}>Saved only</button><button disabled={list.length<2} onClick={()=>show((flash+1+Math.floor(Math.random()*(list.length-1)))%list.length)}>Random card</button><button onClick={()=>print()}>Print sheet</button></div>
      {!list.length&&<p>{search?'No matching cards in this subject.':'No saved cards for this subject yet.'}</p>}
      {[...list.slice(flash),...list.slice(0,flash)].map((c,i)=><article className="flash" key={c.title+flash}>
        <small>{c.title}{pins.includes(c.title)?' · Saved':''}</small><h3>{c.hint}</h3>
        <details><summary>Reveal answer</summary><p>{c.formula}</p><RecallFigure title={c.title}/><p>{c.trap}</p></details>
        <div className="print-only">{c.formula} {c.trap}<RecallFigure title={c.title}/></div>
        <div className="learn-line no-print"><button onClick={()=>update(l=>({...l,pinned:pins.includes(c.title)?pins.filter(x=>x!==c.title):[...pins,c.title]}))}>{pins.includes(c.title)?'Unpin':'Pin card'}</button>
        {!!c.ids.length&&<button disabled={locked} onClick={()=>take(c.ids,c.title)}>Practise {c.ids.length} related PYQs</button>}</div>
      </article>)}
      {log.formulas&&<p className="print-only">{log.formulas}</p>}
      <label className="no-print">My formula notebook<textarea rows={5} value={log.formulas||''} maxLength={10000} onChange={e=>{const value=e.target.value;update(l=>({...l,formulas:value}))}}/></label>{warning&&<p role="alert">{warning}</p>}
    </section>;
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
    <h2>Activity · 12 weeks</h2>
    <p>Each day counts distinct questions checked or submitted. Older practice records retain only the latest check.</p>
    <div className="learn-heat">{Array.from({length:84},(_,i)=>{
      const d=today-83+i,n=p.days.get(d)?.size||0;
      const title=dateLabel(d)+' · '+n+' questions';
      return <button key={d} title={title} aria-label={title} onClick={()=>find(title)} data-level={n>15?3:n>5?2:n?1:0}/>;
    })}</div>
    <p aria-live="polite">{search||'Choose a day for the exact count. Brighter squares mean more activity.'}</p>
    <div className="learn-kpis">{[[p.days.get(today)?.size||0,'Today'],[lastWeek,'Last 7 days'],[Array.from(p.days).reduce((n,[d,s])=>n+(d>today-30?s.size:0),0),'Last 30 days'],[p.streak,'Day streak'],[p.longest,'Best streak'],[studied.length,'Unique PYQs'],[Math.round(Object.values(log.days||{}).reduce((n,v)=>n+v.seconds,0)/60),'Practice min tracked'],[p.pending.filter(id=>p.tasks[id].stage>0).length,'Delayed passes'],[tests.length?Math.max(...tests.map(t=>marks(t).score)):'—','Best / 300']].map(([v,k])=><div key={k}><strong>{v}</strong>{k}</div>)}</div>
    <label><input type="checkbox" checked={plan.celebrate} onChange={()=>save({celebrate:!plan.celebrate})}/> Show milestones</label>
    {plan.celebrate&&<p className="badges">{[studied.length&&'First Dive',p.longest>=7&&'Deep Diver · 7 days',target>0&&lastWeek>=target&&'Weekly goal reached',p.pending.some(id=>p.tasks[id].stage>0)&&'Delayed recall',evidence.some(g=>g.accuracy>=.85)&&'Accuracy Hunter',checks.length===10&&latest>=9&&'Steady hand · 9+ of 10',Object.values(log.drills||{}).some(d=>d.state==='Passed delayed revision')&&'Master of the Deep'].filter(Boolean).join(' · ')||'Check your first answer to earn First Dive.'}</p>}
    {plan.celebrate&&<div className="tide-goals">
      <h3>Weekly goal</h3>
      {target?<><progress value={Math.min(target,lastWeek)} max={target} aria-label="Weekly practice target"/><p>{lastWeek} / {target} questions · Last seven days</p></>:<p>Select study days in Planner to set a weekly goal.</p>}
      {milestones.map(([name,t])=><p key={name}>✓ {name} · {dateLabel(dateKey(t.at))} · {t.correct} of {t.size} correct</p>)}
    </div>}
    {!!targeted.length&&<><h2>Weak chapter test</h2><p>Under 60% accuracy on at least five distinct questions. Start with repeat misses in {areas.slice(0,3).map(g=>g.chapter).join(', ')}.</p>
      <button disabled={locked} onClick={()=>start?.(targeted,'Weak chapter test',targeted.length*3)}>Preview {targeted.length} PYQs · {targeted.length*3} min</button></>}
    <h2>Revision progress</h2>
    <p>{reviews.filter(id=>p.tasks[id].stage>0).length} of {reviews.length} scheduled questions have a delayed pass in {plan.exam}. {due.length} are due now.</p>
    <div className="learn-line"><a href="#/revision">Open revision</a></div>
    <h2>Concepts and topics · {plan.exam}</h2>
    <p>Latest response on at least five distinct PYQs. Below 60% suggests review. At least 85% is strong. Archive labels are approximate.</p>
    {!evidence.length&&<p>Keep practising to build enough evidence for a comparison.</p>}
    {evidence.slice(0,4).concat(evidence.slice(4).filter(g=>g.accuracy>=.85).slice(-3)).map(g=><div key={g.subject+g.name} className="learn-row"><div><b>{g.name}</b><p>{g.subject} · {g.right}/{g.ids.length} correct · {g.accuracy<.6?'Review':g.accuracy>=.85?'Strong':'Developing'}</p></div>
      {!!g.wrong.length&&<button disabled={locked} onClick={()=>take(g.wrong.slice(0,5),'Revision · '+g.name)}>Retry {Math.min(g.wrong.length,5)}</button>}</div>)}
    <h2>Recent sessions · {plan.exam}</h2>
    {sessions.slice(0,5).map(t=><div className="learn-row" key={t.id}><b>{dateLabel(dateKey(t.at))} · {t.title}</b><span>{t.advanced? t.advanced.score+' / '+t.advanced.max+' section marks':marks(t).score+' / '+marks(t).max+' practice marks'} · {pc(t.correct/(t.correct+t.incorrect))} exact</span></div>)}
    {!sessions.length&&<p>Complete a graded test to see your results here.</p>}
    <Trends history={history} all={all} profile={p}/>
    {plan.celebrate&&groups.filter(g=>g.done===g.rows.length).map(g=><p className="badges" key={g.label}>Chapter complete · {g.label}</p>)}
    <h2>Subject accuracy</h2>
    {subjects.map(s=>{
      const rs=studied.filter(([id])=>all.get(id)?.question.subject===s);
      return <div key={s} className="learn-row"><b>{s}</b>{rs.length?pc(rs.filter(([,r])=>r.ok).length/rs.length)+' · '+rs.length+' questions':'No attempts'}</div>;
    })}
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
  </section>;
}
