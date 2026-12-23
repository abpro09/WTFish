"use client";

import { useEffect, useState } from "react";

import type { PaperQuestion } from "./mockExam";

export type SavedQuestion = { question: PaperQuestion; tag: string };

const key = "wtfish.savedQuestions.v1";

function readSaved(): SavedQuestion[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((item) =>
      typeof item?.question?.bank?.id === "string" && typeof item.tag === "string") : [];
  } catch {
    return [];
  }
}

export function changeSaved(question: PaperQuestion, tag: string | null) {
  if (!question.bank) return;
  const raw=localStorage.getItem(key)
  const saved=readSaved()
  if(raw!==null){
    const original=JSON.parse(raw)
    if(!Array.isArray(original)||original.length!==saved.length)throw Error('Export damaged bookmarks before editing')
  }
  const index = saved.findIndex((entry) => entry.question.bank?.id === question.bank?.id);
  if (tag === null) {
    if (index !== -1) saved.splice(index, 1);
  } else if (index === -1) saved.unshift({ question, tag });
  else saved[index] = { question: saved[index].question, tag };
  localStorage.setItem(key, JSON.stringify(saved));
  window.dispatchEvent(new Event(key));
}

export function useSavedQuestions() {
  const [saved, setSaved] = useState<SavedQuestion[] | null>(null);
  useEffect(() => {
    function refresh() { setSaved(readSaved()); }
    refresh();
    window.addEventListener(key, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(key, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return saved;
}
