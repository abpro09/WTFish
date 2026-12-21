"use client";
import { useEffect, useState, useMemo } from "react";
import {Share} from './StudyKit';
import {combined,concept,pref,remember,cards} from '../lib/learning';
import {useSolo} from '../lib/solo';
import {useSavedQuestions} from '../lib/savedQuestions';
import { Check, Plus, Search } from "lucide-react";
import type { TaggedQuestion } from "./ChapterTestBuilder";
import {QuestionIntro,Source} from './QuestionIntro';
import {guide} from '../lib/presentation';
import {QuestionStatus} from './QuestionStatus';
import {hasRange,practiceAnswer} from '../lib/practiceAnswer';
import {useSolutionIndex,hasSteps,hasReference} from './WorkedSolution';
import ExamQuestion from "./ExamQuestion";
import SaveQuestion from "./SaveQuestion";
import { subjects } from "../lib/mockExam";
const draftKey = "wtfish.picker.v1";
const pageSize = 12;
export default function QuestionPicker({
  items, openPractice, onlyPractice, practiced,entries=[],
  locked,
  seen,
  start,
}: {
  items: TaggedQuestion[];entries?:import('../lib/studyLog').Entry[];
  openPractice:import('./PracticePlan').OpenPractice;
  onlyPractice:boolean;
  practiced:Record<string,import('../lib/solo').RecordItem>;
  locked: boolean;
  seen: Set<string>;
  start: (ids: string[], title: string, minutes: number) => void;
}) {
  const {log,update:changeLog}=useSolo();
  const map=useMemo(()=>new Map(items.map(r=>[r.id,r])),[items]);
  const profile=useMemo(()=>combined(log,entries,map),[log,entries,map]);
  const bookmarks=useSavedQuestions();
  const saved=new Set(bookmarks?.map(r=>r.question.bank?.id));
  const [chapters,setChapters]=useState<string[]>([]);
  const [kind,setKind]=useState('');
  const [shift,setShift]=useState('');
  const [month,setMonth]=useState('');
  const [topic,setTopic]=useState('');
  const [preset,setPreset]=useState('');
  const [presets,store]=useState(()=>{try{const d=JSON.parse(pref('presets','[]'));return Array.isArray(d)?d:[]}catch{return []}});
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const shared=useMemo(()=>{
    if(!params.has('set'))return;
    try{
      const ids=JSON.parse(params.get('set')!);
      if(Array.isArray(ids)&&ids.length&&ids.length<=100&&new Set(ids).size===ids.length&&
        ids.every(id=>typeof id==='string'&&!id.startsWith('pyq:')&&map.has(id))){
        const minutes=Number(params.get('minutes'));
        if(Number.isInteger(minutes)&&minutes>=0&&minutes<=180)return {ids,minutes};
      }
    }catch{}
  },[map]);
  const [ids, setIds] = useState<string[]>([]);
  const [notice, note] = useState("");
  const [query, search] = useState(()=>new URLSearchParams(location.hash.split('?')[1]).get('q')||'');
  const [subject, choose] = useState("");
  const [exam, select] = useState("");
  const [year, changeYear] = useState("");
  const [scope, view] = useState("");
  const [page, go] = useState(0);
  const [minutes, setMinutes] = useState("30");
  const [title, name] = useState("");
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(draftKey) || "[]");
      if (Array.isArray(raw))
        setIds(
          Array.from(new Set(raw.filter((x) => typeof x === "string"))).slice(
            0,
            100,
          ),
        );
    } catch {
      note("Your selection is temporary in this browser.");
    }
  }, []);
  const [withSteps,enable]=useState(false);
  const {coverage:steps,failed,reload}=useSolutionIndex();
  const current = useMemo(()=>new Set(items.map((r) => r.id)),[items]);
  const searchable=useMemo(()=>items.map(r=>[r.paper,r.chapter,r.id,r.question.source,guide(r.question).stem||r.question.question_value.text].join(' ').toLowerCase()),[items]);
  const picked = ids.filter((id) => current.has(id));
  const chosen = new Set(picked);
  function update(next: string[]) {
    setIds(next);
    try {
      localStorage.setItem(draftKey, JSON.stringify(next));
    } catch {
      note("Your selection is temporary in this browser.");
    }
  }
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  function apply(d:any={}){
    search(d.query||'');choose(d.subject||'');select(d.exam||'');changeYear(d.year||'');view(d.scope||'');
    setChapters(d.chapters||[]);enable(!!d.withSteps);setMonth(d.month||'');setShift(d.shift||'');setKind(d.kind||'');setTopic(d.topic||'');go(0);
  }
  const activeFilters=[...chapters,month,shift,topic,kind,subject,year,scope,exam,withSteps?'With solutions':''].filter(Boolean);
  const matches = items.filter(
    (r,pos) =>
      (!chapters.length||chapters.includes(r.chapter))&&
      (!month||r.paper.includes(month))&&
      (!shift||(shift==='Shift 1'?/Morning|Shift 1/.test(r.paper):/Evening|Shift 2/.test(r.paper)))&&
      (!kind||(kind==='Numerical'?!Object.keys(r.question.options||{}).length:kind==='Multiple choice'?r.question.multiple:!r.question.multiple&&Object.keys(r.question.options||{}).length>0))&&
      (!topic||concept(r.id)?.title===topic)&&
      (!withSteps||hasSteps(steps?.[r.id])) &&
      (!subject || r.question.subject === subject) &&
      (!exam || r.exam === exam) &&
      (!year || String(r.question.bank?.year) === year) &&
      (!scope ||
        (scope === "Bookmarked"?saved.has(r.id):
         scope === "Guessed"?log.flags?.[r.id]==='Guessed':
         scope === "Correct"?profile.latest.get(r.id)?.ok:
         scope === "Incorrect"?profile.latest.get(r.id)?.ok===false:
         scope === "Repeat misses"?(profile.latest.get(r.id)?.misses||0)>1:
         scope === "Unseen"? !profile.known.has(r.id):
         scope === "Attempted"? profile.latest.has(r.id):
         scope === "Scored only" ? !!practiceAnswer(r.question) :
         scope === "Ranges" ? hasRange(practiceAnswer(r.question)) :
         scope === "Multiple accepted answers" ? practiceAnswer(r.question)?.kind==='any_of' :
         scope === "Ungraded" ? !practiceAnswer(r.question) :
         scope === "External references" ? hasReference(steps?.[r.id]) :
         scope === "Flagged for review" ? !!guide(r.question).review :
         scope === "Selected"
          ? chosen.has(r.id)
          : scope === "Practice mistakes" ? practiced[r.id]&&!practiced[r.id].correct
          : scope === "Attempted"
            ? (onlyPractice?!!practiced[r.id]:seen.has(r.id))
            : (onlyPractice?!practiced[r.id]:!seen.has(r.id)))) &&
      terms.every(q=>searchable[pos].includes(q)),
  );
  function solve(first:TaggedQuestion){
    const same=items.filter(r=>r.id!==first.id&&r.exam===first.exam&&r.question.subject===first.question.subject&&
      r.chapter===first.chapter&&practiceAnswer(r.question)&&(!withSteps||hasSteps(steps?.[r.id])));
    // Search can identify just one question. Continue within the chapter even when that search was an ID.
    const start=items.indexOf(first);
    const after=new Set(items.slice(start+1).map(r=>r.id));
    const score=(r:TaggedQuestion)=>(practiced[r.id]?8:0)+(r.question.bank?.year===first.question.bank?.year?0:4)+(after.has(r.id)?0:2)+(seen.has(r.id)?1:0);
    same.sort((a,b)=>score(a)-score(b));
    const run=[first,...same];
    const title=first.chapter+(withSteps?' · With steps':'');
    openPractice(run,title,true,withSteps?{ids:run.map(r=>r.id),index:0,title,chapter:true,stepsOnly:true,drafts:{}}:undefined);
  }
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const index = Math.min(page, last);
  const rows = matches.slice(index * pageSize, index * pageSize + pageSize);
  useEffect(()=>{
    const visible=rows.map(r=>r.id).filter(id=>concept(id)&&!log.viewed?.[id]);
    if(visible.length&&scope!=="Unseen")changeLog(l=>({...l,viewed:{...l.viewed,...Object.fromEntries(visible.map(id=>[id,1]))}}));
  },[rows.map(r=>r.id).join()]);
  const add = rows
    .filter((r) => !chosen.has(r.id))
    .slice(0, 100 - picked.length)
    .map((r) => r.id);
  const valid =
    !locked &&
    picked.length > 0 &&
    Number.isInteger(+minutes) &&
    +minutes > 0 &&
    +minutes <= 180;
  function run() {
    if (valid) start(picked, title.trim() || "My PYQ test", +minutes);
  }
  const filters = [
    {
      label: "All subjects",
      value: subject,
      options: subjects,
      change: choose,
    },
    {
      label: "All exams",
      value: exam,
      options: ["JEE Main", "JEE Advanced"],
      change: select,
    },
    {
      label: "All years",
      value: year,
      options: Array.from(
        new Set(items.map((r) => String(r.question.bank?.year))),
      )
        .sort()
        .reverse(),
      change: changeYear,
    },
    {
      label: "All questions",
      value: scope,
      options: ["Scored only","Unseen", "Attempted","Correct","Incorrect","Bookmarked","Guessed","Repeat misses","Ranges","Multiple accepted answers","External references","Flagged for review","Ungraded", ...(onlyPractice?["Practice mistakes"]:["Selected"])],
      change: view,
    },
  ];
  return (
    <div className={onlyPractice?"wt-browse":"layout"}>
      <section>
        {params.has('set')&&(shared?<div className="learn-block">
          <h2>Shared {shared.minutes?'challenge':'practice'} · {shared.ids.length} PYQs</h2>
          <p>{shared.minutes?shared.minutes+' minutes · ':''}Your answers and scores stay private.</p>
          <button disabled={locked} onClick={()=>shared.minutes?start(shared.ids,'Shared challenge',shared.minutes):openPractice(shared.ids.map(id=>map.get(id)!),'Shared practice')}>{shared.minutes?'Preview challenge':'Open shared questions'}</button>
        </div>:<p role="alert">This shared set is invalid or unavailable.</p>)}
        <p className="bank-guide">Solve at your own pace. Check your answer for feedback and available steps.</p>
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search question text, chapter, date or shift"
            aria-label="Search questions"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              go(0);
            }}
          />
        </label>
        <div className="pick-filters">
          {filters.map((f) => (
            <select
              key={f.label}
              value={f.value}
              aria-label={f.label}
              onChange={(e) => {
                f.change(e.target.value);
                if(['External references','Flagged for review'].includes(e.target.value))enable(false);
                go(0);
              }}
            >
              <option value="">{f.label}</option>
              {f.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ))}
        </div>
        <details className="learn-filters"><summary>More filters &amp; saved searches</summary>
          <div className="learn-line">
            <select aria-label="Add chapter" value="" onChange={e=>{if(e.target.value)setChapters([...chapters,e.target.value]);go(0)}}>
              <option value="">Add chapter</option>
              {Array.from(new Set(items.filter(r=>!subject||r.question.subject===subject).map(r=>r.chapter))).sort().filter(c=>!chapters.includes(c)).map(c=><option key={c}>{c}</option>)}
            </select>
            {chapters.map(c=><button key={c} onClick={()=>{setChapters(chapters.filter(t=>t!==c));go(0)}}>{c} ×</button>)}
            <select aria-label="Question type" value={kind} onChange={e=>{setKind(e.target.value);go(0)}}><option value="">All formats</option><option>Numerical</option><option>Single choice</option><option>Multiple choice</option></select>
            <select aria-label="Session month" value={month} onChange={e=>{setMonth(e.target.value);go(0)}}><option value="">All months</option>{['January','February','March','April','May','June','July','August','September','October','November','December'].map(m=><option key={m}>{m}</option>)}</select>
            <select aria-label="Exam shift" value={shift} onChange={e=>{setShift(e.target.value);go(0)}}><option value="">All shifts</option><option>Shift 1</option><option>Shift 2</option></select>
            <select aria-label="Curated concept" value={topic} onChange={e=>{setTopic(e.target.value);go(0)}}><option value="">Curated concepts</option>{cards.filter(c=>c.ids.length).map(c=><option key={c.title}>{c.title}</option>)}</select>
            <input placeholder="Name this search" aria-label="Search name" maxLength={36} value={preset} onChange={e=>setPreset(e.target.value)}/>
            <button disabled={!preset.trim()} onClick={()=>{
              const name=preset.trim(),next=[{name,query,subject,exam,year,scope,chapters,withSteps,kind,month,shift,topic},...presets.filter(d=>d.name!==name)].slice(0,15);
              store(next);remember('presets',JSON.stringify(next));setPreset('');
            }}>Save search</button>
            {presets.map(d=><span key={d.name}><button onClick={()=>apply(d)}>{d.name}</button><button aria-label={'Delete '+d.name} onClick={()=>{
              const next=presets.filter(x=>x!==d);store(next);remember('presets',JSON.stringify(next));
            }}>×</button></span>)}
          </div>
        </details>
        {!!(activeFilters.length||query)&&<div className="learn-line">{activeFilters.join(' · ')}<button onClick={()=>apply()}>Clear filters</button></div>}
        <label className="wt-filter"><input type="checkbox" checked={withSteps} onChange={e=>{enable(e.target.checked);if(['External references','Flagged for review'].includes(scope))view('');go(0)}}/> With solutions</label>
        {failed?<p role="status">Solution list unavailable. <button type="button" onClick={reload}>Retry solution list</button></p>:
          (withSteps||scope==='External references')&&!steps&&<p role="status">Finding questions with solutions…</p>}
        <div className="bar">
          <h2>{matches.length.toLocaleString("en-US")} {matches.length===1?'match':'matches'}</h2>
          {!onlyPractice&&<button
            disabled={!add.length}
            onClick={() => update([...picked, ...add])}
          >
            Add page ({add.length})
          </button>}
        </div>
        {rows.map((r) => (
          <article key={r.id} className="panel item bank-card">
            <div className="bar">
              <small>
                {r.question.subject} · {r.chapter}
                {r.suggested ? " (suggested)" : ""}
              </small>
              {!onlyPractice&&<button
                className="pick"
                disabled={!chosen.has(r.id) && picked.length === 100}
                aria-pressed={chosen.has(r.id)}
                onClick={() =>
                  update(
                    chosen.has(r.id)
                      ? picked.filter((x) => x !== r.id)
                      : [...picked, r.id],
                  )
                }
              >
                {chosen.has(r.id) ? (
                  <>
                    <Check size={16} />
                    Added
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Add to test
                  </>
                )}
              </button>}
            </div>
            <Source q={r.question}/>
            <QuestionIntro q={r.question}/>
            <QuestionStatus q={r.question} coverage={steps}/>
            <p>{seen.has(r.id)?'Test attempted ':''}
              {practiced[r.id]?(practiced[r.id].correct?'Practice correct':'Practice mistake'):''}</p>
            <details>
              <summary>Full preview</summary>
              <div className="rounded-xl bg-white p-4 text-slate-900 [color-scheme:light]">
                <fieldset disabled>
                  <ExamQuestion
                    question={r.question}
                    value=""
                    onChange={() => {}}
                  />
                </fieldset>
                <SaveQuestion question={r.question} />
              </div>
            </details>
            <div className="wt-item-actions">
            <button className="cta" disabled={locked} onClick={()=>solve(r)}>Solve</button>
            <Share ids={[r.id]}/>
            <button
              disabled={locked}
              onClick={() =>
                start([r.id], r.paper + " · Q" + r.question.question_number, 3)
              }
            >
              Mock test · 3 min
            </button>
            </div>
          </article>
        ))}
        {withSteps&&!steps?null:!rows.length ? (
          <p className="panel">No matches. Change your search or filters.</p>
        ) : (
          <div className="bar">
            <button
              disabled={!index}
              onClick={() => {
                go(index - 1);
                window.scrollTo(0, 0);
              }}
            >
              Previous
            </button>
            <span>
              {index + 1} / {last + 1}
            </span>
            <button
              disabled={index === last}
              onClick={() => {
                go(index + 1);
                window.scrollTo(0, 0);
              }}
            >
              Next
            </button>
          </div>
        )}
      </section>
      {!onlyPractice&&<aside className="panel">
        <small>YOUR PAPER</small>
        <h2>{picked.length} / 100 selected</h2>
        <p>
          Mix subjects and years. Use the Selected filter to review your
          choices.
        </p>
        <label>
          Paper name
          <input
            className="pick-title"
            placeholder="My PYQ test"
            maxLength={100}
            value={title}
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <label>
          Minutes (1–180)
          <input
            type="number"
            min="1"
            max="180"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
        <Share key={picked.join()} ids={picked}/>
        <button disabled={!valid} className="cta" onClick={run}>
          {locked ? "Finish the active test first" : "Preview & save paper →"}
        </button>
        <button disabled={!ids.length} onClick={() => update([])}>
          Clear selection
        </button>
        {notice && <p role="alert">{notice}</p>}
      </aside>}
      {!onlyPractice&&valid && (
        <button className="cta mobile-start" onClick={run}>
          Preview {picked.length} selected · {minutes} min
        </button>
      )}
    </div>
  );
}
