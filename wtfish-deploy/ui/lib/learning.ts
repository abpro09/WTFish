import type {PracticeLog} from './solo';
import type {Entry} from './studyLog';
import type {TaggedQuestion as Row} from '../components/ChapterTestBuilder';
import {practiceAnswer} from './practiceAnswer';
import {subjects,isCorrectResponse} from './mockExam';

export const day=86400000;
export function dateKey(at=Date.now()){
  const d=new Date(at);
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/day;
}
export function dateLabel(d:number){
  return new Date(d*day).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
}
// Hand matched against the question stems. Only these IDs participate in transfer checks.
export const cards=[
  ['Physics','Prism at minimum deviation','How are the two internal angles related?','In air, i = e and r₁ = r₂ = A/2. Hence μ = sin((A + δₘ)/2) / sin(A/2).','Do not confuse the incidence angle with the total deviation.','m9e5j3sx m6t9xufp jaoe38c1lsc2wpgx lgnz1aoi'],
  ['Physics','Matter waves','Which quantity determines the wavelength?','λ = h/p. For nonrelativistic motion p = mv = √(2mK).','Use momentum, not velocity alone, when masses differ.','m6w9o4me lsbl1egu lv3vefzw m6qio3ry'],
  ['Chemistry','First-order decay','What fraction of reactant remains?','kt = ln([A]₀/[A]ₜ). After n half-lives the fraction left is 2⁻ⁿ. The unit of k is reciprocal time.','Use the fraction remaining, not the percentage consumed.','m9dowuct jaoe38c1lscs6fle lvc58dzo 1ldv10608'],
  ['Mathematics','Quadratic roots','What are the sum and product of the two roots?','For ax² + bx + c = 0 with a ≠ 0, S = −b/a and P = c/a. The squared difference is S² − 4P.','For real roots also check b² − 4ac ≥ 0.','m6rp5owr m9e5j26s m9e5j6oa lsamarl9'],
  ['Physics','Resistors','Which quantity is shared across parallel branches?','Series resistances add. Parallel conductances add. P = VI = I²R = V²/R for an ohmic resistor.','Choose the power expression using the quantity held constant.','jaoe38c1lsc3x2ws 1lsg5t1zl 1lgq3c0ja 1l6nsjma0'],
  ['Chemistry','Nernst equation','Which way is the cell reaction written?','E = E° − RT ln Q / (nF). At 298 K, E ≈ E° − (0.05916 V/n) log₁₀Q.','Q uses activities. Omit pure solids and pure liquids.','lv0vyr3r lv3xmaj6 1ldulriuu m9dv7asx'],
  ['Chemistry','Cannizzaro reaction','Does the aldehyde have an α hydrogen?','A non-enolisable aldehyde in concentrated base can disproportionate. Two molecules give one alcohol and one carboxylate.','The carboxylic acid appears after acid work-up.',''],
  ['Mathematics','Definite integrals','Can a reflection simplify the integrand?','For integrable f, the integral from a to b of f(x) equals that of f(a + b − x). Add the two forms.','The interval must be reflected about its midpoint.','m6t9xqq4 m6w9nlge m9gxgcad'],
  ['Mathematics','Arithmetic progressions','Which term is first?','aₙ = a₁ + (n − 1)d and Sₙ = n(a₁ + aₙ)/2.','There are n − 1 gaps between n terms.','m6rp5uwi m6t9xszy m6srn27t m6v42x9m'],
  ['Physics','Escape speed','What energy must the body have at infinity?','For a spherical planet without drag, vₑ = √(2GM/R) at the surface. For two planets compare M/R before taking the square root.','Use the radius measured from the centre.','m6rk3fqa 1lsg6odx4 jaoe38c1lsd83bit 1lgrhjnmi'],
  ['Physics','Projectile motion','Resolve the launch velocity into two components.','For a level landing, uniform gravity and no drag, T = 2u sin θ/g, H = u² sin²θ/(2g) and R = u² sin(2θ)/g.','Complementary angles give equal range but can give different flight times.','m6qk8hvk m9gxgbfa m9e5j8cn lv9s25lo'],
  ['Physics','Fringe spacing','What changes the wavelength inside a medium?','For distant screens and small angles in a double slit experiment, β ≈ λD/d. In a medium use λ = λ₀/n.','D is screen distance and d is slit separation.','m6rp62o0 m6qvbcek m9ghxmak 1l6gk37fd'],
  ['Physics','Capacitor energy','Are voltage or total charge held fixed?','U = CV²/2 = Q²/(2C). For charge sharing in isolation, conserve net charge and find the final voltage first.','A connected ideal supply fixes voltage. Charge can move.','m6qvbk94 lsbl4bgb 1lsgxeosz'],
  ['Physics','Dimensions of force','Which base dimensions occur in acceleration?','F = ma gives [M L T⁻²]. The SI unit is kg m s⁻². Work has one additional factor of length.','Dimensional agreement alone cannot establish an equation.',''],
  ['Physics','Velocity and time','What does the signed area under a velocity graph give?','On a velocity–time graph, slope gives acceleration and signed area gives displacement. For constant acceleration, displacement = (u + v)t/2.','Add absolute areas for distance travelled.',''],
  ['Physics','Simple harmonic motion','How does a restoring force depend on displacement?','For a linear spring of stiffness k and mass m, ω = √(k/m), a = −ω²x and T = 2π/ω.','Maximum speed occurs at equilibrium.',''],
  ['Physics','Ideal gas','How many moles are present?','PV = nRT. For fixed n, a graph of P against 1/V is a straight line at constant T. Its slope is nRT.','Use kelvin and absolute pressure.',''],
  ['Physics','Thin lenses','Which direction is positive?','For a thin lens in air with Cartesian signs, 1/f = 1/v − 1/u, magnification = v/u.','Keep signed distances and measure them from the optical centre.',''],
  ['Chemistry','Osmotic pressure','How many dissolved particles contribute?','For a dilute solution, π ≈ iCRT. For two solutions separated by a solvent-only membrane compare their osmotic pressures.','Choose R to match concentration and pressure units. T is absolute.','jaoe38c1lsfk8a0m lv7v47rj 1lgvv57yh 1lgq57n5s'],
  ['Chemistry','Arrhenius equation','What is the slope of ln k against 1/T?','ln k = ln A − Eₐ/(RT). With constant activation energy and prefactor, the slope is −Eₐ/R.','A base-10 plot changes the slope by a factor of 1/ln 10.',''],
  ['Chemistry','Aldol reaction','Can an enolate form?','With dilute base, two ethanal molecules give 3-hydroxybutanal. Heating promotes dehydration to but-2-enal.','Separate the addition product from the condensation product.',''],
  ['Chemistry','Alcohol oxidation','Which intermediate retains a hydrogen on the carbonyl carbon?','Ethanol → ethanal → ethanoic acid. Controlled oxidation with PCC can stop at ethanal. Excess acidified dichromate under reflux gives the acid.','Secondary alcohols typically oxidise to ketones.',''],
  ['Chemistry','First ionisation exceptions','Compare the orbitals that lose an electron.','Removing a 2p electron from B is easier than removing a 2s electron from Be. O also has a lower first ionisation energy than N because one 2p orbital has a pair.','A period trend can have reversals.',''],
  ['Chemistry','Buffer pH','Which conjugate pair is present?','For a dilute weak acid buffer, pH ≈ pKₐ + log₁₀([A⁻]/[HA]). Use amounts after any neutralisation.','Both species must remain in appreciable amounts.',''],
  ['Chemistry','Gibbs energy','What happens to the reaction quotient at equilibrium?','ΔG = ΔG° + RT ln Q. At equilibrium ΔG = 0, so ΔG° = −RT ln K.','Standard Gibbs energy can be nonzero at equilibrium.',''],
  ['Chemistry','Bond order','How many electrons occupy antibonding orbitals?','In the basic molecular orbital model, bond order = (bonding electrons − antibonding electrons)/2.','Removing an antibonding electron increases bond order.',''],
  ['Chemistry','Diazonium conversions','How can an amino group be replaced by a halogen?','Aniline → benzenediazonium chloride with NaNO₂ and HCl at 273–278 K. CuCl gives chlorobenzene and CuBr gives bromobenzene in the Sandmeyer reaction.','Keep diazotisation distinct from substitution.',''],
  ['Mathematics','Adjugate determinant','What is the order of the square matrix?','For an n × n matrix A with n ≥ 2, det(adj A) = (det A)ⁿ⁻¹ and det(cA) = cⁿ det A.','Apply each exponent starting with the innermost matrix.','lgnxwdvt ldoa9wue 1l57p0n9c'],
  ['Mathematics','Conditional probability','What is the reduced sample space?','P(A given B) = P(A ∩ B)/P(B) when P(B) > 0.','Independence is an additional condition.',''],
  ['Mathematics','Geometric series','What is the common ratio?','For r ≠ 1, Sₙ = a(1 − rⁿ)/(1 − r). The infinite sum is a/(1 − r) when |r| < 1.','For r = 1 use na for the finite sum.',''],
  ['Mathematics','Binomial term','Does term counting begin at zero?','In (a + b)ⁿ, term k + 1 is C(n,k) aⁿ⁻ᵏ bᵏ for integers 0 ≤ k ≤ n.','The power index k is one less than the term number.',''],
  ['Mathematics','Perpendicular distance','Which vector is normal to the line?','Distance from (h,k) to ax + by + c = 0 is |ah + bk + c|/√(a² + b²), with a² + b² > 0.','The absolute value makes the distance nonnegative.',''],
  ['Mathematics','Stationary points','Where can the sign of the derivative change?','A change in f′ from positive to negative across a continuous interior point gives a local maximum. The opposite gives a local minimum.','Check endpoints and points of non-differentiability for absolute extrema.',''],
  ['Mathematics','Standard limit','Is the angle measured in radians?','As x tends to zero, sin x / x tends to 1. Thus sin(ax)/sin(bx) tends to a/b for b ≠ 0.','Direct substitution gives an indeterminate form.',''],
  ['Mathematics','Scalar projection','Which direction defines the projection?','The signed component of a along nonzero b is (a · b)/|b|. For the vector projection multiply by b/|b|.','A signed component can be negative.',''],
  ['Mathematics','Circle centre','Can the equation be completed to squares?','For x² + y² + 2gx + 2fy + c = 0, the centre is (−g, −f) and r² = g² + f² − c.','A negative r² gives no real circle.','']
].map(([subject,title,hint,formula,trap,keys])=>({subject,title,hint,formula,trap,ids:keys?keys.split(' ').map(id=>'main:'+id):[]}));
const linked=new Map(cards.flatMap(c=>c.ids.map(id=>[id,c] as const)));
export const concept=(id:string)=>linked.get(id);
export type Trial={at:number;ok:boolean;help:boolean;seconds:number;reason?:string};
export type Reminder={title:string;date:string;done?:boolean};
export function moveReminder(tasks:Reminder[],i:number,patch:Partial<Reminder>){
  return tasks.map((item,j)=>i===j?{...item,...patch}:item);
}
export type Task={stage:number; due:number; first:number; status:string; hits:number; last:number};
export type Plan={exam:string;date:string;minutes:number;target:number;weekdays:number[];weak:string[];done:string[];test:string;tests:string;celebrate:boolean};
export const defaults:Plan={exam:'JEE Main',date:'',minutes:15,target:0,weekdays:[1,2,3,4,5,6,0],weak:[],done:[],test:'',tests:'',celebrate:true};
export type Learning={
  reminders?:Reminder[];levels?:Record<string,string>;important?:Record<string,boolean>;
  trials?:Record<string,Trial[]>;
  solutions?:Record<string,number>; tasks?:Record<string,Task>;notes?:Record<string,string>;viewed?:Record<string,1>;help?:Record<string,1>;
  drills?:Record<string,{id:string;due:number;origin:string;state:string;next?:string}>;
  plan?:Plan; days?:Record<number,{ids:string[];seconds:number}>;pinned?:string[];formulas?:string;
};
export const intervals=[1,3,7,14,30];
export function schedule(old:Task|undefined,now:number,correct=false,help=false):Task{
  const passed=!!old&&correct&&!help&&now>=old.due;
  const stage=passed?Math.min(4,old.stage+1):correct&&!help&&old?old.stage:0;
  return {stage,first:old?.first??now,last:now,hits:(old?.hits||0)+1,
    due:correct&&!help&&!passed&&old?old.due:now+intervals[stage]*day,
    status:help?'Understood with assistance':!correct?'Needs review':passed?'Passed delayed revision':'Correct on retry'};
}
export function tryRow(log:PracticeLog,id:string,correct:boolean,help:boolean,seconds:number,now=Date.now()):PracticeLog{
  const tasks={...log.tasks},drills={...log.drills};
  const c=concept(id);
  if(!correct||help||tasks[id])tasks[id]=schedule(tasks[id],now,correct,help&&correct);
  if(c){
    const d=drills[c.title];
    if(d?.id===id){
      const pass=correct&&!help;
      const delayed=pass&&now>=d.due;
      drills[c.title]={...d,state:!pass?'Needs further practice':delayed?'Passed delayed revision':'Correct on a new question',id:delayed?'':d.next||'',next:undefined};
    }else if(!correct){
      drills[c.title]={origin:id,due:now+day,id:'',state:'Needs review'};
    }
  }
  const key=dateKey(now);
  const activity=log.days?.[key]||{ids:[],seconds:0};
  const ids=activity.ids.includes(id)?activity.ids:[...activity.ids,id];
  const trials={...log.trials,[id]:[...(log.trials?.[id]||[]),{at:now,ok:correct,help,seconds:Math.max(0,seconds)}].slice(-12)};
  return {...log,tasks,drills,trials,days:{...log.days,[key]:{ids,seconds:activity.seconds+Math.max(0,seconds)}}};
}
export function combined(log:PracticeLog,history:Entry[],all:Map<string,Row>){
  const latest=new Map<string,{at:number;ok:boolean;misses:number;reason?:string;seconds?:number;uncertain?:boolean}>();
  const known=new Set([...Object.keys(log.viewed||{}),...Object.keys(log.flags||{}),...Object.keys(log.notes||{}),...Object.keys(log.solutions||{}),...Object.keys(log.help||{})]);
  const tasks={...log.tasks};
  const days=new Map<number,Set<string>>();
  function activity(id:string,d:number){
    if(!days.has(d))days.set(d,new Set());
    days.get(d)!.add(id);
  }
  for(const [d,entry] of Object.entries(log.days||{}))entry.ids.forEach(id=>activity(id,+d));
  for(const [id,r] of Object.entries(log.items)){
    const trial=log.trials?.[id]?.at(-1);
    latest.set(id,{at:r.at,ok:r.correct,misses:r.misses,reason:r.reason,seconds:trial?.seconds,uncertain:!!log.flags?.[id]||trial?.help});
    known.add(id);activity(id,dateKey(r.at));
  }
  for(const r of history){
    if(r.path)continue;
    r.ids?.forEach(id=>known.add(id));
    const wrong=new Set(r.mistakes);
    const positions=new Map(r.ids?.map((id,i)=>[id,i]));
    for(const id of r.seen||[]){
      known.add(id);
      const row=all.get(id);
      if(!row||!practiceAnswer(row.question))continue;
      if(!wrong.has(id)&&r.seen!.length>r.correct+r.incorrect){
        const value=r.result?.responses[r.ids?.indexOf(id)??-1]?.saved;
        if(!value||!isCorrectResponse(row.question,value))continue;
      }
      activity(id,dateKey(r.at));
      const prior=latest.get(id), missed=wrong.has(id);
      const misses=(prior?.misses||0)+Number(missed);
      if(!prior||prior.at<r.at)latest.set(id,{at:r.at,ok:!missed,reason:r.reasons?.[id],misses,seconds:(r.result?.times?.[positions.get(id)??-1]||0)/1000,uncertain:!!r.result?.responses[positions.get(id)??-1]?.review});
      else prior.misses=misses;
    }
  }
  for(const [id,r] of latest){
    if(!r.ok&&(!tasks[id]||tasks[id].last<r.at))tasks[id]=schedule(undefined,r.at);
    else if(r.ok&&r.misses&&!tasks[id])tasks[id]={...schedule(undefined,r.at),status:'Correct on retry'};
  }
  for(const id of Object.keys(log.flags||{})){
    if(!tasks[id]&&latest.has(id))tasks[id]={...schedule(undefined,latest.get(id)!.at),status:log.flags![id]};
  }
  const now=Date.now();
  const pending=Object.keys(tasks).filter(id=>all.has(id)).sort((a,b)=>tasks[a].due-tasks[b].due);
  const due=pending.filter(id=>tasks[id].due<=now);
  let longest=0,run=0,last=-Infinity;
  for(const d of Array.from(days.keys()).sort((a,b)=>a-b)){
    run=last===d-1?run+1:1;last=d;longest=Math.max(longest,run);
  }
  const streak=last>=dateKey()-1?run:0;
  return {latest,known,tasks,pending,due,days,streak,longest};
}
export type Profile=ReturnType<typeof combined>;
export const chapterKey=(r:Row)=>r.question.subject+' · '+r.chapter;
export function syllabus(all:Map<string,Row>,profile:Profile,exam:string){
  const groups=new Map<string,{label:string;subject:string;chapter:string;rows:Row[];done:number;right:number;misses:number;last:number;slow:number;unsure:number}>();
  for(const r of all.values()){
    if(r.exam!==exam||!practiceAnswer(r.question)||r.chapter.startsWith('Mixed ·'))continue;
    const label=chapterKey(r);
    if(!groups.has(label))groups.set(label,{label,subject:r.question.subject,chapter:r.chapter,rows:[],done:0,right:0,misses:0,last:0,slow:0,unsure:0});
    const g=groups.get(label)!;
    g.rows.push(r);
    const recent=profile.latest.get(r.id);
    if(recent){g.done++;g.slow+=Number((recent.seconds||0)>180);g.unsure+=Number(!!recent.uncertain);g.right+=Number(recent.ok);g.misses+=recent.misses;g.last=Math.max(g.last,recent.at)}
  }
  return [...groups.values()].map(g=>{
    const accuracy=g.done?g.right/g.done:0;
    const state=!g.done?'Not started':g.done<5?'Building evidence':accuracy<.5?'Needs attention':accuracy<.7?'Developing':accuracy<.85?'On track':'Strong';
    return {...g,accuracy,state};
  }).sort((a,b)=>a.label.localeCompare(b.label));
}
export function planFor(groups:ReturnType<typeof syllabus>,plan:Plan,when:number){
  const rotation=subjects[when%3];
  const score=(g:typeof groups[number])=>(plan.weak.includes(g.label)?7:0)+(plan.done.includes(g.label)?-6:0)+
    (g.done>=5?(1-g.accuracy)*6+(g.slow+g.unsure)/g.done:0)+(g.subject===rotation?4:0)+Math.min(1,g.misses/5)+
    (g.last?Math.min(1,(when-dateKey(g.last))/14):1)+Math.min(.8,g.rows.length/500);
  return groups.slice().sort((a,b)=>score(b)-score(a))[0];
}
export function drillOption(c:typeof cards[number],origin:string,profile:Profile,all:Map<string,Row>,exclude:string[]=[]){
  return c.ids.filter(id=>id!==origin&&!profile.known.has(id)&&!exclude.includes(id)&&
    all.has(id)&&!!practiceAnswer(all.get(id)!.question));
}
export const options=['Dark','Light','System'] as const;
export function pref(key:string,fallback:string){try{return localStorage.getItem('wtfish.'+key)||fallback}catch{return fallback}}
export function remember(key:string,v:string){try{localStorage.setItem('wtfish.'+key,v)}catch{}}
