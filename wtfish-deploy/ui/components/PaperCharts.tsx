import {useState} from 'react'
import {getSubject,subjects,scorePaper,type PaperQuestion} from '../lib/mockExam'
import {percent} from '../lib/review'
import {marks} from '../lib/projection'
import {advancedScore} from '../lib/advanced'
import type {Entry,Attempt} from '../lib/studyLog'
import {calendar} from '../lib/format'
import './paperCharts.css'

export function ScoreChart({questions,attempt,pending=0,review}:{questions:PaperQuestion[];attempt:Attempt;pending?:number;review?:(state?:import('../lib/topicReview').Graded,subject?:string)=>void}){
  const {total:t,bySubject}=scorePaper(questions,attempt.responses)
  const adv=advancedScore(questions,attempt.responses)
  const parts=[['Correct',t.correct,'#65ebcb'],['Wrong',t.incorrect,'#ff8c85'],['Skipped',t.skipped-pending,'#7391b1'],['Ungraded',t.ungraded,'#f8cb77'],['Pending',pending,'#becbda']] as const
  const attempted=t.correct+t.incorrect
  const sum=Object.values(attempt.times||{}).reduce((a,b)=>a+b,0)
  return <section className="score-board" aria-label="Score and accuracy">
    <div className="score-overview">
      <div><span>{adv?'Section marks':'Marks'}</span>
        <div className="net-marks"><b>{adv?.score??t.score}</b> / {adv?.max??t.maxScore}</div>
        <span>{attempted} attempted{sum?' · '+Math.floor(sum/60000)+'m '+Math.floor(sum/1000%60)+'s':''}</span>
      </div>
      <div className="outcome-chart">
        <svg viewBox="0 0 110 110" aria-hidden="true">
          {!attempted&&<circle cx="55" cy="55" r="48" fill="none" stroke="#334c64" strokeWidth="10"/>}
          {parts.slice(0,2).map(([label,v,c],i)=>v>0&&<circle key={label} cx="55" cy="55" r="48" fill="none" pathLength="100" transform="rotate(-90 55 55)" stroke={c} strokeWidth="10"
            strokeDasharray={100*v/attempted+' 100'} strokeDashoffset={-100*parts.slice(0,i).reduce((a,k)=>a+k[1],0)/attempted}/>)}
        </svg>
        <div><b>{percent(t.correct,t.incorrect)}</b><span>Accuracy</span></div>
      </div>
      <div className="chart-key">{parts.map(([label,v,c],i)=>(v>0||i<3)&&<div key={label}><i style={{background:c}}/>
        {review&&v>0&&i<3?<button aria-label={'Review '+label.toLowerCase()+' questions'} onClick={()=>review(i===0?'Correct':i===1?'Incorrect':'Skipped')}>{label}</button>:label}<b>{v}</b></div>)}</div>
    </div>
    <div className="subject-summary">{subjects.map(s=>{
      const b=bySubject[s],size=b.correct+b.incorrect+b.skipped+b.ungraded
      if(!size)return null
      const qs=questions.flatMap((q,i)=>getSubject(q)===s?[i]:[])
      const sub=adv&&advancedScore(qs.map(i=>questions[i]),qs.map(i=>attempt.responses[i]))
      return <div key={s}>
        <div><b>{review&&(b.correct+b.incorrect>0||(!pending&&b.skipped>0))?<button aria-label={'Review '+s} onClick={()=>review(undefined,s)}>{s} ›</button>:s}</b><span>{sub?.score??b.score}/{sub?.max??b.maxScore}</span></div>
        <div className="score-track" aria-hidden="true">
          {[b.correct,b.incorrect,b.skipped,b.ungraded].map((v,i)=><i key={i} style={{width:100*v/size+'%',background:parts[i][2]}}/>)}
        </div>
        <span>{b.correct} right · {b.incorrect} wrong · {percent(b.correct,b.incorrect)}</span>
      </div>
    })}</div>
    <p>{adv?'Accuracy requires full credit. Partial marks count towards the score.':'+'+(4*t.correct)+' gained · −'+t.incorrect+' penalty · Accuracy excludes skipped and ungraded questions.'}</p>
  </section>
}

export function AccuracyTrend({entries,inspect,locked}:{entries:Entry[];inspect:(entry:Entry)=>void;locked:boolean}){
  const [id,pick]=useState('')
  const list=entries.filter(r=>r.result?.submitted&&!r.path&&(!r.practice||r.practice.finished)&&r.correct+r.incorrect>0).slice(0,10).reverse()
  if(list.length<2)return null
  const selected=list.find(e=>e.id===id)||list.at(-1)!
  const m=selected.advanced||marks(selected)
  const x=(i:number)=>40+428*i/(list.length-1)
  const y=(e:Entry)=>95-80*e.correct/(e.correct+e.incorrect)
  const path=list.map((e,i)=>x(i)+','+y(e)).join(' ')
  return <section className="accuracy-trend">
    <div><h2>Accuracy trend</h2><p>Last {list.length} completed sessions · oldest to newest</p></div>
    <svg viewBox="0 0 490 112" role="img" aria-label={list.map(e=>calendar(e.at)+' '+percent(e.correct,e.incorrect)).join(', ')}>
      {[15,55,95].map((a,i)=><g key={a}>
        <text x="32" y={a+4} textAnchor="end" fontSize="11" fill="#9fb7cd">{100-i*50}%</text>
        <path d={'M40 '+a+'h428'} stroke="#334c64" strokeDasharray="4 4"/></g>)}
      <polygon points={'40,95 '+path+' 468,95'} fill="#58e7c7" opacity=".09"/>
      <polyline points={path} fill="none" stroke="#61e5c7" strokeWidth="3" strokeLinejoin="round"/>
      {list.map((e,i)=><g key={e.id} onClick={()=>pick(e.id)} style={{cursor:'pointer'}}>
        <circle cx={x(i)} cy={y(e)} r={e===selected?7:4} fill={e===selected?'#64ebce':'#101f30'} stroke="#64ebce" strokeWidth="2"/>
        <circle cx={x(i)} cy={y(e)} r="17" fill="transparent"><title>{e.title+' · '+percent(e.correct,e.incorrect)}</title></circle>
      </g>)}
    </svg>
    <div className="trend-detail">
      <select aria-label="Select session" value={selected.id} onChange={e=>pick(e.target.value)}>
        {list.map(e=><option key={e.id} value={e.id}>{calendar(e.at,true)} · {e.title}</option>)}
      </select>
      <b>{percent(selected.correct,selected.incorrect)} · {m.score}/{m.max}</b>
      <button disabled={locked} onClick={()=>inspect(selected)}>Review</button>
    </div>
  </section>
}
