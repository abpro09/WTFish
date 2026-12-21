"use client";
import {useEffect,useRef} from 'react';
import {ArrowLeft,Fish,Bookmark,Menu,BookOpen,Library,Timer,ChartNoAxesColumn,Layers,GraduationCap,House} from 'lucide-react';
import Link from 'next/link';
import {Appearance} from './StudyKit';
import {labs} from './Learning';
import QuickFind from './QuickFind';
import type {TaggedQuestion} from './ChapterTestBuilder';
import './practice.css';

const destinations=[
  ['Home','/',House,5],['Practice','/practice',BookOpen,4],['Question bank','/pyqs',Library,1],
  ['Papers','/paper-archive',Layers,3],['Build a test','/build-test',Timer,0],['Progress','/progress',ChartNoAxesColumn,2],
  ['Saved questions','/saved-questions',Bookmark,6],
] as const;
export default function SiteNav({tab=6,items,go}:{tab?:number;items?:TaggedQuestion[];go?:(index:number)=>void}){
  const menu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    function outside(e:Event){if(menu.current&&!menu.current.contains(e.target as Node))menu.current.open=false}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside)};
  },[]);
  function dest(i:number,compact=false){
    const [name,href,Icon,target]=destinations[i];
    const label=compact&&i===2?'Bank':name;
    const active=target===tab?'page' as const:undefined;
    const accessible=i===3?'Papers & mix':name;
    const inner=<>{compact&&<Icon size={19}/>}<span>{label}</span></>;
    return go&&target!==5?<button key={i} aria-label={accessible} type="button" aria-current={active} onClick={()=>{
      if(tab!==target)go(target);else scrollTo(0,0);
    }}>{inner}</button>:<Link key={i} aria-label={accessible} aria-current={active} href={href}>{inner}</Link>;
  }
  return <>
    <nav className="wt-nav" aria-label="Main navigation">
      {tab!==5&&<button aria-label="Back" className="wt-back" onClick={()=>{
        if(window.history.state?.wtFrom)window.history.back();
        else window.location.hash='/';
      }}><ArrowLeft size={17}/><span>Back</span></button>}
      <Link href="/" className="brand">
        <svg width="35" height="32" viewBox="0 0 40 36" fill="currentColor" aria-hidden="true">
          <path d="M1 8q6 0 12 6C22 3 32 6 39 17 30 28 20 29 13 21 9 25 5 27 1 27q1-6 5-10Q2 14 1 8Z"/>
          <path d="M16 11q4-8 13-8l-3 5M19 25l9 1-6 5Z"/>
          <circle cx="30" cy="15" r="2.2" fill="#07252f"/>
          <path d="M10 16q7 7 14-1" fill="none" stroke="#07252f" strokeWidth="2.2" strokeLinecap="round"/>
        </svg>WTFish
      </Link>
      <div className="nav-wide">{[0,1,2,3,4,5].map(i=>dest(i))}</div>
      <QuickFind items={items}/>
      <Link href="/saved-questions" className="nav-saved" aria-label="Saved questions" title="Saved questions" aria-current={tab===6?'page':undefined}><Bookmark size={19}/></Link>
      <details ref={menu} onKeyDown={e=>{
        if(e.key==='Escape'&&menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus()}
      }}>
        <summary aria-label="Menu"><Menu size={21}/></summary>
        <div className="wt-dropdown" onClick={()=>{if(menu.current)menu.current.open=false}}>
          <small>Study</small>
          {destinations.map(([text,href,Icon,target])=><Link aria-current={tab===target?'page':undefined} key={text} href={href}><Icon size={17}/>{text}</Link>)}
          {labs.map(([name,path,Icon],i)=><Link key={path} aria-current={tab===7+i?'page':undefined} href={'/'+path}><Icon size={17}/>{name}</Link>)}
          <div onClick={e=>e.stopPropagation()}><Appearance/></div>
          <small>Guides</small>
          <a href="/jee-main-pyqs"><GraduationCap size={17}/>JEE Main</a>
          <a href="/jee-advanced-pyqs"><GraduationCap size={17}/>JEE Advanced</a>
          <a href="/chapter-wise-jee-pyqs"><Library size={17}/>Chapter-wise PYQs</a>
          <a href="/jee-mock-tests"><Timer size={17}/>Mock tests</a>
          <a href="/about"><Fish size={17}/>About WTFish</a>
        </div>
      </details>
    </nav>
    <nav className="nav-pocket" aria-label="Quick navigation">{[0,1,2,3,5].map(i=>dest(i,true))}</nav>
  </>
}
