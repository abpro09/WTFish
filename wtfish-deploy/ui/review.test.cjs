const test = require('node:test');
const assert = require('node:assert/strict');
const bundle = require('esbuild').buildSync({
  stdin:{contents:"export * from './lib/review';export * from './lib/studyLog';export {scorePaper} from './lib/mockExam'",resolveDir:__dirname},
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
