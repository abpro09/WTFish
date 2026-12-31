'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const supplement=require('./supplement.cjs');
const january = require('./main-data/january.json');
const fixes = require('./main-data/keys.json');
const exam = 'JEE Main';
const chapter = 'Mixed · chapter unassigned';
const dropped = 'RKOYBPFhHRD07iuEMO1kmipsnfx';
const keyURL = 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/02/202602161216637872.pdf';
const jpg = (id,pos) => 'n26/jan-'+id+'-'+pos+'.jpg';
const images = new Set(january.flatMap(p=>p.rows.flatMap(([,id,,, ,sizes])=>sizes.map((_,pos)=>jpg(id,pos)))));
for(const file of supplement.images) images.add(file);
const sha = data => createHash('sha256').update(data).digest('hex');

function oneOf(entries) {
  assert(entries.length>0,'Empty answer list');
  return entries.length===1 ? entries[0] : {kind:'any_of',value:entries};
}
function number(s) {
  assert(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) && Number.isFinite(Number(s)),'Invalid number '+s);
  return Number(s);
}
function parseAnswer(raw, options={}) {
  return oneOf(raw.trim().split(/\s*or\s*/i).map(value=>{
    if(Object.keys(options).length) {
      assert(Object.hasOwn(options,value),'Unrecognised option '+value);
      return {kind:'option',value:[value]};
    }
    const parts=value.split(/\s*to\s*/i).map(number);
    if(parts.length===1) return {kind:'number',value:parts[0]};
    assert(parts.length===2 && parts[0]<=parts[1],'Invalid answer range '+value);
    return {kind:'range',min:parts[0],max:parts[1]};
  }));
}

function backfill(rows) {
  const byId=new Map(rows.map(r=>[r.id,r]));
  const seen=new Set();
  for(const [qid,source,raw] of fixes) {
    const r=byId.get('main:'+qid);
    assert(r && r.exam===exam && r.question.qid===qid && !seen.has(qid),'Invalid or repeated target '+qid);
    const q=r.question;
    assert(!q.practice_answer && q.correct_answer==null,'Existing key '+qid);
    assert(['review','archive'].includes(source));
    seen.add(qid);
    if(qid===dropped) {
      assert.equal(raw,null);
      q.source+=' · Dropped by NTA, excluded from scoring';
    } else {
      assert.equal(typeof raw,'string');
      q.practice_answer=parseAnswer(raw,q.options);
    }
  }
  assert.equal(seen.size,701);
}

// Packs contain only successive JPEG question and choice images. The manifest
// stores the original option IDs in display order and the NTA answers separately.
function januaryRows(write) {
  const rows=[], shifts=new Set(), seen=new Set();
  for(const {day,shift,rows:records,sha256,omitted} of january) {
    const tag='jan'+day+'s'+shift;
    assert([21,22,23,24,28].includes(day) && [1,2].includes(shift) && !shifts.has(tag));
    shifts.add(tag);
    assert.equal(records.length+omitted.length,75);
    for(const [id,answers] of omitted) {
      assert(!seen.has(id) && (answers[0]==='Drop'||(id==='444792614'&&answers.length===4)));
      seen.add(id);
    }
    const file=path.join(__dirname,'main-data',tag+'.bin');
    assert(fs.lstatSync(file).isFile());
    const pack=fs.readFileSync(file);
    assert.equal(sha(pack),sha256,tag+' image checksum');
    const paper='JEE Main 2026 · '+day+' January · Shift '+shift;
    let offset=0, last=0;
    for(const [n,qid,subject,optionIds,answers,sizes] of records) {
      assert(/^\d{9,10}$/.test(qid) && !seen.has(qid) && Number.isInteger(n) && n>last && n<=75);
      seen.add(qid);
      last=n;
      assert.equal(subject,['Mathematics','Physics','Chemistry'][Math.floor((n-1)/25)]);
      assert.equal(optionIds.length,(n-1)%25<20 ? 4 : 0);
      assert.equal(new Set(optionIds).size,optionIds.length);
      assert.equal(sizes.length,optionIds.length+1);
      const pictures=sizes.map((length,pos)=>{
        const name=jpg(qid,pos);
        assert(images.has(name) && Number.isSafeInteger(length) && length>4);
        const bytes=pack.subarray(offset,offset+length);
        assert(bytes.length===length && bytes.readUInt16BE(0)===0xffd8 && bytes.readUInt16BE(length-2)===0xffd9);
        offset+=length;
        write(name,bytes);
        return {text:null,img_url:'/'+name};
      });
      const options=Object.fromEntries(optionIds.map((_,i)=>['ABCD'[i],pictures[i+1]]));
      const practice_answer=oneOf(answers.map(a=>{
        if(!optionIds.length) return {kind:'number',value:number(a)};
        const index=optionIds.indexOf(a);
        assert(index>=0,'NTA option missing for '+qid);
        return {kind:'option',value:['ABCD'[index]]};
      }));
      const id='nta26:'+qid;
      const source=paper+' · Q'+n+' · NTA ID '+qid;
      rows.push({id,exam,chapter,paper,question:{qid,question_number:n,subject,source,
        question_value:pictures[0],options,practice_answer,bank:{id,exam,year:2026,chapter}}});
    }
    assert.equal(offset,pack.length);
  }
  assert.equal(shifts.size,10);
  assert.equal(seen.size,750);
  assert.equal(rows.length,740);
  return rows;
}

function inventory(rows) {
  const papers=new Map();
  for(const r of rows) {
    const counts=papers.get(r.paper)||[0,0,0,0,0];
    const s=['Physics','Chemistry','Mathematics'].indexOf(r.question.subject);
    assert(s>=0);
    counts[0]++;
    if(r.question.practice_answer&&!['bonus','dropped'].includes(r.question.practice_answer.kind))counts[1]++;
    counts[s+2]++;
    papers.set(r.paper,counts);
  }
  const csv=['Session,Records,With keys,Physics,Chemistry,Mathematics'];
  for(const name of [...papers.keys()].sort())csv.push([name,...papers.get(name)].join(','));
  return csv.join('\n')+'\n';
}
function checkEdition(rows) {
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  const ungraded=rows.filter(r=>!r.question.practice_answer).map(r=>r.id);
  assert.deepEqual(ungraded,['main:'+dropped],'Unexpected missing key or invalid drop list');
  assert.equal(rows.length,16053);
  assert.equal(new Set(rows.map(r=>r.paper)).size,202);
}

function sources(base) {
  const result=JSON.parse(base);
  result.januaryKey=keyURL;
  for(const p of january) result['2026-01-'+p.day+'-s'+p.shift]=p.src;
  return JSON.stringify(result,null,2)+'\n';
}

module.exports={keyURL,images,backfill,januaryRows,inventory,checkEdition,sources,parseAnswer};
