"use client";
import {useEffect,useRef} from 'react';
import {ArrowLeft,Fish,Bookmark,Menu,BookOpen,Library,Timer,ChartNoAxesColumn,Layers,GraduationCap,House} from 'lucide-react';
import Link from 'next/link';
import './practice.css';

const destinations=[
  ['Study room','/',House],['Practice','/practice',BookOpen],['Question bank','/pyqs',Library],
  ['Build a test','/build-test',Timer],['Papers & mix','/paper-archive',Layers],['My progress','/progress',ChartNoAxesColumn],
  ['Saved questions','/saved-questions',Bookmark],
] as const;
export default function SiteNav({home=false}:{home?:boolean}){
  const menu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    function outside(e:Event){if(menu.current&&!menu.current.contains(e.target as Node))menu.current.open=false}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside)};
  },[]);
  return <nav className="wt-nav" aria-label="Main navigation">
    {!home&&<button className="wt-back" onClick={()=>{
      if(window.history.state?.wtFrom)window.history.back();
      else window.location.hash='/';
    }}><ArrowLeft size={16}/> Back</button>}
    <Link href="/" className="brand"><Fish/> WTFish</Link>
    <Link href="/practice" className="wt-quick"><BookOpen size={16}/> Practice</Link>
    <Link href="/saved-questions" aria-label="Saved questions"><Bookmark size={16}/><span>Saved</span></Link>
    <details ref={menu} onKeyDown={e=>{
      if(e.key==='Escape'&&menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus()}
    }}>
      <summary aria-label="Menu"><Menu size={19}/><span>Menu</span></summary>
      <div className="wt-dropdown" onClick={()=>{if(menu.current)menu.current.open=false}}>
        <small>Study</small>
        {destinations.map(([text,href,Icon])=><Link key={text} href={href}><Icon size={17}/>{text}</Link>)}
        <small>Guides</small>
        <a href="/jee-main-pyqs"><GraduationCap size={17}/>JEE Main</a>
        <a href="/jee-advanced-pyqs"><GraduationCap size={17}/>JEE Advanced</a>
        <a href="/chapter-wise-jee-pyqs"><Library size={17}/>Chapter-wise PYQs</a>
        <a href="/jee-mock-tests"><Timer size={17}/>Mock tests</a>
        <a href="/about"><Fish size={17}/>About WTFish</a>
      </div>
    </details>
  </nav>
}
