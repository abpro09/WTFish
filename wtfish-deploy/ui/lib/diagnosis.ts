import { relationship } from './relationships';
import concerns from './concerns.json';
import data from './lessons.json';
import { scoringKey, matchesAnswer, isCompleteNumber, type PaperQuestion } from './mockExam';
import type { Reason } from './review';
export type Rule = {
  id: string;
  match: number | string;
  type: string;
  reason: Reason;
  title: string;
  why: string;
  fix: string;
  tip?: string;
};
export type Lesson = {
  key: number | string;
  concept: string;
  ask: string;
  formula: string;
  steps: string[];
  check: string;
  tip: string;
  rules: Rule[];
  status: string;
  source: string;
  enhance?: boolean;
  stem?: string;
  choices?: Record<string, string>;
  hints?: string[];
  options?: Record<string, string>;
  alternative?: string;
  given?: string;
  quick?: string;
  basics?: string;
  calculation?: string[];
};
const notes = data as Record<string, Lesson>;
export function lessonFor(q: PaperQuestion) {
  const key = scoringKey(q),
    id = q.bank?.id;
  const n = id && Object.hasOwn(notes, id) ? notes[id] : undefined;
  if (n?.status === 'checked' && key && matchesAnswer(key, String(n.key))) return n;
}
export function matchRules(value: string, rules: Rule[]) {
  const hits = rules.filter((r) =>
    typeof r.match === 'number'
      ? isCompleteNumber(value) && Number(value) === r.match
      : r.match === value,
  );
  return hits.length === 1 ? hits[0] : undefined;
}
export function diagnosis(q: PaperQuestion, value?: string) {
  const key = scoringKey(q);
  if (!key || !value?.trim() || matchesAnswer(key, value)) return;
  const n = lessonFor(q);
  const id = q.bank?.id;
  if (id && Object.hasOwn(concerns, id)) return;
  if (n) {
    const hit = matchRules(key.kind === 'option' ? value.split(',').sort().join(',') : value, n.rules);
    if (hit) return hit;
  }
  if (key.kind === 'option' && key.value.length === 1) return relationship(q, value, key.value[0]);
}
export const detailOptions = {
  Physics:
    'Free-body diagram|Sign convention|Vector direction|Units|Reference frame|Conservation law|Radius or diameter|Angular or linear|Series or parallel|Boundary condition|Approximation|Dimensions|Energy expression|Graph',
  Chemistry:
    'Oxidation state|Stoichiometric coefficient|Limiting reagent|Moles or molecules|Molecular formula|Reaction mechanism|Reagent|Periodic trend|Electronic configuration|Stereochemistry|Equilibrium|Concentration unit|Thermodynamic sign|Fact recall',
  Mathematics:
    'Algebra|Missing root|Extraneous root|Domain|Inequality reversal|Differentiation|Integration|Constant of integration|Limits|Quadrant|Branch|Counting|Overcounting or undercounting|Conditional probability|Substitution|Vector operation',
};
