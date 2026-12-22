import type {PaperQuestion} from './mockExam';
import type {TaggedQuestion as Row} from '../components/ChapterTestBuilder';
import {archive} from './archive';
import {concept} from './learning';

// Broad chapter links to Paper 1 of the 2027 Main syllabus. A unit link
// does not certify every historical subtopic. Classes are study groupings.
export const syllabusUrl='https://jeemain.nta.nic.in/document/syllabus-2027/';
const units=new Map<string,{unit:number;grade:string}>();
function add(subject:string,grade:string,groups:Record<number,string>){
  for(const [unit,chapters] of Object.entries(groups)){
    for(const name of chapters.split('|'))units.set(subject+'|'+name,{unit:+unit,grade});
  }
}
add('Physics','11',{
  1:'Units and Measurements',2:'Kinematics|Motion In A Plane|Motion In A Straight Line|Circular Motion',3:'Laws of Motion',
  4:'Work Power and Energy',5:'Center of Mass|Rotational Motion',6:'Gravitation',7:'Mechanical Properties of Fluids|Properties of Matter',
  8:'Heat and Thermodynamics|Thermodynamics',10:'Oscillations|Simple Harmonic Motion|Waves'
});
add('Physics','12',{
  11:'Electrostatics|Electrostatics and Capacitance|Capacitor',12:'Current Electricity',
  13:'Magnetic Properties of Matter|Magnetics|Moving Charges and Magnetism',14:'Alternating Current|Electromagnetic Induction',
  15:'Electromagnetic Waves',16:'Geometrical Optics|Ray Optics|Wave Optics',17:'Dual Nature of Matter and Radiation|Dual Nature of Radiation',
  18:'Atoms and Nuclei',19:'Electronic Devices'
});
add('Chemistry','11',{
  1:'Some Basic Concepts of Chemistry',2:'Atomic Structure|Structure of Atom',3:'Chemical Bonding|Chemical Bonding and Molecular Structure',
  4:'Thermodynamics',6:'Equilibrium|Chemical Equilibrium|Ionic Equilibrium',7:'Redox Reactions',9:'Periodic Table and Periodicity',
  14:'Basics of Organic Chemistry|Organic Chemistry Basics',15:'Hydrocarbons'
});
add('Chemistry','12',{
  5:'Solutions',7:'Electrochemistry',8:'Chemical Kinetics|Chemical Kinetics and Nuclear Chemistry',11:'D and F Block Elements',
  12:'Coordination Compounds',16:'Haloalkanes and Haloarenes',17:'Alcohols Phenols and Ethers|Aldehydes Ketones and Carboxylic Acids',
  18:'Compounds Containing Nitrogen',19:'Biomolecules'
});
add('Chemistry','11 / 12',{10:'P Block Elements',20:'Salt Analysis|Practical Organic Chemistry'});
add('Mathematics','11',{
  2:'Quadratic Equation and Inequalities|Quadratic Equations|Complex Numbers',4:'Permutations and Combinations',5:'Binomial Theorem',
  6:'Sequences and Series',10:'Circle|Circles|Conic Sections|Ellipse|Hyperbola|Parabola|Straight Lines and Pair of Straight Lines',
  13:'Statistics',14:'Trigonometric Functions and Equations|Trigonometric Ratio and Identities'
});
add('Mathematics','12',{
  3:'Matrices and Determinants',7:'Application of Derivatives|Differentiation',8:'Applications of Integrals|Area Under The Curves|Definite Integration|Indefinite Integrals|Integrals',
  9:'Differential Equations',11:'3D Geometry|Three-Dimensional Geometry',12:'Vector Algebra',14:'Inverse Trigonometric Functions'
});
add('Mathematics','11 / 12',{1:'Functions|Sets and Relations|Sets, Relations and Functions',7:'Limits Continuity and Differentiability|Limits, Continuity and Differentiability',13:'Probability'});
export function unitOf(r:{id:string;chapter:string;question:PaperQuestion}){
  const t=archive(r.id)?.topic;
  if(r.question.subject==='Physics'){
    if(t==='Kinetic theory of gases and gas laws'||t==='Kinetic theory of gases')return {unit:9,grade:'11'};
    if(t==='Vernier calipers'||t==='Screw gauge')return {unit:20,grade:'11 / 12'};
    if(t==='Transistors')return undefined;
  }
  if(r.question.subject==='Chemistry'&&t==='Purification of organic compounds')return {unit:13,grade:'11'};
  return units.get(r.question.subject+'|'+r.chapter);
}
export const levels=['Easy','Moderate','Hard'];
export function textFor(q:PaperQuestion){
  return [q.question_value.text,...Object.values(q.options||{}).map(o=>typeof o==='string'?o:o.text)].join(' ');
}
// A search facet, never used to assign concept mastery or choose a follow-up.
const cues:[string,RegExp][]=[
  ['Acceleration',/accelerat/i],['Projectile motion',/projectile/i],['Friction',/friction/i],
  ['Angular momentum',/angular momentum/i],['Collision',/colli(sion|de)/i],['Spring',/spring/i],['Satellite',/satellite/i],
  ['Electric field',/electric field/i],['Capacitance',/capacitan|capacitor/i],['Magnetic field',/magnetic field/i],
  ['Current',/current/i],['Refraction',/refra(c|t)/i],['Interference',/interferen|fringe/i],['Photoelectric effect',/photoelectric/i],
  ['Oxidation state',/oxidation (state|number)/i],['Bond order',/bond order/i],['Hybridisation',/hybridi[sz]/i],
  ['Isomerism',/isomer/i],['Molar mass',/molar mass/i],['Enthalpy',/enthalpy/i],['Equilibrium constant',/equilibrium constant/i],
  ['Activation energy',/activation energy/i],['Solubility',/solubility/i],['Aromaticity',/aromatic/i],
  ['Probability',/probability/i],['Matrix',/matri(x|ces)/i],['Roots',/roots? of/i],['Tangent',/tangent/i],
  ['Continuity',/continuous|continuity/i],['Differentiability',/differentiab/i],['Integral',/\\int|integral/i],
  ['Maximum',/maximum/i],['Minimum',/minimum/i],['Area',/\barea\b/i],['Triangle',/triangle/i],['Circle',/circle/i]
];
export function cue(r:Row){
  return concept(r.id)?.title||cues.find(([,pattern])=>pattern.test(r.question.question_value.text||''))?.[0]||'';
}
export function breakdown<T>(rows:T[],label:(r:T)=>string){
  const counts=new Map<string,number>();
  for(const r of rows){const name=label(r);counts.set(name,(counts.get(name)||0)+1)}
  return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}

// Short navigation labels for the 54 Paper 1 units. Each level is counted
// within its subject. A unit match is a revision aid, never a prediction.
export const mainUnits:Record<string,string[]>={
  Physics:['Measurements','Motion','Force and friction','Work and energy','Rotation','Gravitation','Solids and liquids','Thermodynamics','Kinetic theory','Oscillations and waves','Electrostatics','Current electricity','Magnetism','Induction and AC','Electromagnetic waves','Optics','Light and matter','Atoms and nuclei','Electronics','Experimental skills'],
  Chemistry:['Moles and stoichiometry','Atomic structure','Chemical bonding','Thermodynamics','Solutions','Equilibrium','Redox and cells','Kinetics','Periodicity','p block','d and f blocks','Coordination compounds','Organic purification and analysis','Organic fundamentals','Hydrocarbons','Halogen derivatives','Oxygen derivatives','Nitrogen derivatives','Biomolecules','Practical chemistry'],
  Mathematics:['Sets and functions','Complex numbers and quadratics','Matrices and determinants','Counting','Binomial theorem','Sequences and series','Limits and derivatives','Integration','Differential equations','Coordinate geometry','Geometry in space','Vectors','Statistics and probability','Trigonometry']
};
export function mainUnit(r:Row){
  if(r.exam!=='JEE Main')return '';
  const n=unitOf(r)?.unit,s=r.question.subject;
  return n?s+' · '+n+' · '+mainUnits[s][n-1]:'';
}
export const unitNames=Object.entries(mainUnits).flatMap(([s,units])=>units.map((name,i)=>s+' · '+(i+1)+' · '+name));
