"use client";
import Link from "next/link";
import { PaperDesk } from "./PaperDesk";
import { privateBank, parseBank } from "../lib/pyqImport";
import { useMemo, useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  FlaskConical,
  Sigma,
  Check,
  Search,
  Bookmark,
  Clock,
  RotateCcw,
  Fish,
} from "lucide-react";
import MockExam from "./MockExam";
import { subjects, type PaperQuestion, type Subject } from "@/lib/mockExam";
import {
  readLog,
  checkpoint,
  key,
  due,
  type Session,
  type Log,
} from "@/lib/studyLog";
import links from "@/lib/chapterLinks.json";
import "./studio.css";

export type TaggedQuestion = {
  id: string;
  exam: "JEE Main" | "JEE Advanced";
  paper: string;
  permission?: string;
  suggested?: boolean;
  chapter: string;
  question: PaperQuestion & { subject: Subject };
};
const site = "https://pyqbox.com/jee/main/";
const icons = [Atom, FlaskConical, Sigma];
const tabs = ["Build a test", "PYQBox chapters", "Progress", "Papers & mix"];
const format = (n: number) => n.toLocaleString("en-US");
const uid = () => crypto.randomUUID?.() ?? Date.now() + "-" + Math.random();
export default function ChapterTestBuilder({
  bank,
}: {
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
  const [session, play] = useState<Session>();
  const [subject, choose] = useState<Subject>("Physics");
  const [exam, selectExam] = useState("JEE Main");
  const [tab, show] = useState(0),
    [search, find] = useState("");
  const [picked, pick] = useState<string[]>([]);
  const [size, setSize] = useState("10"),
    [time, setTime] = useState("20");
  const [fresh, setFresh] = useState(false);
  const [external, edit] = useState<(typeof links)[number]>();
  useEffect(() => {
    try {
      version.current = localStorage.getItem(key);
      setLog(readLog(version.current));
    } catch {
      warn("Storage unavailable or invalid. This session is temporary.");
    }
    if (location.hash === "#library") show(1);
    if (location.hash === "#papers") show(3);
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
  }, [bank]);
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

  const { seen, wrong } = due(log.history);
  const eligible = items.filter(
    (r) =>
      r.exam === exam &&
      (year === "All years" || String(r.question.bank?.year) === year) &&
      (!confirmed || (!r.suggested && !r.chapter.startsWith("Mixed ·"))) &&
      r.question.subject === subject &&
      (!fresh || !seen.has(r.id)),
  );
  const matches = (name: string) =>
    name.toLowerCase().includes(search.trim().toLowerCase());
  const chapters = Array.from(new Set(eligible.map((r) => r.chapter))).sort();
  const visible = chapters.filter(matches);
  const pool = eligible.filter((r) => picked.includes(r.chapter));
  const count = Math.min(pool.length, Number(size));
  const valid =
    ready &&
    Number.isInteger(Number(size)) &&
    count > 0 &&
    Number(size) <= 100 &&
    Number.isInteger(Number(time)) &&
    +time >= 1 &&
    +time <= 180;
  const remote = links.filter(
    (r) =>
      r.path.startsWith(
        ["physics/", "chemistry/", "maths/"][subjects.indexOf(subject)],
      ) && matches(r.name),
  );
  const { history, active } = log;
  const local = history.filter((r) => !r.path);
  const answers = local.reduce((sum, r) => sum + r.correct + r.incorrect, 0);
  const accuracy = answers
    ? Math.round(
        (100 * local.reduce((sum, r) => sum + r.correct, 0)) / answers,
      ) + "%"
    : "—";
  const retry = Array.from(wrong).filter((id) => all.has(id));
  const weak = new Map<string, string[]>();
  for (const id of retry) {
    const r = all.get(id)!;
    const label = r.question.subject + " · " + r.chapter;
    if (!weak.has(label)) weak.set(label, []);
    weak.get(label)!.push(id);
  }
  const recent = history.find((r) => r.path);
  function start(ids: string[], title: string, minutes: number) {
    if (!ready || !ids.length || active) return;
    play({ id: uid(), ids, title, minutes });
    window.scrollTo(0, 0);
  }
  function build() {
    if (!valid) return;
    const ids = pool.map((r) => r.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    start(
      ids.slice(0, count),
      exam + " · " + (picked.length === 1 ? picked[0] : subject),
      +time,
    );
  }
  function switchTab(i: number) {
    show(i);
    find("");
    edit(undefined);
  }
  if (session) {
    const questions = session.ids.map((id, i) => ({
      ...all.get(id)!.question,
      question_number: i + 1,
    }));
    return (
      <MockExam
        key={session.id}
        questions={questions}
        minutes={session.minutes}
        title={session.title}
        resume={session.attempt}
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
        onProgress={(a) =>
          save(checkpoint(log, session, questions, a, Date.now()))
        }
        onRetry={() => start(session.ids, session.title, session.minutes)}
        onBack={() => {
          play(undefined);
          window.scrollTo(0, 0);
        }}
        storageWarning={warning}
      />
    );
  }
  return (
    <main className="studio">
      <div className="frame">
        <nav>
          <Link href="/" className="brand">
            <Fish /> WTFish
          </Link>
          <Link href="/paper-archive">Papers</Link>
          <Link href="/saved-questions">
            <Bookmark size={16} /> Saved
          </Link>
        </nav>
        <section className="hero">
          <div>
            <small>JEE / CHAPTER PRACTICE</small>
            <h1>Study room</h1>
            <p>
              {format(all.size)} questions on WTFish · Progress saved in this
              browser
            </p>
          </div>
          <div className="stats">
            <div>
              <b>{local.length}</b>Tests
            </div>
            <div>
              <b>{seen.size}</b>Attempted
            </div>
            <div>
              <b>{accuracy}</b>Accuracy
            </div>
          </div>
        </section>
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
        <div className="tabs">
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-pressed={i === tab}
              onClick={() => switchTab(i)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === 3 && !!log.papers?.length && (
          <section className="panel">
            <h2>My papers</h2>
            {log.papers.map((p) => (
              <article className="row" key={p.id}>
                <div>
                  <h3>{p.title}</h3>
                  <p>
                    {p.ids.length} questions · {p.minutes} minutes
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
        {tab === 3 ? (
          <PaperDesk
            items={items}
            update={update}
            start={start}
            locked={!ready || !!active}
            seen={seen}
          />
        ) : tab === 2 ? (
          <section>
            <div className="resume">
              <div>
                <h2>Review mistakes</h2>
                <p>
                  {retry.length} questions to retry · A correct answer clears
                  each one.
                </p>
              </div>
              <button
                className="cta"
                disabled={!retry.length || !!active}
                onClick={() =>
                  start(
                    retry.slice(0, 30),
                    "Mistake review",
                    Math.min(60, retry.length * 2),
                  )
                }
              >
                <RotateCcw size={16} /> Retry {Math.min(30, retry.length)}
              </button>
            </div>
            {weak.size > 0 && (
              <details className="panel">
                <summary>Chapters to revisit · {weak.size}</summary>
                {Array.from(weak.entries())
                  .sort((a, b) => b[1].length - a[1].length)
                  .map(([chapter, ids]) => (
                    <div key={chapter} className="row">
                      <span>{chapter}</span>
                      <button
                        disabled={!!active || !ready}
                        onClick={() =>
                          start(
                            ids.slice(0, 30),
                            chapter,
                            Math.min(60, ids.length * 2),
                          )
                        }
                      >
                        Retry {Math.min(ids.length, 30)}
                      </button>
                    </div>
                  ))}
              </details>
            )}
            <h2>Session history</h2>
            <p>
              Summary above covers WTFish tests. PYQBox results are
              self-reported.
            </p>
            {!history.length && (
              <p className="panel">
                Your first completed test will appear here.
              </p>
            )}
            {history.map((r) => (
              <article key={r.id} className="row">
                <div>
                  <h3>{r.title}</h3>
                  <p>
                    {new Date(r.at).toLocaleString()} ·{" "}
                    {r.path
                      ? "PYQBox · manual"
                      : "WTFish · " + (4 * r.correct - r.incorrect) + " marks"}
                  </p>
                </div>
                <span>
                  {r.correct} correct · {r.incorrect} wrong · {r.skipped}{" "}
                  skipped
                </span>
                {r.ids && r.ids.every((id) => all.has(id)) && (
                  <button
                    disabled={!ready || !!active}
                    onClick={() => start(r.ids!, r.title, r.minutes || 60)}
                  >
                    Retake
                  </button>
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
          </section>
        ) : (
          <>
            {tab === 1 && (
              <div className="note">
                <a href="/pyqs">Browse all 193 papers, save a shortlist or build a custom test →</a>
                <h2>
                  {format(links.reduce((sum, r) => sum + r.count, 0))} questions
                  on PYQBox ↗
                </h2>
                <p>
                  93 chapter links · 2010–2026, including earlier AIEEE papers.
                  Choose 2013 onwards for JEE Main. Counts are from the{" "}
                  <a href={site} target="_blank" rel="noreferrer">
                    source index
                  </a>
                  . Questions and automatic answer tracking stay on PYQBox. Log
                  your result here after practice.
                </p>
                {recent && (
                  <a
                    href={site + recent.path + "/"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Last logged · {recent.title} ↗
                  </a>
                )}
              </div>
            )}
            <div className="layout">
              <section>
                <div className="subjects">
                  {subjects.map((s, i) => {
                    const Icon = icons[i];
                    return (
                      <button
                        key={s}
                        aria-pressed={s === subject}
                        onClick={() => {
                          choose(s);
                          pick([]);
                          find("");
                          edit(undefined);
                        }}
                      >
                        <Icon size={19} />
                        {s === "Mathematics" ? "Maths" : s}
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
                {tab === 0 ? (
                  <>
                    <div className="bar">
                      <h2>{visible.length} chapters</h2>
                      <button
                        onClick={() =>
                          pick(picked.length ? [] : visible.slice())
                        }
                      >
                        {picked.length ? "Clear selection" : "Select visible"}
                      </button>
                    </div>
                    {valid && !active && (
                      <button className="cta mobile-start" onClick={build}>
                        Preview {count} questions · {time} min{" "}
                        <ArrowRight size={16} />
                      </button>
                    )}
                    <div className="gridlist">
                      {visible.map((name) => {
                        const rows = eligible.filter((r) => r.chapter === name),
                          done = rows.filter((r) => seen.has(r.id)).length;
                        const selected = picked.includes(name);
                        return (
                          <button
                            key={name}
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
                              {name}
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
                ) : (
                  remote.map((r) => (
                    <article key={r.path} className="row">
                      <a
                        href={site + r.path + "/"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>
                          {r.name} <ArrowUpRight size={15} />
                          <p>{r.count} questions · PYQBox</p>
                        </span>
                      </a>
                      <button
                        onClick={() => {
                          edit(r);
                          document
                            .getElementById("log-entry")
                            ?.scrollIntoView({ block: "center" });
                        }}
                      >
                        Log score
                      </button>
                    </article>
                  ))
                )}
                {(tab ? remote : visible).length === 0 && (
                  <p className="panel">
                    No matching chapters. Try another subject or change your
                    filters.
                  </p>
                )}
              </section>
              {tab === 0 ? (
                <aside className="panel">
                  <small>TEST SETUP</small>
                  <h2>{pool.length} available</h2>
                  <p>{picked.length} chapters selected</p>
                  <label>
                    Exam
                    <select
                      value={exam}
                      onChange={(e) => {
                        selectExam(e.target.value);
                        selectYear("All years");
                        pick([]);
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
                        pick([]);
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
                        pick([]);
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
                        pick([]);
                      }}
                    />{" "}
                    Unseen questions only
                  </label>
                  <div className="pair">
                    <label>
                      Questions
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={size}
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
                  <p>+4 correct · −1 wrong · 0 skipped</p>
                  <button
                    className="cta"
                    disabled={!valid || !!active}
                    onClick={build}
                  >
                    {active
                      ? "Test in progress"
                      : valid
                        ? "Preview " + count + " questions"
                        : pool.length
                          ? "Check limits"
                          : "Pick a chapter"}{" "}
                    <ArrowRight size={17} />
                  </button>
                  <p>
                    <Clock size={14} /> 1–100 questions · 1–180 min
                  </p>
                </aside>
              ) : (
                <aside id="log-entry" className="panel">
                  <small>EXTERNAL PRACTICE</small>
                  <h2>{external?.name || "Save a result"}</h2>
                  {external ? (
                    <form
                      key={external.path}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fields = new FormData(e.currentTarget);
                        const correct = Number(fields.get("correct")),
                          incorrect = Number(fields.get("incorrect")),
                          skipped = Number(fields.get("skipped"));
                        if (
                          correct + incorrect + skipped < 1 ||
                          correct + incorrect + skipped > external.count
                        ) {
                          alert(
                            "Enter a total between 1 and " + external.count,
                          );
                          return;
                        }
                        save({
                          ...log,
                          history: [
                            {
                              id: uid(),
                              path: external.path,
                              title: external.name,
                              at: Date.now(),
                              correct,
                              incorrect,
                              skipped,
                            },
                            ...history,
                          ],
                        });
                        switchTab(2);
                        window.scrollTo(0, 0);
                      }}
                    >
                      {["Correct", "Incorrect", "Skipped"].map((n) => (
                        <label key={n}>
                          {n}
                          <input
                            type="number"
                            name={n.toLowerCase()}
                            required
                            min="0"
                            max={external.count}
                            defaultValue="0"
                          />
                        </label>
                      ))}
                      <button className="cta" disabled={!ready}>
                        Save result
                      </button>
                    </form>
                  ) : (
                    <p>
                      Open a chapter in a new tab. Return and choose Log score
                      to record a session on this device.
                    </p>
                  )}
                  <a href={site} target="_blank" rel="noreferrer">
                    All PYQBox chapters ↗
                  </a>
                </aside>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
