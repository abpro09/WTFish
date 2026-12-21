import {getSubject,isCorrectResponse,isCompleteNumber,type PaperQuestion,type PracticeAnswer,type Subject,type ResponseState} from './mockExam';
import {practiceAnswer,formatAnswer} from './practiceAnswer';
import type {Entry,Attempt} from './studyLog';

export const reasons = {
  Concept: 'Rebuild the solution from the definition, then explain why the method applies.',
  Formula: 'Write the formula from memory and state the conditions under which it holds.',
  Calculation: 'Keep units and signs on every line. Estimate the answer before substituting.',
  Misread: 'Underline what is asked and look for words like “incorrect” or “except”.',
  Time: 'Solve it untimed first. Then try a similar PYQ with a two-minute limit.',
  Guess: 'Write a reason for each choice before committing to your answer.',
  'Careless slip':'Check signs, units and the option you marked.',
  'Could not start':'Write down the given quantities and one applicable principle.',
  Other:'Leave a short reminder for your next attempt.',
};
export type Reason = keyof typeof reasons;
export type Topic = { exam:string; subject:Subject; chapter:string };
export type SourceRow = {id:string; exam:string; chapter:string; suggested?:boolean; question:PaperQuestion};
export const topicId = (t:Topic) => JSON.stringify([t.exam,t.subject,t.chapter]);
export const assigned = (t:Topic) => !!t.chapter && !t.chapter.startsWith('Mixed ·');
export const percent = (correct:number,wrong:number) => correct+wrong ? Math.round(100*correct/(correct+wrong))+'%' : '—';
export function topic(q:PaperQuestion):Topic {
  return {exam:q.bank?.exam||'', subject:getSubject(q), chapter:q.bank?.chapter||'Mixed · chapter unassigned'};
}
export type Outcome = 'Incorrect'|'Correct'|'Skipped'|'Ungraded';
export function outcome(q:PaperQuestion,r?:ResponseState):Outcome {
  if (!practiceAnswer(q)) return 'Ungraded';
  if (r?.saved===undefined) return 'Skipped';
  return isCorrectResponse(q,r.saved)?'Correct':'Incorrect';
}
export function format(q:PaperQuestion) {
  if (!Object.keys(q.options||{}).length) return 'Numerical';
  return q.multiple?'Multi-select':'Single choice';
}
export function choiceNote(answer:PracticeAnswer|undefined, choice:string, selected:boolean) {
  if(!answer) return '';
  if(answer.kind==='option') {
    if(answer.value.includes(choice)) return selected?'Correct selection':'Correct choice';
    return selected?'Your choice · incorrect':'';
  }
  // Alternatives are separate accepted responses, never a combined multi-select key.
  if(answer.kind==='any_of'&&answer.value.every(a=>a.kind==='option'&&a.value.length===1)){
    return answer.value.some(a=>a.kind==='option'&&a.value.includes(choice))
      ? (selected?'Correct selection':'Accepted choice') : selected?'Your choice · incorrect':'';
  }
  return '';
}
export function feedback(q:PaperQuestion,r?:ResponseState) {
  const key=practiceAnswer(q);
  const saved=r?.saved;
  if(!key) return 'Excluded from scoring and chapter recommendations.';
  if(saved===undefined) return r?.draft?.trim()?'Your draft was not saved. Use Save & Next to submit a response.':
    !r?'You did not visit this question. Reserve time for a final pass through unvisited questions.':
    'You visited this question without saving an answer. Start by writing the first step.';
  if(isCorrectResponse(q,saved))return r?.review?'You got this right after marking it for review. Try explaining why it works.':'Your saved answer matches the key.';
  if(key.kind==='option'){
    const picked=saved.split(',');
    const extra=picked.filter(c=>!key.value.includes(c));
    const missed=key.value.filter(c=>!picked.includes(c));
    return [extra.length?'Selected incorrectly — '+extra.join(', ')+'.':'',
      missed.length?'Missed — '+missed.join(', ')+'.':'',
      q.multiple?'Check every choice separately. The full set must match.':'Compare the two choices and identify which condition rules yours out.'].filter(Boolean).join(' ');
  }
  if(key.kind==='number' && isCompleteNumber(saved)){
    const n=Number(saved);
    if(n===-key.value) return 'The magnitude matches, but the sign is reversed. Check your sign convention.';
    if(n && key.value && Math.sign(n)===Math.sign(key.value)){
      const power=Math.log10(Math.abs(n))-Math.log10(Math.abs(key.value));
      if(Math.abs(power)>=0.999999 && Math.abs(power-Math.round(power))<1e-9)
        return 'Your answer is 10^'+Math.abs(Math.round(power))+' times '+(power>0?'larger':'smaller')+' than the key. Check units and decimal placement.';
    }
    return 'Your value is '+(n>key.value?'above':'below')+' the key. Recheck the substitution, units and requested rounding.';
  }
  if(key.kind==='range')return 'Your value falls outside the accepted interval of '+formatAnswer(key)+'. Check the required precision before rounding.';
  return 'Compare your answer with each accepted alternative. Matching any one is sufficient.';
}

export type Chapter = Topic & {
  correct:number; skipped:number; wrong:string[]; repeated:number; suggested:boolean;
  causes: Partial<Record<Reason,number>>;
};
export function leadingCause(c:Chapter){
  return (Object.keys(reasons) as Reason[]).filter(k=>c.causes[k])
    .sort((a,b)=>c.causes[b]!-c.causes[a]!)[0];
}
function group(map:Map<string,Chapter>,t:Topic,suggested?:boolean) {
  const id=topicId(t);
  if(!map.has(id))map.set(id,{...t,correct:0,skipped:0,wrong:[],repeated:0,suggested:false,causes:{}});
  const g=map.get(id)!;
  if(suggested)g.suggested=true;
  return g;
}
function record(g:Chapter,id:string,state:Outcome,reason?:Reason) {
  if(state==='Correct')g.correct++;
  if(state==='Skipped')g.skipped++;
  if(state==='Incorrect'){
    g.wrong.push(id);
    if(reason && Object.hasOwn(reasons,reason))g.causes[reason]=(g.causes[reason]||0)+1;
  }
}
export function rank(groups:Map<string,Chapter>) {
  return [...groups.values()].sort((a,b)=>b.wrong.length-a.wrong.length || b.repeated-a.repeated ||
    a.correct-b.correct || b.skipped-a.skipped || a.chapter.localeCompare(b.chapter));
}
export function analyse(questions:PaperQuestion[],attempt:Attempt,bank?:Map<string,SourceRow>,previousMisses?:Set<string>){
  const groups=new Map<string,Chapter>();
  const rows=questions.map((q,i)=>{
    const response=attempt.responses[i], state=outcome(q,response), t=topic(q), id=q.bank?.id||String(i);
    const suggested=!!bank?.get(id)?.suggested;
    if(state!=='Ungraded'){
      const chapter=group(groups,t,suggested);
      record(chapter,id,state);
      if(state==='Incorrect'&&previousMisses?.has(id))chapter.repeated++;
    }
    return {i,id,q,response,state,t,suggested,kind:format(q)};
  });
  return {rows,chapters:rank(groups)};
}

// History is newest first. Count one outcome per question. Skips and drafts
// neither clear a mistake nor lower attempted accuracy. Use the recorded result,
// not a regrade of a test taken before its key was available.
export function progress(history:Entry[],bank:Map<string,SourceRow>){
  const groups=new Map<string,Chapter>();
  const latest=new Map<string,{wrong:boolean;group:Chapter;streak:number;closed:boolean}>();
  let corrected=0;
  for(const entry of history){
    if(entry.path)continue;
    const misses=new Set(entry.mistakes);
    const seen=new Set(entry.seen);
    // If a historic entry contains now-indistinguishable ungraded answers,
    // keep its known misses but avoid assuming the remainder were correct.
    const gradable=[...seen].filter(id=>{
      const r=bank.get(id);
      return r && practiceAnswer(r.question);
    });
    const ambiguous=gradable.length > entry.correct + entry.incorrect;
    for(const id of gradable){
      const row=bank.get(id)!;
      const wrong=misses.has(id);
      if(!wrong && ambiguous)continue;
      const prior=latest.get(id);
      if(prior){
        if(!prior.wrong && wrong && !prior.closed){corrected++;prior.closed=true;}
        if(prior.wrong&&!prior.closed){
          if(!wrong)prior.closed=true;
          else if(++prior.streak===2)prior.group.repeated++;
        }
        continue;
      }
      const g=group(groups,topic(row.question),row.suggested);
      record(g,id,wrong?'Incorrect':'Correct',entry.reasons?.[id]);
      latest.set(id,{wrong,group:g,streak:wrong?1:0,closed:false});
    }
  }
  return {chapters:rank(groups),corrected,latest};
}

const checks:[RegExp,string][]=[
  [/Units and Measurements/, 'Write each quantity in base units before substituting. Round only at the end.'],
  [/Kinematics|Motion In A/, 'Choose an origin and a positive direction. Separate horizontal and vertical motion before using the time constraint.'],
  [/Rotational Motion/, 'Choose the axis first. Mark each torque with its sign and check for a rolling constraint.'],
  [/Oscillations|Simple Harmonic/, 'Locate equilibrium and write the restoring force in terms of displacement from that point.'],
  [/Alternating Current/, 'Label peak and RMS values. Sketch a phasor diagram to check the phase difference.'],
  [/Electromagnetic Induction/, 'Identify what changes the magnetic flux and use Lenz’s law to check the direction of the induced current.'],
  [/Magnetic|Magnetism/, 'Draw the field and the direction of motion or current. Reverse the force direction for negative charges.'],
  [/Waves/, 'Mark the direction of propagation and relate wavelength, frequency and wave speed.'],
  [/Fluids/, 'Mark the heights and pressures at two points. Check whether the fluid is stationary or flowing.'],
  [/Properties of Matter/, 'Check the dimensions of the material property and identify which variables change together.'],
  [/Dual Nature/, 'Distinguish photon energy from particle kinetic energy. Convert electron volts and joules consistently.'],
  [/Atoms and Nuclei/, 'Draw the energy levels or balance the nuclear reaction, then calculate the energy difference.'],
  [/Electronic Devices/, 'Label the terminals and bias direction before predicting current or output.'],
  [/Communication Systems/, 'Separate the message and carrier frequencies. Check the bandwidth of the resulting signal.'],
  [/Chemical Bonding/, 'Count valence electrons and lone pairs, then compare the electron geometry with the molecular shape.'],
  [/Kinetics/, 'Determine the reaction order from the data, then check the units of the rate constant.'],
  [/Atomic Structure|Structure of Atom/, 'List the allowed quantum numbers for the stated shell and check the electron configuration.'],
  [/Block Elements|Periodic Table|^Hydrogen$/, 'Write the valence configuration, predict the trend and check for exceptions before choosing.'],
  [/Some Basic Concepts/, 'Convert the data to moles, balance the equation and identify the limiting reagent.'],
  [/Gaseous State/, 'Convert the temperature to kelvin and match the pressure and volume units to the gas constant.'],
  [/Solid State/, 'Count contributions from corners, faces and edges before relating the unit cell to density.'],
  [/Polymers|Biomolecules/, 'Identify the building blocks and mark the linkages between them.'],
  [/Salt Analysis|Isolation of Elements/, 'List each reagent and its observable effect. Check the conditions needed to distinguish the possible ions.'],
  [/Environmental|Everyday Life|Surface Chemistry/, 'Make a two-column recall list of examples and their roles. Test yourself with one column covered.'],
  [/Binomial/, 'Write the general term and solve for the required power before computing its coefficient.'],
  [/Sequences/, 'List the first few terms and check whether the question asks for a term or a sum.'],
  [/Complex Numbers/, 'Plot the numbers in the complex plane and check the quadrant before using an argument.'],
  [/Sets|Mathematical Reasoning/, 'Check the statement on a small example. Try to disprove it with a counterexample.'],
  [/Trigonometric|Height and Distance|Properties of Triangle/, 'Draw the triangle or unit circle. Check the angle range and the sign in each quadrant.'],
  [/Statistics/, 'Recompute the total frequency and check whether the question asks for variance or standard deviation.'],
  [/Application of Derivatives/, 'Find critical points, test the sign of the derivative on either side and check any endpoints.'],
  [/Differential Equations/, 'Identify the form of the equation and substitute your solution back into it and the initial condition.'],
  [/Current Electricity/, 'Mark points at equal potential, then redraw the circuit before combining resistors.'],
  [/Electrostatics|Capacitor/, 'Sketch the field directions. Check whether charge or voltage stays constant when the setup changes.'],
  [/Optics/, 'Draw the ray or wavefront, label the angles and check your sign convention.'],
  [/Gravitation|Motion|Force|Mass|Work Power/, 'Draw the forces, choose positive directions and identify which quantities are conserved.'],
  [/Heat|Thermodynamics/, 'State which variables are fixed and choose a sign convention for heat and work.'],
  [/Electrochemistry|Redox/, 'Balance charge and atoms first. Check the number of electrons and the direction of the reaction.'],
  [/Coordination/, 'Find the oxidation state and d-electron count before deciding geometry or spin.'],
  [/Organic|Hydrocarbon|Alcohol|Aldehyde|Haloalkane|Nitrogen/, 'Mark the reactive site, identify what each reagent does and draw the intermediate.'],
  [/Equilibrium|Solutions/, 'Write the concentration units, then check the assumptions in your expression.'],
  [/Matrices|Determinant/, 'Track each row operation and its effect on the determinant, including sign changes.'],
  [/Integration|Integrals|Area Under/, 'Sketch the interval, check the bounds and differentiate your antiderivative.'],
  [/Probability|Permutations/, 'Define the sample space and decide whether order matters before counting.'],
  [/Geometry|Conic Sections|Circle|Parabola|Ellipse|Hyperbola|Lines|Vector/, 'Draw a labelled sketch and check your result against the original coordinates.'],
  [/Functions|Logarithm|Differenti|Quadratic/, 'Write the domain first and test candidate solutions in the original expression.'],
];
export function studyTip(t:Topic) {
  return checks.find(([pattern])=>pattern.test(t.chapter))?.[1] || {
    Physics:'Sketch the setup, list the known quantities and check the units of your result.',
    Chemistry:'State the governing rule and check whether the conditions allow an exception.',
    Mathematics:'Write the first transformation and check that it preserves all valid solutions.'
  }[t.subject];
}
