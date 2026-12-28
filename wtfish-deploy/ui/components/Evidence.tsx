import { useMemo, useState } from 'react';
import { concept, type Profile } from '../lib/learning';
import type { PracticeLog } from '../lib/solo';
import type { Entry } from '../lib/studyLog';
import type { TaggedQuestion } from './ChapterTestBuilder';
import { confidenceGroups, recentReason, events, measures, ratio, type EventRow } from '../lib/evidence';
import { localDate, countText } from '../lib/format';
import { reasons } from '../lib/review';
import { lessonFor, diagnosis } from '../lib/diagnosis';
import { archive } from '../lib/archive';

type Props = {
  log: PracticeLog;
  history: Entry[];
  all: Map<string, TaggedQuestion>;
  p: Profile;
  locked: boolean;
  take: (ids: string[], title: string) => void;
};
export function Evidence({ log, history, all, p, locked, take }: Props) {
  const rows = useMemo(() => events(log, history, all), [log, history, all]);
  const [filters, apply] = useState<Record<string, string>>({});
  const set = (k: string, v: string) => apply((prev) => ({ ...prev, [k]: v }));
  const fields = (t: EventRow) => {
    const r = all.get(t.id)!;
    return {
      Subject: r.question.subject || '',
      Chapter: r.chapter,
      Concept:
        concept(t.id)?.title || lessonFor(r.question)?.concept || archive(t.id)?.topic || 'Unmapped',
      Exam: r.exam,
      Mode: t.mode,
    };
  };
  const scoped = rows.filter((t) => {
    const d = localDate(t.at);
    return (
      (!filters.From || d >= filters.From) &&
      (!filters.To || d <= filters.To) &&
      Object.entries(fields(t)).every(([k, v]) => !filters[k] || filters[k] === v)
    );
  });
  const misses = scoped.filter((t) => !t.ok);
  const guesses = misses.map(
    (t) => t.suggestion || (t.test ? diagnosis(all.get(t.id)!.question, t.value)?.reason : undefined),
  );
  const trend = recentReason(scoped);
  const matrix = confidenceGroups(scoped);
  const high = misses.filter((t) => t.confidence === 'High');
  const practice = high.length ? high : misses.filter((t) => !p.latest.get(t.id)?.ok || t.stuck);
  const ids = [...new Set(practice.map((t) => t.id))].slice(0, 5);
  const formulas = [...new Set(misses.filter((t) => t.reason === 'Formula').map((t) => t.id))].filter(
    (id) => concept(id) || lessonFor(all.get(id)!.question),
  );
  return (
    <section className="evidence">
      <h2>Learning from retries</h2>
      <div className="learn-kpis">
        {Object.entries(measures(rows, p)).map(([k, v]) => (
          <div key={k}>
            <strong>{v}</strong>
            {k}
          </div>
        ))}
      </div>
      <details>
        <summary>How to read these figures</summary>
        <p>
          All exams. Fractions show successes and sample sizes. Small samples are tentative. A dash means
          no eligible data. Latest uses distinct graded questions including legacy summaries. First uses
          known first grades only. Independent excludes help, reported guesses and practice within 24
          hours of an attempt or solution.
        </p>
        <p>
          Recovery counts distinct recorded misses followed by a full success, even with help. Delayed
          retention counts independent successes among graded due reviews. Partial credit stays in test
          scores, but only full credit is a success. Skips and unknown first attempts are excluded.
        </p>
      </details>
      <h2>Mistakes and confidence</h2>
      <div className="learn-line">
        {['Subject', 'Chapter', 'Concept', 'Exam', 'Mode'].map((k) => (
          <label key={k}>
            {k}
            <select value={filters[k] || ''} onChange={(e) => set(k, e.target.value)}>
              <option value="">All</option>
              {Array.from(new Set(rows.map((t) => (fields(t) as Record<string, string>)[k])))
                .sort()
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </select>
          </label>
        ))}
        {['From', 'To'].map((k) => (
          <label key={k}>
            {k}
            <input type="date" value={filters[k] || ''} onChange={(e) => set(k, e.target.value)} />
          </label>
        ))}
        <button onClick={() => apply({})}>Clear filters</button>
      </div>
      <p>
        {countText(misses.length, 'recorded miss', 'recorded misses')} including unable to start. Each
        bar counts one confirmed reason per miss. Suggestions are separate and can overlap. Archive
        topics may be approximate.
      </p>
      {Object.keys(reasons).map((k) => {
        const n = misses.filter((t) => t.reason === k).length,
          s = guesses.filter((v) => v === k).length;
        return n || s ? (
          <div className="learn-row" key={k}>
            <b>{k}</b>
            <progress aria-label={k} value={n} max={misses.length} />
            <span>
              {n} confirmed · {s} suggested
            </span>
          </div>
        ) : null;
      })}
      <p>Unclassified · {misses.filter((t) => !t.reason).length}</p>
      <details open>
        <summary>Confidence before checking</summary>
        {['High', 'Medium', 'Low', 'Guess'].map((k) => {
          const list = scoped.filter((t) => t.confidence === k && !t.stuck),
            right = list.filter((t) => t.ok).length;
          return list.length ? (
            <p key={k}>
              {k} · {ratio(right, list.length)} correct · {list.length - right} incorrect
            </p>
          ) : null;
        })}
        <p>
          Unrated · {scoped.filter((t) => !t.confidence && !t.stuck).length}. Retrospective ratings stay
          in your notebook.
        </p>
      </details>
      {matrix.some((g) => g.n > 0) && (
        <div className="learn-kpis" aria-label="Confidence and correctness">
          {matrix.map((g) => (
            <div key={g.label}>
              <strong>
                {g.n} · {g.level} / {g.ok ? 'correct' : 'incorrect'}
              </strong>
              {g.label}
              {g.n > 0 && (!g.ok || g.level === 'Low') && (
                <button disabled={locked} onClick={() => take(g.ids, 'Revision · ' + g.label)}>
                  Revisit · {g.ids.length}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {trend && (
        <div className="learn-row">
          <p>
            You marked {trend.count} of your last {trend.sample} graded attempts in this selection as “
            {trend.reason}”. {reasons[trend.reason]}
          </p>
          <button disabled={locked} onClick={() => take(trend.ids, 'Revision · ' + trend.reason)}>
            Practise this pattern · {trend.ids.length}
          </button>
        </div>
      )}
      {!!ids.length && (
        <button disabled={locked} onClick={() => take(ids, 'Revision · Mistake analysis')}>
          {high.length ? 'Check high-confidence mistakes' : 'Retry unresolved questions'} · {ids.length}
        </button>
      )}
      {formulas.map((id) => (
        <details key={id}>
          <summary>
            Formula review · {concept(id)?.title || lessonFor(all.get(id)!.question)?.concept}
          </summary>
          <p>{concept(id)?.formula || lessonFor(all.get(id)!.question)?.formula}</p>
          <button disabled={locked} onClick={() => take([id], 'Revision · Formula')}>
            Practise now
          </button>
        </details>
      ))}
    </section>
  );
}
