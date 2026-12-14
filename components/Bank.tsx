"use client";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback } from "react";
import ExamQuestion, { Content } from "./ExamQuestion";
import "./bank.css";
type Row = Record<string, any>;
type Send = (op: string, body?: Row) => Promise<any>;
const score = (items: Row[]) => items.reduce((n, i) => n + i.points, 0);
export default function Workspace({ admin }: { admin: boolean }) {
  const [user, set] = useState<Row | null>(),
    [error, warn] = useState("");
  const send = useCallback<Send>(async (op, body = {}) => {
    try {
      const res = await fetch("/api/bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, op }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      warn("");
      return data;
    } catch (e: any) {
      warn(e.message);
      return undefined;
    }
  }, []);
  useEffect(() => {
    void send("me").then(set);
  }, [send]);
  return (
    <main className="fish min-h-screen bg-[#0d0b12] text-zinc-100">
      <div className="mx-auto max-w-6xl px-5 py-8">
        <header className="mb-10 flex flex-wrap items-center gap-5">
          <Link className="mr-auto text-xl font-black" href="/">
            WTFish.site
          </Link>
          <Link href="/paper-archive">Papers</Link>
          {admin ? (
            <Link href="/questions">Dashboard</Link>
          ) : (
            user?.admin && <Link href="/admin">Admin</Link>
          )}
          {user && (
            <button
              onClick={async () => {
                if (await send("logout")) set(null);
              }}
            >
              Sign out · {user.name}
            </button>
          )}
        </header>
        {error && (
          <p
            role="alert"
            className="sticky top-0 z-10 rounded bg-red-950 p-3 text-red-100"
          >
            {error}
          </p>
        )}
        {user === undefined ? (
          "Loading…"
        ) : !user ? (
          <form
            className="panel mx-auto max-w-md space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const u = await send(
                (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                  "value",
                ) || "login",
                Object.fromEntries(f),
              );
              if (u) set(u);
            }}
          >
            <h1>
              {admin ? "Library administration" : "Your practice dashboard"}
            </h1>
            <label>
              Username
              <input
                required
                name="name"
                pattern="[a-zA-Z0-9_-]{3,40}"
                autoComplete="username"
              />
            </label>
            <label>
              Password · 12 characters minimum
              <input
                required
                type="password"
                name="pass"
                minLength={12}
                maxLength={128}
              />
            </label>
            <div className="flex gap-3">
              <button className="primary" value="login">
                Sign in
              </button>
              {!admin && <button value="register">Register</button>}
            </div>
          </form>
        ) : admin ? (
          user.admin ? (
            <Admin send={send} />
          ) : (
            <p>Administrator access required.</p>
          )
        ) : (
          <Student send={send} />
        )}
      </div>
    </main>
  );
}
function Admin({ send }: { send: Send }) {
  const [manifest, setManifest] = useState(""),
    [paperId, setPaperId] = useState("");
  const [data, set] = useState<Row>(),
    [search, find] = useState(""),
    [state, filter] = useState(""),
    [offset, page] = useState(0),
    [raw, file] = useState(""),
    [csv, format] = useState(false),
    [report, preview] = useState<Row>(),
    [edit, select] = useState<Row>(),
    [body, write] = useState(""),
    [path, asset] = useState(""),
    [err, warn] = useState("");
  async function load(start = 0) {
    const r = await send("review", { search, state, offset: start });
    if (r) {
      set(r);
      page(start);
    }
  }
  useEffect(() => {
    void send("review", { offset: 0 }).then(set);
  }, [send]);
  async function save(live: boolean) {
    try {
      const q = JSON.parse(body);
      if (q.id !== edit?.body.id) throw Error("Keep the original ID");
      if (await send("edit", { body: q, version: edit?.version, live })) {
        select(undefined);
        await load(offset);
      }
    } catch (e: any) {
      warn(e.message);
    }
  }
  return (
    <>
      <h1>Question management</h1>
      <p>
        {data?.total} records · {data?.live} published questions / 20,000 ·{" "}
        {data?.papers} complete papers / 250–300
      </p>
      <section className="panel">
        <details>
          <summary className="cursor-pointer font-semibold">
            Register an original JEE paper
          </summary>
          <p>
            Check the official source, reuse permission, duration and order
            against the original before uploading a paper manifest. All
            referenced IDs must already be published.
          </p>
          <label>
            Paper manifest (.json)
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                setManifest((await e.target.files?.[0]?.text()) || "");
              }}
            />
          </label>
          <button
            className="primary"
            disabled={!manifest}
            onClick={async () => {
              const r = await send("registerPaper", { raw: manifest });
              if (r) {
                setPaperId(r.id);
                setManifest("");
                await load();
              }
            }}
          >
            Register verified paper
          </button>
          <label className="mt-5">
            Session ID
            <input
              value={paperId}
              onChange={(e) => setPaperId(e.target.value)}
            />
          </label>
          <button
            disabled={!paperId}
            onClick={async () => {
              if (
                confirm("Withdraw this paper from new attempts?") &&
                (await send("disablePaper", { id: paperId }))
              ) {
                setPaperId("");
                await load();
              }
            }}
          >
            Withdraw paper
          </button>
        </details>
      </section>
      <section className="panel">
        <h2>Import drafts</h2>
        <input
          aria-label="Question file"
          type="file"
          accept=".json,.csv"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            preview(undefined);
            file("");
            if (f) {
              format(/\.csv$/i.test(f.name));
              file(await f.text());
            }
          }}
        />
        <button
          disabled={!raw}
          onClick={async () => preview(await send("import", { raw, csv }))}
        >
          Validate file
        </button>
        {report && (
          <>
            <pre className="overflow-auto">
              {JSON.stringify(report, null, 2)}
            </pre>
            {!report.repeated && !report.batch && (
              <button
                className="primary"
                onClick={async () => {
                  const r = await send("import", { raw, csv, commit: true });
                  if (r) {
                    preview(r);
                    await load();
                  }
                }}
              >
                Import new IDs as drafts
              </button>
            )}
          </>
        )}
      </section>
      {edit && (
        <section className="panel">
          <h2>Edit question · version {edit.version}</h2>
          <p>{edit.issues.join(" · ")}</p>
          <label>
            Upload PNG and copy its path into img_url or figures
            <input
              type="file"
              accept="image/png"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const r = new FileReader();
                r.onload = async () =>
                  asset(
                    (
                      await send("upload", {
                        data: String(r.result).split(",")[1],
                      })
                    )?.path || "",
                  );
                r.readAsDataURL(f);
              }}
            />
          </label>
          {path && <code className="break-all">{path}</code>}
          <label>
            Question, answer and metadata
            <textarea
              rows={20}
              className="font-mono text-sm"
              value={body}
              onChange={(e) => {
                write(e.target.value);
                warn("");
              }}
            />
          </label>
          <p>
            Confirm usage rights and set verified to true after checking the
            key. Set solutionVerified separately for explanations. Saving a
            draft removes it from new tests.
          </p>
          <p role="alert">{err}</p>
          <button onClick={() => save(false)}>
            Save draft / unpublish
          </button>{" "}
          <button className="primary" onClick={() => save(true)}>
            Publish
          </button>{" "}
          <button onClick={() => select(undefined)}>Cancel</button>
        </section>
      )}
      <section className="panel">
        <h2>Review queue</h2>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <label>
            Find by text, ID or batch
            <input value={search} onChange={(e) => find(e.target.value)} />
          </label>
          <label>
            Status
            <select value={state} onChange={(e) => filter(e.target.value)}>
              <option value="">All</option>
              {["Draft", "Published", "Duplicates"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button>Search</button>
        </form>
        {data?.rows.map((r: Row) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center gap-3 border-b border-white/10 py-4"
          >
            <div className="mr-auto">
              <strong>{r.id}</strong> · {r.body.subject} · {r.body.chapter}
              <p>
                {r.published ? "Published" : "Draft"}{" "}
                {r.duplicate ? " · Possible duplicate " : ""}{" "}
                {r.issues.join(" · ")}
              </p>
            </div>
            <button
              onClick={() => {
                select(r);
                write(JSON.stringify(r.body, null, 2));
                window.scrollTo(0, 250);
              }}
            >
              Review
            </button>
          </div>
        ))}
        <button disabled={!offset} onClick={() => load(offset - 25)}>
          Previous
        </button>{" "}
        {offset + 1}–{Math.min(offset + 25, data?.found || 0)} of {data?.found}{" "}
        <button
          disabled={offset + 25 >= (data?.found || 0)}
          onClick={() => load(offset + 25)}
        >
          Next
        </button>
      </section>
    </>
  );
}
function BrowserList({
  send,
  filter,
  resume,
}: {
  send: Send;
  filter: Row;
  resume: (id: string) => Promise<void>;
}) {
  const [results, show] = useState<Row[]>([]),
    [offset, page] = useState(0);
  async function browse(start: number) {
    const r = await send("browse", { filter, offset: start });
    if (r) {
      show(r.rows);
      page(start);
    }
  }
  return (
    <details
      className="mt-5"
      onToggle={(e) => {
        if (e.currentTarget.open) void browse(0);
      }}
    >
      <summary className="cursor-pointer font-semibold">
        Browse individual questions
      </summary>
      {results.map((q) => (
        <article key={q.id} className="mt-4 border-t border-white/10 pt-3">
          <p>
            {q.exam} · {q.year} · {q.paper} · Q{q.question_number} · {q.subject}
          </p>
          <div className="mb-3 rounded-lg bg-white p-4 text-slate-900">
            <Content content={q.question_value} alt="Question diagram" />
          </div>
          <button
            onClick={async () => {
              const r = await send("start", {
                filter: {},
                questionId: q.id,
                n: 1,
                minutes: 10,
              });
              if (r) await resume(r.id);
            }}
          >
            Practise question · 10 min
          </button>
        </article>
      ))}
      <div className="mt-4">
        <button disabled={!offset} onClick={() => browse(offset - 10)}>
          Previous
        </button>{" "}
        <button
          disabled={results.length < 10}
          onClick={() => browse(offset + 10)}
        >
          Next
        </button>
      </div>
    </details>
  );
}
function Student({ send }: { send: Send }) {
  const [home, set] = useState<Row>(),
    [filter, choose] = useState<Row>({}),
    [count, total] = useState(0),
    [n, size] = useState(10),
    [minutes, time] = useState(20),
    [attempt, open] = useState<Row>();
  async function load() {
    const h = await send("home");
    if (h) set(h);
  }
  async function resume(id: string) {
    const a = await send("resume", { id });
    if (a) open(a);
  }
  useEffect(() => {
    void send("home").then(set);
  }, [send]);
  useEffect(() => {
    let valid = true;
    void send("count", { filter }).then((r) => {
      if (valid && r) total(r.count);
    });
    return () => {
      valid = false;
    };
  }, [filter, attempt, send]);
  if (!home) return <p>Loading dashboard…</p>;
  if (attempt)
    return (
      <Player
        initial={attempt}
        send={send}
        saved={home.saved}
        exit={() => {
          open(undefined);
          void load();
        }}
      />
    );
  const history: Row[] = home.history,
    answers: Row[] = history.flatMap((h) => h.summary || []);
  const fields = [
    "exam",
    "year",
    "paper",
    "subject",
    "chapter",
    "topic",
    "difficulty",
    "group",
  ];
  return (
    <>
      <h1>Practice dashboard</h1>
      <section className="panel">
        <h2>WTFish question library</h2>
        <p>
          {home.papers.length} complete previous-year papers ·{" "}
          {home.questions.toLocaleString("en-IN")} published questions
        </p>
        {home.papers.length > 0 ? (
          <details>
            <summary className="cursor-pointer">
              Choose a previous-year paper
            </summary>
            <p>Questions appear in exam order. Results use practice scoring.</p>
            {home.papers.map((p: Row) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 py-3"
              >
                <div>
                  {p.exam} · {p.day} · {p.session}
                  <p>
                    {p.expected} questions · {p.minutes} min
                  </p>
                </div>
                <button
                  onClick={async () => {
                    const r = await send("paper", { id: p.id });
                    if (r) await resume(r.id);
                  }}
                >
                  Start paper
                </button>
              </div>
            ))}
          </details>
        ) : (
          <p>Complete papers will appear here after review.</p>
        )}
      </section>
      <p>
        {home.saved.length} bookmarks · {history.length} recent attempts
      </p>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="panel">
          <h2>Build a test</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((k, i) => {
              const values =
                k === "group"
                  ? ["Bookmarks", "Mistakes"]
                  : Array.from(
                      new Set<string>(
                        home.facets
                          .filter((r: Row) =>
                            fields
                              .slice(0, i)
                              .every((j) => !filter[j] || r[j] === filter[j]),
                          )
                          .map((r: Row) => r[k]),
                      ),
                    ).sort();
              return (
                <label key={k} className="capitalize">
                  {k === "group" ? "Revision" : k}
                  <select
                    value={filter[k] || ""}
                    onChange={(e) =>
                      choose({
                        ...Object.fromEntries(
                          fields.slice(0, i).map((j) => [j, filter[j] || ""]),
                        ),
                        [k]: e.target.value,
                      })
                    }
                  >
                    <option value="">All</option>
                    {values.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              );
            })}
            <label>
              Questions
              <input
                type="number"
                min={1}
                max={200}
                value={n}
                onChange={(e) => size(+e.target.value)}
              />
            </label>
            <label>
              Minutes
              <input
                type="number"
                min={1}
                max={360}
                value={minutes}
                onChange={(e) => time(+e.target.value)}
              />
            </label>
          </div>
          <p>
            {count} available · Select an exam, year and paper to use original
            order. Practice scoring applies.
          </p>
          <button
            onClick={() => {
              size(Math.min(count, 200));
              time(180);
            }}
            disabled={!count}
          >
            Use available set · 3 hours
          </button>{" "}
          <button
            className="primary"
            disabled={
              n > count || n < 1 || n > 200 || minutes < 1 || minutes > 360
            }
            onClick={async () => {
              const r = await send("start", { filter, n, minutes });
              if (r) await resume(r.id);
            }}
          >
            Start test
          </button>
          {count > 0 && (
            <BrowserList
              key={JSON.stringify(filter)}
              send={send}
              filter={filter}
              resume={resume}
            />
          )}
        </section>
        <aside>
          <section className="panel">
            <h2>Accuracy</h2>
            <p>Last 100 attempts · answered questions</p>
            {["Physics", "Chemistry", "Mathematics"].map((s) => {
              const a = answers.filter(
                  (x) =>
                    x.subject === s &&
                    ["Correct", "Incorrect"].includes(x.status),
                ),
                c = a.filter((x) => x.status === "Correct").length;
              return (
                <div key={s} className="my-4">
                  {s} ·{" "}
                  {a.length ? Math.round((100 * c) / a.length) + "%" : "—"}
                  <progress
                    className="w-full accent-violet-500"
                    value={c}
                    max={a.length || 1}
                  />
                </div>
              );
            })}
          </section>
          <section className="panel">
            <h2>Recent tests</h2>
            {history.length === 0 && (
              <p>Completed tests and saved attempts will appear here.</p>
            )}
            {history.map((h) => (
              <div key={h.id} className="my-3">
                <button onClick={() => resume(h.id)}>
                  {h.summary
                    ? "Review · " + score(h.summary) + " marks"
                    : Date.parse(h.deadline) < Date.now()
                      ? "View result"
                      : "Resume"}{" "}
                  · {h.size} Q
                </button>
                <p>{new Date(h.started).toLocaleString()}</p>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}
function Player({
  initial,
  send,
  saved,
  exit,
}: {
  initial: Row;
  send: Send;
  saved: string[];
  exit: () => void;
}) {
  const [a, set] = useState(initial),
    [i, go] = useState(0),
    [values, write] = useState<Row>(a.responses),
    [marks, mark] = useState(saved),
    [clock, tick] = useState(Date.now()),
    [busy, wait] = useState(false),
    [dirty, change] = useState(false);
  const locked = useRef(false);
  const left = Math.max(0, Math.ceil((Date.parse(a.deadline) - clock) / 1000)),
    q = a.items[i],
    book = marks.includes(q.id);
  async function sync(op: string) {
    if (locked.current || a.finished) return false;
    locked.current = true;
    wait(true);
    const result = await send(op, {
      id: a.id,
      updated: a.updated,
      responses: values,
    });
    locked.current = false;
    wait(false);
    if (!result) return false;
    set(result);
    write(result.responses);
    change(false);
    return true;
  }
  useEffect(() => {
    if (!a.finished) {
      const timer = setInterval(() => tick(Date.now()), 1000);
      return () => clearInterval(timer);
    }
  }, [a.finished]);
  useEffect(() => {
    if (a.finished) return;
    const timer = setTimeout(
      () => {
        if (!left) void sync("resume");
        else if (dirty) void sync("sync");
      },
      left ? 650 : 100,
    );
    return () => clearTimeout(timer);
    // Save the most recent edit and finalize on expiry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, a.finished, left === 0]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>
          {a.finished
            ? "Result · " + score(a.items) + " marks"
            : Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")}
        </h1>
        <button
          disabled={busy}
          onClick={async () => {
            if (a.finished || !dirty || (await sync("sync"))) exit();
          }}
        >
          Dashboard
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[3fr_1fr]">
        <article className="panel min-w-0">
          <p>
            {q.exam} · {q.year} · {q.paper} · Original Q{q.question_number}
          </p>
          <h2>
            {q.subject} · {q.chapter}
          </h2>
          <p>
            {q.topic} · +{q.correct} / {q.wrong} ·{" "}
            {q.multiple
              ? "Select all that apply"
              : q.options && Object.keys(q.options).length
                ? "Single choice"
                : "Numerical"}
          </p>
          <fieldset
            className="min-w-0 rounded-xl bg-white p-5"
            disabled={a.finished || !left || busy}
          >
            <ExamQuestion
              key={q.id}
              question={q as import("@/lib/mockExam").PaperQuestion}
              value={values[q.id] || ""}
              onChange={(v) => {
                write({ ...values, [q.id]: v });
                change(true);
              }}
            />
          </fieldset>
          {a.finished && (
            <div className="my-4">
              <h2>
                {q.status} · {q.points} marks
              </h2>
              <p>Answer · {q.answer}</p>
              {q.solution && (
                <Content
                  content={{ text: q.solution, img_url: null }}
                  alt="Solution"
                />
              )}
              <p className="break-all">{q.source}</p>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <button disabled={!i} onClick={() => go(i - 1)}>
              Previous
            </button>
            <button
              disabled={i === a.items.length - 1}
              className="primary"
              onClick={() => go(i + 1)}
            >
              Next
            </button>
            {!a.finished && (
              <button
                disabled={busy || !left}
                onClick={() => {
                  write({ ...values, [q.id]: "" });
                  change(true);
                }}
              >
                Clear
              </button>
            )}
            <button
              onClick={async () => {
                if (await send("save", { id: q.id, save: !book }))
                  mark(
                    book ? marks.filter((k) => k !== q.id) : [...marks, q.id],
                  );
              }}
            >
              {book ? "Remove bookmark" : "Bookmark"}
            </button>
          </div>
        </article>
        <aside className="panel">
          <h2>
            Question {i + 1} of {a.items.length}
          </h2>
          <div className="my-5 flex flex-wrap gap-1">
            {a.items.map((item: Row, j: number) => (
              <button
                key={item.id}
                aria-current={j === i}
                className={
                  j === i
                    ? "primary"
                    : item.status === "Incorrect"
                      ? "wrong"
                      : values[item.id]
                        ? "done"
                        : ""
                }
                onClick={() => go(j)}
              >
                {j + 1}
              </button>
            ))}
          </div>
          {!a.finished && (
            <>
              <p>
                {busy
                  ? "Saving…"
                  : dirty
                    ? "Unsaved changes"
                    : "Responses saved"}
              </p>
              <button
                disabled={busy}
                className="primary"
                onClick={() => {
                  if (!left || confirm("Submit this test for scoring?"))
                    void sync("finish");
                }}
              >
                {left ? "Submit test" : "Show result"}
              </button>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
