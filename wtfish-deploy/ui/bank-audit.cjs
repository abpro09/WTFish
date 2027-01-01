'use strict';
// Run after building a release. Exercise the same renderer and grading as the browser.
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const dir=path.resolve(__dirname,'../../out/wtfish');
const bank=JSON.parse(fs.readFileSync(path.join(dir,'bank.js'),'utf8').slice(12,-1));
const compiled=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export {default as ExamQuestion} from './components/ExamQuestion';
    export {default as Formula} from './components/Formula';
    export {Explanation} from './components/WorkedSolution';
    export * from './lib/mockExam';
    export * from './lib/practiceAnswer';
    export {shifts,exactPaper} from './lib/projection';
  `},jsx:'automatic',platform:'node',bundle:true,format:'cjs',write:false,
  external:['react','react/*','katex','katex/*'],loader:{'.css':'empty'}
}).outputFiles[0].text;
const api={};
new Function('module','require',compiled)(api,n=>n.endsWith('.css')?{}:require(n));
const {ExamQuestion,scoringKey,isCorrectResponse,scorePaper,specialStatus,answerText}=api.exports;
const renderFormula=children=>renderToStaticMarkup(React.createElement(api.exports.Formula,null,children));
assert.match(renderFormula(String.raw`Some $$x^2$$ units`),/class="formula-inline"/);
assert.match(renderFormula(String.raw`$$\int_0^1 x\,dx$$`),/class="formula-block"/);
assert.match(renderFormula(String.raw`\[\frac12\]`),/katex-display/);
assert.match(renderFormula(String.raw`\$5 and \(a\)`),/^\$5 and <span class="formula-inline"/);
assert.match(renderFormula(String.raw`$\badMacro{<script>}$`),/formula-source.*&lt;script&gt;/);
assert.doesNotMatch(renderFormula(String.raw`$\badMacro{<script>}$`),/<script>/);
const problems=[],assets=new Set(),papers=new Map(),seen=new Set();
let checks=0,views=0,rangeChecks=0;
function responses(a){
  if(a.kind==='option')return [a.value.join(','),[...a.value].reverse().join(',')];
  if(a.kind==='number')return [String(a.value)];
  if(a.kind==='range'){
    assert.ok(a.min<=a.max);
    rangeChecks++;
    return [a.min,a.min+(a.max-a.min)/2,a.max].map(String);
  }
  assert.equal(a.kind,'any_of');
  return a.value.flatMap(responses);
}
for(const row of bank){
  const {question:q,id,paper}=row;
  try{
    assert.ok(id && id===q.bank.id && !seen.has(id));seen.add(id);
    const key=scoringKey(q);
    const examples=key?responses(key):[];
    if(!key)assert.ok(specialStatus(q));
    for(const value of examples){assert.ok(isCorrectResponse(q,value),value);checks++}
    for(const value of ['',' ','NaN','Infinity','1.2.3','invalid']){
      assert.equal(isCorrectResponse(q,value),false,value);checks++;
    }
    if(Object.keys(q.options||{}).length){
      const letters=Object.keys(q.options);
      // Exercise all standard selections. For a 4×5 matrix test every pair
      // alone and every single change to each accepted combination.
      const masks=new Set();
      if(letters.length<=4)for(let i=1;i<2**letters.length;i++)masks.add(i);
      else {
        assert.ok(q.scan?.columns&&[16,20].includes(letters.length));
        for(let i=0;i<letters.length;i++){
          masks.add(1<<i);
          for(const answer of examples){
            const exact=answer.split(',').reduce((n,v)=>n|(1<<letters.indexOf(v)),0);
            masks.add(exact);masks.add(exact^(1<<i));
          }
        }
      }
      for(const mask of masks){
        const s=letters.filter((v,n)=>mask&(1<<n)).join(',');
        assert.equal(isCorrectResponse(q,s),examples.some(r=>r.split(',').sort().join(',')===s.split(',').sort().join(',')),s);checks++;
      }
    }
    if(key?.kind==='range')for(const v of [key.min-0.001,key.max+0.001]){
      assert.equal(isCorrectResponse(q,String(v)),false);checks++;
    }
    assert.ok(answerText(q).length);
    const value=examples[0]||'';
    if(!papers.has(paper))papers.set(paper,[]);
    papers.get(paper).push({q,value});
    for(const [draft,revealAnswer] of [['',false],[value,false],[value,true]]){
      const html=renderToStaticMarkup(React.createElement(ExamQuestion,{question:q,value:draft,revealAnswer,onChange(){}}));
      views++;
      assert.ok(!/\[Figure unavailable\]|Image unavailable in this saved version|<code\b|katex-error|\[P?FIG_\w+\]/.test(html),'unrendered formula or figure');
      assert.equal((html.match(/type="(?:radio|checkbox)"/g)||[]).length,Object.keys(q.options||{}).length);
      if(!revealAnswer)assert.ok(!html.includes('data-choice='));
      for(const [,url]of html.matchAll(/<img [^>]*?src="([^"]+)"/g)){
        assert.match(url,/^\/[\w./-]+$/);assert.ok(!url.includes('..'));
        if(!assets.has(url))assert.ok(fs.statSync(path.join(dir,url)).size>0);
        assets.add(url);
      }
    }
  }catch(e){problems.push([id,e.message.slice(0,95)])}
}
for(const group of papers.values()){
  const qs=group.map(r=>r.q),graded=qs.filter(scoringKey).length;
  const full=scorePaper(qs,group.map(r=>({saved:r.value}))).total;
  assert.equal(full.score,graded*4);assert.equal(full.correct,graded);
  assert.equal(full.ungraded,qs.length-graded);
  assert.equal(scorePaper(qs,{}).total.skipped,graded);
}
console.log({records:seen.size,papers:papers.size,assets:assets.size,views,checks,rangeChecks,failures:problems.length});
console.log(problems.slice(0,12));
assert.equal(problems.length,0);assert.equal(views,3*bank.length);

let explanations=0,references=0;
for(let n=0;n<128;n++){
  const entries=JSON.parse(fs.readFileSync(path.join(dir,'worked',n+'.json'),'utf8'));
  for(const [id,entry] of Object.entries(entries)){
    const html=renderToStaticMarkup(React.createElement(api.exports.Explanation,{entry}));
    assert.ok(!/katex-error|<code\b|\[FIG_\d+\]|<a\b|<iframe\b|target="_blank"|Formula unavailable/.test(html),id);
    const diagrams=Array.from(html.matchAll(/<img [^>]*?src="([^"]+)"/g),m=>m[1].replaceAll('&amp;','&'));
    assert.deepEqual(diagrams,entry[3]||[],id);
    for(const diagram of diagrams)assert.match(diagram,/^https:\/\/(?:app-content|imagex|gateclass(?:\.static)?)\.cdn\.examgoal\.net\//,id);
    assert.equal((html.match(/loading="lazy"/gi)||[]).length,diagrams.length,id);
    assert.equal((html.match(/referrerPolicy="no-referrer"/gi)||[]).length,diagrams.length,id);
    if(entry[1])explanations++;
    else {
      assert.ok(html.includes('Load ExamSIDE here')||entry[2],id);
      references++;
    }
  }
}
console.log({explanations,references});

const byId=new Map(bank.map(r=>[r.id,r])),dates=new Set();
const worked=JSON.parse(fs.readFileSync(path.join(dir,'worked/index.json'),'utf8'));
let fullyWorked=0;
for(const [title,group] of papers){
  const ids=group.map(r=>r.q.bank.id),complete=ids.every(id=>Object.hasOwn(worked,id));
  if(complete)fullyWorked++;
  if(title==='JEE Main 2026 · 02 April · Shift 1'){
    assert.equal(ids.length,75);assert.ok(complete);
  }
  if(!/^JEE Main 202[56]/.test(title))continue;
  const counts=scorePaper(group.map(r=>r.q),group.map(r=>({saved:r.value}))).total;
  const row=api.exports.exactPaper({...counts,ids,minutes:180,result:{submitted:'manual'}},byId);
  assert.ok(row,title);
  assert.ok(!dates.has(row.shift.date),row.shift.date);
  dates.add(row.shift.date);
}
assert.equal(dates.size,api.exports.shifts.length);
console.log({fullyWorked,matchedShifts:dates.size});
