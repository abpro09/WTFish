'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {buildSync}=require('./ui/node_modules/esbuild');
const {parseAnswer,checkEdition}=require('./main-update.cjs');
const {outputFiles}=buildSync({
  stdin:{resolveDir:path.join(__dirname,'ui'),contents:
    "export * from './lib/mockExam';export * from './lib/studyLog';"},
  bundle:true,platform:'node',format:'cjs',write:false
});
const api={};
new Function('module','require',outputFiles[0].text)(api,require);
const {scorePaper,isCorrectResponse,readLog,checkpoint}=api.exports;
const dir=require('./build.cjs')();
const load=file=>JSON.parse(fs.readFileSync(file,'utf8').slice(12,-1));
const base=load(path.resolve(__dirname,'../public/study/bank.js'));
const rows=load(path.join(dir,'bank.js'));
const questions=new Map(rows.map(r=>[r.id,r.question]));

test('preserves every historical position, label, choice and existing key',()=>{
  let added=0;
  for(const [i,old] of base.entries()){
    const row=rows[i];
    if(old.question.practice_answer)assert.deepEqual(row,old);
    else {
      const copy=structuredClone(row);
      if(copy.question.practice_answer) {
        added++;
        delete copy.question.practice_answer;
      } else {
        assert.match(copy.question.source,/Dropped by NTA/);
        copy.question.source=copy.question.source.split(' · Dropped by NTA')[0];
      }
      assert.deepEqual(copy,old);
    }
  }
  assert.equal(added,700);
  assert.equal(rows.length-base.length,740);
  const bad=[...rows];
  bad[0]={...rows[0],question:{...rows[0].question,practice_answer:null}};
  assert.throws(()=>checkEdition(bad),/Unexpected missing/);
});

test('all January option positions map to final key IDs and all shift totals score',()=>{
  let images=0;
  for(const shift of require('./main-data/january.json')){
    const answers={},paper=[];
    for(const [,id,,opts,accepted] of shift.rows) {
      const q=questions.get('nta26:'+id);
      for(const value of [q.question_value,...Object.values(q.options)]){
        assert.ok(fs.statSync(path.join(dir,value.img_url)).size>4);
        images++;
      }
      opts.forEach((opt,i)=>assert.equal(isCorrectResponse(q,'ABCD'[i]),accepted.includes(opt),id));
      if(!opts.length){
        accepted.forEach(x=>assert.ok(isCorrectResponse(q,x),id));
        assert.equal(isCorrectResponse(q,'-999999999'),false);
      }
      answers[paper.length]={saved:opts.length?'ABCD'[opts.indexOf(accepted[0])]:accepted[0]};
      paper.push(q);
    }
    const total=scorePaper(paper,answers).total;
    assert.equal(total.score,4*paper.length);
    assert.equal(total.ungraded,0);
    assert.equal(total.correct,paper.length);
  }
  assert.equal(images,3108);
});

test('numerical keys, bounds, alternatives, saved answers and the NTA drop',()=>{
  const prism=questions.get('main:m9e5j3sx');
  assert.ok(isCorrectResponse(prism,'45'));
  assert.equal(isCorrectResponse(prism,'44'),false);
  const q={practice_answer:parseAnswer(' 18TO24 OR -1.25to-1 ' )};
  for(const s of ['18','20','24','-1.25','-1'])assert.ok(isCorrectResponse(q,s));
  for(const s of ['','17','24.01','-2','x'])assert.equal(isCorrectResponse(q,s),false);
  assert.throws(()=>parseAnswer('12TO11'));
  assert.throws(()=>parseAnswer(''));
  const drop=questions.get('main:RKOYBPFhHRD07iuEMO1kmipsnfx');
  const ids=[prism.bank.id,drop.bank.id];
  const prior={id:'existing',title:'Previous attempt',at:20,ids,correct:0,incorrect:0,skipped:0,ungraded:2,seen:[],mistakes:[],minutes:20};
  const active={id:'resume',title:'Chapter',minutes:10,ids,attempt:{responses:{0:{saved:'45'},1:{draft:'4'}},index:1,deadline:99999999}};
  const log=readLog(JSON.stringify({active,history:[prior]}));
  const after=checkpoint(log,log.active,log.active.ids.map(id=>questions.get(id)),{...active.attempt,submitted:'manual'},40);
  assert.deepEqual(after.history[1],prior);
  assert.equal(after.history[0].correct,1);
  assert.equal(after.history[0].ungraded,1);
  assert.equal(after.history[0].incorrect,0);
});

test('published paper counts match all audited Main sessions',()=>{
  const csv=fs.readFileSync(path.join(dir,'papers.csv'),'utf8').trim().split('\n');
  const audit=fs.readFileSync(path.join(__dirname,'main-data/coverage.csv'),'utf8').trim().split('\n').slice(1);
  assert.equal(audit.length,182);
  for(const line of audit){
    const [name,source,omit,repeat,count,scored]=line.split(',');
    assert.equal(+source-omit-repeat,+count);
    assert.ok(csv.some(r=>r.startsWith([name,count,scored,''].join(','))),name);
  }
});
