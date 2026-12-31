'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const build=require('./build.cjs');
const dir=build();
const bytes=name=>fs.readFileSync(path.join(dir,name));
const read=name=>bytes(name).toString('utf8');
const origin='https://www.wtfish.site';
const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const html=url=>read((url.slice(origin.length+1)||'index')+'.html');

test('crawlable sitemap and resource links cover exactly the public routes',()=>{
  assert.deepEqual(urls,['','jee-main-pyqs','jee-main-2026-question-papers','jee-advanced-pyqs','chapter-wise-jee-pyqs','jee-mock-tests','about'].map(p=>origin+'/'+p));
  const robots=read('robots.txt');
  assert.match(robots,/User-agent: \*\s+Allow: \//);
  assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
  for(const url of urls) {
    assert.ok(read('llms.txt').includes(']('+url+')'));
    assert.ok(html(urls[0]).includes('href="'+new URL(url).pathname+'"') || url===urls[0]);
  }
});

test('unique metadata, schema, sharing and lightweight guide HTML',()=>{
  const titles=new Set(), descriptions=new Set();
  assert.equal(bytes('wtfish-share.png').readUInt32BE(16),1200);
  assert.equal(bytes('wtfish-share.png').readUInt32BE(20),630);
  for(const url of urls) {
    const page=html(url);
    assert.doesNotMatch(page,/WTfish/);
    assert.match(page,/<meta property="og:site_name" content="WTFish">/);
    const one=pattern=>{
      const matches=[...page.matchAll(pattern)];
      assert.equal(matches.length,1,url+' '+pattern);
      return matches[0][1];
    };
    titles.add(one(/<title>([^<]+)<\/title>/g));
    descriptions.add(one(/<meta name="description" content="([^"]+)"/g));
    assert.equal(one(/rel="canonical" href="([^"]+)"/g),url);
    assert.equal(one(/property="og:url" content="([^"]+)"/g),url);
    assert.equal(one(/property="og:image" content="([^"]+)"/g),origin+'/wtfish-share.png?v=2');
    assert.match(page,/twitter:card" content="summary_large_image/);
    assert.ok(!page.includes('noindex'));
    const graph=JSON.parse(one(/<script type="application\/ld\+json">(.+?)<\/script>/g))['@graph'];
    assert.equal(graph[1].url,url);
    assert.equal(graph[0].name,'WTFish');
    assert.equal((page.match(/<h1>/g)||[]).length,1);
    if(url!==urls[0]){
      assert.ok(Buffer.byteLength(page)<25000);
      assert.doesNotMatch(page,/<script[^>]*src=|bank\.js/);
      assert.equal(graph[1].breadcrumb.itemListElement[1].item,url);
    }
  }
  assert.equal(titles.size,urls.length);
  assert.equal(descriptions.size,urls.length);
});

test('local links resolve and all year and paper filters match the original data',()=>{
  const rows=JSON.parse(read('bank.js').slice('window.bank='.length,-1));
  const papers=new Set(rows.map(r=>r.paper));
  const reached=new Set();
  for(const url of urls){
    for(const [,href] of html(url).matchAll(/<a [^>]*href="([^"]+)"/g)){
      const link=new URL(href,url);
      if(link.origin!==origin) continue;
      assert.ok(urls.includes(origin+link.pathname)||link.pathname==='/CREDITS.txt',href);
      if(!link.searchParams.has('set'))continue;
      assert.equal(link.hash,'#/paper-archive');
      const filter=link.searchParams.get('set');
      const matching=[...papers].filter(p=>p.includes(filter));
      assert.ok(matching.length>0,href);
      if(filter.startsWith('JEE Advanced')) assert.deepEqual(matching,[filter]);
      if(filter!=='JEE Main') matching.forEach(p=>reached.add(p));
    }
  }
  assert.deepEqual(reached,papers);
});

test('application, bank and style sheets retain original integrity checks',()=>{
  const matches=[...html(urls[0]).matchAll(/\.\/([\w.]+)\?v=[a-f0-9]+" integrity="sha384-([^"]+)"/g)];
  assert.equal(matches.length,4);
  for(const [,name,sri] of matches) assert.equal(crypto.createHash('sha384').update(bytes(name)).digest('base64'),sri);
});

test('the 2026 guide and chapter directory select exactly the published groups',()=>{
  const rows=JSON.parse(read('bank.js').slice(12,-1)).filter(r=>r.exam==='JEE Main'&&r.question.practice_answer&&!r.chapter.startsWith('Mixed ·'));
  for(const year of [null,'2026']){
    const page=read(year?'jee-main-2026-question-papers.html':'chapter-wise-jee-pyqs.html');
    const expected=new Map();
    for(const r of rows)if(!year||String(r.question.bank.year)===year){
      const k=r.question.subject+'|'+r.chapter;
      expected.set(k,1+(expected.get(k)||0));
    }
    for(const [,href,n]of page.matchAll(/<td><a href="(\/\?subject=[^"]+)">[^<]+<\/a><\/td><td>([\d,]+)<\/td>/g)){
      const params=new URL(href.replaceAll('&amp;','&'),origin).searchParams;
      assert.equal(params.get('year'),year);
      const k=params.get('subject')+'|'+params.get('chapter');
      assert.equal(expected.get(k),Number(n.replaceAll(',','')),k);
      expected.delete(k);
    }
    assert.equal(expected.size,0);
    if(year)assert.equal((page.match(/<a href="\/\?set=JEE%20Main%202026%20/g)||[]).length,19);
  }
});

test('guide navigation keeps readers on WTFish',()=>{
 for(const url of urls){
   for(const [,href]of html(url).matchAll(/<a [^>]*href="([^"]+)"/g)){
     assert.equal(new URL(href,url).origin,origin,href);
   }
 }
});
