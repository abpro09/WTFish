"use client";
import { useEffect, useRef, useState } from "react";
import {
  Fish,
  ArrowUpRight,
  Bookmark,
  Search,
  Check,
  ChevronRight,
  X,
  NotebookPen,
  Plus,
  CalendarDays,
} from "lucide-react";
import {
  papers,
  topics,
  destinations,
  readDesk,
  findRow,
  link,
  summary,
  root,
  total,
  type Desk,
  type Destination,
} from "../lib/pyqDesk";
const storage = "wtfish.pyqdesk.v1";
const labels = ["Chapters", "Papers", "Saved", "Results"];
const custom: Destination = {
  name: "Custom test",
  path: "custom",
  group: "PYQBox",
  count: 14436,
};
const fmt = (n: number) => n.toLocaleString("en-US");
export default function PyqDesk({ portable = false }: { portable?: boolean }) {
  const [data, set] = useState<Desk>({ pins: [], log: [] });
  const [warning, warn] = useState("");
  const [tab, show] = useState(0),
    [filter, group] = useState("All"),
    [query, search] = useState("");
  const [unlogged, hide] = useState(false),
    [target, edit] = useState<Destination>();
  const [error, fail] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef<string | null>(null);
  useEffect(() => {
    try {
      version.current = localStorage.getItem(storage);
      set(readDesk(version.current));
    } catch {
      warn(
        "Storage unavailable. Changes will last only until this page closes.",
      );
    }
  }, []);
  function save(next: Desk) {
    set(next);
    if (warning) return;
    try {
      if (version.current !== localStorage.getItem(storage)) {
        warn(
          "Progress changed in another tab. Reload to see those changes. New edits here are temporary.",
        );
        return;
      }
      const s = JSON.stringify(next);
      localStorage.setItem(storage, s);
      version.current = s;
    } catch {
      warn("Storage unavailable. Changes in this tab are temporary.");
    }
  }
  function open(path: string) {
    save({ ...data, last: path });
  }
  function mark(r: Destination) {
    edit(r);
    fail("");
    dialog.current?.showModal();
  }
  function change(i: number) {
    show(i);
    group("All");
    search("");
    hide(false);
  }
  const source =
    tab === 0
      ? topics
      : tab === 1
        ? papers
        : destinations.filter((r) => data.pins.includes(r.path));
  const rows = source.filter(
    (r) =>
      (filter === "All" ||
        filter === r.group ||
        (filter === "JEE Main" && Number(r.group) >= 2013) ||
        (filter === "AIEEE" && Number(r.group) < 2013)) &&
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((q) => (r.name + " " + r.group).toLowerCase().includes(q)) &&
      (!unlogged || !data.log.some((x) => x.path === r.path)),
  );
  const { tried, accuracy } = summary(data.log);
  const last = data.last === "custom" ? custom : findRow(data.last || "");
  const current = total(rows);
  const ext = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <main className="pyqd">
      <div className="pqwrap">
        <nav>
          <a
            className="logo"
            href={portable ? root : "/"}
            {...(portable ? ext : {})}
          >
            <Fish size={28} />
            WTFish
          </a>
          {!portable && <a href="/chapter-test">Study room</a>}
          <a {...ext} href={root + "papers/"}>
            Source archive <ArrowUpRight size={14} />
          </a>
        </nav>
        <div className="pqhero">
          <div>
            <small>PREVIOUS YEARS &nbsp; / &nbsp; 2010 – 2026</small>
            <h1>
              Practice by paper
              <br />
              or <em>by chapter.</em>
            </h1>
            <p>14,436 questions on PYQBox · 93 chapters · 193 papers</p>
            <p>
              13,903 JEE Main questions from 2013 onwards, plus 533 earlier
              AIEEE questions. Both views cover the same collection.
            </p>
          </div>
          <section className="create">
            <div className="spread">
              <small>BUILD YOUR TEST</small>
              <NotebookPen />
            </div>
            <h2>Choose your own mix</h2>
            <p>
              On PYQBox, select <strong>Create Custom Mock</strong>, then{" "}
              <strong>Question Bank</strong>. Set your time and pick questions
              from past papers.
            </p>
            <a
              className="go"
              {...ext}
              href={link("custom")}
              onClick={() => open("custom")}
            >
              Create test on PYQBox <ArrowUpRight size={18} />
            </a>
            <button className="sub" onClick={() => mark(custom)}>
              Log a custom result <Plus size={15} />
            </button>
          </section>
        </div>
        {warning && <p role="alert">{warning}</p>}
        <div className="track">
          <div>
            <b>{data.log.length}</b>Logged sessions
          </div>
          <div>
            <b>{fmt(tried)}</b>Attempts
          </div>
          <div>
            <b>{accuracy}</b>Accuracy
          </div>
          {last ? (
            <a {...ext} href={link(last.path)}>
              Reopen {last.name} <ArrowUpRight size={16} />
            </a>
          ) : (
            <a {...ext} href="https://pyqbox.com/jee/stats/">
              PYQBox progress <ArrowUpRight size={16} />
            </a>
          )}
        </div>
        <p className="info">
          Questions and automatic scoring open on PYQBox. Use Log here to keep a
          separate record in this browser. No scores transfer automatically.
        </p>
        <div className="pqtabs">
          {labels.map((t, i) => (
            <button key={t} aria-pressed={tab === i} onClick={() => change(i)}>
              {t}
              {i === 2 ? " (" + data.pins.length + ")" : ""}
            </button>
          ))}
        </div>
        {tab !== 3 ? (
          <>
            <div className="pqtools">
              <label>
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search collection"
                  placeholder={
                    tab === 1
                      ? "Search year, month or shift"
                      : "Search your collection"
                  }
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              {tab !== 2 && (
                <select
                  aria-label="Filter collection"
                  value={filter}
                  onChange={(e) => group(e.target.value)}
                >
                  {[
                    "All",
                    ...(tab === 1 ? ["JEE Main", "AIEEE"] : []),
                    ...Array.from(new Set(source.map((r) => r.group))),
                  ].map((g) => (
                    <option key={g} value={g}>
                      {g === "All" ? (tab ? "All years" : "All subjects") : g}
                    </option>
                  ))}
                </select>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={unlogged}
                  onChange={(e) => hide(e.target.checked)}
                />{" "}
                Unlogged only
              </label>
            </div>
            <div className="spread">
              <p>
                {rows.length}{" "}
                {tab === 1 ? "papers" : tab === 2 ? "saved links" : "chapters"}{" "}
                {tab !== 2 ? " · " + fmt(current) + " questions" : ""}
              </p>
              <a href={root} {...ext}>
                All chapters ↗
              </a>
            </div>
            <div className="pqcards">
              {rows.map((r) => {
                const pinned = data.pins.includes(r.path),
                  previous = data.log.find((x) => x.path === r.path);
                return (
                  <article key={r.path}>
                    <div className="spread">
                      <small>
                        {tab === 1 || r.path.startsWith("paper/") ? (
                          <>
                            <CalendarDays size={14} /> {r.group}
                          </>
                        ) : (
                          r.group.toUpperCase()
                        )}
                      </small>
                      <button
                        aria-pressed={pinned}
                        aria-label={"Bookmark " + r.name}
                        onClick={() =>
                          save({
                            ...data,
                            pins: pinned
                              ? data.pins.filter((x) => x !== r.path)
                              : [...data.pins, r.path],
                          })
                        }
                      >
                        <Bookmark
                          size={19}
                          fill={pinned ? "currentColor" : "none"}
                        />
                      </button>
                    </div>
                    <h3>{r.name}</h3>
                    <p>
                      {r.count} questions{" "}
                      {previous && (
                        <span>
                          {" "}
                          · <Check size={14} /> {summary([previous]).accuracy}{" "}
                          last time
                        </span>
                      )}
                    </p>
                    <div className="spread bottom">
                      <a
                        href={link(r.path)}
                        {...ext}
                        onClick={() => open(r.path)}
                      >
                        Open on PYQBox <ArrowUpRight size={15} />
                      </a>
                      <button onClick={() => mark(r)}>
                        Log <Plus size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {!rows.length && (
              <p className="empty">
                {tab === 2 && !data.pins.length
                  ? "Use the bookmark on a chapter or paper to save it here."
                  : "No matches. Clear your search or change the filter."}
              </p>
            )}
          </>
        ) : (
          <>
            <div className="spread">
              <h2>My results</h2>
              <button onClick={() => mark(custom)}>
                Log custom test <Plus size={16} />
              </button>
            </div>
            {!data.log.length && (
              <p className="empty">
                Log a result after finishing a chapter, paper or custom test.
              </p>
            )}
            {data.log.map((r, i) => (
              <div className="spread result" key={r.at}>
                <div>
                  <a {...ext} href={link(r.path)}>
                    {r.name} <ChevronRight size={15} />
                  </a>
                  <p>
                    {new Date(r.at).toLocaleDateString()} · {r.correct} correct
                    · {r.wrong} wrong · {r.skipped} skipped
                  </p>
                </div>
                <b>{summary([r]).accuracy}</b>
                <button
                  onClick={() => {
                    if (confirm("Remove this result?"))
                      save({
                        ...data,
                        log: data.log.filter((_, j) => i !== j),
                      });
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </>
        )}
        <dialog
          ref={dialog}
          aria-label="Log a result"
          onClose={() => edit(undefined)}
        >
          {target && (
            <form
              key={target.path}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  correct = Number(f.get("Correct")),
                  wrong = Number(f.get("Wrong")),
                  skipped = Number(f.get("Skipped"));
                if (
                  correct + wrong + skipped < 1 ||
                  correct + wrong + skipped > target.count
                ) {
                  fail("Total must be between 1 and " + target.count + ".");
                  return;
                }
                const name = String(f.get("name") || "").trim() || target.name;
                save({
                  ...data,
                  log: [
                    {
                      name,
                      correct,
                      wrong,
                      skipped,
                      at: Date.now(),
                      path: target.path,
                    },
                    ...data.log,
                  ],
                });
                dialog.current?.close();
                change(3);
                window.scrollTo(0, 0);
              }}
            >
              <div className="spread">
                <h2>{target.name}</h2>
                <button
                  type="button"
                  aria-label="Cancel"
                  onClick={() => dialog.current?.close()}
                >
                  <X />
                </button>
              </div>
              {target === custom && (
                <label>
                  Test name
                  <input name="name" maxLength={100} />
                </label>
              )}
              {["Correct", "Wrong", "Skipped"].map((t) => (
                <label key={t}>
                  {t}
                  <input
                    type="number"
                    name={t}
                    min={0}
                    max={target.count}
                    required
                    defaultValue={0}
                  />
                </label>
              ))}
              {error && <p role="alert">{error}</p>}
              <button className="go">Save result</button>
            </form>
          )}
        </dialog>
      </div>
    </main>
  );
}
