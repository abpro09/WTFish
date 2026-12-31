'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{gunzipSync}=require('node:zlib');
const {createHash}=require('node:crypto');
const data=require('./archive/papers.json');
const reader='reader/5.6.205/';
const bundles={
  'pdf.min.mjs':'cc07bb40644dad59b29059883817a67160df445449e2bec5e00c53772a2b77ac',
  'pdf.worker.min.mjs':'6726b1b6212e98eb0ec4451c8bbc8b570f11157feb0bb0875be781f725ea07e6'
};
const outputs=new Set([...Object.keys(bundles).map(f=>reader+f),reader+'LICENSE.txt','reader/papers.json']);
const exam='JEE Advanced',chapter='Mixed · chapter unassigned';
const names={P:'Physics',C:'Chemistry',M:'Mathematics'};
const order={2008:'MPC',2009:'CMP',2010:'CMP',2011:'CPM'};
const multi={
  '2008-1':[7,10],'2009-1':[9,12],'2009-2':[5,9],'2010-1':[9,13],
  '2011-1':[8,11],'2011-2':[9,12],'2012-1':[11,15],'2012-2':[15,20],
  '2013-1':[11,15],'2013-2':[1,8],'2014-1':[1,10],
  '2015-1':[9,18],'2015-2':[9,16],'2016-1':[6,13],'2016-2':[7,14]
};
const option=value=>({kind:'option',value});
function decode(s){
  if(s==='*')return {kind:'bonus',note:'Marks to all'};
  if(s==='-')return {kind:'dropped',note:'Zero marks to all'};
  if(s.includes('/'))return {kind:'any_of',value:s.split('/').map(decode)};
  if(/^\d+$/.test(s))return {kind:'number',value:+s};
  if(s.includes('.')){
    const rows=s.split('.');
    assert.equal(rows.length,4);
    let combinations=[[]];
    rows.forEach((row,i)=>{
      combinations=combinations.flatMap(prev=>row.split('+').map(part=>{
        assert.match(part,/^[p-t]+$/);
        return prev.concat([...part].map(c=>'ABCD'[i]+'-'+c));
      }));
    });
    return combinations.length===1?option(combinations[0]):{kind:'any_of',value:combinations.map(option)};
  }
  assert.match(s,/^[A-D]+$/);
  return option([...s]);
}
function record(file,paper,number,subject,raw,scan,local){
  const main=file.startsWith('main-'),year=main?2022:+file.slice(0,4);
  const id=main?'nta22:1547715456'+number:'iit-'+file+':'+number;
  const test=main?'JEE Main':exam;
  const source=paper+' · Original Q'+number+(main?' · NTA ID 1547715456'+number:' · Organising IIT');
  const practice_answer=decode(raw),matrix=raw.includes('.');
  const keyed=!['bonus','dropped'].includes(practice_answer.kind);
  const choice=/[A-D]/.test(raw)||matrix;
  const columns=matrix?(year<=2008?'pqrs':'pqrst'):'';
  const letters=[...'ABCD'].flatMap(k=>matrix?[...columns].map(c=>k+'-'+c):[k]);
  const options=choice?Object.fromEntries(letters.map(k=>[k,''])):null;
  const range=multi[file];
  const multiple=choice&&(matrix||/[A-D]{2}/.test(raw)||!!(range&&local>=range[0]&&local<=range[1]));
  for(const k of practice_answer.kind==='any_of'?practice_answer.value:[practice_answer]){
    if(k.kind!=='option')continue;
    assert(k.value.length===new Set(k.value).size && k.value.every(v=>v in options),id);
    assert(multiple||k.value.length===1,id+' requires multiple selections');
  }
  const format=matrix?'Match the columns':choice?(multiple?'Select all correct options':'Select one option'):keyed?'Enter a number':'Excluded from scoring';
  const question={qid:id,question_number:number,subject,source,question_value:{text:'Original Q'+number+' · '+format,img_url:null},
    practice_answer,options,multiple,bank:{id,exam:test,year,chapter},scan:{file,number,...scan}};
  if(!choice&&keyed)question.answer_format=main?'integer':'single_digit_integer';
  if(matrix)question.scan.columns=columns;
  return {id,exam:test,paper,chapter,suggested:false,question};
}
// Several printed items share a passage across a page break. In 2014
// Paper 1 the answer alone is on the following page.
const leadPages={'2009-1':{53:15,54:15,55:15},'2011-1':{35:15,36:15,37:15},'2014-1':{38:17},'2014-2':{31:19,32:19}};
function crop(pages,page,slot){
  const [height,masks]=pages[page-1];
  const start=slot?masks[slot-1][1]:0;
  return [page,Math.round(start*10000/height),Math.round((masks[slot]?.[0]??height)*10000/height)];
}
function rows(){
  const result=[];
  for(const [file,doc] of Object.entries(data)){
    assert.match(doc.sha,/^[a-f0-9]{64}$/);
    if(file==='main-2022-0730-2'){
      assert.equal(doc.questions.length,90);
      doc.questions.forEach(([raw,parts],i)=>{
        assert(parts.length&&parts.every(([p,top,end])=>p>0&&p<=31&&top>=0&&top<end&&end<=10000));
        result.push(record(file,'JEE Main 2022 · 30 July · Shift 2',i+1,names['PCM'[Math.floor(i/30)]],raw,{parts}));
      });
      continue;
    }
    const [year,num]=file.split('-').map(Number);
    assert(year>=2007&&year<=2016&&[1,2].includes(num));
    const paper=exam+' '+year+' · Paper '+num;
    const keys=doc.answers.map(line=>line.split(' ')),size=keys[0].length;
    assert(keys.length===3&&keys.every(a=>a.length===size));
    const answers=keys.flat();
    let i=0;
    doc.pages.forEach(([height,masks,n],p)=>{
      assert.equal(masks.length,year<2015?n:Number(n>0));
      masks.forEach(([top,end],k)=>assert(top>(masks[k-1]?.[1]||0)&&end>top&&end<=height));
      for(let j=0;j<n;j++){
        const subject=names[(order[year]||'PCM')[Math.floor(i/size)]];
        const scan={page:p+1,slot:year<2015?j:0};
        const lead=leadPages[file]?.[i+1];
        if(lead){
          scan.parts=[crop(doc.pages,lead,doc.pages[lead-1][1].length)];
          if(file!=='2014-1')scan.parts.push(crop(doc.pages,p+1,j));
        }
        result.push(record(file,paper,i+1,subject,answers[i],scan,i%size+1));
        i++;
      }
    });
    assert.equal(i,size*3);
  }
  assert.equal(result.length,1332);
  assert.equal(result.filter(r=>['bonus','dropped'].includes(r.question.practice_answer.kind)).length,6);
  return result;
}
function publish(bank,write){
  for(const [name,hash]of Object.entries(bundles)){
    const bytes=fs.readFileSync(path.join(__dirname,'archive',name+'.gz'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
    write(reader+name,gunzipSync(bytes));
  }
  write(reader+'LICENSE.txt',fs.readFileSync(path.join(__dirname,'archive/PDFJS-LICENSE.txt')));
  write('reader/papers.json',JSON.stringify(Object.fromEntries(Object.entries(data).map(([file,{sha,pages}])=>[file,{sha,pages}]))));
  bank.push(...rows());
  assert.equal(new Set(bank.map(r=>r.id)).size,bank.length);
  assert.equal(new Set(bank.map(r=>r.paper)).size,223);
}
module.exports={outputs,rows,decode,publish};
