"use client";

import Link from "next/link";
import { Check, ChevronDown, ChevronLeft, Clock, LayoutGrid, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import ExamQuestion from "@/components/ExamQuestion";
import {Confidence} from './Diagnosis'
import {advancedScore,rule} from '../lib/advanced';
import {QuestionClock,Timing,useTiming} from './Timing';
import {Compare} from './Reports';
import {pref,remember} from '../lib/learning';
import {Share} from './StudyKit';
import {TopicPanel} from './TopicReview'
import {sessionResults,practiceSelection} from '../lib/topicReview'
import {ScoreChart} from './PaperCharts';
import {ResultForecast} from './Projection';
import {MistakeReview,type ReviewTools} from "./MistakeReview";
import {format} from "../lib/review";
import {practiceAnswer} from "@/lib/practiceAnswer";
import SaveQuestion from "@/components/SaveQuestion";
import {
  getOptions, getStatus, getSubject, isCompleteNumber, isTextOnly, scorePaper, statusLabels, subjects,
  type PaperQuestion, type QuestionStatus,
} from "@/lib/mockExam";

const button = "rounded-md border px-3.5 py-2.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-40";
const neutral = `${button} border-slate-300 bg-white text-slate-800 hover:bg-slate-100`;
const primary = `${button} border-blue-800 bg-blue-800 text-white hover:bg-blue-900`;
const statusColors: Record<QuestionStatus, string> = {
  answered: "border-green-800 bg-green-700 text-white",
  unanswered: "border-red-800 bg-red-700 text-white",
  unvisited: "border-slate-300 bg-white text-slate-700",
  review: "border-violet-800 bg-violet-700 text-white",
  answeredReview: "border-violet-800 bg-violet-700 text-white",
};
const statuses = Object.keys(statusLabels) as QuestionStatus[];

import type { Attempt } from "@/lib/studyLog";

function clockText(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
}

function StatusTile({ status, children }: { status: QuestionStatus; children: React.ReactNode }) {
  return (
    <span className={`relative grid h-8 w-9 place-items-center rounded-md border text-xs font-bold ${statusColors[status]}`}>
      {children}
      {status === "answeredReview" && (
        <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full border border-white bg-green-700 text-white">
          <Check aria-hidden="true" size={10} strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

export default function MockExam({
  title, questions: paper, minutes = 180, allowTextOnly = false, onBack, resume, onProgress, onRetry, storageWarning,onKeep,kept,reviewTools,
}: {
  reviewTools?: ReviewTools;
  onKeep?:()=>void; kept?:boolean;resume?: Attempt; onProgress?: (a: Attempt)=>void; onRetry?: ()=>void; storageWarning?: string;
  title: string;
  questions: PaperQuestion[];
  minutes?: number;
  allowTextOnly?: boolean;
  onBack?: () => void;
}) {
  const [dark,setDark]=useState(()=>{
    const choice=pref('examTheme','Auto'),theme=pref('theme','Dark');
    return choice==='Auto'?theme==='Dark'||(theme==='System'&&!matchMedia('(prefers-color-scheme: light)').matches):choice==='Dark';
  });
  const toggleTheme=()=>{remember('examTheme',dark?'Classic':'Dark');setDark(!dark)};
  const [textOnly, setTextOnly] = useState(false);
  const cleanQuestions = allowTextOnly ? paper.filter(isTextOnly) : [];
  const questions = textOnly ? cleanQuestions : paper;
  const ungraded=questions.filter(q=>!practiceAnswer(q)).length;const duration = minutes * 60;
  const [attempt, setAttempt] = useState<Attempt | null>(resume ?? null);
  const [remaining, setRemaining] = useState(resume ? Math.max(0,Math.ceil((resume.deadline-Date.now())/1000)) : duration);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);
  const questionPanel = useRef<HTMLElement>(null);
  const questionTime=useTiming(attempt,onProgress);
  const deadline = attempt?.deadline;
  const index = attempt?.index;
  const submitted = attempt?.submitted;

  useEffect(() => {
    if (deadline === undefined || submitted) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setAttempt((current) => current && !current.submitted
        ? { ...current, submitted: "timeout" } : current);
    };
    tick();
    const interval = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, submitted]);

  useEffect(() => {
    questionPanel.current?.scrollTo(0, 0);
  }, [index]);

  function update(change: (current: Attempt) => Attempt) {
    const now = Date.now();
    setAttempt((current) => {
      if (!current || current.submitted) return current;
      if (now >= current.deadline) return { ...current, submitted: "timeout" };
      return change(current);
    });
  }

  function goTo(current: Attempt, next: number) {
    return {
      ...current,
      index: next,
      invalid: false,
      responses: { ...current.responses, [next]: current.responses[next] ?? {} },
    };
  }

  function navigate(next: number) {
    setPaletteOpen(false);
    update((current) => goTo(current, next));
  }

  function saveAndNext(review: boolean) {
    update((current) => {
      const question = questions[current.index];
      const response = current.responses[current.index];
      const value = response?.draft?.trim();
      if (value && !getOptions(question).length && !isCompleteNumber(value)) {
        return { ...current, invalid: true };
      }
      const saved = { ...current, invalid: false, responses: {
        ...current.responses,
        [current.index]: { ...response,draft: value, saved: value || undefined, review },
      } };
      const next = questionOrder[Math.min(questionOrder.indexOf(current.index) + 1, questionOrder.length - 1)];
      return goTo(saved, next);
    });
  }

  const sectionIndices = subjects.map((subject) => questions.flatMap((question, position) =>
    getSubject(question) === subject ? [position] : []));
  const questionOrder = sectionIndices.flat();
  const activeSubjects = subjects.filter((_, i) => sectionIndices[i].length);

  if (!attempt) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 px-4 py-10 text-slate-900">
        <section className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <div className="wt-return">
            {onBack ? (
              <button type="button" className={neutral} onClick={onBack}>← Back to setup</button>
            ) : <Link href="/paper-archive" className="text-sm font-semibold text-slate-700 hover:text-blue-800">Back to papers</Link>}<Link href="/" className="text-sm font-bold text-blue-800">WTFish</Link></div>
          <h1 className="mt-5 text-2xl font-bold sm:text-3xl">{title}</h1>
          <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
            {[`${questions.length} available questions`, minutes === 180 ? "3 hours" : `${minutes} min`, activeSubjects.join(" · ")].map((item) => (
              <span key={item} className="rounded-md bg-blue-50 px-3 py-2 text-blue-900">{item}</span>
            ))}
          </div>
          <label className="reef-theme"><input type="checkbox" checked={dark} onChange={toggleTheme}/> Dark reading mode during test</label>
          <ul className="my-6 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            {onProgress && <li>{storageWarning || "This browser saves your test. The timer keeps running if you leave."}</li>}
            {advancedScore(questions,{})&&<li>Also scored by each original JEE Advanced section. For multi-correct questions, a proper subset earns one point per correct selection only when no wrong option is marked. Unanswered questions earn zero. The result includes a question-by-question breakdown of the original section rules.</li>}
            <li>Use Save &amp; Next or Mark for Review &amp; Next to save your response.</li>
            <li>Saved responses count even when marked for review. The test submits when time expires.</li>
            {ungraded>0 && <li className="font-semibold text-amber-800">{ungraded} ungraded. Dropped, bonus and unkeyed questions do not affect your score or mistakes.</li>}<li>Practice scoring uses exact answers, including all selected options. No partial credit. Correct +4, incorrect −1, unanswered 0.</li>
          </ul>
          {allowTextOnly && cleanQuestions.length > 0 && cleanQuestions.length < paper.length && (
            <label className="mb-5 flex cursor-pointer items-start gap-2 rounded-md border border-slate-200 p-3 text-sm text-slate-800">
              <input type="checkbox" className="mt-1 accent-blue-800" checked={textOnly} onChange={(event) => setTextOnly(event.target.checked)} />
              <span><strong>Text-only mock</strong><br />Use the {cleanQuestions.length} questions that work without diagrams or image options.</span>
            </label>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button className={primary} onClick={() => {
              const first = questionOrder[0];
              setAttempt({ index: first, deadline: Date.now() + duration * 1000, responses: { [first]: {} } });
            }}>Start test</button>
            {questions.every(q=>q.bank?.id)&&<Share ids={questions.map(q=>q.bank!.id)} minutes={minutes}/>}
            {onKeep&&<button className={neutral} disabled={kept||!!storageWarning} onClick={onKeep}>{kept?"Saved in My papers":"Save paper for later"}</button>}

          </div>
        </section>
      </main>
    );
  }

  if (attempt.submitted) {
    return <Results tools={reviewTools} title={title} questions={questions} attempt={attempt} onBack={onBack} onRestart={() => {
      if(onRetry)return onRetry();
      setRemaining(duration);
      setPaletteOpen(false);
      setAttempt(null);
    }} />;
  }

  const question = questions[attempt.index];
  const section=rule(question);
  const response = attempt.responses[attempt.index];
  const subject = getSubject(question);
  const statusByIndex = questions.map((_, position) => getStatus(attempt.responses[position]));
  const counts = { answered: 0, unanswered: 0, unvisited: 0, review: 0, answeredReview: 0 };
  statusByIndex.forEach((status) => counts[status]++);
  const answered = counts.answered + counts.answeredReview;
  const previous = questionOrder[questionOrder.indexOf(attempt.index) - 1];
  const hasDrafts = Object.values(attempt.responses).some((entry) =>
    (entry?.draft?.trim() ?? "") !== (entry?.saved ?? ""));
  const hasChanges = (response?.draft?.trim() ?? "") !== (response?.saved ?? "");

  return (
    <main data-exam={dark?"dark":"classic"} className="flex min-h-dvh flex-col bg-slate-100 text-slate-900 [color-scheme:light] lg:h-dvh">
      <header className="wt-timer-bar flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-[#142948] px-4 py-3 text-white sm:px-6">
        <div>
          <p className="text-xs font-semibold text-blue-200">WTFish {section&&questions.every(q=>rule(q))&&(' · Section '+section.section+' · +'+section.full+' / '+section.wrong+(section.partial?' · Partial credit':''))}</p>
          <h1 className="text-base font-bold sm:text-lg">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm sm:gap-6">
          {onProgress ? <button className="underline" onClick={onBack}>← Back · {storageWarning || "Timer continues"}</button> : <span className="inline-flex items-center gap-2 text-blue-100"><UserRound size={16} aria-hidden="true" /> Candidate <strong className="text-white">Guest</strong></span>}
          {document.fullscreenEnabled&&<button onClick={()=>{const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();action.catch(()=>{})}}>Toggle full screen</button>}
          <QuestionClock key={attempt.index} read={questionTime} initial={Math.floor((attempt.times?.[attempt.index]||0)/1000)}/>
          <span role="timer" aria-label="Time remaining" className={`inline-flex items-center gap-2 rounded-md px-3 py-2 font-mono font-semibold tabular-nums ${remaining <= 300 ? "bg-red-800" : "bg-[#233d61]"}`}>
            <Clock size={16} aria-hidden="true" /> Left {clockText(remaining)}
          </span>
        </div>
      </header>

      <nav aria-label="Subjects" className="flex flex-wrap gap-1 border-b border-slate-200 bg-white px-2 pt-1 sm:gap-2 sm:px-5">
        {subjects.map((name, subjectIndex) => {
          const positions = sectionIndices[subjectIndex];
          if (!positions.length) return null;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={subject === name}
              onClick={() => { if (subject !== name) navigate(positions[0]); }}
              className={`border-b-2 px-3 py-3 text-sm font-semibold disabled:opacity-40 sm:px-5 ${subject === name ? "border-blue-800 bg-blue-50 text-blue-900" : "border-transparent text-slate-600 hover:bg-slate-50"}`}
            >
              {name}
            </button>
          );
        })}
      </nav>

      <div className="grid flex-1 grid-cols-1 gap-3 p-3 sm:gap-4 sm:p-4 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="order-2 flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white lg:order-1 lg:min-h-0" aria-labelledby="question-heading">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-200 px-4 py-3 sm:px-6">
            <h2 id="question-heading" className="text-lg font-bold">Question {question.question_number}</h2>
            <button type="button" aria-pressed={dark} className="reef-toggle" onClick={toggleTheme}>{dark?'Classic':'Dark'} mode</button>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {format(question)}
            </span>
          </div>
          <article ref={questionPanel} className="min-w-0 flex-1 break-words px-4 py-5 sm:px-6 lg:overflow-y-auto">
            {(question.source || question.bank) && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                {question.source && <p className="text-xs font-medium text-slate-600">{question.source}</p>}
                <SaveQuestion key={question.bank?.id ?? attempt.index} question={question} />
              </div>
            )}
            <fieldset disabled={!practiceAnswer(question)} className="min-w-0">
            <ExamQuestion
              key={attempt.index}
              question={question}
              value={response?.draft ?? ""}
              invalid={attempt.invalid}
              onChange={(value) => update((current) => ({
                ...current,
                invalid: false,
                responses: { ...current.responses, [current.index]: { ...current.responses[current.index], draft: value } },
              }))}
            />
            </fieldset>
            <Confidence value={response?.confidence} change={confidence=>update(current=>({...current,responses:{...current.responses,[current.index]:{...current.responses[current.index],confidence,guessed:confidence==='Guess'}}}))}/>
          </article>
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 p-3 sm:px-4">
            <button type="button" className={`${neutral} inline-flex items-center gap-1`} disabled={previous === undefined} onClick={() => navigate(previous)}>
              <ChevronLeft aria-hidden="true" size={16} /> Previous
            </button>
            <button type="button" className={neutral} onClick={() => update((current) => ({
              ...current,
              invalid: false,
              responses: { ...current.responses, [current.index]: { review: current.responses[current.index]?.review } },
            }))}>Clear Response</button>
            <button type="button" className={`${button} border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100`} onClick={() => saveAndNext(true)}>Mark for Review &amp; Next</button>
            <button type="button" className={`${primary} sm:ml-auto`} onClick={() => saveAndNext(false)}>Save &amp; Next</button>
            <button type="button" className={`${neutral} lg:hidden`} onClick={() => confirmation.current?.showModal()}>Submit Test</button>
            <p aria-live="polite" className="min-h-4 basis-full text-xs text-slate-600">
              {hasChanges ? "Response changed. Save it before submitting." : response?.review ? "Marked for review." : response?.saved ? "Response saved." : ""}
            </p>
          </div>
        </section>

        <aside className="order-1 flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white lg:order-2" aria-label="Question navigator">
          <button type="button" aria-expanded={paletteOpen} aria-controls="question-navigator" onClick={() => setPaletteOpen((open) => !open)} className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold lg:hidden">
            <span className="inline-flex items-center gap-2"><LayoutGrid size={16} aria-hidden="true" /> Question navigator</span>
            <span className="ml-auto text-xs text-slate-600">{answered}/{questions.length} saved</span>
            <ChevronDown size={16} aria-hidden="true" className={paletteOpen ? "rotate-180" : ""} />
          </button>
          <div id="question-navigator" className={`${paletteOpen ? "block" : "hidden"} min-h-0 flex-1 lg:flex lg:flex-col`}>
            <div className="border-y border-slate-200 px-4 py-4 lg:border-t-0">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-bold">Test progress</h2>
                <span className="text-xs font-semibold text-slate-600">{answered} / {questions.length} saved</span>
              </div>
              <progress aria-label="Saved responses" className="mt-2 block h-2 w-full overflow-hidden rounded-full accent-blue-800 [&::-moz-progress-bar]:bg-blue-800 [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-blue-800" value={answered} max={questions.length} />
              <ul className="mt-4 grid gap-2">
                {statuses.map((status) => (
                  <li key={status} className="flex items-center gap-3 text-xs font-medium text-slate-700">
                    <StatusTile status={status}>{counts[status]}</StatusTile>
                    {statusLabels[status]}
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-h-0 flex-1 px-4 py-4 lg:overflow-y-auto">
              <h2 className="mb-3 text-sm font-bold">{subject} question palette</h2>
              <div className="grid grid-cols-5 justify-items-start gap-y-3 sm:grid-cols-8 lg:grid-cols-5">
                {sectionIndices[subjects.indexOf(subject)].map((position) => {
                  const status = statusByIndex[position];
                  const number = questions[position].question_number;
                  return (
                    <button
                      key={position}
                      type="button"
                      aria-label={`Question ${number}, ${statusLabels[status]}`}
                      aria-current={position === attempt.index ? "step" : undefined}
                      className={`rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${position === attempt.index ? "ring-2 ring-blue-800 ring-offset-2" : ""}`}
                      onClick={() => navigate(position)}
                    >
                      <StatusTile status={status}>{number}</StatusTile>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="mt-auto hidden border-t border-slate-200 p-3 lg:block">
            <button type="button" className={`${primary} w-full`} onClick={() => confirmation.current?.showModal()}>
              Submit Test
            </button>
          </div>
        </aside>
      </div>

      <dialog ref={confirmation} aria-labelledby="submit-heading" className="w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50">
        <h2 id="submit-heading" className="text-lg font-bold">Submit this test?</h2>
        <p className="mt-2 text-sm text-slate-700">{answered} saved · {questions.length - answered} unanswered</p>
        <p className="mt-3 text-sm text-slate-700">
          {hasDrafts ? "Only saved responses will count. Return to the test to save any changes." : "Your saved responses will be graded and the test will end."}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className={neutral} onClick={() => confirmation.current?.close()}>Keep working</button>
          <button type="button" className={primary} onClick={() => {
            confirmation.current?.close();
            update((current) => ({ ...current, submitted: "manual" }));
          }}>Submit and view score</button>
        </div>
      </dialog>
    </main>
  );
}

function Results({ title, questions, attempt, onRestart, onBack, tools }: {
  tools?: ReviewTools;
  title: string;
  questions: PaperQuestion[];
  attempt: Attempt;
  onRestart: () => void;
  onBack?: () => void;
}) {
  const { total, bySubject } = scorePaper(questions, attempt.responses);
  const adv=advancedScore(questions,attempt.responses);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>window.scrollTo(0,0))
    return ()=>cancelAnimationFrame(frame)
  },[])
  const reviewed=sessionResults(questions,attempt,tools?.entry)
  const list=[...reviewed.values()]
  const wrong=practiceSelection(list,'Incorrect'),skips=practiceSelection(list,'Skipped')
  const omitted=tools?.entry?.practice&&!tools.entry.practice.finished?total.skipped-skips.length:0
  return (
    <main className="wt-results min-h-screen bg-slate-100 px-4 py-10 text-slate-900">
      <section className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="wt-return">
          {onBack ? <button type="button" className={neutral} onClick={onBack}>← Back</button> : <Link href="/paper-archive" className={neutral}>Back to papers</Link>}<p className="text-sm font-semibold text-blue-800">{title}</p></div>
        <h1 className="result-heading">{tools?.entry?.practice?'Practice results':'Test results'}
          <button type="button" className={neutral} onClick={onRestart}>{tools?.entry?.practice?'Practise again':'Retake test'}</button>
        </h1>
        {tools?.warning&&<p role="alert">{tools.warning}</p>}
        {tools?.entry?.practice&&<p>{tools.entry.practice.finished?'First checked answers · Untimed':'In progress · Unanswered questions stay separate until you finish'}</p>}
        {attempt.submitted==="timeout"&&<p>Time expired. Your saved responses were submitted automatically.</p>}
        {tools?.entry?.score!==undefined&&tools.entry.score!==total.score&&<p>Original practice score · {tools.entry.score}/{tools.entry.maxScore}. The current key gives a different result.</p>}
        <ScoreChart questions={questions} attempt={tools?.entry?.result||attempt} pending={omitted}
          review={tools?(state,subject)=>{
            const rows=practiceSelection(list.filter(r=>!subject||tools.bank.get(r.id)?.question.subject===subject),state)
            if(rows.length)tools.view({label:subject||((state==='Incorrect'?'Wrong':state)+' questions'),rows})
          }:undefined}/>
        {tools&&!!list.length&&<div className="tr-fast">
          {!!wrong.length&&<button className="tr-primary" onClick={()=>tools.view({label:'Wrong answers',rows:wrong})}>Review {wrong.length} wrong</button>}
          {!!skips.length&&<button onClick={()=>tools.view({label:'Skipped questions',rows:skips})}>Review {skips.length} skipped</button>}
          <button onClick={()=>tools.view({label:'All answers',rows:list})}>All {list.length} answers</button>
        </div>}
        {tools&&<TopicPanel session results={reviewed} bank={tools.bank} view={tools.view}/>}
        {tools?.entry&&<ResultForecast entry={tools.entry} bank={tools.bank} score={total.score} max={total.maxScore}/>}
        <details className="paper-fold"><summary>Scoring, time and question details</summary>
        {adv&&<section className="advanced-score">
          <h2>JEE Advanced · Section marking</h2><b>{adv.score} / {adv.max}</b>
          <p>{adv.partial} marks from partial credit · {adv.negative} penalty marks. Based on the questions included. The practice breakdown below counts exact answers separately.</p>
          <details><summary>Marks per question</summary>
            {questions.map((q,i)=><p key={i}>Q{i+1} · {q.subject} · Section {rule(q)!.section} · {adv.points[i]===null?'Ungraded':adv.points[i]+' / '+rule(q)!.full}</p>)}
          </details>
        </section>}
        <p>Practice score · {total.score} / {total.maxScore}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Score breakdown by subject</caption>
            <thead className="bg-slate-100">
              <tr>{["Subject", "Correct", "Incorrect", "Unanswered", "Ungraded", "Score"].map((label) => (
                <th key={label} scope="col" className="whitespace-nowrap px-2 py-3">{label}</th>
              ))}</tr>
            </thead>
            <tbody>
              {[...subjects.filter((name) => questions.some((question) => getSubject(question) === name)).map((name) => ({ name, result: bySubject[name] })), { name: "Total", result: total }].map(({ name, result }) => (
                <tr key={name} className="border-b border-slate-200">
                  <th scope="row" className="px-2 py-3 whitespace-nowrap">{name}</th>
                  <td className="px-2">{result.correct}</td>
                  <td className="px-2">{result.incorrect}</td>
                  <td className="px-2">{result.skipped}</td>
                  <td className="px-2">{result.ungraded}</td>
                  <td className="whitespace-nowrap px-2">{result.score} / {result.maxScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {tools?.entry&&!tools.entry.practice&&<Compare entry={tools.entry}/>}
        {tools?.entry?.result&&!tools.entry.practice&&<Timing attempt={tools.entry.result} minutes={tools.entry.minutes||180} questions={questions}/>}
        <p className="my-4 text-xs leading-5 text-slate-600">
          Correct +4, incorrect −1, unanswered 0. The maximum reflects available questions with answer keys.
        </p>
        </details>
        <MistakeReview questions={questions} attempt={attempt} tools={tools}/>
      </section>
    </main>
  );
}
