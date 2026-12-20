'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {gunzipSync}=require('node:zlib');
const {isDeepStrictEqual}=require('node:util');
// Keep the large, independent solution archive off the critical path.
// For each entry store [practice_answer, plain text with TeX, original WTFish notes (1/0)].
const parts=64;
const outputs=new Set(['worked/index.json',...Array.from({length:parts},(_,i)=>'worked/'+i+'.json')]);
function publish(bank,write){
  const byId=new Map(bank.map(r=>[r.id,r.question]));
  const index=Object.create(null);
  const files=Array.from({length:parts},()=>Object.create(null));
  let n=0;
  const lessons={...require('./worked/quadratic.json'),...require('./worked/reviewed.json')};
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
  write('worked/index.json',JSON.stringify(index));
  files.forEach((content,i)=>write('worked/'+i+'.json',JSON.stringify(content)));
  console.log(n+' worked solutions matched by record and key.');
}
module.exports={outputs,publish};
