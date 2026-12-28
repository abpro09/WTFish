import { getOptions, type PaperQuestion } from './mockExam';
import type { Rule } from './diagnosis';

// This compares statements encoded in the printed choices. It never infers
// truth from the stem or tries to solve the underlying subject question.
function normal(text: string) {
  return text
    .toLowerCase()
    .replace(/[().,:\s$–—-]/g, '')
    .replaceAll('notcorrect', 'false')
    .replaceAll('incorrect', 'false')
    .replaceAll('correct', 'true')
    .replaceAll('nottrue', 'false');
}
function relation(text: string, assertion: boolean) {
  const x = normal(text);
  const [a, b] = assertion ? ['a', 'r'] : ['statementi', 'statementii'];
  for (const v of ['true', 'false']) {
    if (!assertion && x === 'both' + a + 'and' + b + 'are' + v) return [v, v];
    const w = v === 'true' ? 'false' : 'true';
    if (x === a + 'is' + v + 'but' + b + 'is' + w) return [v, w];
  }
  if (assertion) {
    const match = x.match(/^bothaandraretrue(?:but|and)ris(not)?(?:the|a)trueexplanation(?:of|for)a$/);
    if (match) return ['true', 'true', match[1] ? 'no' : 'yes'];
  }
}
function pairs(text: string) {
  const x = text
    .replace(/\\(?:to|rightarrow)|→/g, '-')
    .toUpperCase()
    .replace(/[\s()$.]/g, '')
    .replace(/[–—]/g, '-');
  if (/^P-[1-5],Q-[1-5],R-[1-5],S-[1-5]$/.test(x)) {
    const list = x.split(',').map((p) => p.slice(2));
    return new Set(list).size === 4 ? ['PQRS', ...list] : undefined;
  }
  if (!/^A-(?:I|II|III|IV),B-(?:I|II|III|IV),C-(?:I|II|III|IV),D-(?:I|II|III|IV)$/.test(x)) return;
  const list = x.split(',').map((p) => p.slice(2));
  return new Set(list).size === 4 ? ['ABCD', ...list] : undefined;
}
export function relationship(q: PaperQuestion, value: string, answer: string): Rule | undefined {
  const stem = q.question_value?.text || '';
  const matching = /\b(?:list|column)\b/i.test(stem) && /\bmatch/i.test(stem);
  const assertion = /\bassertion\b/i.test(stem) && /\breason\b/i.test(stem);
  if (!matching && !assertion && !/statement[\s(:–-]*I\b/i.test(stem)) return;
  const options = getOptions(q);
  if (options.length !== 4 || value === answer || q.multiple) return;
  const values = new Map<string, string[]>();
  for (const [k, o] of options) {
    const text = typeof o === 'string' ? o : o?.text;
    if (!text || (typeof o !== 'string' && (o.img_url || Object.keys(o.figures || {}).length))) return;
    const v = matching ? pairs(text) : relation(text, assertion);
    if (!v) return;
    values.set(k, v);
  }
  const picked = values.get(value),
    expected = values.get(answer);
  if (!picked || !expected || new Set([...values.values()].map((x) => x.join(','))).size !== 4) return;
  const base = {
    id: 'comparison-' + (matching ? 'pairs' : assertion ? 'assertion' : 'statements') + '-' + value,
    match: value,
    reason: 'Concept' as const,
  };
  if (matching) {
    const letters = expected.shift()!;
    if ([...values.values()].some((v) => v !== expected && v[0] !== letters)) return;
    picked.shift();
    const wrong = expected.flatMap((s, i) =>
      picked[i] === s ? [] : [letters[i] + '–' + picked[i] + ' → ' + letters[i] + '–' + s],
    );
    const right = expected.flatMap((s, i) => (picked[i] === s ? [letters[i] + '–' + s] : []));
    return {
      ...base,
      type: 'Column pairing',
      title: 'Check the changed pairs',
      why: 'Your pairing → keyed pairing. ' + wrong.join(', ') + '.',
      fix:
        (right.length ? 'Keep ' + right.join(', ') + '. ' : '') +
        'Recheck the changed rows against List II. The complete mapping is ' +
        expected.map((v, i) => letters[i] + '–' + v).join(', ') +
        '.',
      tip: 'Start with the pair you can justify most easily. Eliminate choices that disagree with it.',
    };
  }
  const names = assertion ? ['Assertion', 'Reason'] : ['Statement I', 'Statement II'];
  const differences = names.flatMap((s, i) =>
    picked[i] === expected[i]
      ? []
      : [s + ' is marked ' + picked[i] + ' in your choice and ' + expected[i] + ' in the key.'],
  );
  const cause =
    expected[2] === 'yes'
      ? 'The reason explains the assertion.'
      : expected[2] === 'no'
        ? 'The reason does not explain the assertion.'
        : '';
  return {
    ...base,
    type: assertion ? 'Assertion and reason' : 'Statement comparison',
    title: differences.length
      ? 'Check ' + names.filter((s, i) => picked[i] !== expected[i]).join(' and ')
      : 'Both statements are true. Does one explain the other?',
    why: differences.join(' ') || 'Your choice agrees with both truth values. ' + cause,
    fix:
      names.map((s, i) => s + ' is ' + expected[i] + '.').join(' ') +
      (differences.length && cause ? ' ' + cause : ''),
    tip: assertion
      ? 'Test each claim independently. Only if both hold, try to derive the assertion from the reason.'
      : 'Write down a truth value for each statement before looking at the combinations.',
  };
}
