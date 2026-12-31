"use client";

import "katex/dist/katex.min.css";
import {PaperScan} from './PaperScan';
import Latex from "./Formula";
import { Fragment, useId, useMemo } from "react";
import { parseMatching, type MatchTable } from "../lib/matching";
import {guide} from '../lib/presentation';
import { choiceNote } from "../lib/review";
import { QuestionStatus } from "./QuestionStatus";
import { practiceAnswer } from "../lib/practiceAnswer";
import "./matching.css";

import { getOptions, type PaperQuestion, type QuestionContent } from "@/lib/mockExam";
import { NumericalBox } from "./NumericalBox";

type ExamQuestionProps = {
  question: PaperQuestion;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  revealAnswer?: boolean;
};

function Picture({ src, alt }: { src: string; alt: string }) {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:png|webp|jpg|jpeg|gif|svg)$/i.test(src)) return <span>Image unavailable in this saved version.</span>;
  // eslint-disable-next-line @next/next/no-img-element -- Figures already use exam-paper dimensions.
  return <img src={process.env.NEXT_PUBLIC_WTFISH_STATIC==='1'?'.'+src:src} alt={alt} loading="lazy" className="my-2 h-auto max-w-full object-contain" />;
}

function Content({ content, alt, inline }: { content: QuestionContent; alt: string; inline?: boolean }) {
  const parts = (content.text ?? "").split(/\[((?:P?FIG)_[A-Z0-9]+)\]/g);
  return (
    <>
      <span className={inline ? "match-text" : "block overflow-x-auto whitespace-pre-wrap break-words leading-8"}>
        {parts.map((part, index) => (
          <Fragment key={index}>
            {index % 2 === 1 ? (
              content.figures?.[part] ? <Picture src={content.figures[part]} alt={`${alt} (${part})`} /> : <span>[Figure unavailable]</span>
            ) : part && <Latex>{part.replace(/\$\$([\s\S]*?)\$\$/g, "\\($1\\)")}</Latex>}
          </Fragment>
        ))}
      </span>
      {content.img_url && <Picture src={content.img_url} alt={alt} />}
    </>
  );
}

function MatchingLists({ table, content, alt }: { table: MatchTable; content: QuestionContent; alt: string }) {
  const render = (text: string, inline = false) =>
    <Content content={{text, figures: content.figures, img_url: null}} alt={alt} inline={inline} />;
  return <>
    {table.before && render(table.before)}
    <div className="match-scroll" role="region" aria-label="Matching lists" tabIndex={0}>
      <table className="match-table" data-columns={table.headings.length}>
        <thead><tr>
          {table.headings.map((title, i) => <th key={i} scope="col">{render(title, true)}</th>)}
        </tr></thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.map((entry, j) => (
                <td key={j}>
                  {entry && <div className="match-cell">
                    {entry.label && <span className="match-label">{entry.label}</span>}
                    {render(entry.text, true)}
                  </div>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {table.after && render(table.after)}
    {content.img_url && <Picture src={content.img_url} alt={alt} />}
  </>;
}

// Display the keyed choice verbatim. Never infer a solution from table positions.
function MatchExplanation({ question }: { question: PaperQuestion }) {
  const answer = practiceAnswer(question);
  if (answer?.kind !== 'option') return null;
  const choices = getOptions(question).filter(([key]) => answer.value.includes(key));
  if (!choices.length) return null;
  return (
    <section className="match-explanation" aria-label="Explanation">
      <strong>Correct matches</strong>
      {choices.map(([key, choice]) => (
        <div key={key}>
          <b>{key}.</b>
          <Content content={typeof choice === 'string' ? {text: choice, img_url: null} : choice} alt="Correct matches" />
        </div>
      ))}
    </section>
  );
}

export default function ExamQuestion({ question, value, onChange, invalid, revealAnswer }: ExamQuestionProps) {
  const lesson=guide(question);
  const content=lesson.stem?{text:lesson.stem,img_url:null}:question.question_value;
  const match = useMemo(() => parseMatching(content.text), [content.text]);
  const alt = 'Diagram for question ' + question.question_number;
  const original=getOptions(question);
  const options=original.map(([key,choice],i)=>[key,lesson.options?.[i]??choice] as const);
  const group = `question-${question.question_number}-${useId()}`;
  const selected = value.split(",");
  const answer = revealAnswer ? practiceAnswer(question) : undefined;
  function selectOption(key: string) {
    if (!question.multiple) {
      onChange(key);
      return;
    }
    const next = selected.includes(key) ? selected.filter((choice) => choice !== key) : [...selected, key];
    onChange(options.map(([choice]) => choice).filter((choice) => next.includes(choice)).join(","));
  }

  return (
    <div className="text-slate-900">
      <QuestionStatus q={question} reveal={revealAnswer}/>
      {question.scan?<PaperScan key={question.qid} scan={question.scan} multiple={question.multiple}/>:match && "rows" in match
        ? <MatchingLists table={match} content={content} alt={alt} />
        : <Content content={content} alt={alt} />}
      {lesson.stem&&<details className="original-scan">
        <summary>Original scan</summary>
        <Content content={question.question_value} alt="Original question scan"/>
        {original.map(([k,o],i)=><div key={k}><b>{k}.</b><Content content={typeof o==='string'?{text:o,img_url:null}:o} alt={'Scanned option '+k+' · '+lesson.options?.[i]}/></div>)}
      </details>}
      {options.length ? (
        <fieldset className={question.scan?"scan-choices scan-grid"+(question.scan.columns?.length||0):"mt-6 min-w-0 space-y-3"}>
          <legend className="sr-only">{question.multiple ? "Select all correct options" : "Choose one answer"}</legend>
          {options.map(([key, option]) => {
            const note = choiceNote(answer, key, selected.includes(key));
            return (
            <label
              key={key}
              data-choice={note ? (note.startsWith("Your") ? "wrong" : "right") : undefined}
              className={question.scan?undefined:`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 ${selected.includes(key) ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}
            >
              <input
                type={question.multiple ? "checkbox" : "radio"}
                name={group}
                value={key}
                checked={selected.includes(key)}
                onChange={() => selectOption(key)}
                className={question.scan?undefined:"mt-2 h-4 w-4 shrink-0 accent-blue-700"}
              />
              {question.scan?<span>{key}</span>:<span className="mt-1 shrink-0 text-sm font-semibold text-slate-700">{key}.</span>}
              {!question.scan&&<span className="min-w-0 flex-1">
                {note && <strong className="choice-note">{note}</strong>}
                <Content content={typeof option === "string" ? { text: option, img_url: null } : option} alt={`Option ${key} diagram`} />
              </span>}
            </label>
          );})}
        </fieldset>
      ) : (
        <NumericalBox id={`${group}-answer`} value={value} onChange={onChange} invalid={invalid} />
      )}
      {match && revealAnswer && <MatchExplanation question={question} />}
    </div>
  );
}
