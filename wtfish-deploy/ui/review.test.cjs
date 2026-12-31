const test = require('node:test');
const assert = require('node:assert/strict');
const bundle = require('esbuild').buildSync({
  stdin:{contents:"export * from './lib/topicReview';export * from './lib/paperHistory';export * from './lib/learning';export * from './lib/coaching';export * from './lib/archive';export * from './lib/catalogue';export * from './lib/methods';export * from './lib/advanced';export * from './lib/projection';export * from './lib/review';export * from './lib/studyLog';export {scorePaper} from './lib/mockExam'",resolveDir:__dirname},
  write:false,bundle:true,platform:'node',format:'cjs'
}).outputFiles[0].text;
const api={};
require('node:vm').runInNewContext(bundle,{module:api});
const {analyse,feedback,choiceNote,progress,checkpoint,scorePaper,leadingCause,percent,assigned}=api.exports;
const numeric={kind:'number',value:45};
const multi={kind:'option',value:['A','C']};
const q=(id,chapter,answer=numeric,exam='JEE Main')=>({
  bank:{exam,chapter,id},subject:'Physics',practice_answer:answer
});
const questions=[q('a','Optics'),q('b','Optics'),q('c','Current Electricity'),
  q('d','Optics',null),q('e','Optics',multi,'JEE Advanced')];
const bank=new Map(questions.map(question=>[question.bank.id,{question}]));
const answer=saved=>({draft:saved,saved});
test('analysis follows CBT scoring, including drafts, marked answers and missing keys',()=>{
  const responses=[{draft:'45',saved:'-45'}, {draft:'45'}, {...answer('45'),review:true},answer('0'),answer('C,A')];
  const before=JSON.stringify({questions,responses});
  const {rows,chapters}=analyse(questions,{responses},bank);
  assert.equal(rows.map(r=>r.state).join(','),'Incorrect,Skipped,Correct,Ungraded,Correct');
  const {total}=scorePaper(questions,responses);
  assert.equal(total.score,7);
  assert.equal(total.ungraded,1);
  assert.equal(chapters.length,3);
  assert.equal(chapters[0].skipped,1);
  assert.equal(chapters[0].wrong.join(','),'a');
  assert.equal(percent(0,0),'—');
  assert.equal(percent(2,1),'67%');
  assert.equal(JSON.stringify({questions,responses}),before);
});
test('feedback pinpoints numerical, range and multi-select discrepancies',()=>{
  assert.match(feedback(questions[0],answer('-45')),/sign is reversed/);
  assert.match(feedback(questions[0],answer('4.5')),/smaller/);
  assert.match(feedback(q('r','Optics',{kind:'range',min:1,max:3}),answer('4')),/1 to 3/);
  assert.match(feedback({...questions[4],multiple:true},answer('A,B')),/incorrectly — B.*Missed — C/);
  assert.equal(choiceNote(undefined,'C',true),'');
  assert.equal(choiceNote(multi,'C',false),'Correct choice');
  assert.equal(choiceNote(multi,'D',true),'Your choice · incorrect');
  const either={kind:'any_of',value:['A','B'].map(x=>({kind:'option',value:[x]}))};
  assert.equal(choiceNote(either,'A',false),'Accepted choice');
  assert.equal(choiceNote({...either,value:[multi]},'C',false),'');
});
test('repeat misses break ties and chapters with missing tags cannot be targeted',()=>{
  const {chapters}=analyse(questions,{responses:[answer('8'),{},answer('7')]},bank,new Set(['c']));
  assert.equal(chapters[0].chapter,'Current Electricity');
  assert.equal(chapters[0].repeated,1);
  assert.equal(assigned({chapter:'Mixed · chapter unassigned'}),false);
});
test('saved retries count once, survive skips, and close on correction',()=>{
  let log={history:[]}, next=0;
  function submit(r){
    log=checkpoint(log,{id:String(next++),ids:['a']},questions.slice(0,1),{submitted:'manual',responses:[r]},next);
    return progress(log.history,bank);
  }
  submit(answer('9'));
  submit(answer('7'));
  log.history[0].reasons={a:'Formula'};
  const skipped=submit({draft:'45'});
  assert.equal(skipped.chapters[0].wrong.length,1);
  assert.equal(skipped.chapters[0].repeated,1);
  assert.equal(leadingCause(skipped.chapters[0]),'Formula');
  const fixed=submit(answer('45'));
  assert.equal(fixed.corrected,1);
  assert.equal(fixed.chapters[0].wrong.length,0);
  const relapse=submit(answer('7'));
  assert.equal(relapse.corrected,0);
  assert.equal(relapse.chapters[0].repeated,0);
});
test('recovered keys do not turn ungraded history into correct answers',()=>{
  const history=[{correct:0,incorrect:1,seen:['a','b','d'],mistakes:['a']},{correct:0,incorrect:1,seen:['c'],mistakes:['c'],path:'/external'}];
  assert.equal([...progress(history,bank).latest.keys()].join(','),'a');
});

const {shifts,scenarios,project,crlRank:rank,percentile,candidates,marks,comparable,recent}=api.exports;
test('JEE Main projections reproduce shift anchors and ordered CRL ranges',()=>{
  assert.equal(new Set(shifts.map(s=>s.date)).size,38);
  for(const scenario of scenarios){
    const annual=[2025,2026].map(y=>project(150,scenario,candidates,y));
    const total=project(150,scenario);
    assert.equal(total.count,annual[0].count+annual[1].count);
    assert.equal(total.low,Math.min(...annual.map(a=>a.low)));
    assert.equal(total.high,Math.max(...annual.map(a=>a.high)));
  }
  assert.equal(rank(99),16015);
  assert.equal(rank(99.5),7997);
  assert.equal(rank(99,2*candidates),32030);
  for(const s of shifts)for(const p of [95,98,99])assert.equal(percentile(s['p'+p],s),p);
  assert.equal(project(-1,'Typical'),undefined);
  assert.equal(project(301,'Typical'),undefined);
  assert.equal(project(NaN,'Typical'),undefined);
  for(const group of scenarios){
    let prev;
    for(let i=0;i<=300;i++){
      const r=project(i,group);
      assert.ok(r.count>0&&r.low<=r.high&&r.high<=100&&r.low>=0);
      assert.ok(r.best>=1&&r.worst<=candidates&&r.best<=r.worst);
      if(prev)assert.ok(r.low>=prev.low&&r.high>=prev.high&&r.best<=prev.best&&r.worst<=prev.worst);
      prev=r;
    }
  }
  assert.ok(project(150,'Tougher').worst<project(150,'Easier').worst);
});
test('submission records marks once, restores older results and rejects incomparable mocks',()=>{
  const questions=Array.from({length:75},(_,i)=>({...q('mock'+i,'test'),subject:['Physics','Chemistry','Mathematics'][i%3],
    source:'JEE Main 2026 · 02 April · Shift 1 · Q'+(i+1)}));
  const ids=questions.map(r=>r.bank.id);
  const bank=new Map(questions.map((question,i)=>[ids[i],{question}]));
  const session={id:'t',ids,title:'Test',minutes:180};
  const attempt={deadline:1000,index:1,responses:{0:answer('45'),1:answer('3'),2:{draft:'45'}}};
  const active=checkpoint({history:[]},session,questions,attempt,1);
  assert.equal(active.history.length,0);
  const log=checkpoint(active,session,questions,{...attempt,submitted:'timeout'},1001);
  const entry=log.history[0];
  assert.equal(entry.score,3);
  assert.equal(entry.maxScore,300);
  assert.equal(checkpoint(log,session,questions,attempt,1002).history.length,1);
  const legacy={...entry,score:undefined,maxScore:undefined};
  assert.equal(marks(legacy).score,3);
  assert.equal(marks(legacy).max,300);
  assert.equal(comparable(legacy,bank).shift.p99,178);
  assert.equal(recent(Array(7).fill(entry),bank).length,5);
  for(const patch of [{minutes:60},{ids:ids.slice(0,10)},{ids:ids.map(()=>ids[0])},{maxScore:280},{result:attempt},
    {correct:0,incorrect:0},{path:'import'},{result:{submitted:'manual',invalid:true}}])
    assert.equal(comparable({...entry,...patch},bank),undefined);
  const partial={...entry,ids:ids.slice(0,72),maxScore:288,score:144,correct:36,incorrect:0,skipped:36};
  assert.equal(comparable(partial,bank).scaled,150);
  questions[0].source='JEE Main 2025 (Online) 2nd April Evening Shift · Record abc';
  assert.equal(comparable(partial,bank).shift,undefined);
  questions.forEach(o=>o.source=questions[0].source);
  assert.equal(comparable(partial,bank).shift.p99,203);
  questions[0].bank.exam='JEE Advanced';
  assert.equal(comparable(partial,bank),undefined);
  questions[0].bank.exam='JEE Main';
  questions.forEach(o=>o.subject='Physics');
  assert.equal(comparable(partial,bank),undefined);
});

const {schedule,day,tryRow,combined,drillOption,cards,rule,advancedScore}=api.exports;
test('review intervals require delayed unassisted performance',()=>{
  const first=schedule(undefined,1);
  assert.equal(first.due,day+1);
  const early=schedule(first,20,true);
  assert.equal(early.stage,0);
  assert.equal(early.due,first.due);
  const assisted=schedule(early,early.due,true,true);
  assert.equal(assisted.stage,0);
  let next=assisted;
  for(const interval of [3,7,14,30,30]){
    const now=next.due;
    next=schedule(next,now,true);
    assert.equal(next.due-now,interval*day);
  }
  assert.equal(schedule(next,next.due,false).stage,0);
});
test('transfer excludes the original, prior tests and earlier views and distinguishes a retry',()=>{
  const c=cards[0];
  const [origin,old,immediate,later]=c.ids;
  const all=new Map(c.ids.map(id=>[id,{question:q(id,c.title)}]));
  const log={items:{},viewed:{[old]:1},drills:{[c.title]:{origin,id:immediate,next:later,due:day}}};
  const profile=combined(log,[{ids:[later],seen:[]}],all);
  assert.equal(drillOption(c,origin,profile,all).join(),immediate);
  const after=tryRow(log,immediate,true,false,30,20);
  assert.equal(after.drills[c.title].state,'Correct on a new question');
  assert.equal(after.drills[c.title].id,later);
  assert.equal(tryRow(after,later,true,false,40,day+1).drills[c.title].state,'Passed delayed revision');
  assert.equal(tryRow(after,later,true,true,40,day+1).drills[c.title].state,'Needs further practice');
  assert.notEqual(tryRow(after,origin,true,false,40,day+1).drills[c.title].state,'Passed delayed revision');
});
test('paper marking uses the original JEE Advanced section after shuffling',()=>{
  const item=(year,n,key=multi)=>({...q('advanced-'+year+'-p1:'+n,'Unit',key,'JEE Advanced'),source:'JEE Advanced '+year+' · Paper 1 · Physics Q'+n,question_number:1});
  assert.equal(rule(item(2026,5)).wrong,-1);
  assert.equal(rule(item(2025,5)).wrong,-2);
  assert.equal(rule(item(2021,5)).full,2);
  assert.equal(rule(item(2021,19)).full,4);
  assert.equal(rule(item(2017,10)).wrong,0);
  const run=v=>advancedScore([item(2026,5)],{0:answer(v)});
  assert.equal(run('A').score,1);
  assert.equal(run('A,C').score,4);
  assert.equal(run('A,D').score,-1);
  assert.equal(run('A,A').score,-1);
  assert.equal(advancedScore([item(2026,5)],{}).score,0);
  assert.equal(advancedScore([q('main:id','Unit')],{}),undefined);
});
test('each original Advanced paper has consistent section totals and flags',()=>{
  for(let year=2017;year<=2026;year++)for(const paper of [1,2]){
    const n=year===2021?19:year<=2022?18:year<=2024?17:year===2026&&paper===2?18:16;
    const questions=Array.from({length:n},(_,i)=>({...q('advanced-'+year+'-p'+paper+':'+(i+1),'Unit',multi,'JEE Advanced'),source:'JEE Advanced '+year+' · Paper '+paper+' · Physics Q'+(i+1)}));
    const max=year===2017?61:year===2019?62:year===2020?66:60;
    assert.equal(advancedScore(questions,{}).max,max,year+' Paper '+paper);
  }
});

test('broad syllabus units keep similarly named chapters separate and leave uncertain chapters unmapped',()=>{
  const {unitOf}=api.exports;
  const row=(subject,chapter)=>({chapter,question:{subject}});
  assert.equal(unitOf(row('Physics','Thermodynamics')).unit,8);
  assert.equal(unitOf(row('Chemistry','Thermodynamics')).unit,4);
  assert.equal(unitOf(row('Mathematics','Probability')).grade,'11 / 12');
  assert.equal(unitOf(row('Chemistry','Environmental Chemistry')),undefined);
  assert.equal(unitOf(row('Physics','Mixed · chapter unassigned')),undefined);
});
test('calendar changes only the chosen reminder and preserves the original',()=>{
  const items=[{date:'2026-12-01',title:'mock A'},{date:'2026-12-02',title:'mock B'}];
  const modified=api.exports.moveReminder(items,1,{date:'2027-01-01',done:true});
  assert.equal(items[1].date,'2026-12-02');
  assert.equal(modified[0],items[0]);
  assert.equal(modified[1].title,'mock B');
  assert.equal(modified[1].done,true);
});
test('retry history is bounded per record and notes and other records are unchanged',()=>{
  let log={items:{},notes:{a:'private'}};
  log=tryRow(log,'b',false,false,40,1);
  for(let n=1;n<=20;n++)log=tryRow(log,'a',n%2===0,false,n,n);
  assert.equal(log.trials.a.length,12);
  assert.equal(log.trials.a[0].at,9);
  assert.equal(log.trials.a[11].ok,true);
  assert.equal(log.trials.b[0].seconds,40);
  assert.equal(log.notes.a,'private');
  assert.equal(log.days[0].ids.length,2);
});
test('chapter evidence combines both attempt types without counting an ID twice',()=>{
  const all=new Map(Array.from({length:5},(_,i)=>[String(i),{id:String(i),exam:'JEE Main',chapter:'Optics',question:q(String(i),'Optics')}]));
  const items=Object.fromEntries(['0','1','2','3'].map(id=>[id,{at:11,correct:false,misses:1}]));
  const practice={items};
  const chapter=p=>api.exports.syllabus(all,p,'JEE Main')[0];
  assert.equal(chapter(combined(practice,[],all)).state,'Building evidence');
  const record={ids:['0','4'],seen:['0','4'],at:14,mistakes:['4'],correct:1,incorrect:1,result:{times:{1:184000},responses:{1:{review:true}}}};
  const both=chapter(combined(practice,[record],all));
  assert.equal(both.done,5);
  assert.equal(both.right,1);
  assert.equal(both.slow,1);
  assert.equal(both.unsure,1);
  assert.equal(both.state,'Needs attention');
});
test('concept sets are disjoint and all linked IDs and alternative methods resolve to usable keys',()=>{
  const ids=cards.flatMap(c=>c.ids);
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(cards.every(c=>!c.ids.length||c.ids.length>=3));
  const path=require('path').resolve(__dirname,'../../out/wtfish/bank.js');
  if(!require('fs').existsSync(path))return;
  const records=JSON.parse(require('fs').readFileSync(path,'utf8').slice(12,-1));
  const map=new Map(records.map(r=>[r.id,r.question]));
  for(const id of [...ids,...Object.keys(api.exports.methods)]){
    assert.ok(map.has(id),id);
    assert.notEqual(api.exports.outcome(map.get(id),{}),'Ungraded',id);
    if(ids.includes(id))assert.equal(api.exports.concept(id).subject,map.get(id).subject);
  }
  const keys={'nta26:6911211':'C','main:m6rk3fqa':'C','main:m9e5j3sx':'45','main:1lgrhjnmi':'D','main:m9gxgbfa':'D','main:lv9s25lo':'16','main:jaoe38c1lsc3x2ws':'A'};
  for(const id of Object.keys(api.exports.methods))assert.equal(api.exports.outcome(map.get(id),answer(keys[id])),'Correct',id);
});

const {session,budget,patterns,recovery,planWindow,planFor,defaults,archive,mainUnit,unitNames}=api.exports;
const records=new Map(Array.from({length:7},(_,i)=>{
  const id='r'+i;
  return [id,{id,exam:'JEE Main',chapter:'Optics',question:q(id,'Optics')}];
}));
const practice={items:Object.fromEntries(Array.from({length:5},(_,i)=>['r'+i,{at:10+i,correct:i!==2,misses:i===2?2:0}])),
  confidence:{r4:'Low'},viewed:{r5:1},trials:Object.fromEntries([60,80,100,200,240].map((seconds,i)=>['r'+i,[{seconds}]]))};
const profile=combined(practice,[],records);
const groups=api.exports.syllabus(records,profile,'JEE Main');

test('seen previews never count as attempts and low confidence remains a review signal',()=>{
  assert.equal(profile.known.size,6);
  assert.equal(profile.latest.size,5);
  assert.equal(groups[0].unsure,1);
  assert.equal(groups[0].repeat,1);
  assert.equal(session(groups[0],profile,1)[0],'r6');
  assert.equal(session(groups[0],profile,1,true)[0],'r2');
});
test('chapter timing needs five measurements, uses a median and respects the available pool',()=>{
  assert.equal(budget(groups[0],profile,10).n,6);
  assert.equal(budget(groups[0],profile,60).n,7);
  assert.equal(budget(groups[0],profile,1).n,1);
  const under={...groups[0],rows:groups[0].rows.slice(0,4)};
  assert.equal(budget(under,profile,10).measured,false);
  assert.equal(budget(under,profile,10).n,3);
});
test('exam calendar holds back reviews on rest days, allows coaching and stops on exam day',()=>{
  const first=20000,iso=d=>new Date(d*day).toISOString().slice(0,10);
  const plan={...defaults,date:iso(first+6),test:iso(first+2),weekdays:[0,1,2,3,4,5,6].filter(d=>d!==new Date(first*day).getUTCDay())};
  const schedule=planWindow(first,30,plan,groups,profile,planFor);
  assert.equal(schedule.length,30);
  assert.equal(schedule[0].ids.length,0);
  assert.ok(schedule[1].due.includes('r2'));
  assert.ok(schedule[1].review);
  assert.ok(schedule[2].coaching);
  assert.equal(schedule[2].ids.length,0);
  assert.ok(schedule.slice(6).every(item=>!item.ids.length));
  assert.equal(schedule.flatMap(item=>item.due).filter(id=>id==='r2').length,1);
});
test('recovery ranks repeat misses, errors and skips without mutating a timed record',()=>{
  const entry={ids:['r0','r1','r2','r3','r4'],mistakes:['r0','r2'],seen:['r0','r2','r3','r4'],result:{times:{0:42000,2:15000},responses:{3:{review:true}}}};
  const before=JSON.stringify(entry);
  assert.equal(recovery(entry,records,profile).map(r=>r.id).join(),'r2,r0,r1,r3');
  assert.equal(JSON.stringify(entry),before);
  const perfect={...entry,seen:entry.ids,mistakes:[],result:{times:{2:60000},responses:{}}};
  assert.equal(recovery(perfect,records,profile)[0].id,'r2');
});
test('an archive topic requires five separate responses, regardless of repeat attempts',()=>{
  const keys=['nta26:6911211','main:1lsgcitu2','main:1lgswd6s1','main:1lgrg43qz','main:1ldsu3cx2'];
  const rows=new Map(keys.map(id=>[id,{id,exam:'JEE Main',chapter:'Quadratic',question:q(id,'Quadratic')}]));
  function assess(n){
    const items=Object.fromEntries(keys.slice(0,n).map((id,i)=>[id,{at:i,correct:false,misses:7}]));
    return patterns(rows,combined({items},[],rows),'JEE Main');
  }
  assert.equal(assess(4).length,0);assert.equal(assess(5)[0].repeats,5);
});
test('archive groups and OCR terms resolve, unit map covers all 54 labels, follow-ups have worked steps',()=>{
  const dir=require('path').resolve(__dirname,'../../out/wtfish'),fs=require('fs');
  if(!fs.existsSync(dir+'/bank.js'))return;
  const bank=JSON.parse(fs.readFileSync(dir+'/bank.js','utf8').slice(12,-1));
  const ids=new Set(bank.map(r=>r.id)),grouped=new Set();
  for(const [topic,level,flag,keys] of require('./lib/labels.json')){
    for(const key of keys.split(' ')){
      const id=key.includes(':')?key:'main:'+key;
      assert.ok(ids.has(id)&&!grouped.has(id),id);grouped.add(id);
      assert.equal(archive(id).topic,topic);
      assert.equal(archive(id).level,['','Easy','Moderate','Hard'][level]);
    }
  }
  assert.equal(grouped.size,15554);
  assert.equal(new Set(bank.map(mainUnit).filter(Boolean)).size,54);
  assert.equal(unitNames.length,54);
  const scans=JSON.parse(fs.readFileSync(dir+'/scan-terms.json','utf8'));
  assert.equal(Object.keys(scans).length,1413);
  assert.ok(Object.keys(scans).every(id=>ids.has(id)&&id.startsWith('nta26:')));
  const worked=JSON.parse(fs.readFileSync(dir+'/worked/index.json','utf8'));
  assert.ok(cards.filter(c=>c.ids.length).length>=30);
  for(const card of cards)for(const id of card.ids)assert.ok(Number.isInteger(worked[id]),id);
});
test('a previously attempted transfer cannot become a new-question pass through the old drill id',()=>{
  const c=cards[0],[origin,id]=c.ids;
  const log={items:{},trials:{[id]:[{ok:false,help:false,seconds:12,at:12}]},drills:{[c.title]:{origin,id,due:day}}};
  assert.equal(tryRow(log,id,true,false,24,day+1).drills[c.title].state,'Needs further practice');
});

test('every Main unit has recall prompts, unique saved titles and practice with steps',()=>{
  const {mainUnits}=api.exports;
  const dir=require('path').resolve(__dirname,'../../out/wtfish'),fs=require('fs');
  const units=new Map(unitNames.map(n=>[n,0]));
  assert.equal(new Set(cards.map(c=>c.title)).size,cards.length);
  for(const c of cards){
    const k=c.subject+' · '+c.unit+' · '+mainUnits[c.subject][c.unit-1];
    assert.ok(units.has(k),c.title);
    assert.ok(c.formula&&c.hint&&c.trap);
    units.set(k,units.get(k)+1);
  }
  for(const [name,n] of units)assert.ok(n>=2,name);
  if(!fs.existsSync(dir+'/bank.js'))return;
  const worked=JSON.parse(fs.readFileSync(dir+'/worked/index.json','utf8'));
  const bank=JSON.parse(fs.readFileSync(dir+'/bank.js','utf8').slice(12,-1));
  const usable=new Set(bank.filter(r=>Number.isInteger(worked[r.id])).map(mainUnit));
  for(const name of units.keys())assert.ok(usable.has(name),name);
});
test('recall self-ratings use calendar days, cap the interval and cannot farm progress',()=>{
  const {rateRecall}=api.exports;
  const first=rateRecall(undefined,100,false);
  assert.equal(first.due,101);
  assert.equal(rateRecall(first,100,true).due,101);
  let r=rateRecall(first,101,true);
  assert.equal(r.due,104);
  assert.equal(rateRecall(r,102,true).due,104);
  for(const n of [7,14,30,30]){
    const d=r.due;r=rateRecall(r,d,true);assert.equal(r.due,d+n);
  }
  assert.equal(rateRecall(r,r.last,false).due,r.last+1);
  assert.equal(rateRecall(r,r.last,true),r);
});
test('suggested recap units agree with at least four exact Main archive tags',()=>{
  const dir=require('path').resolve(__dirname,'../../out/wtfish'),fs=require('fs');
  if(!fs.existsSync(dir+'/bank.js'))return;
  const bank=JSON.parse(fs.readFileSync(dir+'/bank.js','utf8').slice(12,-1));
  const evidence=new Map();
  for(const r of bank){
    const a=archive(r.id),unit=api.exports.unitOf(r)?.unit;
    if(!unit||!a||a.matched||r.exam!=='JEE Main')continue;
    const key=r.question.subject+' / '+a.topic;
    if(!evidence.has(key))evidence.set(key,[]);
    evidence.get(key).push(unit);
  }
  for(const [k,n] of Object.entries(require('./lib/recapTopics.json'))){
    const data=evidence.get(k);assert.ok(data?.length>=4&&data.every(u=>u===n),k);
  }
});
test('six early online sets have worked reasoning or a visible review note for every entry',()=>{
  const dir=require('path').resolve(__dirname,'../../out/wtfish'),fs=require('fs');
  if(!fs.existsSync(dir+'/bank.js'))return;
  const bank=JSON.parse(fs.readFileSync(dir+'/bank.js','utf8').slice(12,-1));
  const worked=JSON.parse(fs.readFileSync(dir+'/worked/index.json','utf8'));
  const concerns=require('./lib/concerns.json');
  const papers=new Set();
  for(const r of bank.filter(x=>/^JEE Main 201[45] \(Online\)/.test(x.paper))){
    papers.add(r.paper);
    assert.ok(Number.isInteger(worked[r.id])||concerns[r.id],r.id);
    if(concerns[r.id])assert.equal(worked[r.id],undefined);
  }
  assert.equal(papers.size,6);
});

test('practice persists drafts, first answers and timing separately from CBT, including retakes',()=>{
  const {recordPaper,resumeRun,readLog,paperIndex}=api.exports;
  const title='April 2 AM';
  const qs=Array.from({length:75},(_,i)=>q('id'+i,'Optics'));
  const bank=new Map(qs.map(question=>[question.bank.id,{id:question.bank.id,question,paper:title}]));
  const base={history:[]};
  const save=(log,run,draft,end=false,at=100)=>recordPaper(log,run,title,qs,draft,1,end,at,{items:{}});
  assert.equal(save(base,'one',{}),base);
  const draft=save(base,'one',{0:{value:'11'}});
  assert.equal(draft.practicePapers[0].practice.checked,0);
  const paused=readLog(JSON.stringify(save(draft,'one',{0:{value:'11',at:80,seconds:19,checked:true}})));
  const resume=resumeRun(paused.practicePapers[0]);
  assert.equal(resume.cursor,1);
  assert.equal(resume.runId,'one');
  assert.equal(resume.drafts[0].value,'11');
  const log=save(paused,'one',{0:{value:'45',checked:true},1:{value:'45',seconds:10,checked:true}},true,101);
  const r=log.practicePapers[0];
  assert.equal(r.practice.finished,true);
  assert.equal(log.history.length,0);
  assert.equal(log.practicePapers.length,1);
  assert.equal(r.mistakes.join(','),'id0');
  assert.equal(r.score,3);
  assert.equal(r.maxScore,300);
  assert.equal(r.skipped,73);
  assert.equal(percent(r.correct,r.incorrect),'50%');
  assert.equal(r.result.times[0],19000);
  const again=readLog(JSON.stringify(save(log,'two',{0:{value:'45',checked:true}},true,102)));
  assert.equal(again.practicePapers.length,2);
  assert.equal(again.practicePapers[0].score,4);
  assert.equal(again.practicePapers[1].score,3);
  const groups=paperIndex([...again.practicePapers,{...r,ids:r.ids.slice(1)},{...r,ids:[r.ids[0],...r.ids.slice(0,-1)]}],bank);
  assert.equal(groups.get(title).length,2);
  again.practicePapers[0].practice.drafts[0].value=null;
  assert.throws(()=>readLog(JSON.stringify(again)),/Invalid history/);
});

test('estimates require all IDs of this shift, exclude paused or mixed sessions, and use only published bands',()=>{
  const {shifts,shiftEstimate,exactPaper,recordPaper}=api.exports;
  assert.equal(shifts.length,38);
  assert.equal(new Set(shifts.map(s=>s.date)).size,38);
  for(const s of shifts){
    for(const [marks,p] of s.points)assert.equal(shiftEstimate(marks,s),'≈ '+p.toFixed(2),s.date);
    assert.equal(shiftEstimate(-1,s),'Below '+s.points[0][1]);
    assert.equal(shiftEstimate(300,s),s.points.at(-1)[1]+'+');
  }
  const title='April 2 AM';
  const qs=Array.from({length:75},(_,i)=>({...q('id'+i,'Optics'),subject:['Physics','Chemistry','Mathematics'][i%3],
    source:'JEE Main 2026 · 02 April · Shift 1 · Original Q'+(i+1)}));
  const bank=new Map(qs.map(question=>[question.bank.id,{question,paper:title}]));
  const log=recordPaper({history:[]},'one',title,qs,{0:{value:'45',checked:true}},0,true,100,{items:{}});
  const r=log.practicePapers[0];
  const row=exactPaper(r,bank);
  assert.equal(row.shift.p99,178);
  assert.equal(shiftEstimate(178,row.shift),'≈ 99.00');
  assert.equal(exactPaper({...r,practice:{...r.practice,finished:false}},bank),undefined);
  assert.equal(exactPaper({...r,ids:r.ids.slice(1),maxScore:296,skipped:73},bank),undefined);
  qs[74].source=qs[74].source.replace('Shift 1','Shift 2');
  assert.equal(exactPaper(r,bank),undefined);
  for(const item of qs)item.source=item.source.replace('Shift 1','Shift 2');
  assert.equal(exactPaper(r,bank).shift.p99,183);
});

test('topic summaries combine different questions, keep subjects separate and avoid unknown pairs',()=>{
 const {groupTypes,prioritise,counts,practiceSelection,latestResults}=api.exports;
 const ids=['nta26:69112117','nta26:69112120','nta26:69112172','nta26:69112173','unlabelled1','unlabelled2'];
 const bank=new Map(ids.map((id,i)=>[id,{question:{...q(id,'One chapter'),subject:i<2?'Mathematics':'Chemistry'}}]));
 const items=Object.fromEntries(ids.map((id,i)=>[id,{at:i+12,correct:i%2===0,value:i%2===0?'45':'1',misses:0}]));
 const log={items,skippedAt:{[ids[2]]:40},journal:{version:2,byId:{[ids[3]]:[{at:30,stuck:true,value:'',ok:false}]}}};
 const latest=latestResults(log,[],bank);
 assert.equal(latest.size,6);
 const types=prioritise(groupTypes(latest,bank));
 assert.equal(types.length,2);
 assert.equal(types[0].n.Correct,1);
 assert.equal(types[0].n.Incorrect,1);
 assert.equal(types[1].n.Skipped,2);
 assert.equal(practiceSelection(types[0].rows)[0].state,'Incorrect');
 assert.equal(practiceSelection(types[1].rows,'Correct').length,0);
 bank.get(ids[1]).question.subject='Chemistry';
 assert.equal(prioritise(groupTypes(latest,bank)).length,1);
 assert.equal(counts(latest.values()).Incorrect,2);
});
test('topic history ignores untouched paused questions and preserves a correction after the initial check',()=>{
 const {recordPaper,latestResults,sessionResults}=api.exports;
 const qs=[q('a','Optics'),q('b','Optics'),q('c','Optics'),q('d','Optics',null)];
 const bank=new Map(qs.map(question=>[question.bank.id,{question}]));
 const first={0:{at:10,checked:true,value:'7'},1:{value:'',skippedAt:15},2:{value:'1'}};
 const solo={items:{a:{at:20,value:'45',correct:true,misses:1}},skippedAt:{b:15}};
 const saved=recordPaper({history:[]},'one','Topic check',qs,first,1,false,25,solo);
 const paused=saved.practicePapers[0];
 const entries=latestResults(solo,[paused],bank);
 assert.equal(entries.get('a').state,'Correct');
 assert.equal(entries.get('b').state,'Skipped');
 assert.equal(entries.size,2);
 const view=sessionResults(qs,paused.result,paused);
 assert.equal(view.get('a').state,'Incorrect');
 assert.equal(view.size,2);
 const done=recordPaper(saved,'one','Topic check',qs,first,1,true,30,solo).practicePapers[0];
 assert.equal(latestResults(solo,[done],bank).size,3);
 assert.equal(sessionResults(qs,done.result,done).size,3);
 const timed=checkpoint({history:[]},{id:'test',ids:['a','b','c','d'],title:'test',minutes:60},qs,
  {submitted:'manual',responses:{0:{saved:'6'},1:{saved:'45'}},deadline:0,index:2},40).history[0];
 const last=latestResults(solo,[timed,done,timed],bank);
 assert.equal(last.get('a').state,'Incorrect');
 assert.equal(last.get('b').state,'Correct');
 assert.equal(last.get('c').state,'Skipped');
 assert.equal(last.size,3);
 assert.equal(latestResults({items:{}},[{...timed,result:{...timed.result,invalid:true}}],bank).size,0);
});
test('student screens keep links inside WTFish, with embedded references restricted to their frame',()=>{
 const fs=require('node:fs'),path=require('node:path');
 for(const dir of ['components','app/saved-questions']){
   for(const name of fs.readdirSync(path.join(__dirname,dir)).filter(n=>n.endsWith('.tsx'))){
     const text=fs.readFileSync(path.join(__dirname,dir,name),'utf8');
     assert.ok(!/window\.open\(|target=['"]_blank|href=\{?['"]https?:/.test(text),name);
     if(text.includes('<iframe'))assert.ok(text.includes('sandbox="allow-scripts"')&&!text.includes('allow-top-navigation'));
   }
 }
});

test('a blank retake preserves earlier graded practice in quick review and attempted topics rank above untouched ones',()=>{
 const {latestResults,prioritise}=api.exports;
 const bank=new Map(questions.map(question=>[question.bank.id,{question}]));
 const log={items:{a:{at:3,value:'12',correct:false},b:{at:4,value:'45',correct:true}}};
 const entry=checkpoint({history:[]},{id:'blank',title:'Paper',ids:['a','b','c'],minutes:60},questions.slice(0,3),
   {index:0,deadline:0,submitted:'manual',responses:{}},30).history[0];
 const map=latestResults(log,[entry],bank);
 assert.equal(map.get('a').state,'Incorrect');
 assert.equal(map.get('b').state,'Correct');
 assert.equal(map.get('c').state,'Skipped');
 const attempted={key:'attempted',rows:[map.get('b'),map.get('c')]};
 const skipped={key:'skipped',rows:[map.get('c'),{id:'z',at:50,state:'Skipped'},{id:'y',at:80,state:'Skipped'}]};
 assert.equal(prioritise(new Map([['first',skipped],['second',attempted]]))[0].key,'attempted');
});
