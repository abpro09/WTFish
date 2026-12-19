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
