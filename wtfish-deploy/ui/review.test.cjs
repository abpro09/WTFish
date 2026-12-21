const test = require('node:test');
const assert = require('node:assert/strict');
const bundle = require('esbuild').buildSync({
  stdin:{contents:"export * from './lib/projection';export * from './lib/review';export * from './lib/studyLog';export {scorePaper} from './lib/mockExam'",resolveDir:__dirname},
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
