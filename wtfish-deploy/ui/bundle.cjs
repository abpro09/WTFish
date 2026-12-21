const esbuild=require('esbuild'),fs=require('fs')
esbuild.build({
  stdin:{loader:'tsx',resolveDir:__dirname,contents:`
  import {createRoot} from 'react-dom/client';
  import {enterStudy} from './lib/milestones';
  import Studio from './components/ChapterTestBuilder';
  import Saved from './app/saved-questions/page';
  if(document.readyState==='complete')enterStudy();else addEventListener('DOMContentLoaded',enterStudy,{once:true});
  const landing=new URLSearchParams(location.search).get('view');
  const views={'practice':'/practice','papers':'/paper-archive','questions':'/pyqs','progress':'/progress','saved':'/saved-questions'};
  if(!location.hash && Object.hasOwn(views,landing)) history.replaceState(null,'',location.pathname+'#'+views[landing]);
  for (const r of window.bank || []) {
    if(r.paper.includes('22th July')){
      r.paper=r.paper.replace('22th July','22nd July');
      r.question.source=r.question.source.replace('22th July','22nd July');
    }
  }
  const root=createRoot(document.getElementById('app'));
  let index=0;
  function route(){
    const page=location.hash.slice(1).split("?")[0];
    const tabs={'/build-test':0,'/practice':4,'/paper-archive':3,'/pyqs':1,'/progress':2,'/revision':7,'/planner':8,'/insights':9,'/formulas':10};
    if(!Array.isArray(window.bank)||window.bank.length!==15100) return root.render(<p>Question data did not load. Please refresh to try again.</p>);
    root.render(page==='/saved-questions'?<Saved/>:<Studio key={++index} initialTab={tabs[page]??(!page&&new URLSearchParams(location.search).has('chapter')?0:5)} bank={window.bank}/>);
    scrollTo(0,0)
  }
  addEventListener('hashchange',()=>{
    if(history.state===null)history.replaceState({wtFrom:true},'');
    route();
  });
  if(history.state===null)history.replaceState({wtFrom:false},'');
  addEventListener('wtfishnav',route);
  route();
  `},
  plugins:[{name:'local',setup(b){
    b.onResolve({filter:/^next\/link$/},a=>({path:'link',namespace:'local'}))
    b.onLoad({filter:/.*/,namespace:'local'},()=>({resolveDir:__dirname,loader:'tsx',contents:`export default function Link({href,...props}){return <a {...props} href={'#'+href} onClick={()=>{if(location.hash==='#'+href)dispatchEvent(new Event("wtfishnav"))}}/>}`}))
  }}],
  outfile:require('node:path').join(__dirname,'../client/app.js'),bundle:true,minify:true,assetNames:'fonts/[name]-[hash]',jsx:'automatic',
  loader:{'.woff':'file','.woff2':'file','.ttf':'file'},
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_WTFISH_STATIC':'"1"','process.env.NEXT_PUBLIC_WTFISH_PYQS':'"disabled"'}
}).then(() => {
  const crypto=require('node:crypto');
  const path=require('node:path');
  const deploy=path.join(__dirname,'..');
  const client=path.join(deploy,'client');
  const local=path.join(deploy,'..','public','study');
  const manifest=require('../files.json');
  const hash=(data)=>crypto.createHash('sha256').update(data).digest('hex');
  let html=fs.readFileSync(path.join(client,'index.html'),'utf8').replaceAll('\r\n','\n');
  for (const name of ['app.js','app.css']) {
    const bytes=fs.readFileSync(path.join(client,name));
    const version=hash(bytes);
    const integrity=crypto.createHash('sha384').update(bytes).digest('base64');
    const pattern=new RegExp('\\./'+name.replace('.','\\.')+'[?]v=[a-f0-9]+" integrity="sha384-[^"]+"');
    if(!pattern.test(html))throw Error('Cannot update '+name);
    html=html.replace(pattern,'./'+name+'?v='+version.slice(0,14)+'" integrity="sha384-'+integrity+'"');
    manifest[name][1]=version;
    fs.writeFileSync(path.join(local,name),bytes);
  }
  fs.writeFileSync(path.join(client,'index.html'),html);
  manifest['index.html'][1]=hash(html);
  fs.writeFileSync(path.join(deploy,'files.json'),'{'+Object.entries(manifest).map(([k,v])=>JSON.stringify(k)+':['+v.map(x=>JSON.stringify(x)).join(',\n')+']').join(',\n')+'}');
}).catch(e=>{console.error(e);process.exitCode=1;});
