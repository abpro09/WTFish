const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {buildSync} = require('esbuild');
const code = buildSync({
  stdin: {resolveDir: __dirname, contents: `
    export {default as ExamQuestion} from './components/ExamQuestion';
    export {parseMatching} from './lib/matching';
    export {isCorrectResponse} from './lib/mockExam';
  `},
  jsx:'automatic', bundle:true, platform:'node', format:'cjs', write:false,
  external:['react','react/*','katex','katex/*'], loader:{'.css':'empty'},
}).outputFiles[0].text;
const api = {};
// The browser stylesheet import is irrelevant to server markup.
new Function('module','require',code)(api, name => name.endsWith('.css') ? {} : require(name));
const {parseMatching,ExamQuestion,isCorrectResponse} = api.exports;
const bank = JSON.parse(fs.readFileSync('../../public/study/bank.js','utf8').slice('window.bank='.length,-1));
const find = id => bank.find(r => r.question.qid === id).question;
function render(question, value='', revealAnswer=false) {
  return renderToStaticMarkup(React.createElement(ExamQuestion, {question,value,revealAnswer,onChange(){}}));
}

test('March 18 morning Chemistry preserves both lists including Unicode and inline math',()=>{
  const q = find('vhxIvDxZuBdZYxUw5w1kmlmskfq');
  const t = parseMatching(q.question_value.text);
  assert.deepEqual(t.headings,['List - I (Chemicals)','List - II (Use / Preparation / Constituent)']);
  assert.deepEqual(t.rows.map(row=>row.map(c=>c.label)),[['(a)','(i)'],['(b)','(ii)'],['(c)','(iii)'],['(d)','(iv)']]);
  assert.equal(t.rows[1][0].text,'Pd/BaSO₄');
  assert.equal(t.rows[0][1].text,'Electrodes in batteries');
  assert.equal(t.after,'Choose the most appropriate match :');
  assert.match(render(q,'A',true),/Correct matches.*<b>B\.<\/b>.*\(a\) - \(iii\)/s);
});

test('formulas, diagrams and long entries stay in the original rows',()=>{
  for (const [id,key] of [['m6rp5p6o','C'],['m6rp6k75','B'],['m6t9xuk2','A']]) {
    const q=find(id);
    const t=parseMatching(q.question_value.text);
    assert.deepEqual(q.practice_answer.value,[key]);
    assert.deepEqual(t.rows.map(r=>r[1].label),['(I)','(II)','(III)','(IV)']);
    if(id==='m6rp5p6o') assert.equal(t.rows[0][1].text,'Cp');
    if(id==='m6rp6k75') assert.deepEqual(t.rows.map(r=>r[0].text).filter(t=>t.startsWith('[')),['[FIG_1]','[FIG_2]','[FIG_3]']);
    if(id==='m6t9xuk2') assert.equal(t.rows[0][0].text,'Permeability of free space');
  }
});

test('heading variants, extra entries, malformed rows and unrelated data',()=>{
  const text='Match the following.\n(A) X │ (i) first\n(B) Y │ (ii) second\n│ (iii) third';
  const t=parseMatching(text);
  assert.equal(t.rows[2][0],null);
  assert.equal(t.rows[2][1].label,'(iii)');
  assert.ok(parseMatching(text.replace('(ii)','(i)')).review);
  assert.ok(parseMatching(text.replace('(ii) second','second')).review);
  assert.equal(parseMatching('Rate data\nRun │ Temp\n1 │ 300\n2 │ 400'),null);
  assert.equal(parseMatching('A team plays a match.'),null);
  assert.equal(parseMatching(find('2017_P1_Physics_Q13').question_value.text).headings.length,3);
});

test('bank audit: every matching stem, choice order, key, figure and review',()=>{
  let structured=0, triples=0;
  const review=[];
  for(const {question:q,id} of bank){
    const original=JSON.stringify(q);
    const result=parseMatching(q.question_value.text);
    if (!result) continue;
    const key=q.practice_answer.value.join(',');
    const preview=render(q), attempt=render(q,key), answer=render(q,key,true);
    assert.equal(JSON.stringify(q),original,id);
    assert.ok(isCorrectResponse(q,key),id);
    for(const option of Object.keys(q.options)) assert.equal(isCorrectResponse(q,option),option===key,id);
    for(const html of [preview,attempt,answer]){
      assert.deepEqual([...html.matchAll(/<input [^>]*?value="([^"]+)"/g)].map(m=>m[1]), Object.keys(q.options),id);
      assert.equal(html.includes('match-explanation'),html===answer,id);
    }
    const keyed=answer.split('class="match-explanation"')[1];
    assert.ok(keyed.includes('<b>'+key+'.</b>'),id);
    const choice=answer.split('<label ').find(s=>s.includes('value="'+key+'"'));
    assert.ok(choice.includes(keyed.split('</b>')[1].split('</div>')[0]),id);
    if(result.review){
      review.push([id,result.review]);
      assert.ok(!preview.includes('match-table'),id);
      continue;
    }
    structured++;
    if(result.headings.length===3)triples++;
    const table = html => html.match(/<table.*?<\/table>/s)[0];
    assert.equal(table(preview),table(attempt),id);
    assert.equal(table(preview),table(answer),id);
    assert.doesNotMatch(table(preview),/│|<code|Figure unavailable/,id);
    for(const row of result.rows)for(const c of row)if(c)for(const m of c.text.matchAll(/\[(P?FIG_\w+)\]/g))
      assert.ok(table(preview).includes(q.question_value.figures[m[1]]),id);
  }
  console.log({structured,triples,flagged:review.length});
  assert.deepEqual(review,require('./matching-review.json'));
  assert.equal(structured,390);
  assert.equal(triples,15);
});
