import {useState} from 'react';
import {useSolo} from '../lib/solo';
import {outcome} from '../lib/review';
import {concept,dateKey,day,dateLabel,moveReminder,type Reminder,type Profile} from '../lib/learning';
import type {Entry,Attempt} from '../lib/studyLog';
import type {PaperQuestion} from '../lib/mockExam';
import type {TaggedQuestion as Row} from './ChapterTestBuilder';
import {Share} from './StudyKit';
import {marks} from '../lib/projection';
import {archive} from '../lib/archive';
import {breakdown} from '../lib/catalogue';

export function Achievement({heading,details}:{heading:string;details:string}){
  const [failed,set]=useState(false);
  return <><button type="button" onClick={()=>{
    try{
      const canvas=document.createElement('canvas');
      canvas.width=1100;canvas.height=560;
      const ctx=canvas.getContext('2d')!;
      ctx.fillStyle='#08111d';ctx.fillRect(0,0,1100,560);
      ctx.fillStyle='#112a40';ctx.beginPath();ctx.moveTo(0,400);
      ctx.bezierCurveTo(400,280,720,680,1100,320);ctx.lineTo(1100,560);ctx.lineTo(0,560);ctx.fill();
      ctx.fillStyle='#66ecd0';ctx.font='bold 40px sans-serif';ctx.fillText('WTFish',76,99);
      ctx.fillStyle='#f1f6fb';ctx.font='bold 68px sans-serif';ctx.fillText(heading,76,236,945);
      ctx.font='34px sans-serif';ctx.fillText(details,76,315,945);
      ctx.fillStyle='#9ed3e8';ctx.font='28px sans-serif';ctx.fillText('www.wtfish.site   /   JEE practice',76,487);
      const a=document.createElement('a');a.download='WTFish-card.png';a.href=canvas.toDataURL('image/png');a.click();
    }catch{set(true)}
  }}>Download achievement card</button>{failed&&<span role="alert">Couldn’t create a card in this browser.</span>}</>;
}

export function Compare({entry}:{entry:Entry}){
  const [raw,edit]=useState('');
  const {score,max}=marks(entry);
  const ids=entry.ids,minutes=entry.minutes;
  if(!ids?.length||!max||!minutes||ids.length>100||ids.some(id=>id.startsWith('pyq:')))return null;
  const v=Number(raw),valid=/^-?\d+$/.test(raw)&&v<=max&&v>=-max/4;
  return <details className="reef-compare">
    <summary>Challenge a friend</summary>
    <p>Send the same questions and time limit. Your score and responses stay out of the link.</p>
    <Share ids={ids} minutes={minutes}/>
    <p>Only compare if your friend agrees and has finished this exact set. Use the +4 / −1 practice score. The number below stays on this screen.</p>
    <label>Friend’s score out of {max} <input type="number" min={-max/4} max={max} value={raw} onChange={e=>edit(e.target.value)}/></label>
    {raw&&<p role="status">{valid?'You '+score+' · Friend '+v+' · '+(score===v?'Tie':Math.abs(score-v)+' marks apart'):'Enter a whole score between '+(-max/4)+' and '+max+'.'}</p>}
    <Achievement heading={score+' / '+max+' marks'} details={ids.length+' PYQs · '+minutes+' min · Practice scoring (+4 / −1)'}/>
  </details>
}

export function TestPlots({questions,attempt}:{questions:PaperQuestion[];attempt:Attempt}){
  const {log}=useSolo();
  const [pick,set]=useState(0);
  const points=questions.map((q,i)=>({q,i,ms:attempt.times?.[i]||0,status:outcome(q,attempt.responses[i])}));
  const peak=Math.max(1,...points.map(p=>p.ms));
  const active=points[pick]||points[0];
  const series=['Correct','Incorrect','Skipped','Ungraded'];
  const colors=['#00765a','#ae342c','#5d6a85','#887442'];
  const rated=points.filter(p=>p.status==='Correct'||p.status==='Incorrect');
  const by=(get:(q:PaperQuestion)=>string)=>breakdown(rated,p=>get(p.q)).map(([title,n])=>{
    const count=rated.filter(p=>p.status==='Correct'&&get(p.q)===title).length;
    return <div className="reef-bar" key={title}><span>{title}</span><progress max={n} value={count}/><b>{count}/{n}</b></div>;
  });
  const visits=attempt.visits||[];
  return <section className="reef-plots">
    {!!visits.length&&<><h3>Visit order</h3>
      <div className="reef-visits">{visits.map((i,t)=><button key={t} aria-pressed={pick===i} onClick={()=>set(i)}>Q{i+1}</button>)}</div>
      <p>Visit sequence, including returns. Select a visit for its final outcome and total visible time.</p></>}
    <h3>Time and outcome</h3>
    <svg viewBox="0 0 360 147" role="img" aria-label="Seconds per question by outcome, detailed below">
      {series.map((s,i)=><g key={s}><text x="2" y={19+i*30} fill={colors[i]} fontSize="10">{s}</text><path d={'M60 '+(16+i*30)+'h289'} stroke="#d8e2ea"/></g>)}
      {points.filter(p=>p.ms>0).map(p=>{
        const lane=series.indexOf(p.status);
        return <circle key={p.i} cx={60+289*p.ms/peak} cy={16+lane*30+(p.i%5-2)*3} r={p.i===pick?5:3.4} fill={colors[lane]} opacity={p.i===pick?1:.66} onClick={()=>set(p.i)}><title>Q{p.i+1} · {Math.round(p.ms/1000)}s</title></circle>
      })}
      <text x="60" y="137" fontSize="10">0s</text><text x="350" y="137" textAnchor="end" fontSize="10">{Math.ceil(peak/1000)}s</text>
    </svg>
    <select aria-label="Question timing detail" value={pick} onChange={e=>set(+e.target.value)}>{points.map(p=><option key={p.i} value={p.i}>Q{p.i+1} · {p.q.subject}</option>)}</select>
    <p aria-live="polite">{active.status} · {Math.round(active.ms/1000)}s · {active.q.bank?.chapter}</p>
    {!!rated.length&&<><h3>Correct / attempted by topic</h3>
      {by(q=>concept(q.bank?.id||'')?.title||archive(q.bank?.id||'')?.topic||q.bank?.chapter||'Unassigned')}
      <h3>By archive difficulty</h3>{by(q=>archive(q.bank?.id||'')?.level||'Unrated')}
      <h3>By personal difficulty</h3>{by(q=>log.levels?.[q.bank?.id||'']||'Unrated')}
      <p>Uses your current ratings. Set these while reviewing a question.</p></>}
  </section>
}

type Inputs={history:Entry[];all:Map<string,Row>;profile:Profile};
export function Trends({history,all,profile}:Inputs){
  const comparable=history.filter(t=>!t.path&&marks(t).max===300&&t.ids?.every(id=>all.get(id)?.exam==='JEE Main')&&t.correct+t.incorrect>0).slice(0,10).reverse();
  const [idx,choose]=useState<number>();
  const selected=comparable[idx??-1]||comparable.at(-1);
  const x=(i:number)=>12+296*i/Math.max(1,comparable.length-1);
  const summary=new Map<string,number[]>();
  for(const [id,r] of [...profile.latest].sort((a,b)=>a[1].at-b[1].at)){
    const row=all.get(id);if(!row||row.chapter.startsWith('Mixed'))continue;
    const name=row.exam+' · '+row.question.subject+' · '+row.chapter;
    if(!summary.has(name))summary.set(name,[]);
    summary.get(name)!.push(Number(r.ok));
  }
  const improvements=[...summary].filter(([,v])=>v.length>=10).map(([name,v])=>{
    const sum=(arr:number[])=>arr.reduce((a,b)=>a+b,0);
    return {name,prev:sum(v.slice(-10,-5)),now:sum(v.slice(-5))};
  }).filter(v=>v.now>v.prev).sort((a,b)=>(b.now-b.prev)-(a.now-a.prev));
  const week=dateKey();
  function count(start:number){return Array.from({length:7},(_,i)=>profile.days.get(start-i)?.size||0).reduce((s,v)=>s+v,0)}
  return <>
    <h2>Weekly review</h2>
    <p>{count(week)} questions in the last seven days · {count(week-7)} in the previous seven. Each question counts once per day.</p>
    {improvements.length>0&&<><h3>Most improved chapters</h3>
      <p>Last five distinct questions compared with the previous five, using the latest attempt for each.</p>
      {improvements.slice(0,3).map(r=><p key={r.name}>{r.name} · {r.prev}/5 → {r.now}/5</p>)}</>}
    {selected&&comparable.length>=2&&<>
      <h2>JEE Main trends</h2><p>Up to ten tests out of 300, oldest first. A dashed line tracks accuracy. The solid line tracks marks as a percentage of 300.</p>
      <svg viewBox="0 0 320 148" className="reef-trends" role="img" aria-label="Marks and accuracy trend. Select a test below for exact values.">
        {[0,50,100].map(v=><path d={'M12 '+(110-v)+'H308'} key={v} stroke="currentColor" opacity=".2"/>)}
        {[false,true].map(acc=>{
          const y=(t:Entry)=>110-100*(acc?t.correct/(t.correct+t.incorrect):marks(t).score/300);
          return <g key={Number(acc)} stroke={acc?'#9297ff':'var(--tone)'} strokeWidth={2}>
            <polyline points={comparable.map((t,i)=>x(i)+','+y(t)).join(' ')} strokeDasharray={acc?'4 4':undefined} fill="none"/>
            {comparable.map((t,i)=><circle key={t.id} cx={x(i)} cy={y(t)} r={t===selected?4:2} fill="var(--surface)" onClick={()=>choose(i)}/>)}</g>
        })}
      </svg>
      <select aria-label="Inspect test trend" value={comparable.indexOf(selected)} onChange={e=>choose(+e.target.value)}>{comparable.map((t,i)=><option key={t.id} value={i}>{i+1} · {dateLabel(dateKey(t.at))} · {t.title}</option>)}</select>
      <p>{marks(selected).score}/300 · {Math.round(selected.correct*100/(selected.correct+selected.incorrect))}% accuracy</p>
    </>}
    {profile.latest.size>0&&<Achievement heading={profile.latest.size+' unique PYQs'} details={profile.longest+' day best streak · '+count(week)+' questions this week'}/>}
  </>;
}

export function Calendar(){
  const {log,update,warning}=useSolo();
  const [date,when]=useState('');
  const [title,name]=useState('');
  const list=log.reminders||[];
  function change(fn:(tasks:Reminder[])=>Reminder[]){update(l=>({...l,reminders:fn(l.reminders||[])}))}
  return <details className="reef-tasks"><summary>Mock schedule and backlog · {list.filter(t=>!t.done).length} open</summary>
    <div className="learn-line"><input aria-label="Plan item" placeholder="Mock, revision or chapter" maxLength={80} value={title} onChange={e=>name(e.target.value)}/>
    <input aria-label="Scheduled date" type="date" value={date} onChange={e=>when(e.target.value)}/>
    <button disabled={!title.trim()||!date} onClick={()=>{change(v=>[...v,{title:title.trim(),date}]);name('')}}>Add to plan</button></div>
    {list.map((t,i)=>({...t,i})).sort((a,b)=>Number(!!a.done)-Number(!!b.done)||a.date.localeCompare(b.date)).map(({i,title,date,done})=>
      <div className="learn-row" key={i}>
        <label><input type="checkbox" checked={!!done} onChange={()=>change(v=>moveReminder(v,i,{done:!done}))}/> {title} {!done&&Date.parse(date)<day*dateKey()?' · Overdue':''}</label>
        <input aria-label={'Reschedule '+title} type="date" value={date} onChange={e=>{const value=e.target.value;if(value)change(v=>moveReminder(v,i,{date:value}))}}/>
        <button onClick={()=>change(v=>v.filter((_,j)=>j!==i))}>Remove</button>
      </div>)}
    {list.some(t=>!t.done&&Date.parse(t.date)<day*dateKey())&&<button onClick={()=>change(items=>{
      let next=dateKey();
      const allowed=log.plan?.weekdays;
      const reserved=new Set(items.filter(t=>!t.done).map(t=>Date.parse(t.date)/day));
      return items.map(item=>{
        if(item.done||Date.parse(item.date)>=dateKey()*day)return item;
        while(reserved.has(next)||(allowed?.length&&!allowed.includes(new Date(next*day).getUTCDay())))next++;
        const date=new Date(next++*day).toISOString().slice(0,10);
        return {...item,date};
      });
    })}>Move overdue tasks to open study days</button>}
    {warning&&<p role="alert">{warning}</p>}
  </details>
}
