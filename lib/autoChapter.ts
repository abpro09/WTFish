import type { Subject } from "./mockExam";
// Suggestions only. Explicit tags always take priority.
const rules: Record<Subject, [string, RegExp][]> = {
  Physics: [
    ["Wave Optics", /diffraction|interference fringe|double.slit|polarizer/i],
    ["Ray Optics", /lens|refractive index|prism|mirror|focal length/i],
    ["Atoms and Nuclei", /radioactive|nuclear|nuclei|bohr|hydrogen.like/i],
    [
      "Dual Nature of Matter and Radiation",
      /de broglie|photoelectr|work function/i,
    ],
    ["Gravitation", /planet|satellite|escape speed|gravitational field/i],
    [
      "Thermodynamics",
      /adiabatic|isothermal|heat engine|ideal gas|specific heat/i,
    ],
    ["Oscillations", /pendulum|simple harmonic|oscillat/i],
    ["Waves", /sound wave|standing wave|organ pipe|doppler/i],
    [
      "Alternating Current",
      /alternating current|impedance|reactance|LCR circuit/i,
    ],
    [
      "Electromagnetic Induction",
      /induced emf|induced current|self.inductance|magnetic flux/i,
    ],
    [
      "Electrostatics and Capacitance",
      /capacit|electric field|electrostatic|point charge/i,
    ],
    [
      "Moving Charges and Magnetism",
      /magnetic field|magnetic moment|solenoid/i,
    ],
    [
      "Current Electricity",
      /resistor|resistivity|ammeter|galvanometer|potentiometer|voltmeter/i,
    ],
    [
      "Mechanical Properties of Fluids",
      /liquid|viscosity|buoyan|surface tension/i,
    ],
    [
      "Rotational Motion",
      /torque|angular momentum|rolling without|moment of inertia/i,
    ],
    ["Laws of Motion", /friction|pulley/i],
    ["Kinematics", /projectile|time of flight/i],
    ["Semiconductors", /semiconductor|diode|transistor/i],
  ],
  Chemistry: [
    [
      "Coordination Compounds",
      /ligand|coordination|crystal field|octahedral complex/i,
    ],
    [
      "Electrochemistry",
      /electrolysis|electrode|galvanic|conductivity|electrochemical/i,
    ],
    ["Atomic Structure", /quantum number|hydrogen atom|bohr|atomic orbital/i],
    [
      "Chemical Kinetics",
      /rate constant|half.life|activation energy|order reaction/i,
    ],
    ["Thermodynamics", /enthalpy|entropy|gibbs|heat capacity/i],
    [
      "Chemical Bonding",
      /bond order|hybridization|molecular orbital|bond angle/i,
    ],
    ["Solutions", /vapour pressure|osmotic|molality|freezing point/i],
    [
      "Equilibrium",
      /equilibrium constant|solubility product|buffer solution|dissociation constant/i,
    ],
    ["Biomolecules", /amino acid|glucose|peptide|carbohydrate|protein/i],
    ["Periodicity", /ionization enthalpy|periodic table/i],
    [
      "Organic Chemistry Basics",
      /stereoisomer|enantiomer|chirality|aromaticity|optically active/i,
    ],
    ["Redox Reactions", /oxidation state|oxidation number/i],
  ],
  Mathematics: [
    ["Probability", /probability|randomly|at random/i],
    ["Statistics", /variance|standard deviation|median/i],
    [
      "Matrices and Determinants",
      /matrix|matrices|determinant|pmatrix|bmatrix/i,
    ],
    ["Differential Equations", /differential equation/i],
    ["Complex Numbers", /complex number|complex plane|imaginary part/i],
    ["Conic Sections", /ellipse|hyperbola|parabola|eccentricity/i],
    [
      "Three-Dimensional Geometry",
      /plane passing|direction cosines|skew lines/i,
    ],
    ["Vector Algebra", /vectors?|\\vec\b/i],
    ["Circles", /circle/i],
    ["Binomial Theorem", /binomial|expansion of/i],
    ["Sequences and Series", /progression|sequence|geometric series/i],
    ["Applications of Integrals", /area bounded|area of the region/i],
    ["Integrals", /\\int\b|integral/i],
    [
      "Limits, Continuity and Differentiability",
      /continuous|differentiable|\\lim\b/i,
    ],
    ["Permutations and Combinations", /permutation|number of ways/i],
    ["Quadratic Equations", /quadratic equation/i],
    [
      "Sets, Relations and Functions",
      /bijection|injective|surjective|equivalence relation/i,
    ],
  ],
};
export const suggest = (s: Subject, text: string) =>
  rules[s].find(([, re]) => re.test(text))?.[0];
