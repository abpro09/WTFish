const { test } = require('node:test'),
  assert = require('node:assert/strict');
const a = {};
const contents = [
  'mockExam',
  'learning',
  'coaching',
  'diagnosis',
  'evidence',
  'studyLog',
  'review',
  'advanced',
  'format',
  'backup',
  'week',
  'sync',
  'draft',
]
  .map((s) => "export * from './lib/" + s + "'")
  .join(';');
const source = require('esbuild').buildSync({
  stdin: { contents, resolveDir: __dirname },
  platform: 'node',
  bundle: true,
  format: 'cjs',
  write: false,
}).outputFiles[0].text;
const env = { module:a, TextEncoder, TextDecoder, atob, btoa, crypto: require('node:crypto').webcrypto,
  window:{dispatchEvent(){}}, StorageEvent:class {} };
require('node:vm').runInNewContext(source, env);
const x = a.exports;
const bank = new Map(
  JSON.parse(
    require('fs')
      .readFileSync(require('path').join(__dirname, '../../out/wtfish/bank.js'), 'utf8')
      .slice(12, -1),
  ).map((r) => [r.id, r]),
);
const chem = 'nta26:69112173',
  math = 'nta26:6911212',
  multi = 'advanced-2026-p2:5';
const q = (id) => bank.get(id).question;
const eq = assert.equal;
const correct = (id, v) => x.isCorrectResponse(q(id), v);
const hit = (id, v) => x.diagnosis(q(id), v);
const log = { items: {}, name: '', goal: 5 };
const t = {
  id: chem,
  value: '5',
  ok: false,
  independent: true,
  at: 1,
  first: true,
  mode: 'Practice',
  confidence: 'High',
};
const retry = { ...t, at: 2, ok: true, retry: true, independent: false, first: false, value: '17' };
const delayed = { ...retry, at: 86400002, independent: true, due: true };
const profile = { latest: new Map([[chem, { ok: true }]]) };
const metric = x.measures([t, retry], profile);
const key = { kind: 'number', value: 0 };
test('numerical success supersedes diagnostics', () => {
  assert.ok(correct(chem, '17'));
  eq(hit(chem, '17'), undefined);
});
test('incorrect numerical grade', () => eq(correct(chem, '5'), false));
test('published inclusive range overrides stored answer', () => {
  const id = 'main:2xwG3K1hjILSUNpOO17k9k2k5e04gmb';
  assert.ok(correct(id, '-2.71') && correct(id, '-2.70') && !correct(id, '-2.69'));
});
test('decimal equivalents share a diagnosis', () => eq(hit(chem, '+05.000').id, hit(chem, '5').id));
test('discrete alternatives are not a range', () => {
  const k = { kind: 'any_of', value: [key, { kind: 'number', value: 2 }] };
  assert.ok(x.matchesAnswer(k, '2') && !x.matchesAnswer(k, '1'));
});
test('negative decimal', () => assert.ok(x.matchesAnswer({ kind: 'number', value: -2 }, '-2.00')));
test('negative zero', () => assert.ok(x.matchesAnswer(key, '-0')));
test('invalid input never receives a diagnosis', () => {
  for (const v of ['', '-', 'Infinity', '5e0', '0x5']) eq(hit(chem, v), undefined);
});
test('MCQ key', () => assert.ok(correct(math, 'D') && !hit(math, 'D')));
test('multi-select set equality', () => assert.ok(correct(multi, 'C,D,A') && !correct(multi, 'A,C')));
test('partial credit and penalty', () => {
  const score = (s) => x.advancedScore([q(multi)], { 0: { saved: s } }).score;
  eq(score('A,C'), 2);
  eq(score('A,B'), -1);
});
test('canonical option survives a shuffle', () => {
  const m = q(math);
  eq(
    x.diagnosis({ ...m, options: Object.fromEntries(Object.entries(m.options).reverse()) }, 'B').reason,
    'Misread',
  );
});
test('dropped', () =>
  eq(x.diagnosis({ ...q(chem), practice_answer: { kind: 'dropped' } }, '5'), undefined));
test('ungraded and bonus', () => {
  eq(x.outcome({}, {}), 'Ungraded');
  eq(x.scoringKey({ practice_answer: { kind: 'bonus' } }), undefined);
});
test('intermediate carbon, hydrogen and supplied oxygen', () => {
  for (const [v, k] of [
    ['5', 'intermediate'],
    ['12', 'component'],
    ['8', 'given'],
  ])
    eq(hit(chem, v).type, k);
});
test('contextual sign', () => eq(hit('advanced-2019-p2:49', '-.5').type, 'sign'));
test('unit scaling', () => eq(hit('main:vfoYhaEB8cRR1jbMIojgy2xukf3ntk5c', '.025').type, 'unit'));
test('ambiguous matches abstain', () => eq(x.matchRules('5', [{ match: 5 }, { match: 5 }]), undefined));
test('unrelated value is unknown', () => {
  eq(hit(chem, '-17'), undefined);
  assert.doesNotMatch(x.feedback(q(chem), { saved: '64' }), /rounding/);
});
test('historical filter after correct retry', () => {
  let s = x.append(x.append(log, chem, t), chem, retry);
  s = x.label(s, chem, 1, 'Misread');
  assert.ok(x.historical(s, [], chem, 'Misread'));
  eq(s.journal.byId[chem][1].reason, undefined);
});
test('immediate retry is not mastery', () => eq(x.mastery([t, retry], false), 'Corrected on retry'));
test('assisted result', () => eq(x.mastery([t, { ...retry, hints: 2 }], false), 'Needs reinforcement'));
test('independent due review', () => eq(x.mastery([t, delayed], false), 'Correct on delayed review'));
test('review intervals', () => {
  let s = x.schedule(undefined, 0);
  for (const d of [1, 3, 7, 14, 30, 30]) {
    eq(s.due - s.last, d * x.day);
    s = x.schedule(s, s.due, true, false);
  }
});
test('two delayed successes and transfer, reversible', () => {
  const rows = [delayed, { ...delayed, at: 9 * x.day }];
  eq(x.mastery(rows, false, true), 'Mastered');
  eq(x.mastery([...rows, t], false, true), 'Incorrect');
});
test('first grade', () => eq(metric['First-attempt accuracy'], '0% · 0/1'));
test('latest grade', () => eq(metric['Latest-answer accuracy'], '100% · 1/1'));
test('recovery by distinct ID', () =>
  eq(x.measures([t, t, retry], profile)['Recovery rate'], '100% · 1/1'));
test('retention denominator includes assisted due checks', () =>
  eq(
    x.measures([delayed, { ...delayed, independent: false }], profile)['Delayed retention'],
    '50% · 1/2',
  ));
test('confidence stays on original response', () =>
  eq(x.events(x.append(log, chem, t), [], bank)[0].confidence, 'High'));
test('marks separate negative, missed positive and partial', () => {
  eq(x.marksLost(q(chem), 'Incorrect').gain, 5);
  eq(x.marksLost(q(multi), 'Incorrect', 2).gain, 2);
  eq(x.marksLost(q(multi), 'Skipped', 0).penalty, 0);
});
test('duplicate attempt ignored', () => {
  const s = x.append(log, chem, t);
  eq(x.append(s, chem, t), s);
});
test('legacy migration preserves unknown fields and no synthetic first grade', () => {
  const v = JSON.stringify({ ...log, future: 4 });
  eq(x.readPractice(v).future, 4);
  eq(x.measures([], profile)['First-attempt accuracy'], '—');
});
function storage() {
  const m = new Map();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i],
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
}
const backup = JSON.stringify({ version: 2, records: { 'wtfish.practice.v1': JSON.stringify(log) } });
test('import, export and replay', () => {
  const s = storage();
  eq(x.restore(s, backup), 1);
  eq(JSON.stringify(x.snapshot(s)), backup);
  eq(x.restore(s, backup), 0);
});
test('local midnight is a day boundary', () =>
  eq(x.dateKey(+new Date(2026, 11, 23)) - x.dateKey(+new Date(2026, 11, 22, 23, 59, 59)), 1));
test('grammar', () => {
  eq(x.countText(1), '1 question');
  eq(x.countText(2, 'miss', 'misses'), '2 misses');
  eq(x.be(1), 'is');
});
const { classify } = require('./content-audit.cjs');
test('missing content', () => eq(classify(q(chem)), 'missing'));
test('key mismatch', () => eq(classify(q(chem), [key, 'x']), 'conflicting'));
test('unseen transfer excludes origin', () => {
  const p = x.combined(log, [], bank),
    c = x.concept(chem);
  const set = x.drillOption(c, chem, p, bank);
  assert.ok(set.length >= 2 && !set.includes(chem));
});
test('timed score compatibility', () =>
  eq(x.scorePaper([q(chem), q(math)], { 0: { saved: '17' }, 1: { saved: 'B' } }).total.score, 3));
test('invalid backups fail before writing', () => {
  const s = storage();
  assert.throws(() => x.restore(s, backup.replace('items', 'lost')));
  eq(s.length, 0);
});
test('conflicting backups do not overwrite', () => {
  const s = storage();
  s.setItem('wtfish.practice.v1', 'old');
  assert.throws(() => x.restore(s, backup));
  eq(s.getItem('wtfish.practice.v1'), 'old');
});
test('legacy test export supported', () =>
  assert.ok(x.validate('{"version":1,"history":[]}')['wtfish.chapter.v1']));
test('older reason retained without journal', () =>
  assert.ok(x.historical({ ...log, trials: { [chem]: [{ reason: 'Misread' }] } }, [], chem, 'Misread')));
test('retry progress is stable', () =>
  eq(x.reviewState({ 1: { retrying: true }, 2: { checked: true } }), 2));
test('stale diagnosis disabled after key change', () =>
  eq(x.diagnosis({ ...q(chem), practice_answer: key }, '5'), undefined));
test('skipped is not an attempt', () =>
  eq(x.measures([{ ...t, stuck: true }], profile)['First-attempt accuracy'], '—'));
test('numeric and option keys in all lessons', () => {
  for (const [id, n] of Object.entries(require('./lib/lessons.json'))) {
    assert.ok(correct(id, String(n.key)), id);
    for (const r of n.rules) eq(hit(id, String(r.match)).id, r.id);
  }
});
test('independent combustion balance', () => {
  const n = Array.from({ length: 12 }, (_, i) => i + 1).find((n) => 2 * n + (2 * n + 2) / 2 === 16);
  eq(n + 2 * n + 2, 17);
});
test('complex coefficients and shortcut', () => {
  const u = 0.9,
    v = -2.2;
  eq(10 * u - 10 * v, 31);
  eq(-30 * u - 20 * v, 17);
  eq((11 * 31 + 2 * 17) / 5, 75);
  assert.ok(Math.abs(10 * (u - 3 * v) - 75) < 1e-12);
});
test('enumerated bounded allocations', () => {
  let total = 0;
  for (let a = 0; a <= 6; a++)
    for (let b = 0; b <= 6; b++)
      for (let c = 0; c <= 6; c++) if (10 - a - b - c >= 0 && 10 - a - b - c <= 6) total++;
  eq(total, 206);
});
test('closed transfer groups exclude duplicate scans', () => {
  const c = x.concept(chem),
    m = new Map(
      c.ids.map((id) => [id, { question: { ...q(id), question_value: { img_url: '/duplicate' } } }]),
    );
  eq(x.drillOption(c, chem, x.combined(log, [], m), m).length, 0);
});
test('independent test count excludes immediate repeat', () => {
  const entry = {
    id: 't1',
    at: 80,
    evidenceVersion: 2,
    ids: [chem],
    seen: [chem],
    mistakes: [],
    correct: 1,
    incorrect: 0,
    result: { responses: { 0: { saved: '17' } } },
  };
  eq(x.events(x.append(log, chem, t), [entry, entry], bank).filter((t) => t.independent).length, 1);
});
test('simulated quota failure rolls back this import only', () => {
  const s = storage(),
    put = s.setItem;
  s.setItem = (k, v) => {
    if (k === 'wtfish.theme') throw Error('quota');
    put(k, v);
  };
  const data = JSON.parse(backup);
  data.records['wtfish.theme'] = 'Dark';
  assert.throws(() => x.restore(s, JSON.stringify(data)));
  eq(s.length, 0);
});
test('key and journal survive more than twelve checks', () => {
  let L = log;
  for (let i = 0; i < 20; i++)
    L = x.append(L, chem, { ...t, at: i, reason: i === 0 ? 'Misread' : undefined });
  eq(L.journal.byId[chem].length, 20);
  assert.ok(x.historical(L, [], chem, 'Misread'));
});
test('foreign journal version is not overwritten', () => {
  assert.throws(() => x.readPractice(JSON.stringify({ ...log, journal: { version: 99, byId: {} } })));
});

const logical = {
  question_value: { text: 'Assertion (A) and Reason (R)' },
  options: {
    A: 'A is false but R is true',
    B: 'Both A and R are true but R is NOT the correct explanation of A',
    C: 'Both (A) and (R) are true and (R) is the correct explanation of (A)',
    D: 'A is true but R is false',
  },
  practice_answer: { kind: 'option', value: ['C'] },
};
test('causation differs even if both claims hold', () => {
  const h = x.diagnosis(logical, 'B');
  assert.match(h.title, /explain/);
  assert.match(h.why, /reason explains/);
  eq(x.diagnosis(logical, 'C'), undefined);
});
test('false assertion and false reason are separate comparisons', () => {
  eq(x.diagnosis(logical, 'A').title, 'Check Assertion');
  eq(x.diagnosis(logical, 'D').title, 'Check Reason');
});
test('ambiguous, alternative or incomplete choices cannot trigger a comparison', () => {
  eq(x.diagnosis({ ...logical, options: { ...logical.options, D: logical.options.C } }, 'A'), undefined);
  eq(x.diagnosis({ ...logical, options: { ...logical.options, D: '[figure]' } }, 'A'), undefined);
  eq(
    x.diagnosis(
      { ...logical, practice_answer: { kind: 'any_of', value: [logical.practice_answer] } },
      'D',
    ),
    undefined,
  );
  eq(x.diagnosis({ ...logical, practice_answer: { kind: 'bonus' } }, 'A'), undefined);
});
test('independent statements use truth values without a causal inference', () => {
  const item = {
    ...logical,
    question_value: { text: 'Statement I and Statement II' },
    options: {
      A: 'Both Statement I and Statement II are true',
      B: 'Both Statement I and Statement II are false',
      C: 'Statement I is incorrect but Statement II is correct',
      D: 'Statement I is correct but Statement II is incorrect',
    },
  };
  eq(x.diagnosis(item, 'B').title, 'Check Statement II');
  assert.doesNotMatch(x.diagnosis(item, 'D').fix, /explains/);
});
test('column feedback distinguishes changed rows and preserved rows', () => {
  const item = {
    ...logical,
    question_value: { text: 'Match List I with List II' },
    options: {
      A: 'A-I, B-II, C-III, D-IV',
      B: 'A-II, B-III, C-IV, D-I',
      C: 'A-II, B-I, C-III, D-IV',
      D: 'A-III, B-IV, C-I, D-II',
    },
  };
  const r = x.diagnosis(item, 'A');
  assert.match(r.why, /A–I → A–II/);
  assert.match(r.fix, /Keep C–III, D–IV/);
  eq(x.diagnosis({ ...item, options: { ...item.options, D: 'A-I, B-I, C-I, D-II' } }, 'A'), undefined);
});
test('published multi-answer lessons handle shuffled answers and proper subsets', () => {
  const id = 'advanced-2020-p1:48';
  eq(hit(id, 'D,B,A'), undefined);
  eq(hit(id, 'A,B').id, hit(id, 'B,A').id);
  eq(x.advancedScore([q(id)], { 0: { saved: 'A,B' } }).score, 2);
  assert.equal(Object.keys(x.lessonFor(q(id)).options).length, 4);
});
test('numerical integration checks all four inequality decisions independently', () => {
  const n = 50000;
  const integrals = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    [t * Math.cos(t), t * Math.sin(t), t * t * Math.cos(t), t * t * Math.sin(t)].forEach(
      (v, k) => (integrals[k] += v / n),
    );
  }
  eq(
    integrals
      .map((v, i) => (v >= [3 / 8, 3 / 10, 1 / 2, 2 / 9][i] ? 'ABCD'[i] : ''))
      .filter(Boolean)
      .join(','),
    x.lessonFor(q('advanced-2020-p1:48')).key,
  );
});
test('unit and angle comparisons are restricted to their specific questions', () => {
  assert.match(hit('main:lv5gt1ps', '475.0').title, /Celsius/);
  eq(hit(chem, '475'), undefined);
  eq(correct('main:lv5gt1ps', String(Math.round(273.15 + (100 * 0.95) / 0.2))), true);
  eq(
    correct('main:1l54x17ph', String(Math.round(1 / (200 * Math.PI * Math.sqrt(0.0005 * 0.0002))))),
    true,
  );
  eq(correct('main:1l57qq3yq', String(Math.round((10 * 1242) / (13.6 * 8)))), true);
});
test('new integer answers by enumeration and weighted deviations', () => {
  let n = 0;
  for (let i = 11111; i <= 55555; i++) if (i % 4 === 0 && /^[1-5]+$/.test(String(i))) n++;
  eq(x.lessonFor(q('advanced-2018-p1:44')).key, n);
  const data = [0, 1, 5, 6, 10, 12, 17].flatMap((v, i) => Array([3, 2, 3, 2, 6, 3, 3][i]).fill(v));
  const mean = data.reduce((a, b) => a + b) / data.length;
  eq(
    x.lessonFor(q('main:1lsg56yjt')).key,
    Math.round(data.reduce((s, a) => s + (a - mean) ** 2, 0) / data.length),
  );
});
test('verified lesson modes are distinct with four progressive hints', () => {
  for (const n of Object.values(require('./lib/lessons.json'))) {
    eq(new Set(n.hints).size, 4);
    assert.ok(n.basics && n.quick && n.basics !== n.quick && n.steps.length >= 2);
    if (String(n.key).includes(',')) eq(Object.keys(n.options).length, 4);
  }
});
test('transfer survives scheduling changes and is reversible', () => {
  const peers = ['one', 'two', 'three'];
  const rows = new Map([
    ['one', [t, retry]],
    ['two', [{ ...delayed, at: 3, first: true }]],
  ]);
  eq(x.transferred('one', peers, rows), true);
  rows.set('three', [{ ...t, at: 4 }]);
  eq(x.transferred('one', peers, rows), false);
  rows.set('three', [{ ...delayed, at: 4, first: false }]);
  rows.set('two', [{ ...delayed, at: 3, first: true, reportedGuess: true }]);
  eq(x.transferred('one', peers, rows), false);
});
test('a later solution view cannot change earlier test exposure', () => {
  const test = x.checkpoint(
    { history: [] },
    { id: 'T', title: 'Test', ids: [chem], minutes: 3 },
    [q(chem)],
    { responses: { 0: { saved: '17' } }, submitted: 'manual' },
    1000,
    { [chem]: 400 },
  );
  const e = x.events({ ...log, solutions: { [chem]: 5000 } }, test.history, bank)[0];
  eq(e.exposed, true);
  eq(e.independent, false);
  eq(test.history[0].score, 4);
});
test('confidence matrix excludes unrated, medium and unable-to-start events', () => {
  const cells = x.confidenceGroups([
    t,
    retry,
    { ...t, confidence: 'Low' },
    { ...t, confidence: 'Medium' },
    { ...t, confidence: undefined },
    { ...t, stuck: true },
  ]);
  eq(cells.map((g) => g.n).join(','), '1,1,1,0');
});
test('recommendations need repeated confirmed reasons and deduplicate the action', () => {
  const a = { ...t, reason: 'Formula' };
  eq(x.recentReason([a]), undefined);
  const trend = x.recentReason([a, { ...a, at: 2 }, retry]);
  eq(trend.count, 2);
  eq(trend.ids.length, 1);
  eq(trend.sample, 3);
});
test('a daily mix respects scope, time, priority and pending reviews', () => {
  const rows = ['due', 'recent', 'strong', 'repeated', 'unseen', 'other'].map((id) => ({ id }));
  const groups = [
    { subject: 'Physics', label: 'P', rows: rows.slice(0, 5) },
    { subject: 'Chemistry', label: 'C', rows: rows.slice(5) },
  ];
  const p = {
    due: ['due'],
    tasks: { due: { due: 1 }, recent: { due: 500 } },
    known: new Set(['due', 'recent', 'strong', 'repeated']),
    latest: new Map([
      ['due', { ok: true }],
      ['recent', { ok: true }],
      ['strong', { ok: false, misses: 1 }],
      ['repeated', { ok: false, misses: 2 }],
    ]),
  };
  const mix = (n) => x.dailyMix(groups, p, x.defaults, n, 20, new Set(['strong']), 'Physics', 'P');
  eq(mix(5).ids.join(','), 'due');
  eq(mix(30).ids.join(','), 'due,repeated,strong,unseen');
  eq(x.dailyMix(groups, p, x.defaults, 10, 20, new Set(), 'Chemistry').ids.join(','), 'other');
});
test('mixed practice uses real median pace and balances new items', () => {
  const p = { due: [], tasks: {}, known: new Set(), latest: new Map() };
  const groups = ['Chemistry', 'Physics', 'Mathematics'].map((subject) => ({
    subject,
    label: subject,
    rows: [0, 1, 2, 3].map((i) => ({ id: subject + i })),
  }));
  const result = x.dailyMix(groups, p, x.defaults, 10, 1, new Set());
  eq(new Set(result.ids.map((id) => id.slice(0, -1))).size, 3);
  [20, 40, 80, 100, 200, 300].forEach((seconds, i) =>
    p.latest.set(groups.flatMap((g) => g.rows)[i].id, { ok: true, seconds }),
  );
  eq(x.dailyMix(groups, p, x.defaults, 10, 1, new Set()).pace, 90);
});
test('salvage keeps unrelated notes, settings and valid attempts without writing', () => {
  const practice = 'wtfish.practice.v1',
    raw = JSON.stringify({
      version: 2,
      records: {
        [practice]: JSON.stringify({
          ...log,
          future: 7,
          notes: { ok: 'safe', bad: null },
          journal: { version: 2, byId: { good: [t], bad: [t, t] } },
        }),
        'wtfish.pad.v1.broken': '[',
        'wtfish.theme': 'Dark',
      },
    });
  assert.throws(() => x.validate(raw));
  const result = x.salvage(raw);
  const recovered = x.readPractice(result.backup.records[practice]);
  eq(recovered.future, 7);
  eq(recovered.notes.ok, 'safe');
  eq(recovered.notes.bad, undefined);
  eq(recovered.journal.byId.good.length, 1);
  eq(result.rejected.length, 3);
  eq(result.backup.records['wtfish.theme'], 'Dark');
  assert.throws(() => x.validate(raw));
});
test('future backup versions are not silently repaired', () => {
  assert.throws(() => x.salvage('{"version":3,"records":{"wtfish.theme":"Dark"}}'));
});

test('week across New Year, same weekdays, repeat history, corrected questions and empty week',()=>{
  const mon=new Date(2026,11,28,10).getTime(), start=x.monday(mon);
  const friday=new Date(2027,0,1,17).getTime();
  eq(start,x.monday(friday));
  eq(start,x.monday(new Date(2027,0,3,23).getTime()));
  eq(start+7,x.monday(new Date(2027,0,4).getTime()));
  const d=(day,ok,id=chem)=>({id,at:mon+day*86400000,ok,seconds:12});
  const rows=[d(-7,true),d(-2,false),d(0,false),d(1,true),d(2,false,math),d(3,false,math),d(5,true,math)];
  const w=x.report(rows,start,bank,friday);
  eq(w.length,5);eq(w.checked,4);eq(w.correct,1);eq(w.unique,2);
  eq(w.delta,-75);eq(w.active,4);eq(w.seconds,48);
  eq(w.recovered,1);eq(w.again.join(','),math);
  eq(x.report(rows,start+7,bank,friday).accuracy,null);
  eq(x.report([...rows,d(6,false)],start,bank,mon+8*86400000).recovered,1);
});
test('weekly report counts one grade across practice paper, journal, trials and latest summary',()=>{
  const p={...log,items:{[chem]:{at:2,value:'5',correct:false}},
    trials:{[chem]:[{at:1,ok:false},{at:2,ok:false}]},
    journal:{byId:{[chem]:[{...t,at:2},{...t,at:3,stuck:true}]}}};
  const entry={id:'a',at:5,seen:[chem],ids:[chem],incorrect:1,correct:0,mistakes:[chem],
    result:{submitted:'manual',responses:{0:{saved:'5'}},times:{0:7500}}};
  const rows=x.graded(p,[{...entry,practice:{}},entry,entry],bank);
  eq(rows.length,3);eq(rows[0].at,1);eq(rows[1].at,2);eq(rows[2].seconds,7.5);
  eq(x.priorities(rows,bank).misses.get(chem),3);
});
test('weak chapters use distinct questions with latest results, no mixed chapter guessing',()=>{
  const src={...q(chem),bank:{...q(chem).bank,chapter:'Solutions'}};
  const two=new Map(['i','j'].map(id=>[id,{question:src}]));
  const rows=[{id:'i',ok:false,at:1},{id:'i',ok:false,at:2}];
  eq(x.priorities(rows,two).weak.length,0);
  rows.push({id:'j',ok:true,at:3});
  eq(x.priorities(rows,two).weak[0].correct,1);
  rows.push({id:'i',ok:true,at:4});
  eq(x.priorities(rows,two).repeat.length,0);
  eq(x.priorities(rows,two).weak.length,0);
});
const demo=(id,at,ok=false)=>[JSON.stringify({...log,name:'local name',notes:{[id]:'private'},
  items:{[id]:{at,correct:ok,misses:ok?0:1,value:'5'}},
  journal:{version:2,byId:{[id]:[{at,ok,value:'5'}]}}}),null];
test('sync merges two journals, keeps local fields, detects a same-time conflict',()=>{
  const local=demo(chem,5);
  const remote=x.syncProgress(demo(chem,6,true));
  assert.doesNotMatch(JSON.stringify(remote),/private|local name/);
  const merged=x.mergeProgress(local,remote);
  const p=JSON.parse(merged[0]);
  eq(p.items[chem].correct,true);eq(p.items[chem].misses,1);eq(p.notes[chem],'private');
  eq(p.journal.byId[chem].length,2);
  eq(x.mergeProgress(merged,remote),merged);
  assert.throws(()=>x.mergeProgress(local,x.syncProgress(demo(chem,5,true))),/Conflicting/);
  assert.throws(()=>x.mergeProgress(local,{...remote,practice:{...remote.practice,items:{bad:{}}}}));
});
test('sync stops on concurrent changes and rolls back a partial write',()=>{
  let value='before';
  const storage={getItem:k=>k.includes('practice')?value:null,setItem:(k,v)=>{
    if(k.includes('practice'))value=v;else throw Error('quota');
  }};
  assert.throws(()=>x.apply(storage,['changed',null],['new','new']),/Another tab/);
  assert.throws(()=>x.apply(storage,['before',null],['new','new']),/quota/);
  eq(value,'before');
});
test('encrypted sync file round trips between two devices, rejects an incorrect passphrase and honours pause',async()=>{
  let disk='',allowed=true;
  const file={getFile:async()=>({size:disk.length,text:async()=>disk}),createWritable:async()=>{
    let tmp;return {write:async t=>{tmp=t},abort:async()=>{},close:async()=>{disk=tmp}};
  }};
  const device=([p])=>{
    const map=new Map([['wtfish.practice.v1',p]]);
    return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  };
  const one=device(demo(chem,1)),two=device(demo(math,2));
  const pass='long enough for the test';
  const sync=await x.connect(file,pass,true,()=>allowed);
  env.localStorage=one;eq(await sync(),true);
  assert.ok(disk&&!disk.includes(chem)&&!disk.includes('private')&&!disk.includes(pass));
  const original=disk;
  env.localStorage=two;
  const wrong=await x.connect(file,'a different passphrase',false,()=>true);
  await assert.rejects(wrong(),/passphrase/);
  eq(disk,original);
  const fromTwo=await x.connect(file,pass,false,()=>allowed);
  allowed=false;eq(await fromTwo(),false);eq(disk,original);
  allowed=true;eq(await fromTwo(),true);
  env.localStorage=one;eq(await sync(),true);
  for(const d of [one,two]){
    const p=JSON.parse(d.getItem('wtfish.practice.v1'));
    eq(Object.keys(p.items).length,2);eq(Object.keys(p.notes).length,1);
  }
  await assert.rejects(x.connect(file,pass,true,()=>true),/new, empty/);
});
test('a model draft needs a matching final line and never accepts links or short guesses',()=>{
  const sample={practice_answer:{kind:'option',value:['A','C']}};
  const text='First derive an intermediate result. Then compare each option against it.';
  eq(x.matchedDraft(sample,text+'\nANSWER: C, A'),text);
  eq(x.matchedDraft(sample,text+'\nANSWER: B'),undefined);
  eq(x.matchedDraft(sample,text+' https://example.org\nANSWER: A,C'),undefined);
  eq(x.matchedDraft(sample,'Guess\nANSWER: A,C'),undefined);
});
