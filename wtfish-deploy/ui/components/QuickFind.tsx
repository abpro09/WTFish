import {privateBank,parseBank} from '../lib/pyqImport';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,BookOpen,FileText,Search,Library,X} from 'lucide-react';
import type {TaggedQuestion} from './ChapterTestBuilder';
import {practiceAnswer} from '../lib/practiceAnswer';

type Hit={title:string;detail:string;url:string;kind:'chapter'|'paper'|'bank'};
const normal=(s:string)=>s.toLowerCase().replace(/(\d+)(?:st|nd|rd|th)\b/g,'$1').replace(/[^a-z0-9]+/g,' ').trim();
export default function QuickFind({items}:{items?:TaggedQuestion[]}){
  const modal=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const [visible,show]=useState(false);
  const [query,search]=useState('');
  const [savedCatalog,setCatalog]=useState<TaggedQuestion[]>();
  useEffect(()=>{
    if(items||!visible||savedCatalog)return;
    let active=true;
    const bank=(window as any).bank as TaggedQuestion[];
    const shared=process.env.NEXT_PUBLIC_WTFISH_PYQS==='enabled'
      ?fetch('/approved-pyqs.json').then(r=>r.json()).then(v=>parseBank(v,bank).rows).catch(()=>[])
      :Promise.resolve([]);
    Promise.all([shared,privateBank().catch(()=>[])]).then(([hosted,personal])=>{
      if(active)setCatalog([...personal,...hosted,...bank]);
    });
    return ()=>{active=false};
  },[items,visible,savedCatalog]);
  function open(){
    if(document.querySelector('dialog[open]'))return;
    document.querySelectorAll('nav.wt-nav details[open]').forEach(d=>d.removeAttribute('open'));
    search('');show(true);modal.current?.showModal();input.current?.focus();
  }
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
        e.preventDefault();open();
      }
    }
    document.addEventListener('keydown',keys);
    return ()=>document.removeEventListener('keydown',keys);
  },[]);
  const catalog=useMemo(()=>{
    if(!visible)return [];
    const options=new Map<string,Hit>();
    options.set('progress',{title:'Quick review',detail:'Wrong answers, skipped questions, repeated topics and history',url:'#/progress',kind:'bank'})
    options.set('revision',{title:'Revision',detail:'Mistakes and notes',url:'#/revision',kind:'bank'})
    const bank:TaggedQuestion[]=items??savedCatalog??(window as any).bank??[];
    for(const r of bank){
      if(!options.has(r.paper))options.set(r.paper,{title:r.paper,detail:'Open paper',url:'#/paper-archive?'+new URLSearchParams({set:r.paper}),kind:'paper'});
      const subject=r.question.subject;
      const id=[r.exam,r.chapter,subject].join('/');
      if(!options.has(id)&&practiceAnswer(r.question))options.set(id,{title:r.chapter,detail:r.exam+' · '+subject,url:'#/practice?'+new URLSearchParams({exam:r.exam,subject,chapter:r.chapter}),kind:'chapter'});
    }
    return [...options.values()];
  },[items,visible,savedCatalog]);
  const term=query.trim();
  const words=normal(term).split(' ').filter(Boolean);
  const results:Hit[]=term?catalog.filter(h=>{
    const field=normal(h.title+' '+h.detail).replace('morning shift','morning shift 1').replace('evening shift','evening shift 2');
    const tokens=field.split(' ');
    // A date search for 2 April must not treat the year 2026 as day 2.
    return words.length&&words.every((w,i)=>tokens.some((t,j)=>{
      if(!/^\d+$/.test(w))return t.startsWith(w);
      if(Number(t)!==Number(w))return false;
      if(words[i-1]==='shift')return tokens[j-1]==='shift';
      if(words[i-1]==='paper')return tokens[j-1]==='paper';
      return tokens[j-1]!=='shift'||!words.includes('shift');
    }));
  }).sort((a,b)=>Number(b.title.toLowerCase().startsWith(term.toLowerCase()))-Number(a.title.toLowerCase().startsWith(term.toLowerCase()))).slice(0,9):
    [...catalog.filter(r=>r.url==='#/progress'),...['Current Electricity','Chemical Bonding and Molecular Structure','Quadratic Equation and Inequalities'].flatMap(title=>catalog.filter(o=>o.title===title&&o.detail.includes('Main')).slice(0,1))];
  if(term)results.push({title:'Search the question bank',detail:term,url:'#/pyqs?'+new URLSearchParams({q:term}),kind:'bank'});
  return <>
    <button className="find-open" aria-label="Search WTFish" title="Search (Ctrl or ⌘ K)" onClick={open}><Search size={17}/><span>Search</span><kbd>{/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'}</kbd></button>
    <dialog ref={modal} aria-label="Search WTFish" className="find-dialog" onClose={()=>show(false)}
      onClick={e=>{if(e.target===modal.current)modal.current.close()}}
      onKeyDown={e=>{
        const links=Array.from(modal.current!.querySelectorAll('a'));
        if(!links.length)return;
        if(e.key==='Enter'&&e.target===input.current){e.preventDefault();links[0].click()}
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault();
          const choices=[input.current!,...links];
          const index=choices.indexOf(document.activeElement as HTMLAnchorElement);
          choices[(index+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length].focus();
        }
      }}>
      <div>
        <label><Search size={20}/><input ref={input} type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Find a chapter, paper or question" placeholder="Search WTFish"/>
          <button type="button" aria-label="Close search" onClick={()=>modal.current?.close()}><X size={20}/></button>
        </label>
        <p>{term?'Search results':'Chapters, papers, keywords or IDs'}</p>
        {results.map(h=>{
          const Icon=h.kind==='bank'?Library:h.kind==='chapter'?BookOpen:FileText;
          return <a href={h.url} key={h.url} onClick={()=>{modal.current?.close();if(location.hash===h.url)dispatchEvent(new Event('wtfishnav'))}}>
            <Icon size={19}/><span><b>{h.title}</b><em>{h.detail}</em></span><ArrowUpRight size={16}/>
          </a>
        })}
      </div>
    </dialog>
  </>;
}
