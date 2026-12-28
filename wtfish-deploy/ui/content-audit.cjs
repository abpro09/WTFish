// Offline verification and resumable editorial queue. Run after building out/wtfish.
const fs = require('node:fs'),
  path = require('node:path'),
  { isDeepStrictEqual: equal } = require('node:util');
const katex = require('katex');
require('katex/dist/contrib/mhchem.js');
const notes = require('./lib/lessons.json'),
  flags = require('./lib/concerns.json');
const published = require('./lib/accepted.json');
function markup(text) {
  const pattern = /\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$[^$]+?\$/g;
  for (const [x] of text.matchAll(pattern)) {
    const k = x[0] === '$' && x[1] !== '$' ? 1 : 2;
    katex.renderToString(x.slice(k, -k), { strict: false, trust: false, maxExpand: 500, maxSize: 20 });
  }
  return !/\\(?:frac|sqrt|begin|end|mathrm|sum|int)\b/.test(text.replace(pattern, ''));
}
function classify(q, e, n, flag) {
  if (!q) return 'invalid ID';
  if (!q.practice_answer || ['dropped', 'bonus'].includes(q.practice_answer.kind)) return 'excluded';
  if (flag) return 'flagged for review';
  if (!e) return n?.hints ? 'hint only' : 'missing';
  if (!equal(e[0], q.practice_answer)) return 'conflicting';
  if (!e[1]) return e[4] || e[3]?.length ? 'external only' : 'missing';
  if (typeof e[1] !== 'string' || e[1].trim().length < 40) return 'incomplete';
  if (n?.status === 'checked') return n.basics ? 'verified complete' : 'verified concise';
  return e[2] ? 'prior authored awaiting review' : 'imported awaiting review';
}
function audit() {
  const dir = path.join(__dirname, '../../out/wtfish');
  const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, 'worked', name + '.json'), 'utf8'));
  const rows = JSON.parse(fs.readFileSync(path.join(dir, 'bank.js'), 'utf8').slice(12, -1));
  const bank = new Map(rows.map((r) => [r.id, r.question]));
  const index = load('index'),
    coverage = load('coverage'),
    buckets = Array.from({ length: 128 }, (_, i) => load(i));
  const issues = [],
    queue = [],
    counts = {},
    seen = new Map(),
    texts = new Map();
  const report = (id, problem) => issues.push({ id, problem });
  buckets.forEach((group, i) => {
    for (const [id, e] of Object.entries(group)) {
      if (seen.has(id) || flags[id]) report(id, 'overlap');
      if (!bank.has(id)) report(id, 'invalid ID');
      if (coverage[id] !== i || index[id] !== (e[1] ? i : undefined) || !!e[1] !== i < 64)
        report(id, 'bucket mismatch');
      if (e[1]) {
        const v = e[1].replace(/\s+/g, ' ').trim();
        if (texts.has(v)) report(id, 'duplicate candidate ' + texts.get(v));
        texts.set(v, id);
      }
      if (
        (e[3] || []).some((s) => !/^https:\/\/[^ ]+$/.test(s)) ||
        (e[4] && !/^(jee-(main|advanced)\/[a-z0-9-]+\/[\w-]+|jan28\/\d+)$/.test(e[4]))
      )
        report(id, 'reference shape');
      seen.set(id, e);
    }
  });
  for (const id of new Set([
    ...Object.keys(notes),
    ...Object.keys(flags),
    ...Object.keys(coverage),
    ...Object.keys(index),
  ])) {
    if (!bank.has(id) || ((coverage[id] != null || index[id] != null) && !seen.has(id)))
      report(id, 'orphan');
  }
  const mod = {};
  require('node:vm').runInNewContext(
    require('esbuild').buildSync({
      stdin: {
        contents:
          "export * from './lib/diagnosis'; export * from './lib/mockExam'; export {cards} from './lib/learning'",
        resolveDir: __dirname,
      },
      platform: 'node',
      bundle: true,
      format: 'cjs',
      write: false,
    }).outputFiles[0].text,
    { module: mod },
  );
  const { diagnosis, scoringKey, matchesAnswer, cards } = mod.exports;
  const mappings = cards.flatMap((c) => c.ids);
  const comparison = {},
    compared = new Set(),
    families = new Set();
  let rules = 0,
    comparisons = 0;
  for (const card of cards) {
    if (card.ids.length > 0 && card.ids.length < 3) report(card.title, 'insufficient follow-ups');
    for (const id of card.ids) {
      if (families.has(id) || bank.get(id)?.subject !== card.subject || !seen.get(id)?.[1] || flags[id])
        report(id, 'invalid follow-up');
      families.add(id);
    }
  }
  for (const [id, q] of bank) {
    const e = seen.get(id),
      n = notes[id],
      status = classify(q, e, n, flags[id]);
    counts[status] = (counts[status] || 0) + 1;
    if (['conflicting', 'missing', 'incomplete'].includes(status)) report(id, status);
    const key = scoringKey(q);
    if (key?.kind === 'option') {
      if (key.value.some((k) => !q.options?.[k])) report(id, 'unknown keyed option');
      if (key.value.length === 1 && !q.multiple) {
        for (const v of Object.keys(q.options || {})) {
          const hit = diagnosis(q, v);
          if (!hit?.id.startsWith('comparison-')) continue;
          if (matchesAnswer(key, v) || flags[id]) report(id, 'ineligible comparison');
          if (!compared.has(id)) comparison[hit.type] = (comparison[hit.type] || 0) + 1;
          compared.add(id);
          comparisons++;
        }
      }
    }
    if (n) {
      if (
        n.basics &&
        (!n.quick ||
          n.quick === n.basics ||
          n.steps.includes(n.quick) ||
          n.hints?.length !== 4 ||
          new Set(n.hints).size !== 4)
      )
        report(id, 'incomplete explanation modes');
      if (
        n.options &&
        (!equal(Object.keys(n.options).sort(), Object.keys(q.options || {}).sort()) ||
          Object.values(n.options).some((v) => !v.trim()))
      )
        report(id, 'incomplete option reasoning');
      const expected =
        typeof n.key === 'number'
          ? { kind: 'number', value: n.key }
          : { kind: 'option', value: n.key.split(',') };
      if (
        !equal(expected, published[id]?.answer || q.practice_answer) ||
        !n.source ||
        !n.check ||
        !n.formula ||
        !n.ask ||
        n.steps.length < 2 ||
        !e?.[1] ||
        n.status !== 'checked'
      )
        report(id, 'invalid lesson');
      const ids = new Set(),
        values = new Set();
      for (const r of n.rules) {
        if (
          !r.id ||
          !r.reason ||
          !r.type ||
          diagnosis(q, String(r.match))?.id !== r.id ||
          ids.has(r.id) ||
          values.has(r.match) ||
          r.match === n.key ||
          typeof r.match !== typeof n.key ||
          (typeof r.match === 'string' && r.match.split(',').some((k) => !q.options[k])) ||
          !r.fix ||
          !r.why ||
          !r.title
        )
          report(id, 'invalid rule');
        ids.add(r.id);
        values.add(r.match);
        rules++;
      }
    }
    try {
      if (
        [
          e?.[1],
          n?.stem,
          n?.formula,
          n?.quick,
          n?.basics,
          n?.check,
          n?.alternative,
          ...(n?.hints || []),
          ...Object.values(n?.options || {}),
          ...(n?.steps || []),
          ...(n?.calculation || []),
        ]
          .filter(Boolean)
          .some((t) => !markup(t))
      )
        report(id, 'possible raw notation');
    } catch {
      report(id, 'unsupported markup');
    }
    if (!n && status !== 'excluded') {
      const jump =
        !!e?.[1] && (/solving (?:this |these )?(?:gives|we get)/i.test(e[1]) || e[1].length < 100);
      const priority =
        { conflicting: 0, 'flagged for review': 0, missing: 1, incomplete: 1, 'external only': 2 }[
          status
        ] ?? (jump ? 3 : 4);
      queue.push({ id, status, priority, possibleMissingSteps: jump });
    }
  }
  queue.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  const fatal = issues.filter((i) => !/^duplicate candidate|possible raw notation/.test(i.problem));
  console.log(
    JSON.stringify({
      total: bank.size,
      counts,
      rules,
      comparison,
      comparisons,
      cards: cards.length,
      groups: cards.filter((c) => c.ids.length).length,
      links: mappings.length,
      queue: queue.length,
      issues: issues.length,
      fatal: fatal.length,
      duplicateCandidates: issues.filter((i) => i.problem.startsWith('duplicate')).length,
    }),
  );
  if (process.argv[2])
    fs.writeFileSync(
      process.argv[2],
      JSON.stringify({ counts, comparison, comparisons, rules, issues, queue }, null, 2),
    );
  if (fatal.length || rows.length !== bank.size) {
    console.error(fatal.slice(0, 10));
    process.exitCode = 1;
  }
}
if (require.main === module) audit();
module.exports = { classify, markup };
