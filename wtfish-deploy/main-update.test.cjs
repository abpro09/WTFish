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
    if(old.id.startsWith('nta26:')){
      const copy=structuredClone(row);
      assert.equal(copy.suggested,true);
      assert.equal(copy.chapter,copy.question.bank.chapter);
      delete copy.suggested;
      copy.chapter=copy.question.bank.chapter=old.chapter;
      assert.deepEqual(copy,old);
    } else if(old.question.practice_answer)assert.deepEqual(row,old);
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
  assert.equal(rows.length-base.length,740+213);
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

test('the six partial sets gain scored, unique records without moving previous questions',()=>{
  const records=require('./main-data/supplement.json').rows;
  const subjects=new Map();
  for(const [qid,paper,subject,chapter,key,stem,...choices]of records){
    const q=questions.get('main:'+qid);
    assert.equal(q.subject,subject);
    assert.equal(q.bank.year,Number(paper.split(' ')[2]));
    assert.equal(q.bank.chapter,chapter);
    assert.deepEqual(q.question_value,stem);
    assert.deepEqual(Object.values(q.options),choices);
    for(const letter of 'ABCD')assert.equal(isCorrectResponse(q,letter),key===letter);
    for(const value of [stem,...choices])for(const url of Object.values(value.figures||{}))
      assert.ok(fs.statSync(path.join(dir,url)).size>12);
    if(!subjects.has(paper))subjects.set(paper,new Set());
    subjects.get(paper).add(subject);
  }
  assert.equal(subjects.size,6);
  for(const [name,group]of subjects){
    assert.equal(group.size,3);
    const set=rows.filter(r=>r.paper===name);
    assert.equal(new Set(set.map(r=>r.question.question_number)).size,set.length);
  }
});

test('every Main 2026 ID has exactly one suggested primary chapter',()=>{
  const recent=rows.filter(r=>r.id.startsWith('nta26:'));
  assert.equal(recent.length,1413);
  assert.equal(new Set(recent.map(r=>r.paper)).size,19);
  for(const r of recent){
    assert.equal(r.suggested,true);
    assert.ok(!r.chapter.startsWith('Mixed'));
    assert.equal(r.chapter,r.question.bank.chapter);
  }
});

test('worked steps are separate from questions, indexed once, and attached to the right keys',()=>{
  const loadSteps=name=>JSON.parse(fs.readFileSync(path.join(dir,'worked',name+'.json'),'utf8'));
  const index=loadSteps('index');
  const seen=new Set();
  for(let n=0;n<64;n++){
    for(const [id,[answer,text]] of Object.entries(loadSteps(n))){
      assert.equal(index[id],n);
      assert.equal(seen.has(id),false);
      seen.add(id);
      assert.deepEqual(answer,questions.get(id).practice_answer);
      assert.ok(text.length>=40);
      assert.doesNotMatch(text,/<script|<img|https?:/i);
    }
  }
  assert.equal(seen.size,Object.keys(index).length);
  assert.ok(seen.size>=9696);
  for(const id of ['main:m6rp5p6o','main:m6rp6k75','main:m9e5j3sx','nta26:6911211','advanced-2026-p2:1'])
    assert.ok(seen.has(id));
});

test('quadratic practice overlays preserve the original option positions and match the chapter',()=>{
  const guides=require('./ui/lib/quadratic.json');
  const overlay=require('./worked/quadratic.json');
  const chapter=questions.get('nta26:6911211').bank.chapter;
  const index=JSON.parse(fs.readFileSync(path.join(dir,'worked/index.json'),'utf8'));
  const group=rows.filter(r=>r.exam==='JEE Main'&&r.chapter===chapter);
  assert.equal(group.length,174);
  for(const {id,question} of group){
    if(id.startsWith('nta26:')){
      assert.ok(guides[id]?.stem);
      assert.deepEqual(Object.keys(question.options),['A','B','C','D']);
      assert.equal(guides[id].options.length,4);
      assert.ok(Object.values(question.options).every(o=>o.img_url));
      assert.deepEqual(overlay[id][0],question.practice_answer);
    }
    assert.equal(Number.isInteger(index[id]),!guides[id]?.review,id);
  }
  for(const [id,entry] of Object.entries(overlay)){
    assert.equal(questions.get(id).bank.chapter,chapter);
    const output=JSON.parse(fs.readFileSync(path.join(dir,'worked',index[id]+'.json'),'utf8'));
    assert.deepEqual(output[id],entry);
  }
});
