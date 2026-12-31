"use client";
import {useEffect,useRef,useState} from 'react'
import type {PaperQuestion} from '../lib/mockExam'
import {borrow,paint} from '../lib/reader'
import './paperScan.css'

type Scan=NonNullable<PaperQuestion['scan']>
function Sheet({scan,context=false}:{scan:Scan;context?:boolean}){
  const box=useRef<HTMLDivElement>(null)
  const [state,set]=useState<'waiting'|'ready'|'failed'>('waiting')
  const [retry,again]=useState(0)
  useEffect(()=>{
    const el=box.current!
    let active=true,started=false
    const start=async()=>{
      if(!active||started)return
      started=true
      const ref=borrow(scan.file)
      try{
        const book=await ref.task
        const n=scan.page||1
        const pages=context?[n-1,n,n+1].filter(p=>p>=1&&p<=book.layout.pages!.length):scan.parts?.map(s=>s[0])||[n]
        const result=document.createDocumentFragment()
        for(const [i,p]of pages.entries()){
          if(!active)return
          const c=document.createElement('canvas')
          c.setAttribute('role','img')
          c.setAttribute('aria-label','Original question '+scan.number+', paper page '+p)
          const part=context?undefined:scan.parts?.[i]
          await paint(book,p,c,context?undefined:scan.slot,part?[part[1]/10000,part[2]/10000]:undefined)
          if(context){
            const label=document.createElement('small')
            label.textContent='Page '+p+(p===n?' · Current question':'')
            result.append(label)
          }
          result.append(c)
        }
        if(active){el.replaceChildren(result);set('ready')}
      }catch{if(active)set('failed')}
      finally{ref.release()}
    }
    const watch=new IntersectionObserver(list=>{
      if(list.some(r=>r.isIntersecting)){watch.disconnect();void start()}
    },{rootMargin:'300px'})
    watch.observe(el)
    return ()=>{active=false;watch.disconnect()}
  },[scan,context,retry])
  return <>
    {state==='waiting'&&<div role="status">Loading the original paper…</div>}
    {state==='failed'&&<div role="alert">The paper couldn’t load. Check your connection.
      <span role="button" tabIndex={0} onClick={()=>{set('waiting');again(v=>v+1)}}
        onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.currentTarget.click()}}}>Retry</span></div>}
    <div ref={box} className="scan-sheet"/>
  </>
}

export function PaperScan({scan,multiple}:{scan:Scan;multiple?:boolean}){
  const [context,expand]=useState(false)
  return <div className="scan-panel">
    <div className="scan-bar"><strong>Original Q{scan.number}</strong>
      <span>{!scan.page?'NTA · 30 July 2022':(+scan.file.slice(0,4)<2013?'IIT-JEE':'JEE Advanced')+' · '+scan.file.slice(0,4)+' · Paper '+scan.file.slice(-1)}</span>
    </div>
    <details className="scan-zoom"><summary>Zoom</summary></details>
    <Sheet scan={scan}/>
    {scan.page&&<details className="scan-context" onToggle={e=>expand(e.currentTarget.open)}>
      <summary>See passage and nearby pages</summary>
      {context&&<Sheet scan={scan} context/>}
    </details>}
    {scan.columns?<small>Match each row to one or more columns. Select every correct pair.</small>:multiple?<small>Select all correct options.</small>:null}
  </div>
}
