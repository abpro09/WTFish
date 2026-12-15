const test = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const mix = esbuild.buildSync({entryPoints:['lib/subjectMix.ts'],write:false,bundle:true,platform:'node',format:'cjs'}).outputFiles[0].text;
const api={};
require('node:vm').runInNewContext(mix,{module:api});
const {splitQuestions,sampleSections}=api.exports;

test('balanced splits preserve all active subjects and respect pool limits',()=>{
  for(const [caps,total,expected] of [
    [[100,100,100],75,[25,25,25]], [[0,20,20],11,[0,6,5]], [[10,0,0],20,[10,0,0]],
    [[1,50,50],10,[1,5,4]], [[1,2,3],40,[1,2,3]], [[50,50,50],0,[0,0,0]],
    [[80,90,100],101,[0,0,0]],
  ])assert.deepEqual([...splitQuestions(caps,total)],expected);
});

test('manual allocations are sampled without duplicates in subject order',()=>{
  const pools=['P','C','M'].map(x=>Array.from({length:15},(_,i)=>x+i));
  const orig=JSON.stringify(pools);
  const ids=sampleSections(pools,[3,4,5]);
  assert.equal(new Set(ids).size,12);
  assert.equal(ids.map(id=>id[0]).join(''),'PPPCCCCMMMMM');
  assert.equal(JSON.stringify(pools),orig);
  assert.throws(()=>sampleSections(pools,[3,4,16]),/Invalid section/);
});
