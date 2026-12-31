"use client";

import SiteNav from "../../components/SiteNav";
import { useMemo,useState } from "react";
import {useSolo} from '../../lib/solo'
import {latestResults} from '../../lib/topicReview'
import {type Log,key,readLog} from '../../lib/studyLog'
import type {TaggedQuestion} from '../../components/ChapterTestBuilder'
import {ReviewDeck,type Deck} from '../../components/TopicReview'

import PracticePaper from "@/components/PracticePaper";
import { type PaperQuestion } from "@/lib/mockExam";
import { useSavedQuestions } from "@/lib/savedQuestions";

export default function SavedQuestionsPage() {
  const saved = useSavedQuestions();
  const {log}=useSolo()
  const [deck,view]=useState<Deck>()
  const [drill,openDrill]=useState<TaggedQuestion>()
  const [history]=useState<Log>(()=>{try{return readLog(localStorage.getItem(key))}catch{return {history:[]}}})
  const bank=useMemo(()=>{
    const rows=(window as Window & {bank?:TaggedQuestion[]}).bank||[]
    const all=new Map(rows.map(row=>[row.id,row]))
    for(const {question:q} of saved||[]){
      if(!q.bank||all.has(q.bank.id))continue
      all.set(q.bank.id,{id:q.bank.id,paper:q.source||'Saved',chapter:q.bank.chapter||'',exam:q.bank.exam,question:q} as TaggedQuestion)
    }
    return all
  },[saved])
  const results=useMemo(()=>latestResults(log,[...history.history,...(history.practicePapers||[])],bank),[log,history,bank])
  const [tag, setTag] = useState("");
  const [practice, setPractice] = useState<PaperQuestion[]>();
  const tags = Array.from(new Set(saved?.map((item) => item.tag).filter(Boolean))).sort();
  const entries = saved?.filter((item) => !tag || item.tag === tag) ?? [];

  if (practice?.length) {
    return <><PracticePaper title="Saved questions" questions={practice} all={bank} tests={history.history}
      results={results} view={view} follow={row=>openDrill(row)} onBack={() => {
      setPractice(undefined);
      if (!tags.includes(tag)) setTag("");
    }} />
    {deck&&<ReviewDeck deck={deck} bank={bank} results={results} close={()=>view(undefined)} retry={openDrill}/>}
    {drill&&<PracticePaper title="Quick practice" quick review all={bank} questions={[drill.question]} tests={history.history} onBack={()=>openDrill(undefined)}/>}</>
  }

  function practiseShuffled() {
    const questions = entries.map((item) => item.question);
    for (let i = questions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [questions[i], questions[j]] = [questions[j], questions[i]];
    }
    setPractice(questions);
  }

  return (
    <main className="saved-page min-h-screen text-zinc-100">
      <div className="frame">
        <SiteNav/><div className="saved-content">
        <h1 className="mt-5 text-3xl font-bold">Saved questions</h1>
        <p className="mt-2 text-sm text-zinc-300">Questions and tags are saved in this browser.</p>
        {saved === null ? <p role="status" className="mt-4">Loading saved questions…</p> : saved.length ? (
          <>
            <div className="my-5 flex flex-wrap items-center gap-3">
              <label htmlFor="saved-tag" className="text-sm font-semibold">Filter by tag</label>
              <select id="saved-tag" value={tag} onChange={(event) => setTag(event.target.value)} className="rounded border border-white/20 bg-[#191424] px-3 py-2 text-sm [color-scheme:dark]">
                <option value="">All tags</option>
                {tags.map((name) => <option key={name}>{name}</option>)}
              </select>
              <button type="button" disabled={!entries.length} onClick={practiseShuffled} className="rounded bg-violet-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Shuffle and practise</button>
            </div>
            <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
              {entries.map(({ question, tag: personalTag }) => (
                <li key={question.bank?.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                  <div>
                    <p>{question.source}</p>
                    {(personalTag || question.bank?.chapter) && <p className="mt-1 text-xs text-violet-300">{[personalTag, question.bank?.chapter].filter(Boolean).join(" · ")}</p>}
                  </div>
                  <button type="button" onClick={() => setPractice([question])} className="font-semibold text-violet-300 hover:underline">Practise</button>
                </li>
              ))}
            </ul>
          </>
        ) : <div className="saved-empty"><h2>Your revision list is empty</h2><p>Choose <strong>Save question</strong> during practice to keep a PYQ here.</p><a href="#/practice">Practice by chapter →</a></div>}
      </div></div>
    </main>
  );
}
