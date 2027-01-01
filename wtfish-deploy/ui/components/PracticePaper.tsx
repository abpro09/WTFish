"use client";
import {SameType,Segments,type Deck} from './TopicReview'
import {useStudyLayer} from '../lib/useStudyLayer'
import {counts,practiceSelection,states,type Results,type Result} from '../lib/topicReview'
import {advancedScore,rule} from '../lib/advanced';
import {countText} from '../lib/format'
import {Confidence,Diagnosis} from './Diagnosis'
import {diagnosis,lessonFor} from '../lib/diagnosis'
import {append,label,reviewState} from '../lib/evidence';
import {QuestionClock} from './Timing';
import {Kit} from './StudyKit';
import {concept,tryRow,drillOption,combined} from '../lib/learning';
import type {TaggedQuestion} from './ChapterTestBuilder';
import type {Entry} from '../lib/studyLog';
import {createPortal} from 'react-dom';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,RotateCcw,Check,BookOpen} from 'lucide-react';
import ExamQuestion from './ExamQuestion';
import SaveQuestion from './SaveQuestion';
import {guide} from '../lib/presentation';
import {Source} from './QuestionIntro';
import {mark,savePlan,type SessionPlan,type Draft} from '../lib/revision';
import {swipeStep} from '../lib/chapterPractice';
import {answerChecked} from '../lib/milestones';
import RevisionFlags from './RevisionFlags';
import WorkedSolution from './WorkedSolution';
import {getOptions,isCompleteNumber,type PaperQuestion} from '../lib/mockExam';
import {keyLabel,answerText,practiceAnswer} from '../lib/practiceAnswer';
import {feedback,outcome} from '../lib/review';
import {checked,useSolo} from '../lib/solo';


export default function PracticePaper({title,questions,onBack,runId,quick,results,view,historyWarning,record:storePaper,all,tests=[],follow,chapter=false,resume,review=false}:{
  quick?:boolean;results?:Results;view?:(d:Deck)=>void;runId?:string;historyWarning?:string;record?:(drafts:Record<number,Draft>,cursor:number,finish:boolean)=>void;
  all?:Map<string,TaggedQuestion>;tests?:Entry[];follow?:(item:TaggedQuestion,title:string)=>void;title:string;questions:PaperQuestion[];onBack:(results?:boolean)=>void;chapter?:boolean;resume?:SessionPlan;review?:boolean;
}){
  const [index,go]=useState(resume&&Number.isInteger(resume.cursor)&&resume.cursor!>=0&&resume.cursor!<questions.length?resume.cursor!:resume?.index??0);
  const [responses,set]=useState<Record<number,Draft>>(resume?.drafts??{});
  const [invalid,flag]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const result=useRef<HTMLDivElement>(null);
  const {log,update,warning}=useSolo();
  const [saveWarning,warn]=useState(false);
  const touch=useRef<{x:number;y:number;top:number}|null>(null);
  const ending=useRef(false);
  const leave=useStudyLayer(()=>onBack(ending.current))
  const q=questions[index];
  const id=q.bank?.id;
  const record=id?log.items[id]:undefined;
  const previous=id?results?.get(id):undefined;
  const [focus,setFocus]=useState(false);
  const [zoom,magnify]=useState('');
  const live=useRef(responses);live.current=responses;
  const clock=useRef({start:Date.now(),ms:0});
  const assisted=useRef(false);
  const card=id?concept(id):undefined;
  const note=lessonFor(q)
  const hint=guide(q).hint||card?.hint
  const hints=note?.hints|| (note?[note.concept,note.formula]:hint?[hint]:[])

  const elapsed=()=>Math.floor((clock.current.ms+(clock.current.start?Date.now()-clock.current.start:0))/1000);
  useEffect(()=>{
    assisted.current=!!(id&&log.help?.[id]&&!log.items[id])||!!responses[index]?.hinted;
    const saved=responses[index]?.seconds||0;
    clock.current={start:document.hidden?0:Date.now(),ms:saved*1000};
    if(id&&!log.viewed?.[id])update(p=>({...p,viewed:{...p.viewed,[id]:1}}));
    function checkpoint(){
      if(quick||live.current[index]?.checked)return;
      const progress={...live.current,[index]:{...(live.current[index]||{value:''}),seconds:elapsed(),hinted:assisted.current}};
      live.current=progress;
      savePlan(questions,title,chapter,index,progress,resume?.stepsOnly,review,runId);
    }
    function visibility(){
      const t=clock.current;
      if(t.start)t.ms+=Date.now()-t.start;
      t.start=document.hidden?0:Date.now();if(document.hidden)checkpoint();
    }
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',checkpoint);
    return ()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',checkpoint)};
  },[index,id]);
  const candidates=card&&id&&all&&follow&&responses[index]?.checked&&(!log.drills?.[card.title]?.id||log.drills[card.title].origin===id)
    ?drillOption(card,id,combined(log,tests,all),all):[];
  function transfer(){
    if(!card||!id||!all||!follow||!candidates.length)return;
    const [now,next]=candidates;
    update(p=>({...p,drills:{...p.drills,[card.title]:{origin:id,id:now,next,due:Date.now()+86400000,state:'Needs review'}}}));
    follow(all.get(now)!,card.title);
  }
  const answer=practiceAnswer(q);
  const draft=responses[index]||{value:''};
  const {value}=draft;
  const submitted=!!draft.checked;
  const status=submitted?outcome(q,{saved:value}):undefined;

  const wrong=status==='Incorrect';
  const scheme=submitted&&!draft.stuck&&q.multiple?rule(q):undefined;
  const credit=scheme?advancedScore([q],{0:{saved:value}})?.points[0]:undefined;
  const missed=questions.flatMap((_,i)=>responses[i]?.missed||responses[i]?.stuck?[i]:[]);
  const completed=reviewState(responses);
  const reviewed:Result[]=[]
  for(const [i,d] of Object.entries(responses)){
    const item=questions[Number(i)]
    if(!item?.bank||!practiceAnswer(item)||(!d.checked&&!d.skippedAt))continue
    const state=d.stuck||!d.checked?'Skipped':outcome(item,{saved:d.value})
    if(state!=='Ungraded')reviewed.push({id:item.bank.id,at:d.at??d.skippedAt??0,state,value:d.checked?d.value:undefined})
  }
  const readyToFinish=!!runId&&!!(completed||reviewed.length)
  const tally=counts(reviewed)
  const finished=Object.values(responses).filter(d=>d.checked).length;
  const last=index===questions.length-1;
  const skipped=questions.findIndex((_,i)=>!responses[i]?.checked&&i!==index);
  const integer=q.answer_format==='integer'||q.answer_format==='single_digit_integer';
  const incomplete=!getOptions(q).length&&!isCompleteNumber(value);
  const invalidInteger=integer&&(!Number.isInteger(Number(value))||
    (q.answer_format==='single_digit_integer'&&(Number(value)<0||Number(value)>9)));
  useEffect(()=>{
    const el=dialog.current!;
    const wasFull=!!document.fullscreenElement;
    el.showModal();el.querySelector('h1')?.focus({preventScroll:true});
    const prev=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{el.close();if(!wasFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});document.body.style.overflow=prev};
  },[]);
  useEffect(()=>{
    if(submitted)result.current?.focus({preventScroll:true});
    if(submitted)result.current?.scrollIntoView({block:'nearest'});
  },[submitted]);
  useEffect(()=>{
    if(ending.current||quick)return;
    warn(savePlan(questions,title,chapter,index,responses,resume?.stepsOnly,review,runId)===false);
    if(runId)storePaper?.(responses,index,false);
  },[index,responses,title,chapter,review,resume?.stepsOnly,runId,log.journal]);
  function requestHelp(){
    const ladder=dialog.current?.querySelector<HTMLDetailsElement>('.lesson-hint');
    if(!ladder)return stuck();
    set(prev=>({...prev,[index]:{...draft,neededStart:true}}));
    ladder.open=true;
    ladder.querySelector('summary')?.focus();
    ladder.scrollIntoView({block:'nearest'});
  }
  function stuck(){
    if(!id||!answer)return;
    const at=Date.now(),seconds=elapsed()
    set(prev=>({...prev,[index]:{...draft,at,value:'',checked:true,stuck:true,seconds}}))
    update(prev=>append(tryRow(mark(prev,id,'Couldn’t start'),id,false,true,seconds,at),id,
      {at,value:'',ok:false,stuck:true,seconds,hints:draft.hints,reason:'Could not start'}))
  }
  function skipQuestion(){
    if(!id||!answer||value.trim()||submitted)return
    const skippedAt=Date.now(),seconds=elapsed()
    const next=questions.findIndex((item,i)=>i>index&&practiceAnswer(item)&&!responses[i]?.checked&&!responses[i]?.skippedAt)
    if(next>=0)move(next)
    set(prev=>({...prev,[index]:{...draft,skippedAt,seconds}}))
    update(p=>({...p,skippedAt:{...p.skippedAt,[id]:skippedAt}}))
  }
  function hintUsed(n:number){
    if(!id)return
    assisted.current=true
    set(prev=>({...prev,[index]:{...prev[index],value:prev[index]?.value||'',hinted:true,hints:Math.max(n,prev[index]?.hints||0)}}))
    update(p=>({...p,help:{...p.help,[id]:1}}))
  }
  function freeze(){
    if(submitted||quick)return;
    const seconds=elapsed(),hinted=assisted.current;
    const progress={...responses,[index]:{...draft,seconds,hinted}};
    set(progress);
    savePlan(questions,title,chapter,index,progress,resume?.stepsOnly,review,runId);
  }
  function close(){
    freeze();
    leave()
  }
  function finishPaper(){
    ending.current=true;
    storePaper?.(responses,index,true);
    savePlan(questions,title,chapter,index,responses,false,false,runId,true);
    leave()
  }
  function move(next:number){
    if(next<0||next>=questions.length||next===index)return;
    dialog.current?.querySelector("h1")?.focus({preventScroll:true});
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      dialog.current?.querySelector('main')?.animate?.([
        {transform:'translateX('+(next>index?18:-18)+'px)',opacity:.65},
        {transform:'translateX(0)',opacity:1}
      ],{duration:155,easing:'ease-out'});
    }
    freeze();go(next);flag(false);dialog.current?.scrollTo(0,0);
  }
  function beginSwipe(e:React.TouchEvent<HTMLDialogElement>){
    touch.current=null;
    if(e.touches.length!==1||e.target instanceof Element&&e.target.closest('input,textarea,select,form,a,button:not(.learn-kit button),canvas,.fish-zoom'))return;
    const t=e.touches[0];
    if(t.clientX<20||t.clientX>window.innerWidth-20)return;
    // Let wide matching lists and equations scroll within their own cells.
    for(let el=e.target as HTMLElement;el&&el!==e.currentTarget;el=el.parentElement!){
      if(el.scrollWidth>el.clientWidth+1&&/auto|scroll/.test(getComputedStyle(el).overflowX))return;
    }
    touch.current={x:t.clientX,y:t.clientY,top:e.currentTarget.scrollTop};
  }
  function finishSwipe(e:React.TouchEvent<HTMLDialogElement>){
    const start=touch.current;
    touch.current=null;
    if(!start||e.touches.length||Math.abs(start.top-e.currentTarget.scrollTop)>10||window.getSelection()?.type==='Range')return;
    const t=e.changedTouches[0];
    const step=swipeStep(t.clientX-start.x,t.clientY-start.y,window.innerWidth);
    if(step)move(index+step);
  }
  function edit(value:string){
    flag(false);
    set(prev=>({...prev,[index]:{...draft,value,missed:draft.missed,hinted:assisted.current,seconds:elapsed()}}));
  }
  function check(){
    if(!answer||submitted||!value.trim())return;
    if(incomplete||invalidInteger){flag(true);return}
    const saved=value.trim();
    const missed=outcome(q,{saved})==='Incorrect';
    const seconds=elapsed(),help=assisted.current||!!draft.hinted,at=Date.now()
    const hit=diagnosis(q,saved)
    set(prev=>({...prev,[index]:{...draft,at,value:saved,checked:true,missed,seconds,hinted:help,retrying:false}}))
    answerChecked(!!(record||id&&log.flags?.[id]))
    update(prev=>{
      if(!id||prev.journal?.byId[id]?.some(t=>t.at===at))return prev
      const next=checked(prev,q,saved,at)
      if(next===prev)return next
      const old=prev.items[id]
      const profile=tests.length?combined(prev,tests,all||new Map()):undefined
      const prior=profile?.tasks[id]??prev.tasks?.[id]
      const priorAt=Math.max(profile?.latest.get(id)?.at||0,old?.at||0,prev.trials?.[id]?.at(-1)?.at||0)
      const exposed=!!prev.solutions?.[id]&&at-prev.solutions[id]<86400000
      const retry=!!priorAt||!!draft.retrying
      const due=!!prior&&prior.due<=at
      const independent=!help&&!exposed&&draft.confidence!=='Guess'&&(!retry||at-priorAt>=86400000)
      const assistedCheck=help||exposed||draft.confidence==='Guess'||(due&&!independent)
      let after=tryRow(prior?{...next,tasks:{...next.tasks,[id]:prior}}:next,id,!missed,assistedCheck,seconds,at)
      if(draft.confidence==='Guess')after=mark(after,id,'Guessed')
      if(old?.reason&&!prev.trials?.[id]?.some(t=>t.reason===old.reason)){
        after={...after,priorReasons:{...prev.priorReasons,[id]:[...new Set([...(prev.priorReasons?.[id]||[]),old.reason])]}}
      }
      const first=!old&&!tests.some(e=>e.seen?.includes(id)||e.mistakes?.includes(id))&&!prev.trials?.[id]?.some(t=>!prev.journal?.byId[id]?.find(x=>x.at===t.at)?.stuck)
      return append(after,id,{at,value:saved,ok:!missed,seconds,first,retry,due,independent,
        hints:draft.hints||(help?1:0),neededStart:draft.neededStart,exposed,confidence:draft.confidence,suggestion:hit?.reason,ruleId:hit?.id})
    })
  }
  const attempt=id?log.journal?.byId[id]?.find(t=>t.at===draft.at):undefined
  const awarded=useRef(false);
  useEffect(()=>{
    if(awarded.current||finished!==questions.length||log.plan?.celebrate===false||
      !['Daily challenge','Weekly challenge','Revision challenge'].includes(title))return;
    awarded.current=true;
    const correct=questions.filter((item,i)=>!responses[i].stuck&&outcome(item,{saved:responses[i].value})==='Correct').length;
    const key=questions[0].bank?.exam+' / '+title;
    update(l=>({...l,challenges:{...l.challenges,[key]:{at:Date.now(),size:completed,correct}}}));
  },[finished,title,questions.length]);
  const celebration=submitted&&log.plan?.celebrate!==false&&finished===questions.length;
  const checkButton=<button className="solo-primary" disabled={!value.trim()} onClick={check}><Check size={17}/> Check answer</button>;
  return createPortal(<dialog className={'solo'+(focus?' fish-focus':'')} ref={dialog} onCancel={e=>{e.preventDefault();if(zoom)magnify('');else {const pad=dialog.current?.querySelector<HTMLButtonElement>('[data-rough][aria-expanded=true]');if(pad){pad.click();pad.focus()}else close()}}}
    onClickCapture={e=>{if(e.target instanceof HTMLImageElement){e.preventDefault();e.stopPropagation();magnify(e.target.src)}}}
    onTouchStart={beginSwipe} onTouchCancel={()=>{touch.current=null}} onTouchEnd={finishSwipe}
    onTouchMove={e=>{
      const start=touch.current;
      if(start&&(e.touches.length!==1||Math.abs(e.touches[0].clientY-start.y)>Math.max(14,Math.abs(e.touches[0].clientX-start.x))))touch.current=null;
    }}
    onKeyDown={e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(e.target as Element).closest('input:not([type=radio]):not([type=checkbox]),textarea,select,form,summary,[contenteditable]'))return;
      if(zoom)return;
      if(e.key==='Escape'&&focus&&!dialog.current?.querySelector('[data-rough][aria-expanded=true]')){e.preventDefault();setFocus(false);return}
      const key=e.key.toLowerCase(),node=dialog.current!;
      if(key==='f'){e.preventDefault();setFocus(v=>!v);return}
      if(key==='r'){e.preventDefault();node.querySelector<HTMLButtonElement>('[data-rough]')?.click();return}
      if(key==='b'){e.preventDefault();node.querySelector<HTMLButtonElement>('.solo-heading button')?.click();return}
      if(key==='h'){e.preventDefault();node.querySelector<HTMLElement>('.lesson-hint summary')?.click();return}
      if(!submitted&&key==='enter'&&!(e.target as Element).closest('button,a')){e.preventDefault();check();return}
      if(!submitted&&/^[1-4]$/.test(key)){e.preventDefault();const option=node.querySelectorAll<HTMLInputElement>('.solo-question input[type=radio],.solo-question input[type=checkbox]')[Number(key)-1];option?.focus();option?.click();return}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();move(index+(e.key==='ArrowRight'?1:-1));
      }
    }} aria-label="Untimed practice">
    {zoom&&<div className="fish-zoom"><button autoFocus onClick={()=>magnify('')}>Close image</button><img src={zoom} alt="Enlarged question figure"/></div>}
    <header inert={zoom?true:undefined}><div><button onClick={close}><ArrowLeft size={17}/> Back</button>
      <QuestionClock key={index+'-'+submitted} read={elapsed} initial={draft.seconds} frozen={submitted}/>
      {readyToFinish?<button className="paper-finish" onClick={finishPaper}>Finish &amp; review</button>:<b><BookOpen size={17}/> Untimed practice</b>}<span>{completed} / {questions.length} reviewed{draft.retrying?" · Retrying":""}</span>
    </div></header>
    <div inert={zoom?true:undefined} className={chapter?'solo-shell chapter-session':'solo-shell'}>
      <main>
        {!quick&&view&&questions.length>1&&!!reviewed.length&&<section className="tr-live" aria-label="This practice">
          <div><b>This practice</b>{states.map(s=><button key={s} data-grade={s} disabled={!tally[s]}
            onClick={()=>view({label:(s==='Incorrect'?'Wrong':s)+' in practice',rows:practiceSelection(reviewed,s)})}>
            <i/>{s==='Incorrect'?'Wrong':s} {tally[s]}</button>)}</div>
          <Segments n={tally}/>
        </section>}
        <div className="solo-heading">
          <div><small>{title}</small><h1 tabIndex={-1} aria-live="polite" aria-atomic="true">Question {index+1} of {questions.length}</h1></div>
          <SaveQuestion key={id||index} question={q}/>
        </div>
        <div className="solo-meta">{q.subject}{!chapter&&' · '+q.bank?.chapter}<Source key={id} q={q}/></div>
        <Kit key={'kit-'+index} q={q} focus={focus} toggle={()=>setFocus(!focus)}/>
        {q.question_value.img_url&&<button className="tide-zoom" onClick={()=>magnify('.'+q.question_value.img_url)}>Enlarge question scan</button>}
        {chapter&&<p className="swipe-tip" >Swipe left for next · Right for previous</p>}
        {!submitted&&!draft.retrying&&!draft.skippedAt&&previous&&<p className="solo-note">
          {previous.state==='Correct'?'Previously correct':previous.state==='Incorrect'?'Previously wrong':'Previously skipped'} · Try this question again.
        </p>}
        {!submitted&&!previous&&record&&!record.correct&&<p className="solo-note">You missed this before. Try it again from scratch.</p>}
        <fieldset disabled={submitted||!answer} className="solo-question">
          <ExamQuestion key={index} question={q} value={value} invalid={invalid&&incomplete} revealAnswer={submitted} onChange={edit}/>
        </fieldset>
        {(!submitted||draft.stuck)&&hints.length>0&&<details key={'hint-'+index} className="lesson-hint" onToggle={e=>{if(e.currentTarget.open)hintUsed(1)}}>
          <summary>Hint{hints.length>1?' · '+Math.max(1,draft.hints||0)+' of '+hints.length:''}</summary>
          {hints.slice(0,draft.hints||1).map(h=><p key={h}>{h}</p>)}
          {(draft.hints||1)<hints.length&&<button className="worked-source" onClick={()=>hintUsed((draft.hints||1)+1)}>Next hint</button>}
          {!submitted&&!value&&<button className="worked-source" onClick={stuck}>Skip to solution</button>}
        </details>}
        {!submitted&&answer&&<Confidence value={draft.confidence} change={confidence=>set(prev=>({...prev,[index]:{...draft,confidence}}))}/>}
        {invalid&&!incomplete&&invalidInteger&&<p role="alert">{q.answer_format==='single_digit_integer'?'Enter a digit from 0 to 9.':'Enter an integer.'}</p>}
        {!answer?null:
          !submitted?<div className="solo-controls">
            {!chapter&&checkButton}
            {id&&!value.trim()&&<button onClick={requestHelp}>Couldn’t start</button>}
            {id&&!quick&&!value.trim()&&(draft.skippedAt?<span>Skipped · You can still answer</span>:<button onClick={skipQuestion}>Skip</button>)}
          </div>:<>
            <div className="solo-result wt-check" data-celebrate={celebration} data-state={draft.stuck?undefined:status} role="status" tabIndex={-1} ref={result}>
              {draft.stuck?<b>Unanswered · {keyLabel(q)} {answerText(q)}</b>:<>
              <b>{status} · Your answer {value} · {keyLabel(q)} {answerText(q)}</b>
              {(!attempt?.ruleId||q.multiple)&&<p>{feedback(q,{saved:value})}</p>}
              {scheme&&credit!=null&&<p>Original section rule · {credit} / {scheme.full} marks · {scheme.wrong} for a wrong choice{scheme.partial?' · One mark per correct selection in a proper subset with no extras.':''} Practice history records full correctness only.</p>}
              {!wrong&&attempt&&<p>{attempt.reportedGuess?'Guessed correctly':attempt.confidence==='Guess'?'Guessed correctly':attempt.exposed?'Solved after viewing the solution':attempt.hints?'Solved with hints':attempt.due&&attempt.independent?'Correct on delayed review':attempt.independent?'Solved independently':'Corrected on retry'}</p>}
              {!wrong&&!!record?.misses&&<p>You corrected an earlier practice mistake.</p>}</>}
            </div>
            <WorkedSolution key={index} question={q} expanded={!!draft.stuck}/>
            {results&&all&&view&&<SameType key={'similar-'+index} q={q} bank={all} results={results}
              avoid={chapter?undefined:new Set(questions.map(t=>t.bank!.id))} view={view}
              tryOne={follow?r=>{
                const next=chapter?questions.findIndex(item=>item.bank?.id===r.id):-1
                if(next>=0)move(next)
                else follow(r,'Similar question')
              }:undefined}/>}
            {celebration&&<div role="status" className="tide-finish"><Check size={18}/> All {completed} reviewed · {missed.length} to revisit</div>}
            {!draft.stuck&&wrong&&id&&<Diagnosis key={'reason-'+index} q={q} value={value} reason={attempt?.reason} detail={attempt?.detail} decision={attempt?.decision}
              onReason={(reason,decision,detail)=>update(p=>label(p,id,draft.at||record?.at||0,reason,decision,detail))}/>}
            {wrong&&id&&attempt&&<details className="issue"><summary>Your attempt · {countText(record?.misses||1,'practice miss','practice misses')}</summary>
              <p>{attempt.seconds}s · {attempt.confidence||'Unrated'} confidence before checking · {countText(attempt.hints||0,'hint')}{attempt.exposed?' · Viewed a solution in the past 24 hours':''}</p>
              {log.journal?.byId[id]?.filter(a=>a.at<attempt.at&&!a.ok).slice(-2).map(a=><p key={a.at}>Earlier · {a.value||'No answer'} · {a.reason||'Unclassified'}</p>)}
            </details>}
            {id&&<RevisionFlags id={id} at={draft.at}/>}
            {!quick&&card&&<section className="proof">
              <strong>Prove it tomorrow · {card.title}</strong>
              <details><summary>Review this formula</summary><p>{card.formula}</p><p>{card.trap}</p></details>
              {log.drills?.[card.title]&&<p>{log.drills[card.title].state}</p>}
              {(wrong||draft.stuck)&&candidates.length>0&&<button onClick={transfer}>Try a similar question →</button>}
              {log.drills?.[card.title]?.id&&log.drills[card.title].id!==id&&<p>Check Revision for your follow-up.</p>}
            </section>}

          </>}
        {submitted&&wrong&&id&&!candidates.length&&all&&follow&&chapter&&index<questions.length-1&&<button className="worked-source" onClick={()=>move(index+1)}>Broader chapter practice →</button>}
        {runId&&<p className="paper-rule">First checks count. Back saves your place. Finish to count unanswered questions as skips.</p>}
        {warning&&<p role="alert">{warning}</p>}
        {runId&&historyWarning&&<p role="alert">{historyWarning}</p>}
        {saveWarning&&<p role="alert">Couldn’t save your place on this device.</p>}
        {chapter&&last&&<div className="chapter-end" role="status">
          <b>{finished===questions.length?'Chapter complete':'Last question in this chapter'}</b>
          <p>{completed} of {questions.length} reviewed · {countText(missed.length,'mistake')}</p>
          {skipped>=0&&<button onClick={()=>move(skipped)}>Return to unanswered questions →</button>}
        </div>}
        <div className={'solo-controls solo-bottom'+(chapter?' chapter-controls':'')}>
          <button disabled={!index} aria-label="Previous" onClick={()=>move(index-1)}>{chapter?<><ArrowLeft size={17}/><span>Previous</span></>:'Previous'}</button>
          {chapter&&!submitted&&answer&&checkButton}
          {submitted&&<button onClick={()=>{assisted.current=false;clock.current={start:Date.now(),ms:0};set(prev=>({...prev,[index]:{value:'',retrying:true,missed:draft.missed}}));flag(false);dialog.current?.scrollTo(0,0)}}><RotateCcw size={15}/> Retry</button>}
          {!last?<button aria-label={chapter?'Next from this chapter':'Next'} className={chapter&&!submitted?'':'solo-primary'} onClick={()=>move(index+1)}>Next <ArrowRight size={16}/></button>:
            <button className={chapter&&!submitted?'':'solo-primary'} onClick={readyToFinish?finishPaper:close}>{readyToFinish?"Finish & review":"Done"}</button>}
        </div>
      </main>
      <aside>
        <h2>Practice progress</h2>
        <progress value={completed} max={questions.length} aria-label="Reviewed questions"/>
        <p>{runId?'First checks count towards your practice score. Back saves your place. Finishing counts unanswered questions as skips.':'Your practice stays separate from timed test scores.'}</p>
        {!!missed.length&&<button onClick={()=>move(missed.find(i=>i>index)??missed[0])}>Review mistakes ({missed.length})</button>}
        {!chapter&&<div className="solo-jump">{questions.map((item,i)=>{
          const response=responses[i];
          const state=response?.stuck||response?.skippedAt&&!response.checked?'Skipped':response?.checked?outcome(item,{saved:response.value}):undefined;
          return <button key={i} aria-label={'Question '+(i+1)+(state?' · '+state:'')} aria-current={index===i?'step':undefined}
            data-state={state} className="wt-check" onClick={()=>move(i)}>{i+1}{state==='Incorrect'?' ×':state==='Correct'?' ✓':''}</button>
        })}</div>}
      </aside>
    </div>
  </dialog>,document.body);
}
