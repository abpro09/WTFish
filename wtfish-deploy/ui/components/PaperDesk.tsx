"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {calendar} from '../lib/format'
import {runLabel,runScore} from '../lib/paperHistory'
import type {Entry} from '../lib/studyLog'
import {hasSteps,useSolutionIndex} from './WorkedSolution'
import {practiceAnswer} from '../lib/practiceAnswer';
import {PaperExceptions} from './QuestionStatus';
import { subjects } from "../lib/mockExam";
import { parseBank, privateBank } from "../lib/pyqImport";
import type { TaggedQuestion } from "./ChapterTestBuilder";

function expectedLength(exam:string,year:number,title:string){
  if(exam==='JEE Main')return year===2020||year>=2025?75:90;
  if(exam!=='JEE Advanced'||year<2017)return 0;
  if(year===2021)return 57;
  if(year===2023||year===2024)return 51;
  return year===2025||(year===2026&&title.endsWith('1'))?48:54;
}

export function PaperDesk({
  items,
  openPractice,completeOnly,showAll,
  update,
  start,
  locked,
  attempted,seen,runs,inspect,resumePaper,
}: {
  items: TaggedQuestion[];
  completeOnly:boolean;showAll:()=>void;
  openPractice:import('./PracticePlan').OpenPractice;
  update: (rows: TaggedQuestion[]) => void;
  start: (ids: string[], title: string, minutes: number) => void;
  locked: boolean;
  runs:Map<string,Entry[]>; inspect:(entry:Entry)=>void; resumePaper:(entry:Entry)=>void;
  attempted:Map<string,unknown>;seen: Set<string>;
}) {
  const previous=window.history.state?.paperFilters
  const [mode,pick]=useState<string>(previous?.mode||'All papers')
  const {coverage,failed,reload}=useSolutionIndex()
  const [exam,setExam]=useState<string>(previous?.exam||"All exams"),
    [year,setYear]=useState<string>(previous?.year||"All years"),
    [filter,setFilter]=useState<string>(()=>previous?.filter??(completeOnly?"":new URLSearchParams(location.hash.split("?")[1]).get("set")||new URLSearchParams(window.location.search).get("set")||""));
  useEffect(()=>{
    const h=window.history
    if(!h.state?.wtLayer)h.replaceState({...h.state,paperFilters:{mode,exam,year,filter}},'')
  },[mode,exam,year,filter])
  function preset(test:string,range:string){
    setYear(range);setExam(test);setFilter('');pick('All papers');select([]);
  }
  const [mixOpen,toggleMix]=useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [chosen, select] = useState<string[]>([]);
  const [per, setPer] = useState(10),
    [minutes, setMinutes] = useState(60);
  const [scored,setScored]=useState(true);const [unseen, only] = useState(false);
  const papers = useMemo(() => {
    const map = new Map<string, TaggedQuestion[]>();
    for (const r of items) {
      if (!map.has(r.paper)) map.set(r.paper, []);
      map.get(r.paper)!.push(r);
    }
    return Array.from(map, ([title, rows]) => ({
      title,
      expected:expectedLength(rows[0].exam,rows[0].question.bank!.year!,title),
      rows: rows.sort(
        (a, b) => a.question.question_number - b.question.question_number,
      ),
      year: rows[0].question.bank!.year!,
      exam: rows[0].exam,
    })).sort(
      (a, b) =>
        b.year - a.year ||
        a.title.localeCompare(b.title, undefined, { numeric: true }),
    );
  }, [items]);
  const years = Array.from(new Set(papers.map((p) => String(p.year))));
  const matching = papers.filter(
    (p) =>
      (!completeOnly||(p.exam==='JEE Main'&&p.year>=2025&&p.rows.length===75&&p.rows.every(r=>practiceAnswer(r.question)))) &&
      (year === "All years" || (year==="2022–2026"&&p.year>=2022&&p.year<=2026) || String(p.year) === year) &&
      (exam === "All exams" || p.exam === exam) &&
      p.title.toLowerCase().includes(filter.toLowerCase().trim()),
  );
  const touched=(p:typeof papers[number])=>runs.has(p.title)||p.rows.some(q=>attempted.has(q.id))
  const visible=matching.filter(p=>mode==='Attempted'?touched(p):mode==='Unattempted'?!touched(p):
    mode==='In progress'?runs.get(p.title)?.some(e=>e.practice&&!e.practice.finished):
    mode==='Full length'?p.expected>0&&p.rows.length===p.expected:
    mode==='Fully worked'?p.rows.every(r=>hasSteps(coverage?.[r.id])):true)
  if(mode==='Attempted'||mode==='In progress')visible.sort((a,b)=>(runs.get(b.title)?.[0].at||0)-(runs.get(a.title)?.[0].at||0))
  const partial=visible.filter(p=>p.rows.length<p.expected).length;
  const fullSteps=coverage?visible.filter(p=>p.rows.every(r=>hasSteps(coverage[r.id]))).length:null;
  const pool = visible
    .filter((p) => !chosen.length || chosen.includes(p.title))
    .flatMap((p) => p.rows)
    .filter((r) => !unseen || !seen.has(r.id)).filter(r=>!scored||!!practiceAnswer(r.question));
  const groups = subjects.map((s) =>
    pool.filter((r) => r.question.subject === s),
  );
  const valid =
    groups.every((g) => g.length >= per) &&
    Number.isInteger(per) &&
    per >= 1 &&
    per <= 30 &&
    Number.isInteger(minutes) &&
    minutes >= 1 &&
    minutes <= 180;
  function build() {
    const ids = groups.flatMap((group) => {
      const shuffled = group.map((r) => r.id);
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled.slice(0, per);
    });
    start(ids, "Custom PYQ mix · " + ids.length + " questions", minutes);
  }
  async function load(file: File) {
    setBusy(true);
    try {
      if (file.size > 100 * 1024 * 1024)
        throw Error("Split the data into files smaller than 100 MB.");
      const { rows, duplicates } = parseBank(
        JSON.parse(await file.text()),
        items,
      );
      if (!rows.length) {
        setMessage("No new questions. " + duplicates + " duplicates skipped.");
        return;
      }
      if (
        !confirm(
          "Add " +
            rows.length +
            " PYQs to this browser? Confirm that these are real exam questions and you have permission to use all included material.",
        )
      )
        return;
      const next = await privateBank(rows);
      update(next);
      setMessage(
        "Added " +
          rows.length +
          " questions. Skipped " +
          duplicates +
          " duplicates.",
      );
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not import this file.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <details className="note paper-info"><summary>Paper details and imports</summary>

        <p>
          {items.length.toLocaleString("en-US")} questions ·{" "}
          {papers.length} paper sets. Sets may be partial or reordered. Full length checks the expected question count where known. Fully worked means every question listed has steps, including in partial sets. Year and shift labels follow each source. Practice tests use
          +4 / −1 with exact matching and no partial credit.
        </p>
        <Link href="/pyqs">Pick individual questions →</Link>
      <details className="panel">
        <summary>Import authorised previous-year questions</summary>
        <p>
          Local JSON imports stay in this browser. Clearing site data deletes
          them. Up to 25,000 rows per file. Use one object per question, ordered
          by the original paper number. Only text and LaTeX are supported.
        </p>
        <p>
          Required fields: exam (JEE Main or JEE Advanced), year (Main from 2013, Advanced from 2007),
          paper (date and shift or paper number), number (one-based, unique
          within that paper), subject (Physics, Chemistry or Mathematics),
          chapter, text, answer, source, permission (reference to your written
          grant) and verified (true). Use four strings in options and a letter
          A–D or array of letters for choice questions. Omit options for a
          number or an inclusive [min,max] interval.
        </p>
        <p>
          Confirm provenance yourself. File validation cannot verify the rights
          holder or accuracy.
        </p>
        <input
          type="file"
          aria-label="Import PYQ JSON"
          accept=".json"
          disabled={locked || busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void load(file);
          }}
        />
        <p role="status">{busy ? "Checking file…" : message}</p>
      </details>
      </details>
      <div className="layout paper-layout">
        <section>
          {!completeOnly&&<div className="history-tools paper-shortcuts" role="group" aria-label="Paper collections">
            <button aria-pressed={year==="2022–2026"&&exam==="JEE Main"&&!filter} onClick={()=>preset("JEE Main","2022–2026")}>Main · Last 5 years</button>
            <button aria-pressed={year==="2022–2026"&&exam==="JEE Advanced"&&!filter} onClick={()=>preset("JEE Advanced","2022–2026")}>Advanced · Last 5 years</button>
            <button aria-pressed={exam==="JEE Advanced"&&year==="All years"&&!filter} onClick={()=>preset("JEE Advanced","All years")}>Advanced + IIT-JEE · 20 years</button>
            {(filter||year!=="All years"||exam!=="All exams")&&<button onClick={()=>preset("All exams","All years")}>Reset</button>}
          </div>}
          {completeOnly?<div className="resume"><div><h2>Full JEE Main papers</h2><p>2025–26 · 75 scored questions · 180 minutes</p></div><button onClick={showAll}>Show all papers</button></div>:<div className="pair filters">
            <select
              aria-label="Exam"
              value={exam}
              onChange={(e) => {
                setExam(e.target.value);
                select([]);
              }}
            >
              {["All exams", "JEE Main", "JEE Advanced"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Year"
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                select([]);
              }}
            >
              {["All years", "2022–2026", ...years].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>}
          <label className="search">
            <input
              placeholder="Search year, date, shift or paper"
              aria-label="Search paper sets"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                select([]);
              }}
            />
          </label>
          <div className="history-tools" role="group" aria-label="Paper status">
            {['All papers','Attempted','In progress','Unattempted',...(!completeOnly?['Full length']:[]),'Fully worked'].map(label=>
              <button key={label} aria-pressed={label===mode} disabled={label==='Fully worked'&&!coverage} onClick={()=>{pick(label);select([])}}>{label}{label==='Attempted'?' ('+matching.filter(touched).length+')':''}</button>)}
          </div>
          <div className="bar">
            <h2>{visible.length} {visible.length===1?"set":"sets"} · {visible.reduce((n,p)=>n+p.rows.length,0).toLocaleString("en-US")} questions</h2>
            {!!chosen.length && (
              <button onClick={() => select([])}>Clear selection</button>
            )}
          </div>
          {visible.length>0&&<p className="paper-scope">
            {partial>0&&<>{partial} shorter than the original paper · </>}
            {fullSteps!==null?fullSteps+' with steps for every listed question':failed?<button onClick={reload}>Reload solution coverage</button>:'Checking solution coverage…'}
          </p>}
          {visible.map(({ title, rows, expected }) => {
            const next=rows[0].question.scan
            const past=runs.get(title)||[],latest=past[0]
            const ongoing=past.find(e=>e.practice&&!e.practice.finished)
            const keyed=rows.filter(r=>practiceAnswer(r.question)).length
            const done=rows.filter(r=>attempted.has(r.id)).length
            const steps=coverage?rows.filter(r=>hasSteps(coverage[r.id])).length:0
            return (
            <article key={title} className="row paper-line">
              <label>
                <input
                  type="checkbox"
                  checked={chosen.includes(title)}
                  onChange={(e) =>
                    select(
                      e.target.checked
                        ? [...chosen, title]
                        : chosen.filter((x) => x !== title),
                    )
                  }
                />
                {title}
                <p>
                  {rows.length}{rows.length<expected?' of '+expected:''} question{rows.length===1?'':'s'} {rows.length<expected&&"(partial set) "}· {done} attempted{next?' · Original scan + key':coverage?' · '+steps+' with steps':''}
                  {keyed!==rows.length?' · '+(rows.length-keyed)+' ungraded':''}
                </p>
              </label>
              <PaperExceptions title={title} rows={rows}/>
              {ongoing?<button disabled={locked} onClick={()=>resumePaper(ongoing)}>Resume · {ongoing.practice!.checked}/{keyed}</button>:
              <button disabled={locked} onClick={()=>openPractice(rows,title)}>Practise</button>}
              <button
                disabled={locked}
                onClick={() =>
                  start(
                    rows.map((r) => r.id),
                    title,
                    180,
                  )
                }
              >
                {completeOnly?"Take full paper →":"Take set →"}
              </button>
              {latest&&<div className="paper-past">
                <div><span>{runLabel(latest)} · {calendar(latest.at,true)}</span>
                  <b>{runScore(latest)} · {latest.incorrect} wrong</b></div>
                <button disabled={locked} onClick={()=>inspect(latest)}>Review</button>
                {past.length>1&&<details><summary>All {past.length} attempts</summary>
                  {past.map(e=><div key={e.id}><span>{calendar(e.at,true)} · {runLabel(e)} · {runScore(e)}</span>
                    {e.practice&&!e.practice.finished&&<button disabled={locked} onClick={()=>resumePaper(e)}>Resume</button>}
                    <button disabled={locked} onClick={()=>inspect(e)}>Review</button></div>)}
                </details>}
              </div>}
            </article>
          )})}
          {!visible.length && (
            <p>No matching papers. Try another filter or clear the search.</p>
          )}
        </section>
        <aside className="panel paper-mix">
          <button className="mix-expand" aria-expanded={mixOpen} aria-controls="mix-choices" onClick={()=>toggleMix(!mixOpen)}>
            {mixOpen?'Hide custom paper':'Mix papers into a test'} {chosen.length?' · '+chosen.length+' selected':''}<span aria-hidden="true">{mixOpen?'−':'+'}</span>
          </button>
          <div id="mix-choices">
          <small>CUSTOM PAPER</small>
          <h2>Mix three subjects</h2>
          <p>
            {chosen.length
              ? chosen.length + " selected sets"
              : "All matching sets"}{" "}
            · {pool.length} PYQ{pool.length===1?'':'s'}
          </p>
          <label>
            <input
              type="checkbox"
              checked={unseen}
              onChange={(e) => only(e.target.checked)}
            />{" "}
            Unseen only</label><label><input type="checkbox" checked={scored} onChange={e=>setScored(e.target.checked)}/> Scored only
          </label>
          {groups.map((g, i) => (
            <div key={i} className="bar">
              <span>{subjects[i]}</span>
              <strong>{g.length}</strong>
            </div>
          ))}
          <div className="pair">
            <label>
              Per subject
              <input
                type="number"
                min="1"
                max="30"
                value={per || ""}
                onChange={(e) => setPer(+e.target.value)}
              />
            </label>
            <label>
              Minutes
              <input
                type="number"
                min="1"
                max="180"
                value={minutes || ""}
                onChange={(e) => setMinutes(+e.target.value)}
              />
            </label>
          </div>
          <button onClick={build} disabled={!valid || locked} className="cta">
            {valid ? "Preview " + per * 3 + " questions" : "Check quantities"}
          </button>
          <p>
            Choose 1–30 per subject and 1–180 minutes. The smallest subject pool
            limits the test size.
          </p>
          </div>
        </aside>
      </div>
    </>
  );
}
