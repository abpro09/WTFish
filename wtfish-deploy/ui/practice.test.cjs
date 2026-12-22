const test=require('node:test');
const assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
const {outputFiles}=buildSync({
  entryPoints:['lib/solo.ts'],bundle:true,platform:'node',format:'cjs',write:false,external:['react']
});
const api={};
new Function('module','require',outputFiles[0].text)(api,require);
const {checked}=api.exports;
const empty={name:'Amaan',goal:5,items:{}};
const prism={bank:{id:'main:m9e5j3sx'},practice_answer:{kind:'number',value:45}};

test('untimed retry replaces the last answer, retaining mistakes and preferences',()=>{
  const first=checked(empty,prism,'-45',10);
  const second=checked(first,prism,'450',20);
  assert.equal(second.items[prism.bank.id].misses,2);
  const fixed=checked(second,prism,'45.0',30);
  assert.deepEqual(fixed.items[prism.bank.id],{at:30,correct:true,misses:2,value:'45.0',reason:undefined});
  assert.equal(Object.keys(fixed.items).length,1);
  assert.equal(fixed.goal,5);
  assert.equal(fixed.name,'Amaan');
  assert.equal(first.items[prism.bank.id].correct,false);
  assert.deepEqual(empty.items,{});
});
test('blank and ungraded attempts leave practice and test history untouched',()=>{
  assert.equal(checked(empty,prism,' ',12),empty);
  assert.equal(checked(empty,{bank:{id:'drop'}},'1',5),empty);
  assert.equal(checked(empty,{...prism,practice_answer:{kind:'bonus'}},'1',20),empty);
});
test('untimed checking uses the same multi-select and range keys as tests',()=>{
  const check=(practice_answer,v)=>checked(empty,{...prism,practice_answer},v,1).items[prism.bank.id].correct;
  assert.equal(check({kind:'option',value:['A','B']},'B,A'),true);
  assert.equal(check({kind:'option',value:['A','B']},'B'),false);
  assert.equal(check({kind:'range',min:1,max:3},'3'),true);
  assert.equal(check({kind:'range',min:1,max:3},'3.1'),false);
});

const flow={};
const bundle=buildSync({
  stdin:{contents:"export * from './lib/revision';export * from './lib/milestones';export * from './lib/chapterPractice'",resolveDir:__dirname},
  bundle:true,platform:'node',format:'cjs',write:false
});
new Function('module','require',bundle.outputFiles[0].text)(flow,require);
const {mark,queue,signals,savePlan,readPlan}=flow.exports;
test('a correct guess, a miss and a skipped start each appear once, then clear on correction',()=>{
  const id=prism.bank.id;
  const allowed=new Map([[id,true],['guess',true],['stuck',true]]);
  let log=mark(checked(empty,prism,'-45',1),id,'Guessed');
  log=mark(checked(log,{...prism,bank:{id:'guess'}},'45',2),'guess','Guessed');
  log=mark(mark(log,'stuck','Couldn’t start'),'removed','Guessed');
  assert.deepEqual(queue(log,allowed),{ids:['stuck',id,'guess'],total:3,label:'1 missed + 1 guessed + 1 couldn’t start'});
  for(const key of allowed.keys())log=checked(log,{...prism,bank:{id:key}},'45',3);
  assert.equal(queue(log,allowed).total,0);
});
test('resume restores a draft and the first unfinished question and clears at completion',t=>{
  let store;
  global.localStorage={getItem:()=>store,setItem:(_,v)=>store=v,removeItem:()=>store=undefined};
  t.after(()=>delete global.localStorage);
  const questions=[prism,{bank:{id:'second'}}];
  const drafts={0:{value:'45',checked:true},1:{value:'1'}};
  savePlan(questions,'Optics',true,0,drafts);
  assert.equal(readPlan().index,1);
  assert.deepEqual(readPlan().drafts,drafts);
  drafts[1].checked=true;
  savePlan(questions,'Optics',true,1,drafts);
  assert.equal(readPlan(),undefined);
  store='invalid';
  assert.equal(readPlan(),undefined);
});
test('only the first check and a later visit with a retry in seven days are counted',()=>{
  const day=86400000, t=new Date(2026,5,1,12).getTime(),visit={joined:t-1};
  assert.deepEqual(signals(visit,t-1,t,false),['First answer checked']);
  assert.deepEqual(signals(visit,t+1,t+2,true),[]);
  assert.deepEqual(signals(visit,t-1,t+day,true),[]);
  assert.deepEqual(signals(visit,t+day,t+day,false),[]);
  assert.deepEqual(signals({...visit},t+8*day,t+8*day,true),[]);
  assert.deepEqual(signals(visit,t+day,t+day,true),['Retry within seven days']);
  assert.deepEqual(signals(visit,t+2*day,t+2*day,true),[]);
});
test('all transcribed quadratics have steps, hints, mistakes and renderable maths',()=>{
  const lessons=require('./lib/quadratic.json');
  const worked=require('../worked/quadratic.json');
  const katex=require('katex');
  const q1=lessons['nta26:6911211'];
  assert.deepEqual(q1.options,['0','1','2','3']);
  assert.deepEqual(worked['nta26:6911211'][0].value,['C']);
  const check=s=>{
    assert.equal(s.split('$').length%2,1);
    for(const [,tex] of s.matchAll(/\$([^$]+)\$/g))
      assert.match(katex.renderToString(tex,{strict:false}),/<math/);
  };
  assert.equal(Object.values(lessons).filter(r=>r.stem).length,17);
  for(const [id,lesson] of Object.entries(lessons)){
    if(lesson.review){check(lesson.review);assert.ok(!worked[id]);continue}
    assert.ok(lesson.stem&&lesson.mistake&&lesson.hint&&worked[id],id);
    [lesson.stem,...(lesson.options||[])].forEach(check);
  }
  for(const [,steps] of Object.values(worked))check(steps);
});

test('swipes ignore taps, vertical reading and diagonal drags',()=>{
  const {swipeStep}=flow.exports;
  for(const width of [320,360,390,1366]){
    assert.equal(swipeStep(-120,10,width),1);
    assert.equal(swipeStep(120,-12,width),-1);
    assert.equal(swipeStep(-120,115,width),0);
    assert.equal(swipeStep(14,3,width),0);
    assert.equal(swipeStep(3,-211,width),0);
  }
});
test('a full chapter keeps unique questions, prioritises unseen PYQs and preserves per-chapter drafts beyond 150',t=>{
  const {chapterRows,chapterRun}=flow.exports;
  const db=new Map();
  global.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
  t.after(()=>delete global.localStorage);
  function make(chapter,i){
    const bank={id:chapter+i,chapter,exam:'JEE Main'};
    return {...bank,question:{...prism,subject:'Physics',bank}};
  }
  const current=Array.from({length:344},(_,i)=>make('Current Electricity',i));
  const optics=make('Optics',1);
  const drop=make('Optics',2);
  drop.question.practice_answer={kind:'bonus'};
  const rows=chapterRows([...current,optics,drop,{...optics,exam:'JEE Advanced'}],'JEE Main','Physics');
  assert.deepEqual(rows.get('Optics'),[optics]);
  const chapter=rows.get('Current Electricity');
  const log=checked(empty,current[0].question,'45',1);
  const seen=new Set([current[1].id]);
  const start=chapterRun(chapter,log,seen);
  assert.equal(start.items.length,344);
  assert.equal(start.items[0].id,current[2].id);
  assert.equal(new Set(start.items.map(r=>r.id)).size,344);
  const questions=start.items.map(r=>r.question);
  savePlan(questions,'Current Electricity',true,241,{241:{value:'12'}});
  savePlan([optics.question],'Optics',true,0,{});
  assert.equal(readPlan().title,'Optics');
  const next=chapterRun(chapter,log,seen);
  assert.deepEqual(next.items,start.items);
  assert.equal(next.resume.index,241);
  assert.equal(next.resume.drafts[241].value,'12');
  savePlan([optics.question],'Optics',true,0,{0:{value:'45',checked:true}});
  assert.equal(readPlan(optics.question),undefined);
  assert.equal(readPlan(questions[0]).index,241);
});
test('review drafts retain their own timer, assistance and cursor without replacing chapter work',t=>{
  const store=new Map();
  global.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  t.after(()=>delete global.localStorage);
  const questions=[prism,{bank:{id:'second'}}];
  savePlan(questions,'Optics',true,0,{0:{value:'12'}});
  const drafts={0:{value:'45',checked:true,seconds:18,hinted:true},1:{value:'2'}};
  savePlan(questions,'Recovery',false,0,drafts,false,true);
  assert.equal(readPlan().drafts[0].value,'12');
  assert.equal(readPlan(undefined,false,true).cursor,0);
  assert.deepEqual(readPlan(undefined,false,true).drafts,drafts);
  drafts[1].checked=true;
  savePlan(questions,'Recovery',false,1,drafts,false,true);
  assert.equal(readPlan(undefined,false,true),undefined);
  assert.equal(readPlan().title,'Optics');
});
