"use client";

import { useState } from "react";

import type { PaperQuestion } from "@/lib/mockExam";
import { changeSaved, useSavedQuestions } from "@/lib/savedQuestions";

export default function SaveQuestion({ question }: { question: PaperQuestion }) {
  const saved = useSavedQuestions();
  const entry = saved?.find(({ question: item }) => item.bank?.id === question.bank?.id);
  const [tag, setTag] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(false);
  const button = "rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100";

  function save(value: string | null) {
    try {
      changeSaved(question, value === null ? null : value.trim());
      setEditing(false);
      setTag(undefined);
      setError(false);
    } catch {
      setError(true);
    }
  }

  if (!question.bank || saved === null) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {editing ? (
        <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => {
          event.preventDefault();
          save(tag ?? entry?.tag ?? "");
        }}>
          <label className="sr-only" htmlFor="save-question-tag">Tag</label>
          <input id="save-question-tag" maxLength={40} value={tag ?? entry?.tag ?? ""} placeholder="e.g. Revise" onChange={(event) => setTag(event.target.value)} className="w-32 rounded-md border border-slate-400 bg-white px-2 py-1.5 text-sm text-slate-950" />
          <button type="submit" className={button}>Save</button>
          {entry && <button type="button" className={button} onClick={() => save(null)}>Remove</button>}
          <button type="button" className={button} onClick={() => { setEditing(false); setTag(undefined); }}>Cancel</button>
        </form>
      ) : (
        <button type="button" className={button} onClick={() => setEditing(true)}>
          {entry ? `Saved${entry.tag ? ` · ${entry.tag}` : ""}` : "Save question"}
        </button>
      )}
      {error && <span role="alert" className="text-xs text-red-700">Couldn’t save in this browser.</span>}
    </div>
  );
}
