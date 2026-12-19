"use client";

import Link from "next/link";
import { useState } from "react";

import ExamQuestion from "@/components/ExamQuestion";
import SaveQuestion from "@/components/SaveQuestion";
import { getOptions, isCompleteNumber, type PaperQuestion } from "@/lib/mockExam";
import { feedback, outcome, studyTip, topic } from "../lib/review";
import { formatAnswer, practiceAnswer } from "@/lib/practiceAnswer";

const button = "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40";

export default function PracticePaper({ title, questions, onBack }: {
  title: string;
  questions: PaperQuestion[];
  onBack?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, { value?: string; checked?: boolean; status?: string }>>({});
  const question = questions[index];
  const response = responses[index];
  const value = response?.value ?? "";
  const answer = practiceAnswer(question);
  const numeric = !getOptions(question).length;
  const integer = question.answer_format === "integer" || question.answer_format === "single_digit_integer";
  const badNumber = value !== "" && numeric && !isCompleteNumber(value);
  const badInteger = value !== "" && integer && isCompleteNumber(value) &&
    (!Number.isInteger(Number(value)) || (question.answer_format === "single_digit_integer" && (Number(value) < 0 || Number(value) > 9)));

  const invalid = response?.checked && badNumber;
  const invalidInteger = response?.checked && badInteger;
  const status = response?.status;
  const missed = questions.flatMap((_, i) => responses[i]?.status === "Incorrect" ? [i] : []);

  function update(next: { value?: string; checked?: boolean }) {
    setResponses((previous) => ({ ...previous, [index]: { ...previous[index], ...next, status: next.checked && !badNumber && !badInteger && value && answer?.kind !== "bonus" ? outcome(question, {saved:value}) : undefined } }));
  }

  return (
    <main className="min-h-dvh bg-slate-100 px-3 py-5 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {onBack ? <button type="button" className={button} onClick={onBack}>Back to saved questions</button> :
          <Link href="/paper-archive" className="text-sm font-semibold text-blue-800">Back to papers</Link>}
        <h1 className="mb-4 mt-3 text-xl font-bold sm:text-2xl">{title} · Practice</h1>
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">Question {index + 1} of {questions.length}</h2>
                {question.source && <p className="text-xs text-slate-600">{question.source}</p>}
                {question.bank?.chapter && <p className="text-xs font-medium text-blue-800">{question.bank.chapter}</p>}
              </div>
              <SaveQuestion key={question.bank?.id ?? index} question={question} />
            </div>
            <ExamQuestion revealAnswer={response?.checked && !invalid && !invalidInteger} key={index} question={question} value={value} invalid={invalid} onChange={(next) => update({ value: next, checked: false })} />
            {invalidInteger && <p role="alert" className="mt-2 text-sm text-red-800">Enter {question.answer_format === "single_digit_integer" ? "a single digit from 0 to 9" : "an integer"}.</p>}
            {response?.checked && !invalid && !invalidInteger && (
              <div role="status" data-state={status} className="wt-check mt-4 rounded-md bg-blue-50 p-3 text-sm font-semibold text-blue-950">
                {!answer ? "Answer key unavailable." : answer.kind === "bonus" ? formatAnswer(answer) : (
                  <>{value && (status === "Correct" ? "Correct. " : "Incorrect. ")}Answer: {formatAnswer(answer)}</>
                )}
                {status === "Incorrect" && <>
                  <p>{feedback(question, {saved:value})}</p>
                  <p>{studyTip(topic(question))}</p>
                </>}
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className={button} disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
              <button type="button" className={button} onClick={() => update({ checked: true })}>{value ? "Check answer" : "Show answer"}</button>
              <button type="button" className={button} disabled={index === questions.length - 1} onClick={() => setIndex(index + 1)}>Next</button>
            </div>
          </section>
          <aside aria-label="Question navigator" className="rounded-xl border border-slate-200 bg-white p-4 lg:sticky lg:top-4">
            {!!missed.length && <button className={button} onClick={() => {
              setIndex(missed.find(i => i > index) ?? missed[0]);
              window.scrollTo(0,0);
            }}>Review mistakes ({missed.length})</button>}
            <details open>
              <summary className="cursor-pointer text-sm font-bold">Questions</summary>
              <div className="mt-3 grid grid-cols-6 gap-1.5">
                {questions.map((entry, position) => (
                  <button data-state={responses[position]?.status} aria-label={['Question '+(position+1), responses[position]?.status].filter(Boolean).join(' · ')} key={entry.bank?.id ?? position} type="button" aria-current={index === position ? "step" : undefined}
                    className={`wt-check rounded border px-1 py-1.5 text-xs font-semibold ${index === position ? "border-blue-800 bg-blue-800 text-white" : "border-slate-300 text-slate-800 hover:bg-slate-100"}`}
                    onClick={() => setIndex(position)}>{position + 1}{responses[position]?.status === "Incorrect" ? " ×" : responses[position]?.status === "Correct" ? " ✓" : ""}</button>
                ))}
              </div>
            </details>
          </aside>
        </div>
      </div>
    </main>
  );
}
