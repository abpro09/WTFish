'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {gunzipSync}=require('node:zlib');
const {isDeepStrictEqual}=require('node:util');
// Keep the large, independent solution archive off the critical path.
// For each entry store [practice_answer, plain text with TeX, original WTFish notes (1/0)].
const parts=64;
const outputs=new Set(['worked/index.json','worked/coverage.json',...Array.from({length:parts},(_,i)=>'worked/'+(parts+i)+'.json'),...Array.from({length:parts},(_,i)=>'worked/'+i+'.json')]);
function publish(bank,write){
  const papers=new Map(bank.map(r=>[r.id,r.paper]));
  const byId=new Map(bank.map(r=>[r.id,r.question]));
  const index=Object.create(null);
  const files=Array.from({length:parts},()=>Object.create(null));
  let n=0;
  const lessons={...require('./worked/quadratic.json'),...require('./worked/reviewed.json'),...require('./worked/additions.json')};
  for(let i=0;i<=5;i++){
    const content=i===5?lessons:JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname,'worked',i+'.json.gz'))));
    // Replace in place so older indexes can still locate existing entries.
    for(const [id,source] of Object.entries(content)){
      if(i===5 && Object.hasOwn(index,id))continue;
      const entry=Object.hasOwn(lessons,id)?lessons[id]:source;
      const q=byId.get(id);
      const [key,text,original]=entry;
      if(!q || !key || !isDeepStrictEqual(key,q.practice_answer) || Object.hasOwn(index,id)
        || typeof text!=='string' || text.length<40 || text.length>7000 || /https?:|<img|<script/i.test(text)
        || ![0,1].includes(original)) throw Error('Review solution '+id);
      const bucket=n++%parts;
      index[id]=bucket;
      files[bucket][id]=entry;
    }
  }
  // Preserve existing buckets. References are separate from worked text, so
  // a link alone never satisfies the worked-only practice filter.
  const refs=Array.from({length:parts},()=>Object.create(null));
  const coverage={...index};
  let refCount=0;
  for(let i=0;i<3;i++){
    const extra=JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname,'worked','more'+i+'.json.gz'))));
    for(const [id,entry] of Object.entries(extra)){
      const [key,text,marker,images,route,match]=entry;
      const q=byId.get(id);
      if(!q||!key||!isDeepStrictEqual(q.practice_answer,key)||Object.hasOwn(coverage,id)||marker!==0||
         typeof text!=='string'||(text&&text.length<40)||text.length>7000||/https?:|<img|<script/i.test(text)||
         !Array.isArray(images)||images.some(u=>!/^https:\/\/(?:app-content|imagex|gateclass(?:\.static)?)\.cdn\.examgoal\.net\/[a-zA-Z0-9_.?=/&%-]+$/.test(u))||
         (text&&!isDeepStrictEqual(text.match(/\[FIG_\d+\]/g)||[],images.map((_,j)=>'[FIG_'+(j+1)+']')))||
         (match==='paper'?(!/^jan28\/(?:[2-9]|[1-7]\d|8[01])$/.test(route)||
           papers.get(id)!=='JEE Main 2026 · 28 January · Shift 1'||text||images.length):
         (route&&(!/^jee-(main|advanced)\/jee-\1-\d{4}-[a-z0-9-]+\/[a-zA-Z0-9_-]+$/.test(route)||
           !route.includes('-'+q.bank.year+'-')||!route.startsWith(q.bank.exam.toLowerCase().replace(' ','-')+'/')||
           !['aligned','ordinal','reordered','stem'].includes(match))))||
         (!text&&!images.length&&!route))throw Error('Review additional solution '+id);
      if(text){
        const bucket=n++%parts;
        coverage[id]=index[id]=bucket;
        files[bucket][id]=entry;
      }else{
        const bucket=refCount++%parts;
        coverage[id]=parts+bucket;
        refs[bucket][id]=entry;
      }
    }
  }
  // Reuse existing worked buckets so older indexes can still resolve them.
  const authored={...require('./worked/solutions.json'),...require('./worked/april02.json'),...require('./worked/january.json')};
  for(const [id,note] of Object.entries(require('./ui/lib/lessons.json'))){
    const key=typeof note.key==='number'?{kind:'number',value:note.key}:{kind:'option',value:note.key.split(',')};
    if(note.status!=='checked'||!isDeepStrictEqual(key,byId.get(id)?.practice_answer))throw Error('Lesson key '+id);
    if(note.enhance)continue;
    if(authored[id]||Object.hasOwn(index,id))throw Error('Existing worked entry '+id);
    authored[id]=[key,note.steps.join('\n'),1];
  }
  for(const [id,entry] of Object.entries(authored)){
    const [key,text,original]=entry;
    const q=byId.get(id);
    if(!q||!key||!isDeepStrictEqual(q.practice_answer,key)||entry.length!==3||original!==1||
       typeof text!=='string'||text.length<40||text.length>7000||/https?:|<img|<script|\[FIG_/i.test(text))
      throw Error('Review authored solution '+id);
    const previous=coverage[id];
    const reference=previous>=parts?refs[previous-parts][id]:null;
    if(previous>=parts){
      delete refs[previous-parts][id];
      refCount--;
    }
    const bucket=Object.hasOwn(index,id)?index[id]:n++%parts;
    coverage[id]=index[id]=bucket;
    files[bucket][id]=reference?.[4]&&reference[5]==='aligned'?[...entry,[],reference[4],reference[5]]:entry;
  }
  for(const id of Object.keys(require('./ui/lib/concerns.json'))){
    if(!byId.has(id)||Object.hasOwn(index,id))throw Error('Review disputed item '+id);
    // A local discrepancy note supersedes a reference. Do not include it in
    // worked-only practice or count it as an unresolved external reference.
    if(Object.hasOwn(coverage,id)){
      const slot=coverage[id]-parts;
      if(!refs[slot]?.[id])throw Error('Review reference '+id);
      delete refs[slot][id];delete coverage[id];refCount--;
    }
  }
  write('worked/coverage.json',JSON.stringify(coverage));
  refs.forEach((content,i)=>write('worked/'+(parts+i)+'.json',JSON.stringify(content)));
  console.log(refCount+' external references kept separate.');
  write('worked/index.json',JSON.stringify(index));
  files.forEach((content,i)=>write('worked/'+i+'.json',JSON.stringify(content)));
  console.log(n+' worked solutions matched by record and key.');
}
module.exports={outputs,publish};
