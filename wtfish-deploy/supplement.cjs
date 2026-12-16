'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash}=require('node:crypto');
const tags = require('./main-data/chapters26.json');
const supplement = require('./main-data/supplement.json');
const images = new Set(Object.keys(supplement.files).map(f=>'legacy/'+f));

function tag2026(rows) {
  const pending=new Map(rows.filter(r=>r.id.startsWith('nta26:')).map(r=>[r.question.qid,r]));
  assert.equal(pending.size,1413);
  const allowed=new Set(rows.filter(r=>r.exam==='JEE Main'&&!r.chapter.startsWith('Mixed')).map(r=>r.chapter));
  for(const [subject,chapters] of Object.entries(tags)){
    for(const [name,ids] of Object.entries(chapters)){
      assert(allowed.has(name),'Unknown chapter '+name);
      for(const id of ids){
        const r=pending.get(id);
        assert(r && r.question.subject===subject && r.question.bank.year===2026,'Unexpected chapter target '+id);
        r.chapter=r.question.bank.chapter=name;
        r.suggested=true;
        pending.delete(id);
      }
    }
  }
  assert.equal(pending.size,0,'Missing 2026 chapter tags');
}

// A source ID refers to its own ordered choices. Copies of a shift can shuffle them.
function restore(rows,write) {
  const pack=fs.readFileSync(path.join(__dirname,'main-data/supplement.bin'));
  assert.equal(createHash('sha256').update(pack).digest('hex'),supplement.sha256);
  const unused=new Set(images);
  let offset=0;
  for(const [file,size] of Object.entries(supplement.files)){
    assert(/^[a-f0-9]{16}\.webp$/.test(file) && Number.isSafeInteger(size) && size>12);
    const data=pack.subarray(offset,offset+size);
    assert(data.length===size && data.toString('ascii',0,4)==='RIFF' && data.toString('ascii',8,12)==='WEBP');
    write('legacy/'+file,data);
    offset+=size;
  }
  assert.equal(offset,pack.length);
  const sequence=new Map(), existing=new Set(rows.map(r=>r.id));
  for(const r of rows)if(/^JEE Main 201[45] \(Online\)/.test(r.paper))
    sequence.set(r.paper,Math.max(sequence.get(r.paper)||0,r.question.question_number));
  assert.equal(sequence.size,6);
  const exam='JEE Main';
  for(const [qid,paper,subject,chapter,key,question_value,...answers]of supplement.rows){
    const id='main:'+qid;
    assert(sequence.has(paper)&&!existing.has(id)&&/^[a-zA-Z0-9]+$/.test(qid));
    existing.add(id);
    assert(/^[ABCD]$/.test(key) && answers.length===4 && new Set(answers.map(v=>JSON.stringify(v))).size===4);
    for(const v of [question_value,...answers]){
      assert(v.text.trim() && !v.img_url && !/<[a-z]+\b[^>]*>|https?:\/\//i.test(v.text));
      const names=Array.from(v.text.matchAll(/\[(FIG_\d+)\]/g),m=>m[1]);
      assert.deepEqual(names,Object.keys(v.figures||{}));
      for(const f of names) {
        const url=v.figures[f];
        assert(url.startsWith('/') && images.has(url.slice(1)));
        unused.delete(url.slice(1));
      }
    }
    const number=sequence.get(paper)+1;
    sequence.set(paper,number);
    const options=Object.fromEntries(answers.map((v,i)=>['ABCD'[i],v]));
    rows.push({id,exam,chapter,paper,question:{qid,question_number:number,subject,
      source:paper+' · Record '+qid,question_value,options,
      practice_answer:{kind:'option',value:[key]},
      bank:{id,year:Number(paper.slice(9,13)),exam,chapter}}});
  }
  assert.equal(unused.size,0);
}
module.exports={tag2026,restore,images};
