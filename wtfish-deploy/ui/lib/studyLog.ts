import {advancedScore} from './advanced';
import {
  scoringKey, isCorrectResponse,
  scorePaper,
  type PaperQuestion,
  type ResponseState,
} from "./mockExam";
export type Attempt = {
  visits?:number[];
  times?: Record<number,number>;
  deadline: number;
  index: number;
  responses: Partial<Record<number, ResponseState>>;
  submitted?: "manual" | "timeout";
  invalid?: boolean;
};
export type Session = {
  id: string;
  title: string;
  ids: string[];
  minutes: number;
  attempt?: Attempt;
};
export type Entry = {
  practice?:import("./paperHistory").PaperRun;
  evidenceVersion?:2;
  recentSolutions?:string[];
  reflections?:Record<string,{decision?:string;detail?:string}>;
  id: string;
  title: string;
  at: number;
  ids?: string[];
  minutes?: number;
  advanced?: ReturnType<typeof advancedScore>;
  score?: number; maxScore?: number;
  correct: number;
  incorrect: number;
  skipped: number; ungraded?: number;
  path?: string;
  mistakes?: string[];
  reasons?: Record<string, import("./review").Reason>;
  result?: Attempt;
  seen?: string[];
};
export type Log = { practicePapers?:Entry[]; papers?: Session[]; active?: Session; history: Entry[] };
export const key = "wtfish.chapter.v1";
export function readLog(raw: string | null): Log {
  if (!raw) return { history: [] };
  const log = JSON.parse(raw);
  if (
    !Array.isArray(log?.history) ||
    (log.papers !== undefined &&
      (!Array.isArray(log.papers) ||
        log.papers.some(
          (p: Session) =>
            !Array.isArray(p?.ids) ||
            typeof p.title !== "string" ||
            !Number.isInteger(p.minutes),
        ))) ||
    (log.practicePapers!==undefined&&(!Array.isArray(log.practicePapers)||
      log.practicePapers.some((r:Entry)=>!r?.ids?.length||!Array.isArray(r.ids)||!r.ids.every(id=>typeof id==='string')||
        typeof r.id!=='string'||r.practice?.version!==1||typeof r.practice?.finished!=='boolean'||
        !Number.isSafeInteger(r.practice.checked)||!r.practice.drafts||
        Object.values(r.practice.drafts).some(d=>!d||typeof d.value!=='string'||(d.skippedAt!==undefined&&!Number.isSafeInteger(d.skippedAt)))||
        !r.result?.submitted||!r.result.responses||!Number.isSafeInteger(r.result.index)||
        r.result.index<0||r.result.index>=r.ids!.length)))||
    [...log.history,...(log.practicePapers||[])].some(
      (r: Entry) =>
        !r ||
        typeof r.title !== "string" ||
        ![r.at, r.correct, r.incorrect, r.skipped].every(
          Number.isSafeInteger,
        ) ||
        [r.seen, r.mistakes, r.ids].some((v) => v && !Array.isArray(v)),
    )
  )
    throw Error("Invalid history");
  const s = log.active,
    a = s?.attempt;
  if (
    s &&
    (!Array.isArray(s.ids) ||
      !s.ids.length ||
      typeof s.title !== "string" ||
      !Number.isInteger(s.minutes) ||
      !a ||
      !Number.isInteger(a.index) ||
      a.index < 0 ||
      a.index >= s.ids.length ||
      !Number.isFinite(a.deadline) ||
      !a.responses ||
      Object.values(a.responses).some(
        (v: any) =>
          !v ||
          [v.saved, v.draft].some(
            (x) => x !== undefined && typeof x !== "string",
          ),
      ))
  )
    throw Error("Invalid test");
  return log;
}
export function checkpoint(
  log: Log,
  s: Session,
  questions: PaperQuestion[],
  attempt: Attempt,
  now: number,
  solutions?:Record<string,number>,
): Log {
  if (log.history.some((r) => r.id === s.id)) return log;
  if (!attempt.submitted) return { ...log, active: { ...s, attempt } };
  const { correct, incorrect, skipped, ungraded, score, maxScore } = scorePaper(
    questions,
    attempt.responses,
  ).total;
  const seen: string[] = [],
    mistakes: string[] = [];
  questions.forEach((q, i) => {
    const value = attempt.responses[i]?.saved;
    if (value !== undefined) {
      seen.push(s.ids[i]);
      if (scoringKey(q) && !isCorrectResponse(q, value)) mistakes.push(s.ids[i]);
    }
  });
  return {
    ...log,active:undefined,
    history: [
      {
        evidenceVersion:2,id: s.id,
        recentSolutions:solutions?seen.filter(id=>solutions[id]<=now&&now-solutions[id]<86400000):undefined,
        title: s.title,
        at: now,
        ids: s.ids,
        minutes: s.minutes,
        correct,
        incorrect,
        skipped, ungraded, score, maxScore,
        result:attempt,advanced:advancedScore(questions,attempt.responses),
        seen,
        mistakes,
      },
      ...log.history,
    ],
  };
}
export function due(history: Entry[]) {
  const seen = new Set<string>(),
    wrong = new Set<string>();
  for (const r of history) {
    const misses = new Set(r.mistakes);
    for (const id of r.seen || []) {
      if (!seen.has(id) && misses.has(id)) wrong.add(id);
      seen.add(id);
    }
  }
  return { seen, wrong };
}
