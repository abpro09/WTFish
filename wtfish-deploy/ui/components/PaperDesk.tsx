"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {practiceAnswer} from '../lib/practiceAnswer';
import {PaperExceptions} from './QuestionStatus';
import { subjects } from "../lib/mockExam";
import { parseBank, privateBank } from "../lib/pyqImport";
import type { TaggedQuestion } from "./ChapterTestBuilder";

export function PaperDesk({
  items,
  openPractice,completeOnly,showAll,
  update,
  start,
  locked,
  attempted,seen,
}: {
  items: TaggedQuestion[];
  completeOnly:boolean;showAll:()=>void;
  openPractice:import('./PracticePlan').OpenPractice;
  update: (rows: TaggedQuestion[]) => void;
  start: (ids: string[], title: string, minutes: number) => void;
  locked: boolean;
  attempted:Map<string,unknown>;seen: Set<string>;
}) {
  const [exam, setExam] = useState("All exams"),
    [year, setYear] = useState("All years"),
    [filter, setFilter] = useState("");
  useEffect(() => {
    setFilter(completeOnly?"":new URLSearchParams(location.hash.split("?")[1]).get("set") || new URLSearchParams(window.location.search).get("set") || "");
  }, []);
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
  const visible = papers.filter(
    (p) =>
      (!completeOnly||(p.exam==='JEE Main'&&p.year>=2025&&p.rows.length===75&&p.rows.every(r=>practiceAnswer(r.question)))) &&
      (year === "All years" || String(p.year) === year) &&
      (exam === "All exams" || p.exam === exam) &&
      p.title.toLowerCase().includes(filter.toLowerCase().trim()),
  );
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
          {papers.length} paper sets. Sets may be partial or reordered. Year and shift labels follow each source. Practice tests use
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
          Required fields: exam (JEE Main or JEE Advanced), year (2013 onwards),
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
              {["All years", ...years].map((s) => (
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
          <div className="bar">
            <h2>{visible.length} {visible.length===1?"set":"sets"}</h2>
            {!!chosen.length && (
              <button onClick={() => select([])}>Clear selection</button>
            )}
          </div>
          {visible.map(({ title, rows }) => (
            <article key={title} className="row">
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
                  {rows.length} question{rows.length===1?'':'s'} {/^JEE Main 201[45] \(Online\)/.test(title) && "(partial set) "}· {rows.filter(r=>practiceAnswer(r.question)).length} keyed ·{" "}
                  {rows.filter((r) => attempted.has(r.id)).length} attempted
                </p>
              </label>
              <PaperExceptions title={title} rows={rows}/>
              <button disabled={locked} onClick={()=>openPractice(rows,title)}>Practise</button>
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
            </article>
          ))}
          {!visible.length && (
            <p>No matching papers. Change the year or clear the search.</p>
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
