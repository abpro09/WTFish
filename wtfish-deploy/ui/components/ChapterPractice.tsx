"use client";
import {ChapterReport} from './ChapterReport';
import {useSolutionIndex,hasSteps} from './WorkedSolution';
import {useMemo,useState} from 'react';
import {ArrowRight,Atom,FlaskConical,Search,Sigma} from 'lucide-react';
import {subjects,type Subject} from '../lib/mockExam';
import {chapterRows,chapterRun} from '../lib/chapterPractice';
import {readPlan} from '../lib/revision';
import type {PracticeLog} from '../lib/solo';
import type {TaggedQuestion} from './ChapterTestBuilder';
import type {OpenPractice} from './PracticePlan';

const icons=[Atom,FlaskConical,Sigma];
export default function ChapterPractice({attempted,entries,items,open,log,seen,locked}:{
  attempted:Map<string,unknown>;entries:import("../lib/studyLog").Entry[];items:TaggedQuestion[];open:OpenPractice;log:PracticeLog;seen:Set<string>;locked:boolean;
}){
  const [last]=useState(()=>{
    const p=readPlan();
    return p?.chapter?items.find(r=>r.id===p.ids[0]):undefined;
  });
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const target=params.get('subject');
  const [exam,chooseExam]=useState(params.get('exam')==='JEE Advanced'?'JEE Advanced':params.has('exam')?'JEE Main':last?.exam||'JEE Main');
  const [subject,choose]=useState<Subject>(subjects.find(s=>s===target)||last?.question.subject||'Physics');
  const {coverage:index,failed,reload}=useSolutionIndex();
  const [only,filter]=useState(!!history.state?.withSteps);
  const [query,find]=useState(history.state?.chapterQuery??params.get('chapter')??'');
  function remember(nextExam:string,nextSubject:string,text:string,steps=only){
    const url='#/practice?'+new URLSearchParams({exam:nextExam,subject:nextSubject,...(text?{chapter:text}:{})});
    history.replaceState({...history.state,withSteps:steps,chapterQuery:text},'',url);
    filter(steps);
    find(text);
  }
  const chapters=useMemo(()=>chapterRows(items,exam,subject),[items,exam,subject]);
  const withSteps=useMemo(()=>{
    const result=new Map<string,TaggedQuestion[]>();
    if(index)for(const [chapter,rows] of chapters){
      const available=rows.filter(r=>hasSteps(index[r.id]));
      if(available.length)result.set(chapter,available);
    }
    return result;
  },[chapters,index]);
  const visible=only?withSteps:chapters;
  const match=query.trim().toLowerCase().split(/\s+/);
  const shown=Array.from(visible.keys()).filter(c=>match.every((q:string)=>c.toLowerCase().includes(q)))
    .sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  return <section className="chapter-hub" aria-label="Chapter practice">
    <div className="chapter-tools">
      <div role="group" aria-label="Exam">
        {(['JEE Main','JEE Advanced'] as const).map(name=>
          <button key={name} aria-pressed={exam===name} onClick={()=>{chooseExam(name);remember(name,subject,'')}}>{name}</button>)}
      </div>
      <div role="group" aria-label="Subject">
        {subjects.map((s,i)=>{
          const Icon=icons[i];
          return <button key={s} aria-pressed={subject===s} onClick={()=>{choose(s);remember(exam,s,'')}}>
            <Icon size={17}/>{s==='Mathematics'?'Maths':s}</button>;
        })}
      </div>
    </div>
    <div className="chapter-find"><Search size={17}/>
      <input type="search" placeholder={'Search '+subject+' chapters'} aria-label="Search practice chapters"
        value={query} onChange={e=>remember(exam,subject,e.target.value)}/>{query&&<button type="button" onClick={()=>remember(exam,subject,'')}>Clear</button>}
    </div>
    <div className="steps-toggle">
      <label><input type="checkbox" disabled={!index} checked={only} onChange={e=>remember(exam,subject,query,e.target.checked)}/> With worked solutions only</label>
      <span>{failed?'Solution index unavailable':index?shown.reduce((n,c)=>n+(withSteps.get(c)?.length||0),0).toLocaleString('en-US')+' with steps':'Checking coverage…'}</span>
    </div>
    {failed&&<button type="button" onClick={reload}>Retry solution list</button>}
    <ChapterReport groups={visible} shown={shown} history={entries} index={index} locked={locked} run={(set,name)=>open(set,name)}/>
    <div className="chapter-count"><h2>Choose a chapter</h2><span aria-live="polite">{shown.length} {shown.length===1?'chapter':'chapters'}</span></div>
    <div className="chapter-tiles">
      {shown.map(chapter=>{
        const rows=visible.get(chapter)!;
        const steps=withSteps.get(chapter)?.length||0;
        const done=rows.reduce((sum,r)=>sum+Number(attempted.has(r.id)),0);
        const paused=readPlan(rows[0].question,only);
        const resume=paused?.ids.length===rows.length;
        return <button key={chapter} disabled={locked} onClick={()=>{
          const run=chapterRun(rows,log,seen,only);
          const title=only?chapter+' · With steps':chapter;
          open(run.items,title,true,run.resume??(only?{ids:run.items.map(r=>r.id),index:0,title,chapter:true,stepsOnly:true,drafts:{}}:undefined));
        }}>
          <span><strong>{chapter}</strong>
            <span>{rows.length} PYQ{rows.length===1?'':'s'}{index&&!only&&(steps?' · '+steps+' with steps':rows.some(r=>Number.isInteger(index[r.id]))?' · External references':' · Answer keys only')}{resume?' · Continue at Q'+((paused!.cursor??paused!.index)+1):done===rows.length?' · Practise again':done?' · '+done+' checked':''}</span>
          </span>
          <ArrowRight size={19}/>{done>0&&<progress aria-label={chapter+" practice progress"} max={rows.length} value={done}/>}
        </button>
      })}
    </div>
    {!shown.length&&<p>{only?'No worked solutions for this selection yet.':'No matching chapters in '+subject+'.'} <button onClick={()=>{remember(exam,subject,'',false)}}>Show all chapters</button></p>}
    <p>Includes suggested chapter tags. Questions without a usable key stay in the question bank.</p>
  </section>;
}
