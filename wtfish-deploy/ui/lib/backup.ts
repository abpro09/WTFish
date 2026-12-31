import { key, readLog } from './studyLog';
import type { PracticeLog } from './solo';
const practice = 'wtfish.practice.v1';
const saved = 'wtfish.savedQuestions.v1';
type Records = Record<string, string>;
const object = (v: any) => v && typeof v === 'object' && !Array.isArray(v);
function check(v: unknown): asserts v {
  if (!v) throw Error('Invalid or unsupported progress. No changes made.');
}
function safe(_k: string, v: unknown) {
  check(!['__proto__', 'constructor', 'prototype'].includes(_k));
  return v;
}
export function readPractice(raw: string): PracticeLog {
  const v = JSON.parse(raw, safe);
  check(object(v?.items) && typeof v.name === 'string' && Number.isInteger(v.goal));
  for (const r of Object.values<any>(v.items))
    check(typeof r?.correct === 'boolean' && Number.isFinite(r.at) && typeof r.value === 'string');
  for (const k of ['notes', 'levels', 'confidence', 'flags'])
    if (v[k]) check(object(v[k]) && Object.values(v[k]).every((s) => typeof s === 'string'));
  if(v.skippedAt!==undefined)check(object(v.skippedAt)&&Object.values(v.skippedAt).every(Number.isSafeInteger));
  if (v.days)
    for (const d of Object.values<any>(v.days))
      check(Array.isArray(d?.ids) && Number.isFinite(d.seconds));
  if (v.tasks)
    for (const t of Object.values<any>(v.tasks))
      check(Number.isFinite(t?.due) && Number.isFinite(t.last));
  if (v.plan) check(['weak', 'done', 'weekdays'].every((k) => Array.isArray(v.plan[k])));
  if (v.trials)
    for (const a of Object.values<any>(v.trials))
      check(Array.isArray(a) && a.every((t) => Number.isFinite(t?.at) && typeof t.ok === 'boolean'));
  if (v.journal !== undefined) {
    check(v.journal?.version === 2 && object(v.journal.byId));
    for (const a of Object.values<any>(v.journal.byId)) {
      check(
        Array.isArray(a) &&
          a.every(
            (t) =>
              Number.isSafeInteger(t?.at) &&
              typeof t.ok === 'boolean' &&
              typeof t.value === 'string' &&
              ['reason', 'confidence', 'suggestion', 'decision', 'detail'].every(
                (k) => t[k] === undefined || typeof t[k] === 'string',
              ),
          ),
      );
      check(new Set(a.map((t) => t.at)).size === a.length);
    }
  }
  return v;
}
export function snapshot(s: Storage) {
  const records: Records = {};
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i)!;
    if (k.startsWith('wtfish.')) records[k] = s.getItem(k)!;
  }
  return { version: 2, records };
}
export function validate(raw: string) {
  const b = JSON.parse(raw, safe);
  if (b?.version === 1 && Array.isArray(b.history)) {
    b.records = { [key]: JSON.stringify({ history: b.history, practicePapers:b.practicePapers, papers: b.papers || [] }) };
    b.version = 2;
  }
  check(b?.version === 2 && object(b.records) && Object.keys(b.records).length);
  for (const [k, v] of Object.entries(b.records)) {
    check(k.startsWith('wtfish.') && typeof v === 'string');
    if (k === key) {
      const log = readLog(v);
      check(
        log.history.every(
          (e) => typeof e.id === 'string' && (!e.result || object(e.result.responses)),
        ) && new Set(log.history.map((e) => e.id)).size === log.history.length,
      );
    } else if (k === practice) readPractice(v);
    else if (k === saved) {
      const a = JSON.parse(v, safe);
      check(
        Array.isArray(a) &&
          a.every(
            (r) =>
              typeof r?.question?.bank?.id === 'string' &&
              object(r.question.question_value) &&
              typeof r.tag === 'string',
          ),
      );
    } else if (k.startsWith('wtfish.pad.v1.')) {
      const a = JSON.parse(v);
      check(Array.isArray(a) && a.every((line) => Array.isArray(line) && line.every(Number.isFinite)));
    } else if (k.startsWith('wtfish.resume.v1')) {
      const p = JSON.parse(v, safe);
      check(
        Array.isArray(p?.ids) &&
          p.ids.length &&
          p.ids.every((id: unknown) => typeof id === 'string') &&
          typeof p.title === 'string' &&
          Number.isInteger(p.index) &&
          object(p.drafts) &&
          Object.values<any>(p.drafts).every((d) => typeof d?.value === 'string'),
      );
    }
  }
  return b.records as Records;
}
// Restore only absent records. Never overwrite a changed tab or replace a current session.
export function restore(s: Storage, raw: string) {
  const rows = Object.entries(validate(raw)),
    written: string[] = [];
  const conflicts = rows.filter(([k, v]) => s.getItem(k) !== null && s.getItem(k) !== v);
  if (conflicts.length)
    throw Error('Different local data found. Import in a fresh browser profile to keep both copies.');
  try {
    for (const [k, v] of rows) {
      if (s.getItem(k) === v) continue;
      check(s.getItem(k) === null);
      s.setItem(k, v);
      written.push(k);
    }
  } catch (error) {
    for (const k of written)
      if (s.getItem(k) === rows.find(([name]) => k === name)?.[1]) s.removeItem(k);
    throw error;
  }
  return written.length;
}

// Produce a separate, validated copy. No browser writes. Preserve the original
// file for recovery of rejected records, including unsupported future schemas.
export function salvage(raw: string) {
  const b = JSON.parse(raw, safe);
  check(b?.version === 2 && object(b.records));
  const records: Records = {},
    rejected: string[] = [];
  const accepts = (k: string, v: string) => {
    try {
      validate(JSON.stringify({ version: 2, records: { [k]: v } }));
      return true;
    } catch {
      return false;
    }
  };
  for (const [k, v] of Object.entries(b.records)) {
    if (typeof v !== 'string' || !k.startsWith('wtfish.')) {
      rejected.push(k);
      continue;
    }
    if (accepts(k, v)) {
      records[k] = v;
      continue;
    }
    try {
      const row = JSON.parse(v, safe);
      if (k === key && Array.isArray(row.history)) {
        const ids = new Set<string>();
        row.history = row.history.filter((e: any, i: number) => {
          if (accepts(k, JSON.stringify({ history: [e] })) && !ids.has(e.id)) {
            ids.add(e.id);
            return true;
          }
          rejected.push(k + '.history[' + i + ']');
          return false;
        });
        if (row.active && !accepts(k, JSON.stringify({ history: [], active: row.active }))) {
          rejected.push(k + '.active');
          delete row.active;
        }
        if (Array.isArray(row.papers))
          row.papers = row.papers.filter((p: any, i: number) => {
            if (accepts(k, JSON.stringify({ history: [], papers: [p] }))) return true;
            rejected.push(k + '.papers[' + i + ']');
            return false;
          });
      } else if (k === practice && object(row.items)) {
        const base = { items: {}, name: row.name, goal: row.goal };
        const filter = (entries: Records, path: string, wrap: (piece: Records) => object) => {
          check(object(entries));
          for (const [id, item] of Object.entries(entries)) {
            if (accepts(k, JSON.stringify({ ...base, ...wrap({ [id]: item }) }))) continue;
            rejected.push(path + '.' + id);
            delete entries[id];
          }
        };
        for (const field of [
          'items',
          'notes',
          'levels',
          'flags',
          'confidence',
          'tasks',
          'trials',
          'days',
        ]) {
          if (row[field] !== undefined)
            filter(row[field], k + '.' + field, (piece) => ({ [field]: piece }));
        }
        if (row.journal !== undefined) {
          check(row.journal?.version === 2);
          filter(row.journal.byId, k + '.journal.byId', (piece) => ({
            journal: { version: 2, byId: piece },
          }));
        }
      } else if (k === saved && Array.isArray(row)) {
        const kept = row.filter((item: any, i: number) => {
          if (accepts(k, JSON.stringify([item]))) return true;
          rejected.push(k + '[' + i + ']');
          return false;
        });
        if (kept.length) records[k] = JSON.stringify(kept);
        continue;
      } else throw Error();
      const recovered = JSON.stringify(row);
      check(accepts(k, recovered));
      records[k] = recovered;
    } catch {
      rejected.push(k);
    }
  }
  const backup = { version: 2, records };
  validate(JSON.stringify(backup));
  return { backup, rejected };
}
