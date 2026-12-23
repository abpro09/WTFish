const { test } = require('node:test'),
  assert = require('node:assert/strict');
const a = {};
const contents = [
  'mockExam',
  'learning',
  'diagnosis',
  'evidence',
  'studyLog',
  'review',
  'advanced',
  'format',
  'backup',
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
require('node:vm').runInNewContext(source, { module: a });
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
