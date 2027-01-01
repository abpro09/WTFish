'use strict';

// All public routes share one inventory. Practice filters, attempts and hash
// routes are app state and intentionally have no separate index entries.
const origin = 'https://www.wtfish.site';
const routes = [
  ['', 'WTFish', 'Free JEE Main & Advanced PYQs and Mock Tests | WTFish',
    'Practise JEE Main and Advanced previous-year questions for free. Build chapter-wise tests, take timed CBT mock papers and review your answers on WTFish.'],
  ['jee-main-pyqs', 'JEE Main PYQs', 'JEE Main PYQs by Year – Free Online Practice | WTFish',
    'Find JEE Main previous-year questions by year and shift. Check paper and answer-key coverage, then open a set for timed practice.'],
  ['jee-main-2026-question-papers', 'JEE Main 2026', 'JEE Main 2026 Question Papers – January & April Shifts | WTFish',
    'Practise all 19 JEE Main 2026 shifts online for free. Compare question counts and practice marks, or choose a 2026 chapter test in Physics, Chemistry or Maths.'],
  ['jee-advanced-pyqs', 'JEE Advanced PYQs', 'JEE Advanced Previous Year Questions – Papers 1 & 2 | WTFish',
    'Choose JEE Advanced Paper 1 or Paper 2 by year. Practise online for free and learn how to review multi-correct questions and compare both papers.'],
  ['chapter-wise-jee-pyqs', 'Chapter-wise PYQs', 'Chapter-wise JEE PYQs – Physics, Chemistry & Maths | WTFish',
    'Explore JEE Main question counts by chapter in Physics, Chemistry and Mathematics. Choose a topic, build a free timed test and plan your next revision.'],
  ['jee-mock-tests', 'Mock tests', 'Free JEE Mock Tests – Timed CBT Practice | WTFish',
    'Take a short chapter test or a full JEE practice paper. Learn how the timer, saved responses and marks work, then print a worksheet for reviewing mistakes.'],
  ['about', 'About WTFish', 'About WTFish – JEE Practice, Sources and Scoring',
    'See what WTFish offers for free, where the JEE questions come from, which answers can be scored and how your browser stores progress.']
].map(([slug, label, title, description]) => ({
  slug, label, title, description, url: origin+'/'+slug, file:(slug || 'index')+'.html'
}));
const outputs = new Set([...routes.map(r=>r.file),'sitemap.xml','robots.txt','llms.txt','wtfish-share.png']);
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count = n => n.toLocaleString('en-US');
const keyed = r => !!r.question.practice_answer&&!['bonus','dropped'].includes(r.question.practice_answer.kind) || typeof r.question.correct_answer==='number';
const paperLink = filter => '/?set='+encodeURIComponent(filter)+'#/paper-archive';

function head(page) {
  const {title,description,url,slug}=page;
  const image=origin+'/wtfish-share.png?v=2';
  const alt='WTFish – Free JEE Main and Advanced practice with chapter tests and timed mock papers';
  const site={'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'WTFish',inLanguage:'en-IN'};
  const graph=[site];
  if (!slug) {
    graph.push({'@type':'WebApplication',name:'WTFish',url,description,image,
      applicationCategory:'EducationalApplication',operatingSystem:'Any',isAccessibleForFree:true,
      offers:{'@type':'Offer',price:'0',priceCurrency:'INR'}});
  } else {
    graph.push({'@type':slug==='about'?'AboutPage':'WebPage',name:title,url,description,
      isPartOf:{'@id':site['@id']},inLanguage:'en-IN',isAccessibleForFree:true,
      breadcrumb:{'@type':'BreadcrumbList',itemListElement:[routes[0],page].map((r,i)=>({
        '@type':'ListItem',position:i+1,name:r.label,item:r.url
      }))}});
  }
  const og={type:'website',site_name:'WTFish',locale:'en_IN',url,title,description,image,
    'image:type':'image/png','image:width':1200,'image:height':630,'image:alt':alt};
  const twitter={card:'summary_large_image',title,description,image,'image:alt':alt};
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-image-preview:large">
${Object.entries(og).map(([k,v])=>`<meta property="og:${k}" content="${esc(v)}">`).join('\n')}
${Object.entries(twitter).map(([k,v])=>`<meta name="twitter:${k}" content="${esc(v)}">`).join('\n')}
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>`;
}

const footerCSS=`
.wt-guides{max-width:1130px;margin:auto;padding:24px 5% 40px;border-top:1px solid #373547;font:400 15px/1.6 system-ui,sans-serif;color:#c4c2d4}
.wt-guides nav{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:10px}
.wt-guides a{display:inline-block;color:#87efd1;text-underline-offset:4px;padding:6px 0}
.wt-guides a:hover{text-decoration:underline}
#app:not(:has(>.studio,>.wt-opening))+.wt-guides{display:none}
.wt-opening{max-width:760px;margin:auto;padding:8vh 5% 5vh;font:400 17px/1.6 system-ui,sans-serif}
.wt-opening h1{font-size:clamp(24px,4vw,36px);line-height:1.2;font-weight:700;margin:20px 0}
.wt-opening img{background:none}
`;
function footer(current) {
  return `<footer class="wt-guides"><strong>WTFish</strong> · Free JEE Main and Advanced practice
${current.slug?'':'<p>Practise previous-year questions by chapter, take a timed CBT mock test or review a paper by year and shift. No account required.</p>'}
<nav aria-label="Practice guides">${routes.filter(r=>r!==current).map(r=>
    `<a href="/${r.slug}">${r.slug?r.label:'Study room'}</a>`).join('')}</nav></footer>`;
}

const guideCSS=`
:root{color-scheme:dark;background:#0e0e16;color:#eeedf6;font:17px/1.6 system-ui,sans-serif}
body{margin:0}main,header,.wt-guides{max-width:830px;margin:auto;padding:24px 5%}
header{display:flex;align-items:center;position:sticky;top:0;z-index:4;background:#0e0e16;flex-wrap:wrap;padding:12px 5%;gap:12px;border-bottom:1px solid #373547;color:#c7bfd9;font-size:.88rem}
header a{display:flex;align-items:center;gap:9px;text-decoration:none;font-size:1.18rem;font-weight:750;color:white}
h1,h2,h3{line-height:1.2;letter-spacing:-.025em;text-wrap:balance}
h1{font-size:clamp(1.85rem,5vw,2.7rem);margin:18px 0}
h2{font-size:1.35rem;margin:2em 0 .6em;color:#c7b8ff}
p,li{color:#ceccdb}strong,th{color:#f7f6ff}li{margin:.6em 0}ol,ul{padding-left:1.35em}
a,summary{color:#87efd1;text-underline-offset:4px}a:hover{color:white}
a:focus-visible,summary:focus-visible{outline:3px solid #e4b8ff;outline-offset:3px}
.start{display:inline-block;background:#87efd1;color:#10241e;font-weight:700;border-radius:10px;text-decoration:none;padding:12px 17px}
.start:hover{background:white;color:#10241e}
td,th,header{overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:.95rem}
th,td{padding:12px 8px;border-bottom:1px solid #373547;text-align:right}
th:first-child,td:first-child{text-align:left}
thead,details{background:#1a1926}caption{text-align:left;font-size:.9rem;padding:8px 0;color:#c4c2d4}
details{margin:10px 0;padding:0 14px;border-radius:10px}summary{padding:14px 0;cursor:pointer;font-weight:650}
#review{margin:2rem 0}#review td{height:2em}#review th{text-align:left}
@media(max-width:500px){:root{font-size:16px}th,td{padding:12px 3px}table{font-size:.87rem}header{gap:7px}details{padding:0 9px}}
@media print{*{color:black!important;background:white!important}header,.start,.wt-guides{display:none}body:has(#review) main>:not(#review){display:none}#review td,#review th{border:1px solid #555;height:3em}}
`;
function guide(page,content) {
  return `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0e0e16">
<link rel="icon" href="/fish.svg" type="image/svg+xml">
${head(page)}
<style>${footerCSS}${guideCSS}</style></head>
<body><header><a href="/" style="font-size:.9rem;color:#87efd1">← Back</a><a href="/"><img src="/fish.svg" alt="" width="34" height="34">WTFish</a> / ${page.label}</header>
<main>${content}</main>${footer(page)}</body></html>\n`;
}

function home(template,summary) {
  const opening=`<section class="wt-opening"><img src="/fish.svg" alt="" width="42" height="42">
<h1>Free JEE Main and Advanced PYQs and mock tests</h1>
<p>${summary} Choose a chapter, practise a previous paper or take a timed computer-based test. Review answers and track progress in this browser.</p>
<div class="tide-skeleton" role="status"><span></span><span></span><span></span><p>Opening the WTFish study room…</p></div><noscript>Enable JavaScript for interactive practice. The guides below work without it.</noscript></section>`;
  const html=template.replace(/<meta name="description"[^>]*>\s*/, '')
    .replace(/<title>[^<]+<\/title>/,()=>head(routes[0])+'\n<style>'+footerCSS+'</style>')
    .replace('defer src="./bank.js','defer fetchpriority="high" src="./bank.js')
    .replace(/<div id="app"><p>[^<]*<\/p><\/div><noscript>[^<]*<\/noscript>/,
      ()=>`<div id="app">${opening}</div>${footer(routes[0])}`);
  if(!html.includes(opening)||!html.includes('rel="canonical"')) throw Error('Check homepage template');
  return html;
}

function byYear(rows,advanced) {
  const years = new Map();
  for(const r of rows) {
    const y=Number(r.question.bank.year);
    if(!years.has(y)) years.set(y,new Map());
    const papers=years.get(y);
    if(!papers.has(r.paper)) papers.set(r.paper,[]);
    papers.get(r.paper).push(r);
  }
  return [...years].sort(([a],[b])=>b-a).map(([year,papers])=>{
    if(advanced) {
      const cells=[...papers].sort(([a],[b])=>a.localeCompare(b)).map(([name,qs])=>
        `<td><a href="${paperLink(name)}" aria-label="Open ${esc(name)}">${qs.length} PYQs</a></td>`);
      if(cells.length!==2) throw Error('Check Advanced paper coverage for '+year);
      return `<tr><th scope="row">${year}</th>${cells.join('')}</tr>`;
    }
    const sets=[...papers.values()].flat();
    return `<tr><th scope="row"><a href="${paperLink('JEE Main '+year)}">${year}</a></th><td>${papers.size}</td><td>${count(sets.length)}</td><td>${count(sets.filter(keyed).length)}</td></tr>`;
  }).join('\n');
}

function chapterLink(subject,chapter,year) {
  const params=new URLSearchParams({subject,chapter});
  if(year) params.set('year',String(year));
  return '/?'+esc(params.toString());
}

function main2026(main) {
  const rows=main.filter(r=>r.question.bank.year===2026);
  const sessions=['January','April'].map(month=>{
    const pool=rows.filter(r=>r.paper.includes(month));
    const shifts=[...new Set(pool.map(r=>r.paper))].sort();
    const cells=shifts.map(paper=>{
      const items=pool.filter(r=>r.paper===paper);
      const score=items.filter(keyed).length;
      return `<tr><th scope="row"><a href="${paperLink(paper)}">${esc(paper.split(' · ').slice(1).join(' · '))}</a></th><td>${score}</td><td>${4*score}</td></tr>`;
    });
    return `<h2>${month} 2026</h2>
<table><caption>${shifts.length} shifts with ${pool.length} questions available for practice</caption>
<thead><tr><th scope="col">Date and shift</th><th scope="col">PYQs</th><th scope="col">Max marks</th></tr></thead><tbody>${cells.join('')}</tbody></table>`;
  });
  const prompts={
    Physics:'Try a units check before substituting numbers. For a prism at minimum deviation with a 60° angle, the internal angles are both 30°. If the refractive index is √2, the sine of the incident angle is √2 × sin 30° = 1/√2, so enter 45 in a box asking for degrees.',
    Chemistry:'Write the concentration unit beside every value. For example, 0.020 mol in 250 mL of solution gives 0.080 mol/L. If a question asks for molality, you need the mass of solvent in kilograms instead.',
    Mathematics:'When solving a logarithmic equation, record the domain before simplifying. For example, log(x − 1) + log(x + 1) = log 8 gives x² = 9. Only 3 keeps both arguments positive.'
  };
  const topics=Object.entries(prompts).map(([subject,prompt])=>{
    const counts=new Map();
    for(const r of rows) if(r.question.subject===subject)
      counts.set(r.chapter,1+(counts.get(r.chapter)||0));
    const list=[...counts].sort(([a,x],[b,y])=>y-x || a.localeCompare(b)).map(([name,n])=>
      `<tr><td><a href="${chapterLink(subject,name,2026)}">${esc(name)}</a></td><td>${n}</td></tr>`);
    return `<details><summary>${subject} · ${counts.size} chapters</summary><p>${prompt}</p>
<table><thead><tr><th scope="col">Chapter</th><th scope="col">2026 PYQs</th></tr></thead><tbody>${list.join('')}</tbody></table></details>`;
  });
  return `<h1>JEE Main 2026 question papers by shift</h1>
<p>Practise ${count(rows.length)} questions from both sessions for free. Choose a shift and select <strong>Take set</strong>, or <a href="#topics">practise one chapter</a>. Opening a link lets you review your selection before starting the clock.</p>
<p>Each correct answer earns 4 marks and each wrong answer costs 1 mark. The maximum below reflects the questions included in that practice set. Dropped or unrestricted questions are omitted. The answer review identifies the NTA key by question ID because option order can vary.</p>
${sessions.join('')}
<h2 id="topics">Chapter-wise JEE Main 2026 practice</h2>
<p>Choose a chapter to open a test with the 2026 filter applied. Each question has one suggested primary chapter. A question can involve several concepts, so these counts describe the practice collection and cannot predict next year’s paper.</p>
${topics.join('')}
<h2>How to compare shifts of different lengths</h2>
<p>Divide net marks by the maximum for that set. For example, 50 correct and 8 wrong give 192 marks. That is 64% of a 300-mark set or 66.7% of a 288-mark set. To check accuracy separately, divide 50 by the 58 attempts to get 86.2%.</p>
<p>Use <a href="/#/progress">Progress</a> to find mistakes. Retry a weak chapter with <strong>Unseen questions only</strong>, then try an unused shift. For earlier years, see <a href="/jee-main-pyqs">all JEE Main papers</a>.</p>`;
}

function mainGuide(rows) {
  return `<h1>JEE Main previous year questions by year</h1>
<p>Practise ${count(rows.length)} JEE Main questions across Physics, Chemistry and Mathematics. Choose a year below, find a date and shift, then select <strong>Take set</strong> to start a timed attempt.</p>
<a class="start" href="${paperLink('JEE Main')}">Browse all JEE Main sets</a>
<h2>Choose a paper</h2>
<table><caption>“With key” counts the questions WTFish can score. Coverage varies by year.</caption>
<thead><tr><th scope="col">Year</th><th scope="col">Sets</th><th scope="col">PYQs</th><th scope="col">With key</th></tr></thead>
<tbody>${byYear(rows,false)}</tbody></table>
<p>For <a href="/jee-main-2026-question-papers">2026 shift and chapter counts</a>, choose <a href="${paperLink('January · Shift')}">January (10 shifts)</a> or <a href="${paperLink('April · Shift')}">April (9 shifts)</a>. The January sets contain 740 scored questions. Nine dropped questions and one with every option accepted are omitted. Older sets may be incomplete or use practice numbering.</p>
<p>The online sets for <a href="${paperLink('2014 (Online)')}">2014</a> and <a href="${paperLink('2015 (Online)')}">2015</a> contain 29 to 48 questions each. Use them as short practice sets. The paper library shows the number of questions and worked steps for each set.</p>
<h2>How to use two shifts for revision</h2>
<ol><li>Keep one shift unseen. On the first, mark any question you could solve but spent too long on. Record where the time went, such as choosing a formula or finishing arithmetic.</li>
<li>Use <a href="/chapter-wise-jee-pyqs">chapter practice</a> for the step that slowed you down. For example, if converting units cost marks in Current Electricity, write the resistance and current in SI units before calculating power.</li>
<li>Try the reserved shift under the same time limit. Compare correct answers per attempted question and the number you skipped. Check the scored totals before comparing raw marks.</li></ol>
<p>NTA publishes the official exam notices and final keys.</p>`;
}

function advancedGuide(rows) {
  return `<h1>JEE Advanced previous year questions</h1>
<p>Practise ${count(rows.length)} questions from 20 years of JEE Advanced and IIT-JEE (2007–2026). Open either paper for a given year and choose <strong>Take set</strong>. Each link shows the number of questions in that paper.</p>
<table><caption>Open Paper 1 or Paper 2 by year</caption>
<thead><tr><th scope="col">Year</th><th scope="col">Paper 1</th><th scope="col">Paper 2</th></tr></thead>
<tbody>${byYear(rows,true)}</tbody></table>
<p>The 2007–2016 sets show the organising IITs’ paper scans with answer checking. Practice marks use +4 and −1. Bonuses and cancelled questions are excluded. Some later sets omit those questions. Worked solutions are available for selected questions.</p>
<h2>Review a pair of papers together</h2>
<p>Attempt both papers before looking up solutions. Keep separate notes for questions you skipped because of time and those where you could not choose a method. If the same concept caused trouble twice, make it the first topic in your next session.</p>
<h2>Diagnose a multi-correct answer</h2>
<p>For each option, write a reason to accept it or a counterexample that rules it out. If you chose A and C and the key lists A, C and D, focus on why you missed D. Test whether you assumed a special case, such as a positive variable when the question allows zero.</p>
<p>Accuracy uses exact matches. Where section rules are available, the results also show marks for partial credit. See <a href="/jee-mock-tests">how saved answers are scored</a>.</p>`;
}

function chapterGuide(rows) {
  const prompts={
    Physics:'In Current Electricity, mark points at the same potential before reducing a circuit. Check whether two resistors really share both endpoints.',
    Chemistry:'In Electrochemistry, write the balanced reaction before choosing the electron count for the Nernst equation. Reversing a reaction also reverses the sign of its cell potential.',
    Mathematics:'In Matrices and Determinants, track the effect of each row operation. Swapping two rows changes the determinant’s sign. Adding a multiple of one row to another leaves it unchanged.'
  };
  const subjects=Object.entries(prompts).map(([subject,prompt])=>{
    const chapters=new Map();
    for(const r of rows) {
      if(r.question.subject!==subject || !keyed(r) || r.chapter.startsWith('Mixed ·')) continue;
      chapters.set(r.chapter,1+(chapters.get(r.chapter)||0));
    }
    const cells=[...chapters].sort(([a],[b])=>a.localeCompare(b)).map(([chapter,n])=>
      `<tr><td><a href="${chapterLink(subject,chapter)}">${esc(chapter)}</a></td><td>${count(n)}</td></tr>`);
    return `<details><summary>${subject} · ${chapters.size} chapter labels</summary>
<p>${prompt}</p><table><thead><tr><th scope="col">Chapter</th><th scope="col">Scored PYQs</th></tr></thead><tbody>${cells.join('')}</tbody></table></details>`;
  });
  return `<h1>Chapter-wise JEE PYQs</h1>
<p>Choose a subject below to see how many JEE Main questions have answer keys for each chapter. Select a chapter to open <strong>Build a test</strong> with that topic selected. For recent questions only, use the <a href="/jee-main-2026-question-papers#topics">2026 chapter list</a>.</p>
<a href="/#/build-test" class="start">Build a chapter test</a>
<h2>JEE Main chapter directory</h2>
<p>Counts include all years and the suggested 2026 tags. Similar names appear separately when different papers use different labels. Select both labels to practise both groups.</p>
${subjects.join('\n')}
<h2>A focused 20-minute session</h2>
<p>Pick ten questions from one chapter. Keep <strong>Scored questions only</strong> selected. After the attempt, write one sentence explaining each error. Two days later, turn on <strong>Unseen questions only</strong> and check whether you can apply the same ideas to fresh questions.</p>
<p>For a mixed test, select chapters from multiple subjects and use <strong>Customize</strong> to change how many questions come from each subject.</p>
<h2>Finding JEE Advanced questions</h2>
<p>Advanced uses suggested and unassigned chapters. Leave <strong>Exclude suggested and unassigned tags</strong> off when exploring them. For questions that combine topics, try a <a href="/jee-advanced-pyqs">complete Advanced paper</a>.</p>`;
}

const mocks=`<h1>Free JEE mock tests and CBT practice</h1>
<p>Try a timed computer-based test (CBT) in your browser. Choose a short chapter drill, a full previous paper or a mix of questions from different years.</p>
<a class="start" href="/#/paper-archive">Open Papers &amp; mix</a>
<h2>Choose a test that fits your time</h2>
<ul><li><strong>20 minutes</strong> — In <a href="/#/build-test">Build a test</a>, choose a chapter and set ten questions. Use this after revising a single concept.</li>
<li><strong>60 minutes</strong> — In Papers &amp; mix, select paper sets and mix ten questions each from Physics, Chemistry and Mathematics. Try changing subjects when you get stuck.</li>
<li><strong>180 minutes</strong> — Choose <strong>Take set</strong> for a <a href="/jee-main-pyqs">Main shift</a> or one <a href="/jee-advanced-pyqs">Advanced paper</a>. Set aside uninterrupted time. The timer keeps running if you leave.</li></ul>
<h2>Which responses count?</h2>
<p>Use <strong>Save &amp; Next</strong> to record an answer. <strong>Mark for Review &amp; Next</strong> saves it and flags it to revisit. Only saved responses count when time expires.</p>
<p>Each correct answer earns 4 marks. A wrong answer costs 1 mark. Skips earn zero and questions without keys are excluded. Multi-select questions require the exact set of correct options.</p>
<p>With ten scored questions, seven correct, two wrong and one skipped give <strong>7 × 4 − 2 = 26 out of 40</strong>. This practice score does not predict a rank or percentile.</p>
<section id="review"><h2>WTFish mock test review sheet</h2>
<p>Paper or chapter ____________________ &nbsp; Date __________</p>
<p>Correct ____ &nbsp; Incorrect ____ &nbsp; Skipped ____ &nbsp; Time ____</p>
<p>Print this page or copy the table. Include at least one correct guess. Record the first step where your reasoning went off track and a check to try on a new question.</p>
<table><thead><tr><th>Question</th><th>First mistake</th><th>Next check</th></tr></thead><tbody>
<tr><td>Example</td><td>Used mA as A</td><td>Convert before substituting</td></tr>
${'<tr><td></td><td></td><td></td></tr>'.repeat(5)}
</tbody></table><p>Retest date __________ &nbsp; Topic to revisit __________________</p><p>wtfish.site/jee-mock-tests</p></section>`;

function about(rows) {
  return `<h1>About WTFish</h1>
<p>WTFish is an independent, free JEE practice website for students preparing for JEE Main and JEE Advanced. No account or payment is required. You can <a href="/#/pyqs">browse questions</a>, build a timed test and review your responses in the same browser.</p>
<h2>Where the questions come from</h2>
<p>This edition includes ${count(rows.length)} questions. WTFish can score ${count(rows.filter(keyed).length)} of them. The evening set of 16 March 2021 retains one question dropped by NTA. It is excluded from scores and mistakes.</p>
<ul><li><a href="/jee-main-pyqs">JEE Main</a> uses the HostServer001 archive for 2013–2025, including ExamGoal transcriptions and additional numerical keys from Grafite. The January and April 2026 sets use NTA question and option IDs matched to final keys. Earlier papers include additional keys and 213 questions from PYQ Studio. The 2026 chapter tags are editorial suggestions.</li>
<li><a href="/jee-advanced-pyqs">JEE Advanced</a> uses the organising IITs’ archived papers for 2007–2016 and English transcriptions by propar2750 for 2017–2026. The 30 July 2022 Main set uses NTA’s paper and provisional final key. See the <a href="/CREDITS.txt">source credits</a> for details.</li></ul>
<h2>Checking a question</h2>
<p>Some transcriptions, chapter tags and practice question numbers may differ from the originals. Match the year, date, shift or paper and the question text before checking the official key. NTA and the organising IITs publish the official exam information. WTFish is independent of NTA and the IITs.</p>
<h2>What stays on this device?</h2>
<p>Practice history is stored in your browser. Switching devices or clearing website data can leave you without your history. Use <a href="/#/progress">Progress</a> to download a backup or connect an encrypted file in a private cloud-synced desktop folder. This optional feature merges practice answers, review schedules and completed test history while the site is open. Your folder provider handles transfer. Keep the passphrase safe and reconnect after reloading.</p>`;
}

function render(rows,template) {
  const main=rows.filter(r=>r.exam==='JEE Main');
  const advanced=rows.filter(r=>r.exam==='JEE Advanced');
  const summary=`WTFish offers ${count(rows.length)} previous-year questions from ${new Set(rows.map(r=>r.paper)).size} paper sets for free.`;
  const pages={
    'index.html':home(template,summary),
    'jee-main-pyqs.html':mainGuide(main),
    'jee-main-2026-question-papers.html':main2026(main),
    'jee-advanced-pyqs.html':advancedGuide(advanced),
    'chapter-wise-jee-pyqs.html':chapterGuide(main),
    'jee-mock-tests.html':mocks,
    'about.html':about(rows)
  };
  for(const page of routes.slice(1)) pages[page.file]=guide(page,pages[page.file]);
  pages['robots.txt']=`User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`;
  pages['sitemap.xml']=`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(r=>`  <url><loc>${r.url}</loc></url>`).join('\n')}
</urlset>
`;
  pages['llms.txt']=`# WTFish

> ${summary} This independent study site covers JEE Main and JEE Advanced in Physics, Chemistry and Mathematics. Students can practise without an account.

## Study resources

${routes.map(r=>`- [${r.label}](${r.url}): ${r.description}`).join('\n')}

## Coverage and limits

The collection includes ${count(main.length)} JEE Main questions and ${count(advanced.length)} JEE Advanced questions. The 2026 JEE Main collection covers ten January shifts and nine April shifts. All 2026 Main questions have suggested chapter tags. Older sets may be incomplete. The guides above can be read without JavaScript. Interactive practice requires JavaScript. Progress is saved in the student's browser.

WTFish uses practice scoring with exact answers and no partial credit. ${count(rows.filter(keyed).length)} questions have practice keys. Check the official exam paper and final key for disputes. WTFish is independent of NTA and the IITs.
`;
  return pages;
}
module.exports={outputs,render};
