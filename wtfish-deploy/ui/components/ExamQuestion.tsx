"use client";

import "katex/dist/katex.min.css";
import Latex from "./Formula";
import { Fragment } from "react";

import { getOptions, type PaperQuestion, type QuestionContent } from "@/lib/mockExam";
import { NumericalBox } from "./NumericalBox";

type ExamQuestionProps = {
  question: PaperQuestion;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
};

function Picture({ src, alt }: { src: string; alt: string }) {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:png|webp|jpg|jpeg|gif|svg)$/i.test(src)) return <span>Image unavailable in this saved version.</span>;
  // eslint-disable-next-line @next/next/no-img-element -- Figures already use exam-paper dimensions.
  return <img src={process.env.NEXT_PUBLIC_WTFISH_STATIC==='1'?'.'+src:src} alt={alt} loading="lazy" className="my-2 h-auto max-w-full object-contain" />;
}

function Content({ content, alt }: { content: QuestionContent; alt: string }) {
  const parts = (content.text ?? "").split(/\[((?:P?FIG)_[A-Z0-9]+)\]/g);
  return (
    <>
      <span className="block overflow-x-auto whitespace-pre-wrap break-words leading-8">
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

export default function ExamQuestion({ question, value, onChange, invalid }: ExamQuestionProps) {
  const options = getOptions(question);
  const group = `question-${question.question_number}`;
  const selected = value.split(",");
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
      <Content content={question.question_value} alt={`Diagram for question ${question.question_number}`} />
      {options.length ? (
        <fieldset className="mt-6 min-w-0 space-y-3">
          <legend className="sr-only">{question.multiple ? "Select all correct options" : "Choose one answer"}</legend>
          {options.map(([key, option]) => (
            <label
              key={key}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 ${selected.includes(key) ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}
            >
              <input
                type={question.multiple ? "checkbox" : "radio"}
                name={group}
                value={key}
                checked={selected.includes(key)}
                onChange={() => selectOption(key)}
                className="mt-2 h-4 w-4 shrink-0 accent-blue-700"
              />
              <span className="mt-1 shrink-0 text-sm font-semibold text-slate-700">{key}.</span>
              <span className="min-w-0 flex-1">
                <Content content={typeof option === "string" ? { text: option, img_url: null } : option} alt={`Option ${key} diagram`} />
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <NumericalBox id={`${group}-answer`} value={value} onChange={onChange} invalid={invalid} />
      )}
    </div>
  );
}
