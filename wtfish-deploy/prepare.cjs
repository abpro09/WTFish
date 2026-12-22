'use strict';
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const files=require('./files.json');
const cfg=require('./vercel.template.json');
const {images}=require('./main-update.cjs');
const {outputs}=require('./discovery.cjs');
const worked=require('./worked.cjs');
const build=require('./build.cjs');
function preview(dir) {
  const mime={xml:'application/xml',js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',woff2:'font/woff2',woff:'font/woff',ttf:'font/ttf',json:'application/json',txt:'text/plain',csv:'text/csv'};
  const server=http.createServer((req,res)=>{
    if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
    let url;
    try {url=new URL(req.url,'http://127.0.0.1');} catch {return res.writeHead(400).end();}
    const loc=url.pathname.replace(/\/$/,'')||'/';
    const redirect=cfg.redirects.find(row=>new RegExp('^'+row.source.replace(/\./g,'\\.').replace(/:\w+/g,'[^/]+')+'$').test(loc));
    if(redirect) return res.writeHead(307,{Location:redirect.destination+(!redirect.destination.includes('?')?url.search:'')}).end();
    let key=loc==='/'?'index.html':loc.slice(1);
    if(loc!=='/' && key.endsWith('.html') && outputs.has(key))
      return res.writeHead(308,{Location:(key==='index.html'?'/':loc.slice(0,-5))+url.search}).end();
    if(outputs.has(key+'.html')) key+='.html';
    if(key!=='scan-terms.json' && !Object.hasOwn(files,key) && !outputs.has(key) && !images.has(key) && !worked.outputs.has(key))return res.writeHead(404).end('Not found');
    const filename=path.join(dir,key);
    for(const h of cfg.headers[0].headers)res.setHeader(h.key,h.value);
    res.setHeader('Content-Type',mime[key.split('.').pop()]||'application/octet-stream');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Length',fs.statSync(filename).size);
    if(req.method==='HEAD')return res.end();
    fs.createReadStream(filename).on('error',()=>res.destroy()).pipe(res);
  });
  server.once('error',e=>{console.error(e.code==='EADDRINUSE'?'Port 4173 is already in use. Stop the earlier preview before retrying.':e.message);process.exitCode=1;});
  server.listen(4173,'127.0.0.1',()=>console.log('Preview at http://127.0.0.1:4173/  |  Stop with Ctrl+C. No upload or Git changes have been made by the preview server.'));
}
try {
  const file=path.resolve(__dirname,'..','vercel.json');
  const normalize=s=>s.replace(/\r\n/g,'\n').trim();
  const template=fs.readFileSync(path.join(__dirname,'vercel.template.json'),'utf8');
  if(fs.existsSync(file) && normalize(fs.readFileSync(file,'utf8'))!==normalize(template)) throw new Error('Existing vercel.json differs. No overwrite. Review it alongside wtfish-deploy/vercel.template.json.');
  const dir=build();
  if(!fs.existsSync(file))fs.writeFileSync(file,template,{flag:'wx'});
  console.log('Vercel configuration ready. Your Next.js source and public/study are unchanged.');
  if(!process.argv.includes('--build-only'))preview(dir);
} catch(e){console.error('Preparation stopped. '+e.message);process.exitCode=1;}
