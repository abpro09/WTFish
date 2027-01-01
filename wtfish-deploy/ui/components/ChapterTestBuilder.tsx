"use client";
import {recordPaper,runLabel,runScore,resumeRun,paperIndex,sameSet} from '../lib/paperHistory';
import {percent} from '../lib/review';
import type {Entry} from '../lib/studyLog';
import type {SessionPlan} from '../lib/revision';
import {Backup} from './Backup'
import {calendar,countText} from '../lib/format';
import {TopicPanel,ReviewDeck,type Deck} from './TopicReview'
import {useStudyLayer} from '../lib/useStudyLayer'
import {latestResults} from '../lib/topicReview'
import {AccuracyTrend} from './PaperCharts';
import {ScoreHistory} from './Projection';
import {marks} from '../lib/projection';
import {Learning,LabLinks} from './Learning';
import {CloudSync,useSyncGate} from './CloudSync';
import {Weekly} from './Weekly';
import Dashboard from './Dashboard';
import {combined} from '../lib/learning';
import ChapterPractice from './ChapterPractice';
import SiteNav from './SiteNav';
import PracticePaper from './PracticePaper';
import PracticePlan,{type OpenPractice} from './PracticePlan';
import {useSolo} from '../lib/solo';
import QuestionPicker from "./QuestionPicker";
import { PaperDesk } from "./PaperDesk";
import { privateBank, parseBank } from "../lib/pyqImport";
import { useMemo, useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  Atom,
  FlaskConical,
  Sigma,
  Check,
  Search,

  Clock,
  
  RotateCcw,

} from "lucide-react";
import MockExam from "./MockExam";
import { ChapterProgress } from "./MistakeReview";
import { progress, type Topic } from "../lib/review";
import { practiceAnswer } from "../lib/practiceAnswer";
import { subjects, type PaperQuestion, type Subject } from "@/lib/mockExam";
import {
  readLog,
  checkpoint,
  key,

  type Session,
  type Log,
} from "@/lib/studyLog";
import { sampleSections, splitQuestions } from "../lib/subjectMix";
import "./studio.css";
import "./dashboard.css";

type Selection = Record<Subject, string[]>;
const emptySelection = (): Selection => ({ Physics: [], Chemistry: [], Mathematics: [] });
const shortName = (s:Subject) => s === "Mathematics" ? "Maths" : s;

export type TaggedQuestion = {
  id: string;
  exam: "JEE Main" | "JEE Advanced";
  paper: string;
  permission?: string;
  suggested?: boolean;
  chapter: string;
  question: PaperQuestion & { subject: Subject };
};
const icons = [Atom, FlaskConical, Sigma];

const format = (n: number) => n.toLocaleString("en-US");
const uid = () => crypto.randomUUID?.() ?? Date.now() + "-" + Math.random();
export default function ChapterTestBuilder({
  bank,
  initialTab = 0,
}: {
  initialTab?: number;
  bank: TaggedQuestion[];
}) {
  const [extra, update] = useState<TaggedQuestion[]>([]);
  const [hosted, setHosted] = useState<TaggedQuestion[]>([]);
  const [status, report] = useState("");
  const [year, selectYear] = useState("All years");
  const [confirmed, strict] = useState(false);
  const [log, setLog] = useState<Log>({ history: [] });
  const [ready, setReady] = useState(false),
    [warning, warn] = useState("");
  const version = useRef<string | null>(null);
  const [practice,setPractice]=useState<{items:TaggedQuestion[];title:string;runId?:string;chapter?:boolean;resume?:SessionPlan;review?:boolean}>();
  const {log:solo}=useSolo();
  const [completeOnly,fullPapers]=useState(()=>initialTab===3&&new URLSearchParams(location.hash.split('?')[1]).has('full'));

  const openPractice:OpenPractice=(items,title,chapter,resume,review)=>{
    if(!items.length)return
    const paper=!chapter&&!review&&items[0].paper===title&&sameSet(items.map(t=>t.id),Array.from(all.values()).filter(t=>t.paper===title).map(t=>t.id))
    const runId=paper?(resume?.runId||uid()):undefined
    setPractice({items,title,chapter,resume,review,runId});
  };
  const [session, play] = useState<Session>();
  const [deck,setDeck]=useState<Deck>()
  const [drill,showDrill]=useState<{row:TaggedQuestion;label:string}>()
  useSyncGate(!ready||!!warning||!!log.active||!!practice||!!session||!!drill);
  const returnPosition=useRef(0)
  const backSession=useStudyLayer(()=>{
    play(undefined)
    requestAnimationFrame(()=>window.scrollTo(0,returnPosition.current))
  },!!session)
  const [subject, choose] = useState<Subject>("Physics");
  const [exam, selectExam] = useState("JEE Main");
  const [tab, show] = useState(initialTab),
    [search, find] = useState("");
  const [selection, selectChapters] = useState<Selection>(emptySelection);
  const [custom, setCustom] = useState<Partial<Record<Subject,string>> | null>(null);
  function resetMix() {
    selectChapters(emptySelection());
    setCustom(null);
  }
  function changeSubject(s: Subject) {
    choose(s);
    find("");
  }
  function pick(chapters: string[]) {
    selectChapters(prev => ({ ...prev, [subject]: chapters }));
    setCustom(null);
  }
  const [size, setSize] = useState("10"),
    [time, setTime] = useState("20");
  const [scored,setScored]=useState(true);const [fresh, setFresh] = useState(false);
  useEffect(() => {
    try {
      version.current = localStorage.getItem(key);
      setLog(readLog(version.current));
    } catch {
      warn("Storage unavailable or invalid. This session is temporary.");
    }
    // Only preselect published topics. Opening a guide link never starts a test.
    if (!location.hash && initialTab === 0) {
      const params = new URLSearchParams(location.search);
      const topic = params.get("chapter");
      const filter = params.get("year");
      const requested = params.get("subject");
      if (topic && requested && (!filter || filter === "2026")) {
        const target = bank.find(r => r.exam === "JEE Main" &&
          r.question.subject === requested && r.chapter === topic &&
          (!filter || String(r.question.bank?.year) === filter) && practiceAnswer(r.question));
        if (target) {
          const s = target.question.subject;
          choose(s);
          selectChapters({ ...emptySelection(), [s]: [target.chapter] });
          find(target.chapter);
          if (filter) selectYear(filter);
        }
      }
    }
    if (location.hash === "#papers") show(3);
    if (location.hash === "#library") show(1);
    let live = true;
    async function restore() {
      let shared: TaggedQuestion[] = [];
      try {
        if (process.env.NEXT_PUBLIC_WTFISH_PYQS === "enabled") {
          const res = await fetch("/approved-pyqs.json", { cache: "no-store" });
          if (!res.ok) throw Error();
          shared = parseBank(await res.json(), bank).rows;
          if (live) setHosted(shared);
        }
      } catch {
        if (live)
          report(
            "Shared PYQ file unavailable or invalid. Check the deployment.",
          );
      }
      try {
        const personal = await privateBank();
        if (live) update(personal);
      } catch {
        if (live)
          report(
            (v) => v + " Private imports are unavailable in this browser.",
          );
      }
      if (live) setReady(true);
    }
    void restore();
    return () => {
      live = false;
    };
  }, [bank, initialTab]);
  useEffect(()=>{
    function refresh(e:StorageEvent){
      if(e.key!==key||warning)return
      if(session){warn('Another tab changed test progress. Reload before continuing.');return}
      try{
        const next=readLog(e.newValue)
        version.current=e.newValue;setLog(next)
      }catch{warn('Could not read updated test history. Back up this browser before restoring.')}
    }
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[session,warning])
  function save(next: Log) {
    setLog(next);
    if (warning) return;
    try {
      if (localStorage.getItem(key) !== version.current) {
        warn("Another tab changed progress. Reload before continuing.");
        return;
      }
      const value = JSON.stringify(next);
      localStorage.setItem(key, value);
      version.current = value;
    } catch {
      warn("Unable to save. This session is temporary.");
    }
  }
  const all = useMemo(
    () => new Map([...extra, ...hosted, ...bank].map((r) => [r.id, r])),
    [extra, hosted, bank],
  );
  const items = useMemo(() => Array.from(all.values()), [all]);
  const years = Array.from(
    new Set(
      items
        .filter((r) => r.exam === exam)
        .map((r) => String(r.question.bank!.year)),
    ),
  )
    .sort()
    .reverse();

  const combinedLog = useMemo(() => combined(solo,log.history,all), [solo,log.history,all]);
  const seen=combinedLog.known;
  const available = items.filter(
    (r) =>
      r.exam === exam &&
      (year === "All years" || String(r.question.bank?.year) === year) &&
      (!confirmed || (!r.suggested && !r.chapter.startsWith("Mixed ·"))) &&
      (!scored || !!practiceAnswer(r.question)) &&
      (!fresh || !seen.has(r.id)),
  );
  const groups = subjects.map(s => {
    const rows = available.filter(r => r.question.subject === s);
    const chapters = Array.from(new Set(rows.map(r => r.chapter))).sort();
    const selected = chapters.filter(name => selection[s].includes(name));
    const pickedNames = new Set(selected);
    const ids = rows.filter(r => pickedNames.has(r.chapter)).map(r => r.id);
    return { s, rows, chapters, selected, ids };
  });
  const { rows: eligible, chapters, selected: picked } = groups[subjects.indexOf(subject)];
  const visible = chapters.filter(name => name.toLowerCase().includes(search.trim().toLowerCase()));
  const allVisible = visible.length > 0 && visible.every(name => picked.includes(name));
  const selectedChapters = groups.flatMap(g => g.selected);
  const capacity = groups.map(g => g.ids.length);
  const availableCount = capacity.reduce((sum,n) => sum+n, 0);
  const numSubjects = groups.filter(g => g.ids.length).length;
  const balanced = splitQuestions(capacity, Number(size));
  const manual = !!custom && numSubjects > 1;
  const counts = groups.map(({s,ids},i) => manual && ids.length ? Number(custom?.[s] ?? balanced[i]) : balanced[i]);
  const count = counts.reduce((sum,n) => sum+n, 0);
  const validSplit = counts.every((n,i) => !capacity[i] || (Number.isInteger(n) && n>=1 && n<=capacity[i]));
  const valid = ready && validSplit && count > 0 && count <= 100 &&
    Number.isInteger(+time) && +time >= 1 && +time <= 180;

  function allSubjects() {
    const next = emptySelection();
    for(const g of groups) next[g.s]=g.chapters;
    selectChapters(next);
    setCustom(null);
    find("");
  }
  const { history, active } = log;
  const sessions=useMemo(()=>[...history,...(log.practicePapers||[])].sort((a,b)=>b.at-a.at),[history,log.practicePapers])
  const results=useMemo(()=>latestResults(solo,sessions,all),[solo.items,solo.journal,solo.skippedAt,sessions,all])
  const paperRuns=useMemo(()=>paperIndex(sessions,all),[sessions,all])
  const local = sessions.filter((r) => !r.path);
  const [historyFilter,filterHistory]=useState('All')
  const [historySearch,searchHistory]=useState('')
  const filteredSessions=sessions.filter(e=>(historyFilter==='All'||(historyFilter==='Practice'?e.practice:historyFilter==='Mistakes'?e.incorrect>0:!e.practice&&!e.path))&&e.title.toLowerCase().includes(historySearch.trim().toLowerCase()))
  function inspect(e:Entry){
    if(active||!ready||!e.ids?.every(id=>all.has(id))||!e.result?.submitted)return
    if(!session)returnPosition.current=window.scrollY
    play({id:e.id,title:e.title,ids:e.ids,minutes:e.minutes||60,attempt:e.result})
    requestAnimationFrame(()=>window.scrollTo(0,0))
  }
  function resumePaper(e:Entry){
    if(!e.practice||!e.ids?.every(id=>all.has(id)))return
    openPractice(e.ids.map(id=>all.get(id)!),e.title,false,resumeRun(e))
  }
  function retake(e:Entry){
    if(!e.ids)return
    if(e.practice)openPractice(e.ids.map(id=>all.get(id)!),e.title)
    else start(e.ids,e.title,e.minutes||60)
  }
  const current=Array.from(results.values())
  const answers=current.filter(r=>r.state!=='Skipped').length
  const correct=current.filter(r=>r.state==='Correct').length
  const accuracy=percent(correct,answers-correct)
  const analysis = useMemo(() => progress(log.history, all), [log.history, all]);
  const openMisses=useMemo(()=>Array.from(results.values()).filter(r=>r.state==='Incorrect')
    .sort((a,b)=>b.at-a.at).map(r=>r.id),[results])
  const retry = analysis.chapters.flatMap(c => c.wrong).filter(id=>!combinedLog.latest.get(id)?.ok);
  const previousMisses = useMemo(() => {
    if (!session) return new Set<string>();
    const current = log.history.findIndex(e => e.id === session.id);
    const previous = current < 0 ? analysis : progress(log.history.slice(current+1), all);
    return new Set(previous.chapters.flatMap(c=>c.wrong));
  }, [session, log.history, analysis, all]);
  const [focusChapter, highlight] = useState<Topic>();
  const target = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focusChapter || session || tab !== 0 || !target.current) return;
    target.current.focus({ preventScroll:true });
    target.current.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }, [focusChapter, session, tab]);
  function practiseChapter(t:Topic) {
    if(active || !ready) return;
    const pool=items.filter(r=>r.exam===t.exam && r.question.subject===t.subject &&
      r.chapter===t.chapter && practiceAnswer(r.question));
    const unseen=pool.filter(r=>!seen.has(r.id));
    const n=Math.min(5,unseen.length||pool.length);
    if(!n)return;
    play(undefined);
    switchTab(0);
    selectExam(t.exam);
    choose(t.subject);
    strict(false);
    setScored(true);
    selectYear("All years");
    setFresh(unseen.length>0);
    selectChapters({...emptySelection(),[t.subject]:[t.chapter]});
    setCustom(null);
    setSize(String(n));
    setTime(String(n*2));
    highlight({...t});
  }
  function retryMisses(ids:string[],label:string) {
    const subset=ids.filter(id=>all.has(id)).slice(0,30);
    start(subset,label,subset.length*2);
  }
  function start(ids: string[], title: string, minutes: number) {
    if (!ready || !ids.length || active) return;
    highlight(undefined);
    if(!session)returnPosition.current=window.scrollY
    play({ id: uid(), ids, title, minutes });
    window.scrollTo(0, 0);
  }
  function build() {
    if (!valid) return;
    const ids = sampleSections(groups.map(g => g.ids), counts);
    const label = selectedChapters.length === 1 ? selectedChapters[0]
      : groups.filter(g => g.ids.length).map(g => shortName(g.s)).join(" + ");
    start(ids, exam + " · " + label, +time);
  }
  function switchTab(i: number,complete=false) {
    fullPapers(complete);
    window.scrollTo(0,0);
    highlight(undefined);
    const path=["/build-test","/pyqs","/progress",complete?"/paper-archive?full=1":"/paper-archive","/practice","/"][i];
    if(location.hash!=="#"+path) window.history.pushState({wtFrom:true},"","#"+path);
    show(i);
    find("");
  }
  const practiceView=practice&&<PracticePaper key={practice.runId||practice.items[0].id} runId={practice.runId} historyWarning={warning}
          record={(drafts,cursor,finish)=>{
            if(!practice.runId)return
            const next=recordPaper(log,practice.runId,practice.title,practice.items.map(r=>r.question),drafts,cursor,finish,Date.now(),solo)
            if(next!==log)save(next)
          }} tests={history} all={all} results={results} view={setDeck} follow={(row,label)=>showDrill({row,label})} questions={practice.items.map(r=>r.question)} title={practice.title} chapter={practice.chapter} resume={practice.resume} review={practice.review} onBack={showResult=>{
            setPractice(undefined)
            const entry=log.practicePapers?.find(e=>e.id===practice.runId)
            if(showResult&&entry)inspect(entry)
          }}/>;
  const overlays=<>
    {deck&&<ReviewDeck deck={deck} bank={all} results={results} close={()=>setDeck(undefined)}
      retry={active?undefined:row=>showDrill({row,label:'Quick retry'})}/>}
    {drill&&<PracticePaper key={drill.row.id} quick title={drill.label} questions={[drill.row.question]}
      tests={history} all={all} review onBack={()=>showDrill(undefined)}/>}
  </>
  if (session) {
    const entry = sessions.find(r=>r.id===session.id);
    const questions = session.ids.map((id, i) => ({
      ...all.get(id)!.question,
      question_number: i + 1,
    }));
    return (
      <><MockExam
        key={session.id}
        questions={questions}
        minutes={session.minutes}
        title={session.title}
        resume={session.attempt}
        reviewTools={{
          profile:combinedLog, results, view:setDeck,
          recover:ids=>{
            if(!entry||active||!ready||!ids.length)return;
            openPractice(ids.map(id=>all.get(id)!),"Recovery · "+entry.title,false,undefined,true);
          },
          bank:all, freshResult:!session.attempt?.submitted, entry, previousMisses,
          practice:practiseChapter, retry:retryMisses, warning,
          reflect:(id,reason,decision,detail)=>{
            if(!entry)return;
            const reasons={...entry.reasons};
            if(reason)reasons[id]=reason;
            else delete reasons[id];
            const field=entry.practice?'practicePapers':'history'
            save({...log,[field]:log[field]!.map(e=>e===entry?{...e,reasons,reflections:{...e.reflections,[id]:{decision,detail}}}:e)});
          },
        }}
        onKeep={() => {
          const title = prompt("Name this question set", session.title)
            ?.trim()
            .slice(0, 120);
          if (!title) return;
          const entry = { ...session, title };
          save({
            ...log,
            papers: [
              entry,
              ...(log.papers || []).filter((p) => p.id !== entry.id),
            ],
          });
        }}
        kept={log.papers?.some((p) => p.id === session.id)}
        onProgress={entry?.practice?undefined:(a) =>
          save(checkpoint(log, session, questions, a, Date.now(),solo.solutions||{}))
        }
        onRetry={() => {
          if(entry?.practice){retake(entry)}
          else start(session.ids, session.title, session.minutes)
        }}
        onBack={backSession}
        storageWarning={warning}
      />
      {practiceView}
      {overlays}</>
    );
  }
  return (
    <main className="studio">
      <div className="frame">
        <SiteNav tab={tab} items={items} go={switchTab}/>
        {tab!==5&&<section className="hero compact-hero">
          <div>
            
            <h1>
              {
                ["Build a test", "Question bank", "My progress", "Paper library","Practice by chapter","Study room","","Revision","Study planner","Learning insights","Formula cards"][
                  tab
                ]
              }
            </h1>
            <p>
              {tab>=7?['Review mistakes, notes and delayed practice.','Plan your week around the time you have.','See what you practised and what to work on next.','Recall the result, then apply it to a PYQ.'][tab-7]:tab===4?'Tap a chapter to start. Swipe left for the next PYQ or right to go back. No timer.':
                tab===3?'Choose a shift to practise or take a timed test.':
                tab===0?'Choose chapters, then set your question count and time.':
                tab===2?'Review your answers and practise weak chapters.':
                format(all.size)+' questions · ' +new Set(items.map(r=>r.paper)).size+' paper sets · Progress saved in this browser'}
            </p>
          </div>
          {tab<4&&<div className="stats">
            <div>
              <b>{local.length}</b>Sessions
            </div>
            <div>
              <b>{answers}</b>Attempted
            </div>
            <div>
              <b>{accuracy}</b>Latest-answer accuracy
            </div>
          </div>}
        </section>}
        {status && <p role="alert">{status}</p>}
        {warning && <p role="alert">{warning}</p>}
        {ready && active && (
          <section className="resume">
            <div>
              <small>IN PROGRESS</small>
              <h3>{active.title}</h3>
              <p>
                Question {(active.attempt?.index ?? 0) + 1} of{" "}
                {active.ids.length} · Timer continues while away
              </p>
            </div>
            {active.ids.every((id) => all.has(id)) ? (
              <button
                className="cta"
                onClick={() => {
                  play(active);
                  window.scrollTo(0, 0);
                }}
              >
                {active.attempt!.deadline <= Date.now()
                  ? "View expired test"
                  : "Resume test"}{" "}
                <ArrowRight size={17} />
              </button>
            ) : (
              <p>Question bank has changed.</p>
            )}
            <button
              onClick={() => {
                if (confirm("Discard this unfinished test and its responses?"))
                  save({ ...log, active: undefined });
              }}
            >
              Discard
            </button>
          </section>
        )}
        {tab>=7&&<LabLinks tab={tab}/>}

        {practiceView}
        {overlays}

        {tab === 3 && !!log.papers?.length && (
          <section className="panel">
            <h2>My papers</h2>
            {log.papers.map((p) => (
              <article className="row" key={p.id}>
                <div>
                  <h3>{p.title}</h3>
                  <p>
                    {countText(p.ids.length)} · {countText(p.minutes,'minute')}
                  </p>
                </div>
                <button
                  disabled={
                    !!active || !ready || !p.ids.every((id) => all.has(id))
                  }
                  onClick={() => start(p.ids, p.title, p.minutes)}
                >
                  Take again
                </button>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Remove this saved paper? Test results will stay in history.",
                      )
                    )
                      save({
                        ...log,
                        papers: log.papers?.filter((x) => x.id !== p.id),
                      });
                  }}
                >
                  Remove
                </button>
              </article>
            ))}
          </section>
        )}
        {tab===9&&<TopicPanel results={results} bank={all} view={setDeck} locked={!!active||!ready}/>}
        {tab>=7 ? <Learning all={all} history={history} open={openPractice} locked={!ready||!!active} tab={tab} start={start}/> : tab === 3 ? (
          <PaperDesk runs={paperRuns} inspect={inspect} resumePaper={resumePaper} attempted={combinedLog.latest} completeOnly={completeOnly} showAll={()=>{window.history.replaceState(window.history.state,"","#/paper-archive");fullPapers(false)}} openPractice={openPractice}
            items={items}
            update={update}
            start={start}
            locked={!ready || !!active}
            seen={seen}
          />
        ) : tab===4 ? (
          <ChapterPractice attempted={combinedLog.latest} entries={history} items={items} log={solo} seen={seen} open={openPractice} locked={!ready||!!active}/>
        ) : tab===5 ? (
          <Dashboard historyEntries={history} items={items} all={all} go={switchTab} open={openPractice} locked={!ready||!!active}/>
        ) : tab === 1 ? (
          <QuestionPicker entries={history} key={tab} openPractice={openPractice} onlyPractice={false} practiced={solo.items}
            items={items}
            locked={!ready || !!active}
            seen={seen}
            start={start}
          />
        ) : tab === 2 ? (
          <section>
            <nav className="tr-jumps" aria-label="Progress shortcuts">
              <button onClick={()=>switchTab(3)}>Papers</button>
              <button onClick={()=>document.getElementById('session-list')?.scrollIntoView()}>History</button>
              <button onClick={()=>{const d=document.getElementById('shift-detail') as HTMLDetailsElement;d.open=true;d.scrollIntoView()}}>Percentile</button>
              <button onClick={()=>{const box=document.getElementById('sync') as HTMLDetailsElement;box.open=true;box.scrollIntoView()}}>Sync</button>
            </nav>
            <Weekly log={solo} history={history} bank={all} open={openPractice} locked={!!active||!ready}/>
            <details className="paper-fold" id="quick-overview"><summary>Similar questions and skipped topics</summary>
              <TopicPanel results={results} bank={all} view={setDeck} locked={!!active||!ready}/>
            </details>
            <div className="resume tr-retry">
              <div>
                <h2>{openMisses.length?'Review mistakes':results.size?'No wrong answers to retry':'Start practising'}</h2>
                <p>{results.size?combinedLog.pending.length+' scheduled for revision':'Check a question to see your results and repeated topics here.'}</p>
              </div>
              {!openMisses.length&&<button className="cta" onClick={()=>switchTab(4)}>Practice by chapter</button>}
              {!!openMisses.length&&<button className="cta" disabled={!ready||!!active}
                onClick={()=>openPractice(openMisses.slice(0,30).map(id=>all.get(id)!),"Mistake review",false,undefined,true)}>
                <RotateCcw size={16} /> Retry {Math.min(30,openMisses.length)}
              </button>}
            </div>
            <AccuracyTrend entries={sessions} inspect={inspect} locked={!!active||!ready}/>
            <details id="shift-detail" className="paper-fold"><summary>Marks vs percentile by shift</summary>
            {ready&&<ScoreHistory entries={sessions} bank={all} papers={()=>switchTab(3,true)}/>}</details>
            <div id="session-list" className="bar"><h2>Session history</h2>
            {!!local.length && <button onClick={()=>{
              const data=JSON.stringify({version:1,history:history.filter(r=>!r.path),practicePapers:log.practicePapers,papers:log.papers||[]},null,2);
              const a=document.createElement("a");
              a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));
              a.download="WTFish-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
            }}>Export progress</button>}</div>
            <p>Saved in this browser. Accuracy counts correct answers out of graded attempts.</p>
            <div className="history-tools"><input type="search" aria-label="Search history" placeholder="Search paper or test" value={historySearch} onChange={e=>searchHistory(e.target.value)}/>
            {['All','Practice','Timed','Mistakes'].map(f=><button key={f} aria-pressed={historyFilter===f} onClick={()=>filterHistory(f)}>{f}</button>)}</div>
            {!filteredSessions.length&&<p className="panel">{sessions.length?'No matching attempts.':'Practise a paper or submit a test to see your results here.'}</p>}
            {filteredSessions.map((r) => (
              <article key={r.id} className="row paper-record">
                <div>
                  <small>{r.path?'Manual':runLabel(r)} · {calendar(r.at,true)}</small>
                  <h3>{r.title}</h3>
                  <p>{r.correct} correct · {r.incorrect} wrong · {r.skipped} {r.practice&&!r.practice.finished?'unanswered':'skipped'}{r.ungraded?' · '+r.ungraded+' ungraded':''}</p>
                </div>
                <strong>{r.path?percent(r.correct,r.incorrect):runScore(r)}</strong>
                {r.ids && r.result?.submitted && r.ids.every(id=>all.has(id)) && <button disabled={!ready||!!active} onClick={()=>inspect(r)}>Review</button>}
                {r.ids && r.ids.every((id) => all.has(id)) && (
                  r.practice&&!r.practice.finished?<button className="cta" disabled={!ready||!!active} onClick={()=>resumePaper(r)}>Resume</button>:
                  <button disabled={!ready || !!active} onClick={()=>retake(r)}>Retake</button>
                )}
                {r.path && (
                  <button
                    onClick={() => {
                      if (confirm("Remove this manual entry?"))
                        save({
                          ...log,
                          history: history.filter((e) => e.id !== r.id),
                        });
                    }}
                  >
                    Remove
                  </button>
                )}
              </article>
            ))}
            <details className="paper-fold"><summary>Practice plan and chapter details</summary>
        {tab===2&&<PracticePlan profile={combinedLog} all={all} retry={retry} full={tab===2}
          home={false} locked={!ready||!!active} open={openPractice}
          chapters={()=>switchTab(4)} papers={()=>switchTab(3,true)}/>}
            <ChapterProgress unresolved={new Set(retry)} chapters={analysis.chapters} corrected={analysis.corrected}
              practice={practiseChapter} retry={retryMisses} locked={!!active||!ready}/>

            </details>
            <LabLinks tab={tab}/>
            <CloudSync locked={!ready||!!warning||!!active||!!practice||!!session}/>
            <Backup/>
          </section>
        ) : (
          <>
            <div className="layout">
              <section>
                <div id="builder-chapters" className="mix-heading">
                  <span>Pick chapters from one or more subjects.</span>
                  {valid&&<button className="wt-chapter-solve" disabled={!!active} onClick={()=>openPractice(
                    sampleSections(groups.map(g=>g.ids),counts).map(id=>all.get(id)!),
                    selectedChapters.length===1?selectedChapters[0]:exam+' · Chapter mix',false
                  )}>Solve {count} untimed →</button>}
                  <button type="button" onClick={allSubjects} disabled={groups.some(g=>!g.chapters.length)}>
                    Select all 3 subjects
                  </button>
                </div>
                <div className="subjects">
                  {subjects.map((s, i) => {
                    const Icon = icons[i];
                    return (
                      <button
                        key={s}
                        aria-pressed={s === subject}
                        onClick={() => changeSubject(s)}
                        aria-label={shortName(s)}
                      >
                        <Icon size={19} />
                        <span>{shortName(s)}
                          {groups[i].selected.length > 0 && <b className="mix-badge">{groups[i].selected.length}</b>}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <label className="search">
                  <Search size={18} />
                  <input
                    aria-label="Search chapters"
                    placeholder="Search chapters"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                </label>
                <>
                  <div className="bar">
                    <h2>{visible.length} chapters</h2>
                    <button
                      disabled={!visible.length}
                      onClick={() => pick(allVisible
                        ? picked.filter(name => !visible.includes(name))
                        : Array.from(new Set([...picked, ...visible])))}
                    >
                      {allVisible ? "Clear visible" : "Select visible"}
                    </button>
                  </div>
                  {valid && !active && (
                    <button className="cta mobile-start" onClick={build}>
                      Preview {countText(count)} · {time} min{" "}
                      <ArrowRight size={16} />
                    </button>
                  )}
                  <div className="gridlist">
                    {visible.map((name) => {
                      const rows = eligible.filter((r) => r.chapter === name),
                        done = rows.filter((r) => combinedLog.latest.has(r.id)).length;
                      const selected = picked.includes(name);
                      const recommended = selected && focusChapter && focusChapter.chapter===name &&
                        focusChapter.exam===exam && focusChapter.subject===subject;
                      const errors=rows.filter(r=>analysis.latest.get(r.id)?.wrong).length;
                      return (
                        <button
                          key={name}
                          ref={recommended?target:undefined}
                          data-priority={recommended||undefined}
                          aria-pressed={selected}
                          onClick={() =>
                            pick(
                              selected
                                ? picked.filter((n) => n !== name)
                                : [...picked, name],
                            )
                          }
                        >
                          <span>
                            {recommended && <small className="wt-focus">Recommended practice</small>}
                            {name}
                            {!!errors&&<span className="wt-count">{errors} to retry</span>}
                            {rows.some((r) => r.suggested) && (
                              <p>Includes suggested tags</p>
                            )}
                          </span>
                          <i>{selected && <Check size={14} />}</i>
                          <p>
                            {fresh
                              ? rows.length + " unseen"
                              : done + " / " + rows.length + " attempted"}
                          </p>
                          <progress
                            value={done}
                            max={rows.length}
                            aria-label={name}
                          />
                        </button>
                      );
                    })}
                  </div>
                </>
                {visible.length === 0 && (
                  <p className="panel">
                    No matching chapters. Try another subject or change your
                    filters.
                  </p>
                )}
              </section>
              <aside className="panel">
                <small>TEST SETUP</small>
                <div id="builder-chapters" className="mix-heading">
                  <h2>{availableCount?format(availableCount)+" available":"Choose a chapter to begin"}</h2>
                  {selectedChapters.length > 0 && <button onClick={resetMix}>Clear all</button>}
                </div>
                <p aria-live="polite">{selectedChapters.length} {selectedChapters.length === 1 ? "chapter" : "chapters"} · {numSubjects} {numSubjects === 1 ? "subject" : "subjects"}</p>
                <button type="button" className="jump-chapters" onClick={()=>{
                  document.getElementById('builder-chapters')?.scrollIntoView({block:'start'});
                  document.querySelector<HTMLInputElement>('input[aria-label="Search chapters"]')?.focus({preventScroll:true});
                }}>Choose chapters ↓</button>
                <label>
                  Exam
                  <select
                    value={exam}
                    onChange={(e) => {
                      selectExam(e.target.value);
                      selectYear("All years");
                      resetMix();
                      find("");
                    }}
                  >
                    <option>JEE Main</option>
                    <option>JEE Advanced</option>
                  </select>
                </label>
                <label>
                  Year
                  <select
                    value={year}
                    onChange={(e) => {
                      selectYear(e.target.value);
                      setCustom(null);
                    }}
                  >
                    {["All years", ...years].map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => {
                      strict(e.target.checked);
                      setCustom(null);
                    }}
                  />{" "}
                  Exclude suggested and unassigned tags
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={fresh}
                    onChange={(e) => {
                      setFresh(e.target.checked);
                      setCustom(null);
                    }}
                  />{" "}
                  Unseen questions only</label><label><input type="checkbox" checked={scored} onChange={e=>{setScored(e.target.checked);setCustom(null)}}/> Scored questions only
                </label>
                {numSubjects > 0 && <div className="mix-breakdown">
                  <div id="builder-chapters" className="mix-heading">
                    <strong>Question split</strong>
                    {numSubjects > 1 && <button onClick={() => setCustom(manual ? null :
                      Object.fromEntries(groups.map(({s},i) => [s, String(balanced[i])])) )}>
                      {manual ? "Split evenly" : "Customize"}
                    </button>}
                  </div>
                  {groups.map(({s,ids},i) => ids.length === 0 ? null :
                    <div key={s} className="mix-section">
                      <button onClick={() => changeSubject(s)} title={"Browse "+s+" chapters"}>{shortName(s)}</button>
                      {manual ? <input type="number" aria-label={s+" questions"} min={1} max={Math.min(ids.length,100)}
                        value={custom?.[s] ?? balanced[i]}
                        onChange={e => setCustom({...custom,[s]: e.target.value})} />
                       : <b>{counts[i]}</b>}
                      <span>of {ids.length}</span>
                    </div>
                  )}
                </div>}
                <div className="pair">
                  <label>
                    {manual ? "Total questions" : "Questions"}
                    <input
                      type="number"
                      min={Math.max(1,numSubjects)}
                      max={100}
                      readOnly={manual}
                      value={manual ? count : size}
                      onChange={(e) => setSize(e.target.value)}
                    />
                  </label>
                  <label>
                    Minutes
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </label>
                </div>
                {numSubjects > 0 && (!validSplit || count > 100) && <p role="alert" className="mix-warning">
                  {manual ? "Choose at least one per subject, within each pool and 100 total." :
                    "Enter a total from "+numSubjects+" to 100 to include every selected subject."}
                </p>}
                {valid&&<button disabled={!!active} className="wt-untimed" onClick={()=>{
                  const ids=sampleSections(groups.map(g=>g.ids),counts);
                  openPractice(ids.map(id=>all.get(id)!),selectedChapters.length===1?selectedChapters[0]:exam+' · Chapter mix');
                }}>Practise untimed →</button>}
                <p>+4 correct · −1 wrong · 0 skipped</p>
                <button
                  className="cta"
                  disabled={!valid || !!active}
                  onClick={build}
                >
                  {active
                    ? "Test in progress"
                    : valid
                      ? "Preview " + countText(count)
                      : availableCount
                        ? "Check limits"
                        : "Pick a chapter"}{" "}
                  <ArrowRight size={17} />
                </button>
                <p>
                  <Clock size={14} /> 1–100 questions · 1–180 min
                </p>
              </aside>
            </div>
          </>
        )}
        <details className="sources"><summary>Sources and scoring</summary>
        <p>JEE Main 2013–2025 comes from the HostServer001 v007 archive, with ExamGoal transcriptions and figures. Additional numerical keys come from the ruh-ai Grafite dataset. The January and April 2026 Main questions and final keys come from the National Testing Agency, Government of India. The July 30, 2022 set uses the NTA paper and provisional final key. IIT-JEE and JEE Advanced 2007–2016 use the organising IITs’ archived papers and printed keys. JEE Advanced 2017–2026 uses propar2750’s transcriptions of the organising IITs’ papers.</p>
        <p>Selected worked solutions use the same v007 archive and original WTFish notes. Archived explanations have not all been independently verified. Untimed attempts and timed tests have separate records.</p>
        <p>Dates and shifts follow the source where available. Record IDs identify transcriptions. A practice question number may differ from its original position. Some sessions are incomplete. Scores use +4 and −1 for practice. Unkeyed questions are excluded. Check disputed answers against the official key.</p>
        </details>
      </div>
    </main>
  );
}
