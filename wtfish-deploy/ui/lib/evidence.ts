import type { PracticeLog } from './solo';
import type { Entry } from './studyLog';
import type { Reason } from './review';
import type { Profile } from './learning';
import type { PaperQuestion } from './mockExam';
import { scoringKey } from './mockExam';
import { diagnosis } from './diagnosis';
import { rule } from './advanced';
import { localDate } from './format';

export type Check = {
  at: number;
  value: string;
  ok: boolean;
  seconds?: number;
  hints?: number;
  exposed?: boolean;
  reportedGuess?: boolean;
  retry?: boolean;
  due?: boolean;
  independent?: boolean;
  first?: boolean;
  stuck?: boolean;
  neededStart?:boolean;
  reason?: Reason;
  detail?: string;
  decision?: string;
  suggestion?: Reason;
  ruleId?: string;
  confidence?: string;
};
export type EventRow = Check & {
  id: string;
  mode: 'Practice' | 'Test';
  test?: string;
  partial?: number;
};
export type Journal = { version: 2; byId: Record<string, Check[]> };
type Bank = Map<string, { question: PaperQuestion }>;
export function append(log: PracticeLog, id: string, event: Check): PracticeLog {
  const journal = log.journal || { version: 2 as const, byId: {} as Record<string, Check[]> };
  const list = journal.byId[id] || [];
  if (list.some((a) => a.at === event.at)) return log;
  return { ...log, journal: { ...journal, byId: { ...journal.byId, [id]: [...list, event] } } };
}
export function label(
  log: PracticeLog,
  id: string,
  at: number,
  reason?: Reason,
  decision?: string,
  detail?: string,
) {
  const last = log.items[id],
    journal = log.journal;
  const items = last?.at === at ? { ...log.items, [id]: { ...last, reason } } : log.items;
  const trials = {
    ...log.trials,
    [id]: (log.trials?.[id] || []).map((t) => (t.at === at ? { ...t, reason } : t)),
  };
  if (!journal?.byId[id]) return { ...log, items, trials };
  const list = journal.byId[id].map((a) => (a.at === at ? { ...a, reason, decision, detail } : a));
  return { ...log, items, trials, journal: { ...journal, byId: { ...journal.byId, [id]: list } } };
}
// Legacy summaries have neither a first-attempt guarantee nor reliable assistance information.
export function events(log: PracticeLog, history: Entry[], bank: Bank) {
  const rows: EventRow[] = [];
  for (const [id, list] of Object.entries(log.journal?.byId || {})) {
    if (!bank.has(id) || !scoringKey(bank.get(id)!.question)) continue;
    list.forEach((t) => rows.push({ ...t, id, mode: 'Practice' }));
  }
  const seen = new Set<string>();
  for (const e of history) {
    if (e.path || seen.has(e.id)) continue;
    seen.add(e.id);
    const misses = new Set(e.mistakes),
      marked = new Set(e.seen);
    e.ids?.forEach((id, i) => {
      const r = e.result?.responses[i],
        q = bank.get(id)?.question;
      if (
        !r?.saved ||
        (!misses.has(id) && marked.size > e.correct + e.incorrect) ||
        !marked.has(id) ||
        !e.mistakes ||
        !q ||
        !scoringKey(q)
      )
        return;
      const points = e.advanced?.points[i];
      const suggestion = misses.has(id) ? diagnosis(q, r.saved) : undefined;
      const exposed = e.recentSolutions?.includes(id) === true;
      rows.push({
        id,
        test: e.id,
        mode: 'Test',
        at: e.at,
        value: r.saved,
        ok: !misses.has(id),
        first:
          e.evidenceVersion === 2 &&
          !log.trials?.[id]?.some((t) => t.at < e.at) &&
          !(log.items[id]?.at < e.at),
        independent:
          e.evidenceVersion === 2 ? !r.guessed && r.confidence !== 'Guess' && !exposed : undefined,
        exposed,
        suggestion: suggestion?.reason,
        ruleId: suggestion?.id,
        decision: e.reflections?.[id]?.decision,
        detail: e.reflections?.[id]?.detail,
        reason: e.reasons?.[id],
        confidence: r.guessed ? 'Guess' : r.confidence,
        seconds: e.result?.times?.[i] === undefined ? undefined : e.result.times[i] / 1000,
        partial: misses.has(id) && points && points > 0 ? points : undefined,
      });
    });
  }
  const firstSeen = new Set<string>();
  const lastSeen = new Map<string, number>();
  for (const t of rows.sort((a, b) => a.at - b.at)) {
    const earlier = lastSeen.get(t.id);
    if (!t.stuck) {
      if (firstSeen.has(t.id)) t.first = false;
      firstSeen.add(t.id);
    }
    if (earlier !== undefined && t.mode === 'Test' && t.at - earlier < 86400000) t.independent = false;
    lastSeen.set(t.id, t.at);
  }
  return rows;
}
export function groupById(rows: EventRow[]) {
  const map = new Map<string, EventRow[]>();
  for (const r of rows) {
    if (!map.has(r.id)) map.set(r.id, []);
    map.get(r.id)!.push(r);
  }
  return map;
}
export const ratio = (n: number, d: number) =>
  d ? Math.round((n * 100) / d) + '% · ' + n + '/' + d : '—';
export function measures(rows: EventRow[], p: Profile) {
  const graded = rows.filter((t) => !t.stuck);
  const series = [...groupById(graded).values()];
  const first = series.map((a) => a[0]).filter((a) => a.first);
  const failures = series.filter((list) => list.some((a) => !a.ok));
  const latest = [...p.latest.values()];
  const independent = graded.filter((a) => a.independent);
  const delayed = graded.filter((a) => a.due);
  const score = (a: { ok: boolean }[]) => ratio(a.filter((x) => x.ok).length, a.length);
  return {
    'First-attempt accuracy': score(first),
    'Latest-answer accuracy': score(latest),
    'Independent accuracy': score(independent),
    'Recovery rate': ratio(
      failures.filter((list) => list.slice(list.findIndex((a) => !a.ok) + 1).some((a) => a.ok)).length,
      failures.length,
    ),
    'Delayed retention': ratio(delayed.filter((a) => a.ok && a.independent).length, delayed.length),
  };
}
export function mastery(list: EventRow[], due: boolean, transfer = false) {
  const t = list.at(-1);
  if (!t) return 'Insufficient history';
  if (t.stuck) return 'Couldn’t start';
  if (!t.ok) return 'Incorrect';
  if (due) return 'Due for revision';
  if (t.reportedGuess || t.confidence === 'Guess' || t.hints || t.exposed) return 'Needs reinforcement';
  if (t.retry && !t.independent) return 'Corrected on retry';
  if (!t.independent) return 'Attempted';
  const lastSetback = list.findLastIndex((a) => !a.ok || !a.independent);
  const days = new Set(
    list
      .slice(lastSetback + 1)
      .filter((a) => a.due)
      .map((a) => localDate(a.at)),
  );
  if (transfer && days.size >= 2) return 'Mastered';
  if (transfer) return 'Strong · independent transfer';
  if (t.due) return 'Correct on delayed review';
  return 'Solved independently';
}
// Transfer is durable evidence, independent of the next scheduled drill.
// Only a new, independently solved item in this reviewed family qualifies.
export function transferred(id: string, peers: string[], recorded: Map<string, EventRow[]>) {
  const origin = recorded.get(id) || [];
  if (!origin.length) return false;
  const start = origin[0].at;
  const latestSetback = Math.max(
    start,
    ...peers.flatMap((k) =>
      (recorded.get(k) || []).filter((t) => !t.ok || !t.independent || t.reportedGuess).map((t) => t.at),
    ),
  );
  return peers.some(
    (k) =>
      k !== id &&
      recorded
        .get(k)
        ?.some((t) => t.first && t.independent && t.ok && !t.reportedGuess && t.at > latestSetback),
  );
}
export function historical(log: PracticeLog, history: Entry[], id: string, reason: string) {
  return (
    log.priorReasons?.[id]?.includes(reason) ||
    log.items[id]?.reason === reason ||
    log.trials?.[id]?.some((t) => t.reason === reason) ||
    log.journal?.byId[id]?.some((t) => t.reason === reason) ||
    history.some((t) => t.reasons?.[id] === reason)
  );
}
export function marksLost(q: PaperQuestion, state: string, advancedPoints?: number | null) {
  if (state === 'Ungraded' || !scoringKey(q)) return;
  const scheme = advancedPoints !== undefined ? rule(q) : { full: 4, wrong: -1, partial: false };
  if (!scheme || advancedPoints === null) return;
  const earned =
    advancedPoints ?? (state === 'Correct' ? scheme.full : state === 'Skipped' ? 0 : scheme.wrong);
  return {
    ...scheme,
    earned,
    penalty: Math.max(0, -earned),
    missed: scheme.full - Math.max(0, earned),
    gain: scheme.full - earned,
  };
}
export function confidenceGroups(rows: EventRow[]) {
  return (
    [
      ['High', false, 'Possible misconception'],
      ['High', true, 'Confident and correct'],
      ['Low', false, 'Revisit the method'],
      ['Low', true, 'Reinforce correct work'],
    ] as const
  ).map(([level, ok, label]) => {
    const pool = rows.filter((t) => !t.stuck && t.confidence === level && t.ok === ok);
    return {
      level,
      ok,
      label,
      n: pool.length,
      ids: [...new Set(pool.map((t) => t.id).reverse())].slice(0, 5),
    };
  });
}
export function recentReason(rows: EventRow[]) {
  const window = rows.filter((t) => !t.stuck).slice(-20);
  const byReason = new Map<Reason, string[]>();
  for (const t of window) {
    if (t.ok || !t.reason) continue;
    if (!byReason.has(t.reason)) byReason.set(t.reason, []);
    byReason.get(t.reason)!.push(t.id);
  }
  const top = [...byReason].sort((a, b) => b[1].length - a[1].length)[0];
  if (!top || top[1].length < 2) return;
  return {
    reason: top[0],
    count: top[1].length,
    sample: window.length,
    ids: [...new Set(top[1].reverse())].slice(0, 5),
  };
}
export function reviewState(drafts: Record<number, { checked?: boolean; retrying?: boolean }>) {
  return Object.values(drafts).filter((d) => d.checked || d.retrying).length;
}
