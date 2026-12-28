import { useState } from 'react';
import { detailOptions, diagnosis, lessonFor } from '../lib/diagnosis';
import { reasons, type Reason } from '../lib/review';
import type { PaperQuestion } from '../lib/mockExam';
import { pref, remember } from '../lib/learning';
import Formula from './Formula';
import './diagnosis.css';

export function Confidence({ value, change }: { value?: string; change: (s: string) => void }) {
  return (
    <label className="before-check">
      Confidence before checking
      <select
        aria-label="Confidence before checking"
        value={value || ''}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">Unrated</option>
        {['High', 'Medium', 'Low', 'Guess'].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
type Props = {
  q: PaperQuestion;
  value: string;
  reason?: Reason;
  decision?: string;
  detail?: string;
  onReason: (reason?: Reason, decision?: string, detail?: string) => void;
};
export function Diagnosis({ q, value, reason, decision, detail, onReason }: Props) {
  const hit = diagnosis(q, value),
    lesson = lessonFor(q);
  const [more, show] = useState(false);
  const options =
    (q.subject ? detailOptions[q.subject] + '|' : '') + 'Incomplete reasoning|Final answer reporting';
  return (
    <section className="diagnosis" aria-live="polite" aria-label="Mistake analysis">
      {hit ? (
        <>
          <small>Possible mistake</small>
          <h3>{hit.title}</h3>
          <p>{hit.why}</p>
          <details>
            <summary>How to fix it</summary>
            <p>{hit.fix}</p>
            <b>Remember</b>
            <p>{hit.tip || lesson?.tip}</p>
          </details>
          <div className="wt-tabs">
            <b>Was this your mistake?</b>
            <button
              aria-pressed={decision === 'Accepted'}
              onClick={() => onReason(hit.reason, 'Accepted')}
            >
              Yes
            </button>
            <button
              onClick={() => {
                show(true);
                onReason(undefined, 'Rejected');
              }}
            >
              Different reason
            </button>
            <button
              aria-pressed={decision === 'Not sure'}
              onClick={() => onReason(undefined, 'Not sure')}
            >
              Not sure
            </button>
          </div>
        </>
      ) : (
        <p>
          The answer alone can’t tell us what went wrong.{' '}
          {lesson
            ? 'Did you find ' + lesson.ask + '?'
            : q.multiple
              ? 'Did you check each option separately?'
              : 'Was it the method, the calculation or the wording?'}
        </p>
      )}
      {lesson?.options && (
        <details>
          <summary>Check each choice</summary>
          {Object.entries(lesson.options).map(([k, why]) => {
            const wanted = String(lesson.key).split(',').includes(k),
              picked = value.split(',').includes(k);
            return (
              <p key={k}>
                <b>
                  {k} ·{' '}
                  {picked
                    ? wanted
                      ? 'Correct selection'
                      : 'Extra selection'
                    : wanted
                      ? 'Missed'
                      : 'Correctly left out'}
                </b>{' '}
                · <Formula>{why}</Formula>
              </p>
            );
          })}
        </details>
      )}
      <div className="wt-tabs" role="group" aria-label="Reason for this mistake">
        {(Object.keys(reasons) as Reason[]).map((r) => (
          <button
            key={r}
            aria-pressed={reason === r}
            onClick={() =>
              onReason(reason === r ? undefined : r, reason === r ? undefined : 'Self-rated')
            }
          >
            {r}
          </button>
        ))}
      </div>
      {reason && (
        <p role="status">
          {reason} · {reasons[reason]}
        </p>
      )}
      {(reason || more) && (
        <label>
          Optional detail{' '}
          <select
            value={detail || ''}
            onChange={(e) =>
              onReason(
                reason || 'Other',
                decision === 'Accepted' ? decision : 'Self-rated',
                e.target.value,
              )
            }
          >
            <option value="">Choose a detail</option>
            {options.split('|').map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}
export function Structured({ q }: { q: PaperQuestion }) {
  const note = lessonFor(q)!;
  const [choice, set] = useState(() => pref('explain', 'Step by step'));
  const modes = [
    'Step by step',
    ...(note.quick ? ['Quick solution'] : []),
    ...(note.basics ? ['Explain from basics'] : []),
  ];
  const mode = modes.includes(choice) ? choice : modes[0];
  return (
    <div className="structured worked-steps">
      <h4>
        {note.concept} · {note.ask}
      </h4>
      {modes.length > 1 && (
        <div className="wt-tabs">
          {modes.map((m) => (
            <button
              key={m}
              aria-pressed={m === mode}
              onClick={() => {
                set(m);
                remember('explain', m);
              }}
            >
              {m}
            </button>
          ))}
        </div>
      )}
      {mode === 'Quick solution' ? (
        <p>
          <Formula>{note.quick!}</Formula>
        </p>
      ) : (
        <>
          {mode === 'Explain from basics' && <p>{note.basics}</p>}
          {note.given && <p>{note.given}</p>}
          <p>
            <Formula>{note.formula}</Formula>
          </p>
          <ol>
            {note.steps.map((step, i) => (
              <li key={i}>
                <Formula>{step}</Formula>
              </li>
            ))}
          </ol>
          {note.calculation && (
            <details>
              <summary>Show calculation</summary>
              {note.calculation.map((s) => (
                <p key={s}>
                  <Formula>{s}</Formula>
                </p>
              ))}
            </details>
          )}
        </>
      )}
      <details>
        <summary>Check the answer</summary>
        {note.options &&
          Object.entries(note.options).map(([k, v]) => (
            <p key={k}>
              <b>{k} </b>
              <Formula>{v}</Formula>
            </p>
          ))}
        {note.alternative && (
          <p>
            <b>Another method </b>
            <Formula>{note.alternative}</Formula>
          </p>
        )}
        <p>{note.check}</p>
        <p>{note.tip}</p>
        <small>{note.source}</small>
      </details>
    </div>
  );
}
export function Report({ q }: { q: PaperQuestion }) {
  const [kind, set] = useState('Incorrect answer key'),
    [comment, write] = useState('');
  const payload = {
    id: q.bank?.id,
    exam: q.bank?.exam,
    year: q.bank?.year,
    source: q.source,
    contentVersion: '2026-12-28.1',
    kind,
    comment,
  };
  return (
    <details className="issue">
      <summary>Report a problem</summary>
      <p>
        Download a local report to share with the maintainer. Nothing is sent automatically. Leave out
        personal details.
      </p>
      <label>
        Issue{' '}
        <select value={kind} onChange={(e) => set(e.target.value)}>
          {[
            'Incorrect answer key',
            'Incorrect solution',
            'Missing explanation',
            'Incorrect option',
            'Poor scan quality',
            'Incorrect mathematical rendering',
            'Incorrect chapter classification',
            'Incorrect difficulty',
            'Incorrect mistake diagnosis',
            'Broken external reference',
            'Other',
          ].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label>
        Optional comment
        <textarea maxLength={600} value={comment} onChange={(e) => write(e.target.value)} />
      </label>
      <button onClick={() => download('WTFish-report.json', payload)}>Download report</button>
    </details>
  );
}
export function download(name: string, data: unknown) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
