"use client";
import { useEffect, useState, useMemo } from "react";
import { Check, Plus, Search } from "lucide-react";
import type { TaggedQuestion } from "./ChapterTestBuilder";
import ExamQuestion from "./ExamQuestion";
import SaveQuestion from "./SaveQuestion";
import { subjects } from "../lib/mockExam";
const draftKey = "wtfish.picker.v1";
const pageSize = 12;
export default function QuestionPicker({
  items,
  locked,
  seen,
  start,
}: {
  items: TaggedQuestion[];
  locked: boolean;
  seen: Set<string>;
  start: (ids: string[], title: string, minutes: number) => void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [notice, note] = useState("");
  const [query, search] = useState("");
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
  const current = useMemo(()=>new Set(items.map((r) => r.id)),[items]);
  const searchable=useMemo(()=>items.map(r=>[r.paper,r.chapter,r.question.source,r.question.question_value.text].join(' ').toLowerCase()),[items]);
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
  const matches = items.filter(
    (r,pos) =>
      (!subject || r.question.subject === subject) &&
      (!exam || r.exam === exam) &&
      (!year || String(r.question.bank?.year) === year) &&
      (!scope ||
        (scope === "Scored only" ? !!r.question.practice_answer || typeof r.question.correct_answer==="number" : scope === "Selected"
          ? chosen.has(r.id)
          : scope === "Attempted"
            ? seen.has(r.id)
            : !seen.has(r.id))) &&
      terms.every(q=>searchable[pos].includes(q)),
  );
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const index = Math.min(page, last);
  const rows = matches.slice(index * pageSize, index * pageSize + pageSize);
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
      options: ["Scored only","Unseen", "Attempted", "Selected"],
      change: view,
    },
  ];
  return (
    <div className="layout">
      <section>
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
        <div className="bar">
          <h2>{matches.length.toLocaleString("en-US")} matches</h2>
          <button
            disabled={!add.length}
            onClick={() => update([...picked, ...add])}
          >
            Add page ({add.length})
          </button>
        </div>
        {rows.map((r) => (
          <article key={r.id} className="panel item">
            <div className="bar">
              <small>
                {r.question.subject} · {r.chapter}
                {r.suggested ? " (suggested)" : ""}
              </small>
              <button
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
              </button>
            </div>
            <p>
              {r.question.source} {!r.question.practice_answer && typeof r.question.correct_answer!=="number" ? " · Ungraded" : ""} {seen.has(r.id) ? " · Attempted" : ""}
            </p>
            <details>
              <summary>Preview question</summary>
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
            <button
              disabled={locked}
              onClick={() =>
                start([r.id], r.paper + " · Q" + r.question.question_number, 3)
              }
            >
              Try this question · 3 min →
            </button>
          </article>
        ))}
        {!rows.length ? (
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
      <aside className="panel">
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
        <button disabled={!valid} className="cta" onClick={run}>
          {locked ? "Finish the active test first" : "Preview & save paper →"}
        </button>
        <button disabled={!ids.length} onClick={() => update([])}>
          Clear selection
        </button>
        {notice && <p role="alert">{notice}</p>}
      </aside>
      {valid && (
        <button className="cta mobile-start" onClick={run}>
          Preview {picked.length} selected · {minutes} min
        </button>
      )}
    </div>
  );
}
