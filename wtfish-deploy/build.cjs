'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const manifest = require('./files.json');
const discovery = require('./discovery.cjs');
const project = path.dirname(__dirname);
const study = path.join(project,'public','study');
const output = path.join(project,'out','wtfish');
function check(ok, message) { if (!ok) throw new Error(message); }
function verifyTarget(dir, prefix='') {
  for(const item of fs.readdirSync(dir,{withFileTypes:true})) {
    const relative = prefix + item.name;
    if(item.isDirectory()) verifyTarget(path.join(dir,item.name),relative+'/');
    else check(item.isFile() && (Object.hasOwn(manifest,relative) || discovery.outputs.has(relative)), 'Unexpected output file. Move it before building: '+relative);
  }
}
function build() {
  check(fs.existsSync(path.join(study,'bank.js')), 'Missing public/study/bank.js. Put the original study files in public/study at the project root.');
  check(path.basename(__dirname)==='wtfish-deploy','Extract the kit to the wtfish-deploy directory at the project root.');
  console.log('Checking the study bank and rebuilding the release…');
  for(const dir of [path.join(project,'out'),output]) {
    if(fs.existsSync(dir)) check(fs.lstatSync(dir).isDirectory(),'Unexpected output location: '+dir);
  }
  if (fs.existsSync(output)) verifyTarget(output);
  let images=0, bank, template;
  function write(name,bytes) {
    const dest=path.join(output,name);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    if(fs.existsSync(dest)) check(fs.lstatSync(dest).isFile() && fs.statSync(dest).nlink===1,'Unexpected target: '+dest);
    fs.writeFileSync(dest,bytes);
  }
  const known = new Set();
  for (const [name,[origin,hash]] of Object.entries(manifest)) {
    check(/^[a-zA-Z0-9_./-]+$/.test(name) && !name.includes('..') && !name.startsWith('/'),'Invalid name: '+name);
    const root=origin==='ui'?path.join(__dirname,'client'):study;
    const location=path.join(root,name);
    check(fs.existsSync(location) && fs.lstatSync(location).isFile(),'Missing input: '+location);
    let bytes=fs.readFileSync(location);
    if(/\.(js|css|html|json|csv|txt|svg)$/.test(name)) {
      bytes=Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n'));
    }
    check(createHash('sha256').update(bytes).digest('hex')===hash,'File differs from the tested release: '+location);
    if(name==='bank.js') {
      const src=bytes.toString('utf8');
      check(src.startsWith('window.bank=[') && src.endsWith('];'),'Unexpected question format.');
      const rows=JSON.parse(src.slice('window.bank='.length,-1));
      bank=rows;
      const ids=new Set(rows.map(r=>r.id));
      const papers=new Set(rows.map(r=>r.paper));
      const keyed=rows.filter(r=>r.question.practice_answer).length;
      check(rows.length===15100 && ids.size===15100 && papers.size===192 && keyed===14399,'Question totals differ from the tested edition.');
      for(const r of rows) {
        for(const value of [r.question.question_value,...Object.values(r.question.options||{})]) {
          if (!value || typeof value!=='object') continue;
          for(const url of [value.img_url,...Object.values(value.figures||{})]) {
            if(!url) continue;
            check(url.startsWith('/') && Object.hasOwn(manifest,url.slice(1)),'Image missing from manifest: '+url);
            known.add(url);
          }
        }
      }
      console.log('15,100 questions | 192 paper sets | 14,399 keyed | 701 ungraded');
    }
    if(/^(n26|jee-advanced|pics)\//.test(name)) images++;
    if(name==='index.html') template=bytes.toString('utf8');
    else write(name,bytes);
  }
  check(images===8018 && known.size===images,'Image count mismatch.');
  const share=path.join(__dirname,'wtfish-share.png');
  check(fs.lstatSync(share).isFile(), 'Missing share image');
  const png=fs.readFileSync(share);
  check(createHash('sha256').update(png).digest('hex')==='03c0a16b6534f2fc28a11c7128df6aaa7fcddb187601679bf159d7cd56785bef','Share image changed');
  const pages=discovery.render(bank,template);
  pages['wtfish-share.png']=png;
  for(const name of discovery.outputs) write(name,pages[name]);
  console.log('Verified 8,018 question images. Built out/wtfish.');
  return output;
}
module.exports=build;
if(require.main===module) {
  try { build(); } catch(e) {console.error('Build stopped. '+e.message);process.exitCode=1;}
}
