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
  assert.equal(rows.length-base.length,740+213+1332);
  const bad=rows.slice(0,base.length+740+213);
  checkEdition(bad);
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

test('all keys resolve to a possible response and ranges include both endpoints',()=>{
  const {scoringKey,matchesAnswer}=api.exports;
  const counts={};
  const testKey=(q,a)=>{
    if(a.kind==='any_of'){
      assert.ok(a.value.length>1);
      for(const option of a.value)testKey(q,option);
      return;
    }
    if(a.kind==='option'){
      assert.ok(a.value.length>0);
      for(const letter of a.value)assert.ok(Object.hasOwn(q.options,letter),q.qid);
      if(a.value.length>1)assert.equal(q.multiple,true,q.qid);
      assert.ok(isCorrectResponse(q,a.value.join(',')),q.qid);
      return;
    }
    assert.equal(Object.keys(q.options??{}).length,0,q.qid);
    if(a.kind==='number'){
      assert.ok(isCorrectResponse(q,String(a.value)),q.qid);
      return;
    }
    assert.equal(a.kind,'range');
    assert.ok(Number.isFinite(a.min)&&Number.isFinite(a.max)&&a.min<=a.max);
    for(const v of [a.min,a.max,(a.min+a.max)/2])assert.ok(isCorrectResponse(q,String(v)),q.qid);
    for(const v of [a.min-0.0001,a.max+0.0001])assert.equal(matchesAnswer(a,String(v)),false);
  };
  for(const q of questions.values()){
    const key=scoringKey(q);
    const category=key?.kind||'ungraded';
    counts[category]=(counts[category]||0)+1;
    if(!key)continue;
    testKey(q,key);
    const raw=q.practice_answer;
    if(raw.kind==='range')for(const n of [raw.min,raw.max])assert.ok(isCorrectResponse(q,String(n)));
    if(raw.kind==='number'){
      const old=require('./ui/lib/accepted.json')[q.bank.id]?.replaces;
      if(old!==undefined)assert.equal(raw.value,old);
      assert.equal(isCorrectResponse(q,String(raw.value)),old===undefined,q.bank.id);
    }
  }
  console.log('Effective grading coverage',counts);
  assert.equal(counts.ungraded,7);
  assert.deepEqual(rows.filter(r=>!scoringKey(r.question)&&r.question.scan).map(r=>r.id),
    ['iit-2011-1:55','iit-2011-1:66','iit-2011-2:53','iit-2012-2:23','iit-2012-2:60','iit-2015-2:48']);
  assert.ok(isCorrectResponse(questions.get('main:7X0pxzOenCqz3yDKKljgy2xukfchqtep'),'84290'));
  assert.equal(isCorrectResponse(questions.get('advanced-2025-p1:12'),'88'),false);
});
test('bonus and dropped statuses always override fallback answers and never produce mistakes',()=>{
  const qs=['bonus','dropped'].map(kind=>({practice_answer:{kind},correct_answer:4,subject:'Physics'}));
  const response={saved:'7'};
  const result=checkpoint({history:[]},{id:'s',title:'exclusions',minutes:5,ids:['a','b']},qs,
    {submitted:'manual',responses:{0:response,1:response},index:0,deadline:60},80);
  assert.deepEqual(result.history[0].mistakes,[]);
  assert.equal(result.history[0].ungraded,2);
  assert.equal(scorePaper(qs,{0:response,1:response}).total.maxScore,0);
  const notices=require('./ui/lib/omissions.json');
  assert.equal(Object.values(notices).flat().length,37);
  for(const paper of Object.keys(notices))assert.ok(rows.some(r=>r.paper===paper),paper);
});
test('worked explanations use renderable formula markup',()=>{
  const katex=require('./ui/node_modules/katex');
  require('./ui/node_modules/katex/dist/contrib/mhchem.js');
  let formulas=0;
  const bad=[];
  for(let i=0;i<64;i++){
    const entries=JSON.parse(fs.readFileSync(path.join(dir,'worked',i+'.json'),'utf8'));
    for(const [id,[,text]] of Object.entries(entries)){
      for(const [s] of text.matchAll(/\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$[^$]+?\$/g)){
        const n=s[0]==='$'&&s[1]!=='$'?1:2;
        try{katex.renderToString(s.slice(n,-n),{trust:false,strict:false,maxExpand:500,maxSize:20});formulas++}
        catch{bad.push(id)}
      }
    }
  }
  console.log(formulas+' worked formula checks, '+bad.length+' failed');
  assert.deepEqual([...new Set(bad)],[]);
});

test('every reference is isolated from the worked-only filter and bound to the same record and key',()=>{
  const load=name=>JSON.parse(fs.readFileSync(path.join(dir,'worked',name+'.json'),'utf8'));
  const worked=load('index'),all=load('coverage');
  const seen=new Set();
  for(let i=0;i<128;i++){
    for(const [id,[answer,text,source,images=[],route,match]] of Object.entries(load(i))){
      assert.ok(!seen.has(id),id);seen.add(id);
      assert.equal(all[id],i,id);
      assert.deepEqual(answer,questions.get(id).practice_answer,id);
      assert.equal(Boolean(text),i<64,id);
      assert.equal(worked[id],i<64?i:undefined,id);
      if(text)assert.equal((text.match(/\[FIG_\d+\]/g)||[]).length,images.length,id);
      else assert.ok(images.length||route,id);
      if(route&&id.startsWith('main:'))assert.ok(route.endsWith('/'+id.slice(5)),id);
      if(match==='stem')assert.ok(!text&&id.startsWith('nta26:'),id);
    }
  }
  assert.equal(seen.size,Object.keys(all).length);
  for(const id of ['main:1l5vz59za','main:pX6k4PzHt3u5DKh2xhfDB','main:1ks1k9mag'])assert.ok(!seen.has(id));
  for(const id of Object.keys(require('./worked/additions.json')))assert.ok(Number.isInteger(worked[id]));
});

test('six superseded numeric answers match independent calculations in practice and CBT',()=>{
  function count(prefix='',left=[3,3,3]){
    if(prefix.length===9)return /012|210/.test(prefix)?1:0;
    let total=0;
    for(let i=0;i<3;i++)if(left[i]){
      left[i]--;
      total+=count(prefix+i,left);
      left[i]++;
    }
    return total;
  }
  const expected={
    'main:lvc57i6o':Math.round(4.36e-18/6.6e-34/1e13),
    'main:1l6npi0xr':Math.round(100*3*0.4*0.6*7/9),
    'main:1krz31m2x':Math.round(1000*(7.844-Math.sqrt(7.844**2-36))/2),
    'main:lv7v3qu3':6*6**2-2*6**3/3,
    'main:1lgq5dsyf':(-200*2)/(1+0.5-2),
    'main:1lgrgicm5':count()
  };
  const accepted=require('./ui/lib/accepted.json');
  assert.deepEqual(Object.keys(accepted).filter(id=>accepted[id].replaces!==undefined).sort(),Object.keys(expected).sort());
  for(const [id,value] of Object.entries(expected)){
    const q=questions.get(id);
    assert.equal(accepted[id].replaces,q.practice_answer.value);
    assert.deepEqual(api.exports.scoringKey(q),{kind:'number',value},id);
    assert.ok(require('./worked/solutions.json')[id][1].includes(String(value)),id);
    for(const [v,good] of [[value,true],[q.practice_answer.value,false]]){
      assert.equal(isCorrectResponse(q,String(v)),good,id);
      assert.equal(scorePaper([q],{0:{saved:String(v)}}).total.correct,Number(good),id);
    }
  }
});

test('disputed questions have renderable notes separate from worked solutions',()=>{
  const katex=require('./ui/node_modules/katex');
  const coverage=JSON.parse(fs.readFileSync(path.join(dir,'worked/coverage.json')));
  for(const [id,note] of Object.entries(require('./ui/lib/concerns.json'))){
    assert.ok(questions.has(id)&&!Object.hasOwn(coverage,id)&&note.length>40,id);
    for(const [,expr] of note.matchAll(/\$([^$]+)\$/g))katex.renderToString(expr,{trust:false,strict:false});
  }
});

test('corrected option explanations follow the displayed order',()=>{
  for(const [id,choice,phrase] of [
    ['main:m9fnurn9','A','select is A'],
    ['main:1ldspis14','D','answer choice D'],
    ['main:d2ySfBgbnFTePmpauK1klroo58e','A','option A'],
    ['main:DTg56QR7gdFJEwDrmI1klrnrxks','C','option C']
  ]){
    const q=questions.get(id);
    assert.deepEqual(api.exports.scoringKey(q),{kind:'option',value:[choice]},id);
    assert.ok(require('./worked/solutions.json')[id][1].includes(phrase),id);
    for(const letter of Object.keys(q.options))assert.equal(isCorrectResponse(q,letter),letter===choice,id);
  }
});

const imports=new Map(require('./archive.cjs').rows().map(r=>[r.id,r]));
function printedKey(id,q){
  const indexed=imports.get(id)?.question;
  if(!indexed)return false;
  assert.deepEqual(q,indexed,id);
  return true;
}
test('every graded record has worked steps, a reference, an explicit concern or a printed key',()=>{
  const concerns=require('./ui/lib/concerns.json');
  const load=name=>JSON.parse(fs.readFileSync(path.join(dir,'worked',name+'.json')));
  const coverage=load('coverage'),worked=load('index');
  for(const [id,q] of questions){
    if(api.exports.scoringKey(q))assert.ok(Number.isInteger(coverage[id])||Object.hasOwn(concerns,id)||printedKey(id,q),id);
  }
  for(const id of Object.keys(require('./worked/solutions.json')))assert.ok(Number.isInteger(worked[id]),id);
  assert.ok(Object.keys(worked).length>=13171);
});

test('worked explanations preserve discrete alternatives in practice and CBT',()=>{
  for(const [id,yes,no] of [
    ['nta26:695278372',['41','42'],['40','41.5','43']],
    ['nta26:444792493',['B','C','D'],['A','B,C,D']],
    ['nta26:444792585',['A','C'],['B','D','A,C']],
    ['advanced-2017-p2:14',['C','C,D'],['D','B,C']]
  ]){
    const q=questions.get(id);
    assert.ok(require('./worked/solutions.json')[id]);
    for(const value of [...yes,...no]){
      const expected=yes.includes(value);
      assert.equal(isCorrectResponse(q,value),expected,id+' '+value);
      assert.equal(scorePaper([q],{0:{saved:value}}).total.correct,Number(expected),id+' '+value);
    }
  }
});

test('range and alternative keys have local steps, an explicit dispute or an indexed printed key',()=>{
  const concerns=require('./ui/lib/concerns.json');
  const worked=JSON.parse(fs.readFileSync(path.join(dir,'worked/index.json')));
  for(const [id,q] of questions){
    const key=api.exports.scoringKey(q);
    if(key?.kind!=='range'&&key?.kind!=='any_of')continue;
    assert.ok(Object.hasOwn(worked,id)||Object.hasOwn(concerns,id)||printedKey(id,q),id);
    const parts=key.kind==='any_of'?key.value:[key];
    const intervals=[];
    const check=(saved,expected)=>{
      assert.equal(isCorrectResponse(q,saved),expected,id+' '+saved);
      assert.equal(scorePaper([q],{0:{saved}}).total.correct,Number(expected),id+' '+saved);
    };
    for(const a of parts){
      if(a.kind==='option')check(a.value.join(','),true);
      else {
        const [lo,hi]=a.kind==='range'?[a.min,a.max]:[a.value,a.value];
        for(const n of [lo,(lo+hi)/2,hi])check(String(n),true);
        intervals.push([lo,hi]);
      }
    }
    intervals.sort((a,b)=>a[0]-b[0]);
    let end;
    for(const [lo,hi] of intervals){
      if(end!==undefined&&lo>end)check(String((end+lo)/2),false);
      end=Math.max(end??hi,hi);
    }
    if(intervals.length){
      check(String(intervals[0][0]-0.001),false);
      check(String(end+0.001),false);
    }
  }
});

test('all new question numbers have a source page, grading status and unique paper position',()=>{
  assert.equal(imports.size,1332);
  assert.deepEqual(imports.get('iit-2014-1:38').question.scan.parts.map(p=>p[0]),[17]);
  assert.deepEqual(imports.get('iit-2014-2:31').question.scan.parts.map(p=>p[0]),[19,20]);
  assert.deepEqual(imports.get('iit-2009-1:55').question.scan.parts.map(p=>p[0]),[15,16]);
  const layouts=require('./archive/papers.json');
  const config=require('../vercel.json');
  assert.deepEqual(config,require('./vercel.template.json'));
  for(const [file,layout] of Object.entries(layouts)){
    const links=config.rewrites.filter(r=>r.source.endsWith('/'+file+'.pdf'));
    assert.equal(links.length,2);
    assert.match(links[0].destination,/^https:\/\/(jeeadv|nta)\.ac\.in\//);
    assert.match(links[1].destination,/^https:\/\/raw\.githubusercontent\.com\/Aldtor\/Jee\/[a-f0-9]{40}\//);
    const items=rows.filter(r=>r.question.scan?.file===file);
    const n=layout.questions?90:layout.answers[0].split(' ').length*3;
    assert.equal(items.length,n);
    for(const [pos,item]of items.entries()){
      assert.deepEqual(item,imports.get(item.id));
      const {scan,question_number:num}=item.question;
      assert.equal(num,pos+1);assert.equal(scan.number,num);
      if(layout.pages)assert.ok(layout.pages[scan.page-1][1][scan.slot]);
      else assert.ok(scan.parts.length);
    }
  }
});
test('IIT-JEE partial selections cannot earn exact credit and alternatives stay separate',()=>{
  for(const [id,yes,no] of [
    ['iit-2007-1:1',['A'],['B']],
    ['iit-2007-2:2',['A','B'],['A,B']],
    ['iit-2007-2:22',['A-s,B-q,C-p,D-r','A-q,A-s,B-q,C-p,C-q,D-q,D-r'],['A-q,B-q,C-p,D-r']],
    ['iit-2014-1:18',['2','8'],['3','4']],
    ['iit-2016-2:7',['A','A,C'],['C','B']],
    ['nta22:154771545635',['B','D'],['C','B,D']]
  ]){
    for(const response of [...yes,...no])assert.equal(isCorrectResponse(questions.get(id),response),yes.includes(response),id);
  }
  assert.equal([...imports.values()].filter(r=>r.question.scan.columns).length,57);
});
test('2022 through 2026 Main and Advanced set counts and legacy coverage',()=>{
  for(let y=2007;y<=2026;y++){
    for(const exam of ['JEE Main','JEE Advanced']){
      if(y<2022&&exam==='JEE Main')continue;
      const sets=new Set(rows.filter(r=>r.exam===exam&&r.question.bank.year===y).map(r=>r.paper));
      assert.equal(sets.size,exam==='JEE Main'?[24,24,20,19,19][y-2022]:2,exam+' '+y);
    }
  }
});

test('scans keep the full label column and mask nearby answers before drawing',async()=>{
  const code=buildSync({entryPoints:[path.join(__dirname,'ui/lib/reader.ts')],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
  const mod={};
  const calls=[];
  const ctx={fillRect(...args){calls.push(['mask',...args])},drawImage(_, ...args){calls.push(['draw',...args])}};
  const canvas=()=>({getContext:()=>ctx});
  new Function('module','document',code)(mod,{createElement:canvas});
  const pdf={getPage:async()=>({getViewport:()=>({width:1520,height:2000}),render:()=>({promise:Promise.resolve()})})};
  await mod.exports.paint({pdf,layout:{}},1,canvas(),undefined,[.1,.5]);
  assert.deepEqual(calls.shift(),['draw',0,200,1520,800,0,0,1520,800]);
  await mod.exports.paint({pdf,layout:{pages:[[1000,[[250,300],[700,750]],2]]}},1,canvas(),1);
  assert.deepEqual(calls,[['mask',0,500,1520,100],['mask',0,1400,1520,100],['draw',0,600,1520,800,0,0,1520,800]]);
});
