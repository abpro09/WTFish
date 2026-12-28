import {archive} from './archive';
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
  return new Date(d*day).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
}
// Hand matched against the question stems. Only these IDs participate in transfer checks.
type RecallRow=[string,string,string,string,string,string,number];
const recallRows:RecallRow[]=[
  ['Physics','Prism at minimum deviation','How are the two internal angles related?','In air, i = e and r₁ = r₂ = A/2. Hence μ = sin((A + δₘ)/2) / sin(A/2).','Do not confuse the incidence angle with the total deviation.','m9e5j3sx m6t9xufp jaoe38c1lsc2wpgx lgnz1aoi',16],
  ['Physics','Matter waves','Which quantity determines the wavelength?','λ = h/p. For nonrelativistic motion p = mv = √(2mK).','Use momentum, not velocity alone, when masses differ.','m6w9o4me lsbl1egu lv3vefzw m6qio3ry',17],
  ['Chemistry','First-order decay','What fraction of reactant remains?','kt = ln([A]₀/[A]ₜ). After n half-lives the fraction left is 2⁻ⁿ. The unit of k is reciprocal time.','Use the fraction remaining, not the percentage consumed.','m9dowuct jaoe38c1lscs6fle lvc58dzo 1ldv10608',8],
  ['Mathematics','Quadratic roots','What are the sum and product of the two roots?','For ax² + bx + c = 0 with a ≠ 0, S = −b/a and P = c/a. The squared difference is S² − 4P.','For real roots also check b² − 4ac ≥ 0.','m6rp5owr m9e5j26s m9e5j6oa lsamarl9',2],
  ['Physics','Resistors','Which quantity is shared across parallel branches?','Series resistances add. Parallel conductances add. P = VI = I²R = V²/R for an ohmic resistor.','Choose the power expression using the quantity held constant.','jaoe38c1lsc3x2ws 1lsg5t1zl 1lgq3c0ja 1l6nsjma0',12],
  ['Chemistry','Nernst equation','Which way is the cell reaction written?','E = E° − RT ln Q / (nF). At 298 K, E ≈ E° − (0.05916 V/n) log₁₀Q.','Q uses activities. Omit pure solids and pure liquids.','lv0vyr3r lv3xmaj6 1ldulriuu m9dv7asx',7],
  ['Chemistry','Cannizzaro reaction','Does the aldehyde have an α hydrogen?','A non-enolisable aldehyde in concentrated base can disproportionate. Two molecules give one alcohol and one carboxylate.','The carboxylic acid appears after acid work-up.','',17],
  ['Mathematics','Definite integrals','Can a reflection simplify the integrand?','For integrable f, the integral from a to b of f(x) equals that of f(a + b − x). Add the two forms.','The interval must be reflected about its midpoint.','m6t9xqq4 m6w9nlge m9gxgcad',8],
  ['Mathematics','Arithmetic progressions','Which term is first?','aₙ = a₁ + (n − 1)d and Sₙ = n(a₁ + aₙ)/2.','There are n − 1 gaps between n terms.','m6rp5uwi m6t9xszy m6srn27t m6v42x9m',6],
  ['Physics','Escape speed','What energy must the body have at infinity?','For a spherical planet without drag, vₑ = √(2GM/R) at the surface. For two planets compare M/R before taking the square root.','Use the radius measured from the centre.','m6rk3fqa 1lsg6odx4 jaoe38c1lsd83bit 1lgrhjnmi',6],
  ['Physics','Projectile motion','Resolve the launch velocity into two components.','For a level landing, uniform gravity and no drag, T = 2u sin θ/g, H = u² sin²θ/(2g) and R = u² sin(2θ)/g.','Complementary angles give equal range but can give different flight times.','m6qk8hvk m9gxgbfa m9e5j8cn lv9s25lo',2],
  ['Physics','Fringe spacing','What changes the wavelength inside a medium?','For distant screens and small angles in a double slit experiment, β ≈ λD/d. In a medium use λ = λ₀/n.','D is screen distance and d is slit separation.','m6rp62o0 m6qvbcek m9ghxmak 1l6gk37fd',16],
  ['Physics','Capacitor energy','Are voltage or total charge held fixed?','U = CV²/2 = Q²/(2C). For charge sharing in isolation, conserve net charge and find the final voltage first.','A connected ideal supply fixes voltage. Charge can move.','m6qvbk94 lsbl4bgb 1lsgxeosz 1l5bc2c6a IR7UpTJU5ifGk8SbKs0WT',11],
  ['Physics','Dimensions of force','Which base dimensions occur in acceleration?','F = ma gives [M L T⁻²]. The SI unit is kg m s⁻². Work has one additional factor of length.','Dimensional agreement alone cannot establish an equation.','',1],
  ['Physics','Velocity and time','What does the signed area under a velocity graph give?','On a velocity–time graph, slope gives acceleration and signed area gives displacement. For constant acceleration, displacement = (u + v)t/2.','Add absolute areas for distance travelled.','',2],
  ['Physics','Simple harmonic motion','How does a restoring force depend on displacement?','For a linear spring of stiffness k and mass m, ω = √(k/m), a = −ω²x and T = 2π/ω.','Maximum speed occurs at equilibrium.','',10],
  ['Physics','Ideal gas','How many moles are present?','PV = nRT. For fixed n, a graph of P against 1/V is a straight line at constant T. Its slope is nRT.','Use kelvin and absolute pressure.','',9],
  ['Physics','Thin lenses','Which direction is positive?','For a thin lens in air with Cartesian signs, 1/f = 1/v − 1/u, magnification = v/u.','Keep signed distances and measure them from the optical centre.','',16],
  ['Chemistry','Osmotic pressure','How many dissolved particles contribute?','For a dilute solution, π ≈ iCRT. For two solutions separated by a solvent-only membrane compare their osmotic pressures.','Choose R to match concentration and pressure units. T is absolute.','jaoe38c1lsfk8a0m lv7v47rj 1lgvv57yh 1lgq57n5s',5],
  ['Chemistry','Arrhenius equation','What is the slope of ln k against 1/T?','ln k = ln A − Eₐ/(RT). With constant activation energy and prefactor, the slope is −Eₐ/R.','A base-10 plot changes the slope by a factor of 1/ln 10.','hfgD93hASiXKWbBb IVPcWimfkzGXc9GmeQ3rsa0w2w9jx0vyjfc WwY6fIA8HXnjgAQAtgjgy2xukg4o13gz 1l54zbevw',8],
  ['Chemistry','Aldol reaction','Can an enolate form?','With dilute base, two ethanal molecules give 3-hydroxybutanal. Heating promotes dehydration to but-2-enal.','Separate the addition product from the condensation product.','',17],
  ['Chemistry','Alcohol oxidation','Which intermediate retains a hydrogen on the carbonyl carbon?','Ethanol → ethanal → ethanoic acid. Controlled oxidation with PCC can stop at ethanal. Excess acidified dichromate under reflux gives the acid.','Secondary alcohols typically oxidise to ketones.','',17],
  ['Chemistry','First ionisation exceptions','Compare the orbitals that lose an electron.','Removing a 2p electron from B is easier than removing a 2s electron from Be. O also has a lower first ionisation energy than N because one 2p orbital has a pair.','A period trend can have reversals.','',9],
  ['Chemistry','Buffer pH','Which conjugate pair is present?','For a dilute weak acid buffer, pH ≈ pKₐ + log₁₀([A⁻]/[HA]). Use amounts after any neutralisation.','Both species must remain in appreciable amounts.','',6],
  ['Chemistry','Gibbs energy','What happens to the reaction quotient at equilibrium?','ΔG = ΔG° + RT ln Q. At equilibrium ΔG = 0, so ΔG° = −RT ln K.','Standard Gibbs energy can be nonzero at equilibrium.','',4],
  ['Chemistry','Bond order','How many electrons occupy antibonding orbitals?','In the basic molecular orbital model, bond order = (bonding electrons − antibonding electrons)/2.','Removing an antibonding electron increases bond order.','jaoe38c1lsc6u3er 39uduN98fcC5Wjng4F7k9k2k5epf47d 1lgrkbmlp 1ktcnvdv8',3],
  ['Chemistry','Diazonium conversions','How can an amino group be replaced by a halogen?','Aniline → benzenediazonium chloride with NaNO₂ and HCl at 273–278 K. CuCl gives chlorobenzene and CuBr gives bromobenzene in the Sandmeyer reaction.','Keep diazotisation distinct from substitution.','',18],
  ['Mathematics','Adjugate determinant','What is the order of the square matrix?','For an n × n matrix A with n ≥ 2, det(adj A) = (det A)ⁿ⁻¹ and det(cA) = cⁿ det A.','Apply each exponent starting with the innermost matrix.','lgnxwdvt ldoa9wue 1l57p0n9c 1lgxt8e8l 1l587f1jw 1l5667sum 1ktd4vbhk 1ldww8dwi',3],
  ['Mathematics','Conditional probability','What is the reduced sample space?','P(A given B) = P(A ∩ B)/P(B) when P(B) > 0.','Independence is an additional condition.','1ktd01kjf 8U4m3K6A2fQNMMmrULIuQ 1l5aie7xz bsMRfGHLGyb32Fe3n2jgy2xukezlxh5x',13],
  ['Mathematics','Geometric series','What is the common ratio?','For r ≠ 1, Sₙ = a(1 − rⁿ)/(1 − r). The infinite sum is a/(1 − r) when |r| < 1.','For r = 1 use na for the finite sum.','',6],
  ['Mathematics','Binomial term','Does term counting begin at zero?','In (a + b)ⁿ, term k + 1 is C(n,k) aⁿ⁻ᵏ bᵏ for integers 0 ≤ k ≤ n.','The power index k is one less than the term number.','mfa9gcoLNQtl4I0BUejgy2xukg0d0dyo 1krubh7ej 9JtYhkWW4qfFVXr41hjgy2xukf443l60 1l55h6lp9 toC7gwkJsULkHFwpDn3rsa0w2w9jxb4rh40',5],
  ['Mathematics','Perpendicular distance','Which vector is normal to the line?','Distance from (h,k) to ax + by + c = 0 is |ah + bk + c|/√(a² + b²), with a² + b² > 0.','The absolute value makes the distance nonnegative.','',10],
  ['Mathematics','Stationary points','Where can the sign of the derivative change?','A change in f′ from positive to negative across a continuous interior point gives a local maximum. The opposite gives a local minimum.','Check endpoints and points of non-differentiability for absolute extrema.','',7],
  ['Mathematics','Standard limit','Is the angle measured in radians?','As x tends to zero, sin x / x tends to 1. Thus sin(ax)/sin(bx) tends to a/b for b ≠ 0.','Direct substitution gives an indeterminate form.','',7],
  ['Mathematics','Scalar projection','Which direction defines the projection?','The signed component of a along nonzero b is (a · b)/|b|. For the vector projection multiply by b/|b|.','A signed component can be negative.','',12],
  ['Mathematics','Circle centre','Can the equation be completed to squares?','For x² + y² + 2gx + 2fy + c = 0, the centre is (−g, −f) and r² = g² + f² − c.','A negative r² gives no real circle.','',10],
  ["Physics", "Satellite periods", "From which point is orbital radius measured?", "For a circular orbit, GMm/r² = mv²/r. With v = 2πr/T, this gives T² = 4π²r³/(GM).", "For the same central mass, a radius ratio of 4 gives a period ratio of 8. Add altitude to the planet radius.", "doA9Yy306JJCrcWKTC1kmkrmejs 1lgvrp2gw 1ldsamjxf 1l54v1rrr 1krqauf83",6],
  ["Physics", "Photoelectric threshold", "What happens when photon energy just equals the work function?", "At threshold hν₀ = φ and λ₀ = hc/φ. For emission, Kₘₐₓ = hν − φ = eVₛ. A useful conversion is hc ≈ 1240 eV nm.", "A higher frequency raises maximum kinetic energy. More photons at the same frequency do not raise it.", "jaoe38c1lscpar9g m9fnur7t 1lsgcxy3n luxwd2ka",17],
  ["Physics", "SHM energy", "How does the potential energy fraction depend on displacement?", "Taking potential energy zero at equilibrium, E = kA²/2, U/E = x²/A² and K/E = 1 − x²/A².", "Equal energies occur at |x| = A/√2. Half the amplitude gives only one quarter of E as potential energy.", "1lgp0iu9i jaoe38c1lsf2apoc 1lgrgy9ww 1ldohglfg",10],
  ["Physics", "Pressure across a curved surface", "How many liquid surfaces contribute?", "For a spherical drop, ΔP = 2γ/r. A thin soap bubble has two surfaces and ΔP = 4γ/r. Volume is proportional to r³.", "Use the radius, and convert millimetres to metres before using SI units.", "luxwe3fy 1l5w3gurb m9gxgeqz 1ktaggvkf lv5gsxzs",7],
  ["Physics", "Magnetic bending", "Which component of momentum is perpendicular to the field?", "In a uniform field, r = p⊥/(|q|B). For nonrelativistic perpendicular entry, p = mv = √(2mK).", "Equal speed and equal kinetic energy lead to different mass dependence. A magnetic field alone does no work.", "1l58bwspu FHjoZQLTmfNqRQWwKq1krpl002t 1l547812a 1l56wm1ay jaoe38c1lsfm35m3",13],
  ["Physics", "Organ pipes", "Is one end closed?", "Neglecting end corrections, a pipe open at both ends has fₙ = nv/(2L). With one end closed, fₙ = (2n − 1)v/(4L) for n = 1, 2, …", "Count the fundamental before the first overtone. Use the length of the air column.", "m9ghxmmj lv5gst3k 1lh02f07b 1ktfom98x jaoe38c1lse6e2vu",10],
  ["Physics", "Radioactive half-life", "Which fraction has yet to decay?", "For a single isotope without replenishment, N/N₀ = A/A₀ = 2^(−t/T½). The decay constant is ln 2 / T½.", "Activity follows the remaining population. Subtract the remaining fraction from one for the decayed fraction.", "QBV5RAkdNsJZoAbhxE1kmiovh2j HiECt2eLjPlGBJY7Gs7k9k2k5f4r8b3 1l6nszg99 lgnygjbo",18],
  ["Chemistry", "Freezing point depression", "Which solution has more independent particles per kilogram of solvent?", "For an ideal dilute solution, ΔT𝒻 = iK𝒻m. More solute particles lower the freezing point further.", "Use molality. Equal molarity only approximates equal molality for dilute aqueous solutions of similar density.", "1krt64s80 1lsgxwd5m 1lsg7dshs 1ktiereev",5],
  ["Chemistry", "Faraday’s law of electrolysis", "How many electrons are transferred per formula unit?", "At constant current, Q = It. Charge divided by F ≈ 96485 C/mol gives moles of electrons. At full current efficiency, divide again by electrons per product unit.", "Write a balanced half reaction first and express time in seconds.", "lv9s2pv4 jSrsVc414XRCcl9cmjHvy 1l6gskady Z89d2iucGgQrFVsuxdnOP m6rmra42",7],
  ["Chemistry", "Molality", "What is the mass of solvent alone?", "Molality is moles of solute divided by kilograms of solvent. For a molar solution choose one litre, use density to find total mass, then subtract solute mass.", "With mass percent, start with 100 g of solution. The denominator excludes solute.", "m6rp5ueb jaoe38c1lsfpoo1e ov1PKjoChpAPDQ3efSBqx u0OEQcFRPlqr9tiY883rsa0w2w9jx4rwcfo",5],
  ["Mathematics", "Variance of a progression", "How does scaling affect the spread?", "For n equally weighted terms of an arithmetic progression, population variance is d²(n² − 1)/12. Translate to 1,…,n and use the sum of squares.", "A shift leaves variance unchanged. Multiplying each value by d scales variance by d².", "weiErB44wHyXOgoj m6t9xt0i 1kteph95b",13],
  ["Mathematics", "Arrangements with repetitions", "Which letters are indistinguishable?", "For a fixed multiset with counts n₁,…,nₖ summing to n, the number of words is n!/(n₁!⋯nₖ!). Sum over eligible multisets for shorter words.", "If vowels must form a block, count both the arrangements of the block and the arrangements within it.", "xe5ZfgVxYCdbpMKEGIuOF 1lgzxfup5 qbRvgJn6hv5comatCj7k9k2k5hketjb",4],
  ["Mathematics", "Sum and difference identities", "Can the angle be split into two standard angles?", "sin(a ± b) = sin a cos b ± cos a sin b. cos(a ± b) = cos a cos b ∓ sin a sin b.", "Cosine reverses the sign in the second term. Check with b = a.", "",14],
  ["Chemistry", "Williamson ether synthesis", "Which carbon can undergo backside attack?", "An alkoxide or phenoxide displaces a leaving group from a suitable alkyl halide by an SN2 reaction. Choose a methyl or primary electrophile when possible.", "Aryl halides do not undergo ordinary SN2 displacement at the aromatic carbon.", "",17],
  ["Chemistry", "Carbonyl reduction", "Which functional group should remain unchanged?", "NaBH₄ typically converts aldehydes to primary alcohols and ketones to secondary alcohols. Under ordinary conditions it leaves esters largely unchanged.", "A carbonyl reduction to an alcohol retains oxygen. Deoxygenation is a different transformation.", "",17],
  ["Chemistry", "Chromium and copper", "Which neutral atoms break the simplest filling order?", "Ground-state Cr is [Ar] 3d⁵ 4s¹ and Cu is [Ar] 3d¹⁰ 4s¹. For their common cations remove the 4s electron before 3d.", "Count electrons again after ionisation. Cu²⁺ has nine d electrons.", "",11],
  ["Physics", "RC charging", "What is the natural time scale of this circuit?", "An initially uncharged capacitor connected through R to an ideal supply V has q = CV(1 − e^(−t/RC)) and I = (V/R)e^(−t/RC).", "At t = RC the charge has reached about 63% of its final value. The current has fallen to about 37%.", "",12],
  ["Mathematics", "Integration by parts", "Does differentiation make one factor simpler?", "∫u dv = uv − ∫v du. For a definite integral evaluate the product at both endpoints and keep the same limits in the remaining integral.", "Differentiate the result to catch a lost minus sign.", "",8],
  ["Physics", "Percentage errors", "What happens to uncertainty when quantities are raised to powers?", "For Q = AᵐBⁿ, a small worst-case fractional error is about abs(m)ΔA/A + abs(n)ΔB/B for positive inputs.", "If g ∝ L/T², errors of 1% in L and 2% in T can give 5% in g. The negative power does not cancel an uncertainty.", "cFgnWxkJueEBysJRpp1kmlwtmsr aDfRRaQHiCzjB0ysBY1kmhphl8i 1lh01bfcp", 1],
  ["Physics", "Static friction", "When can you use μₛN as the friction force?", "Static friction adjusts up to a maximum μₛN. Draw the free-body diagram and find the friction required for no slip first.", "With N = 20 N and μₛ = 0.4, a horizontal pull of 3 N needs only 3 N of friction. The maximum is 8 N.", "", 3],
  ["Physics", "Banked roads", "Which force supplies the inward acceleration on a frictionless bank?", "Resolve the normal. N cos θ = mg and N sin θ = mv²/r, so tan θ = v²/(rg).", "For v = 10 m/s, r = 20 m and g = 10 m/s², tan θ = 0.5. Centripetal force describes the net radial force.", "", 3],
  ["Physics", "Work and speed", "Which work equals the change in kinetic energy?", "Add work by all forces. Wnet = ½m(v² − u²). The signed area under a force versus displacement graph gives work along that axis.", "A 2 kg cart going from 3 to 5 m/s gains 16 J. Squaring the speed difference would give the wrong result.", "", 4],
  ["Physics", "Variable force and springs", "Why is the work to stretch a spring only half the final force times the extension?", "Hooke’s law gives a triangular area under F = kx. Stored energy at extension x is ½kx².", "For k = 200 N/m and x = 0.10 m, the energy is 1 J. The spring does negative work during extension.", "", 4],
  ["Physics", "Parallel axis theorem", "How do you move an inertia axis away from the centre of mass?", "I = Icm + Md² for a parallel axis at perpendicular distance d.", "A thin uniform rod about a perpendicular end axis has I = ML²/12 + M(L/2)² = ML²/3.", "", 5],
  ["Physics", "Rolling without slipping", "How much energy does a rolling body carry?", "K = ½Mv² + ½Icmω² and v = ωR on fixed ground without slip.", "For a solid disc Icm = MR²/2, so K = ¾Mv². Including rotation matters even at constant speed.", "", 5],
  ["Physics", "Continuity and Bernoulli", "Where does pressure fall in a horizontal constriction?", "For steady incompressible flow, Av is constant. Along a streamline with negligible viscosity, p + ½ρv² + ρgh is constant.", "Halve the area and the speed doubles. At equal height the static pressure falls by 3ρv₁²/2.", "", 7],
  ["Physics", "First law for a gas", "What sign does work have during expansion?", "With W positive for work by the gas, ΔU = Q − W. For a constant external pressure W = pext ΔV.", "A gas absorbs 100 J and does 35 J of work. Its internal energy increases by 65 J. A constant volume alone only sets boundary work to zero.", "", 8],
  ["Physics", "Reversible adiabatic change", "What stays fixed for an ideal gas with constant heat capacities?", "With no heat exchange and reversible compression or expansion, PVᵞ and TV⁽ᵞ⁻¹⁾ are constant, where γ = Cp/Cv.", "For γ = 5/3, shrinking the volume to one eighth raises T by a factor of four. Use kelvin.", "", 8],
  ["Physics", "Molecular speeds", "How do temperature and molar mass affect rms speed?", "For an ideal gas, vᵣₘₛ = √(3RT/M). Use molar mass in kg/mol if R is in J/(mol K).", "At equal temperature H₂ has four times the rms speed of O₂. Their mean translational kinetic energies are equal.", "", 9],
  ["Physics", "Gauss’s law", "When can the field come outside the flux integral?", "Total outward electric flux through a closed surface equals enclosed charge divided by ε₀. Use constant field magnitude on a sphere only with appropriate symmetry.", "A charge outside contributes zero net flux but may give a nonzero field at each surface point.", "", 11],
  ["Physics", "Capacitor combinations", "What stays equal across capacitors in series?", "For initially uncharged capacitors in simple series, charge magnitudes match and reciprocal capacitances add. In parallel, voltages match and capacitances add.", "A 2 μF and 3 μF pair gives 1.2 μF in series or 5 μF in parallel.", "", 11],
  ["Physics", "Cells and terminal voltage", "How does internal resistance change the reading?", "For discharge V = ε − Ir. For a charging current into the positive terminal V = ε + Ir.", "A 12 V cell with r = 0.5 Ω supplying 2 A has terminal voltage 11 V.", "", 12],
  ["Physics", "Field around a wire", "How does distance enter the field of a long straight conductor?", "In vacuum, B = μ₀I/(2πr). The right-hand grip rule sets the direction.", "At 0.10 m from a 1 A wire, B ≈ 2 μT. Doubling the distance halves the field.", "", 13],
  ["Physics", "Faraday induction", "Which angle enters the flux through a coil?", "For uniform B and a flat loop, Φ = BA cos θ with θ measured from the surface normal. Average emf = −NΔΦ/Δt.", "For 100 turns and a 0.002 Wb decrease per turn in 0.1 s, the emf magnitude is 2 V. Lenz’s law sets its direction.", "", 14],
  ["Physics", "Series resonance", "Why can large inductor and capacitor voltages coexist with a small supply voltage?", "Z = √[R² + (ωL − 1/(ωC))²]. At resonance ω = 1/√(LC) and Z = R.", "The reactive voltages are opposed. Add them as phasors before combining with the resistor voltage.", "1l6dyqydu lsbl8966 lv5gst30 1l54x17ph", 14],
  ["Physics", "Fields in a plane wave", "How are electric field, magnetic field and travel direction related?", "In vacuum E₀/B₀ = c. The fields are perpendicular and in phase. E × B points along the propagation direction.", "For E₀ = 300 V/m, B₀ ≈ 1 μT. Compare peak with peak or rms with rms.", "", 15],
  ["Physics", "Electromagnetic spectrum", "Which radiation has greater photon energy?", "Increasing frequency runs from radio through microwaves, infrared, visible, ultraviolet and X-rays to gamma rays in the conventional sequence. In vacuum λν = c.", "An ultraviolet photon at 300 nm has twice the energy of a red photon at 600 nm. Intensity also depends on photon flux.", "", 15],
  ["Physics", "Mirror sign convention", "Where does a concave mirror give an erect image?", "With light incident from the left, 1/f = 1/v + 1/u and magnification is −v/u. For a concave mirror f is negative.", "With u = −10 cm and f = −15 cm, v = +30 cm and magnification is +3. The virtual image lies behind the mirror.", "", 16],
  ["Physics", "Hydrogen-like energy levels", "What changes when the nuclear charge doubles?", "For a one-electron ion, Eₙ ≈ −13.6 Z²/n² eV. Photon energy is the magnitude of the difference of the two levels.", "Li²⁺ at n = 2 has energy −30.6 eV. Its ionisation energy from that state is positive 30.6 eV.", "6crWdLC8SKOCv38d6X3NO m9gxgc15 m9e5j8f4", 18],
  ["Physics", "Ideal diodes", "How should you check a proposed conducting state?", "Replace a forward-conducting ideal diode with a short and a reverse-biased one with an open circuit. Then check current direction and terminal voltages.", "An ideal diode in series with 5 Ω across 2 V carries 0.4 A forward or zero in reverse. A real diode has a voltage drop.", "", 19],
  ["Physics", "Logic gates", "When is a two-input NAND gate low?", "NAND inverts AND. For input pairs 00, 01, 10, 11 its outputs are 1, 1, 1, 0. NOR gives 1, 0, 0, 0.", "Joining both inputs of either gate makes an inverter. XOR instead gives 1 only for unequal inputs.", "", 19],
  ["Physics", "Vernier readings", "How is a negative zero error corrected?", "For a direct vernier, least count = 1 main division − 1 vernier division. Add the coincidence number times the least count to the main reading, then subtract the signed zero error.", "For 0.56 cm observed and −0.03 cm zero error, the corrected result is 0.59 cm.", "", 20],
  ["Physics", "Pendulum slope", "How can a graph remove the square root from the period law?", "At small amplitude T² = (4π²/g)L. Plot T² vertically and L horizontally. The slope has units s²/m.", "A slope of 4 s²/m gives g = π² m/s². Use the distance from the pivot to the bob’s centre.", "", 20],
  ["Chemistry", "Limiting reactant", "Which reactant runs out first?", "Divide each available mole amount by its coefficient in the balanced equation. The smallest quotient limits reaction extent.", "For 2H₂ + O₂ → 2H₂O, 3 mol H₂ and 2 mol O₂ give at most 3 mol water. Compare mole ratios before masses.", "", 1],
  ["Chemistry", "Empirical and molecular formulas", "How does mass percentage give an atom ratio?", "Assume a 100 g sample. Divide each mass by its atomic mass, then reduce to an integer ratio. Molecular multiplier = molar mass / empirical formula mass.", "An empirical formula CH₂O has mass 30. A molar mass of 180 g/mol gives C₆H₁₂O₆.", "", 1],
  ["Chemistry", "Bohr transitions", "How do you calculate the wavelength of emitted light?", "For a one-electron species, 1/λ = RZ²(1/nf² − 1/ni²) for ni > nf. R is the Rydberg constant for the species.", "The H transition 3 → 2 gives visible red light. The reverse transition absorbs a photon of the same energy.", "XL4DTThpbPVB1LQu4ETlc 1lgq4ogs9 m6ql51ya", 2],
  ["Chemistry", "Orbital nodes", "How many nodes does a 3p orbital have?", "Angular nodes = ℓ. Radial nodes = n − ℓ − 1. Total nodes = n − 1 for a hydrogen-like orbital.", "For 3p, n = 3 and ℓ = 1, giving one angular and one radial node. A 3d orbital has no radial nodes.", "", 2],
  ["Chemistry", "VSEPR shapes", "Does a lone pair count when assigning molecular shape?", "Count electron domains at the centre for electron geometry. Count only the bonded atomic positions when naming molecular shape. A multiple bond counts as one domain.", "NH₃ and H₂O both have four domains. One lone pair gives trigonal pyramidal NH₃, two give bent H₂O.", "", 3],
  ["Chemistry", "Hess’s law", "How do you combine enthalpy changes?", "Enthalpy is a state function. Reverse a reaction and change the sign of ΔH. Multiply the equation and its enthalpy by the same factor.", "With standard formation enthalpies use the stoichiometric sum for products minus that for reactants. Include phase labels.", "", 4],
  ["Chemistry", "Raoult’s law", "How do liquid and vapour mole fractions differ?", "For an ideal binary solution, pA = xA pA° and P = pA + pB. The vapour fraction is yA = pA/P.", "For xA = 0.5 and pure pressures 80 and 20 torr, P = 50 torr and yA = 0.8. The vapour is richer in the more volatile component.", "", 5],
  ["Chemistry", "Solubility product", "Why does a 1:2 salt give a cubic dependence on solubility?", "For MX₂ dissolving to M²⁺ and 2X⁻ in pure water, concentrations are s and 2s. Thus Ksp ≈ s(2s)² = 4s³.", "A common ion changes one starting concentration. Set up the new equilibrium before using a solubility formula.", "bF0jLSzsODrMqZ4gLuAyS 1ktihjurh m6ulvdoj", 6],
  ["Chemistry", "Oxidation numbers", "How do you find a central atom’s oxidation state?", "The sum of oxidation numbers equals the total charge. Include the usual exceptions for peroxides and metal hydrides.", "In MnO₄⁻, x + 4(−2) = −1, hence x = +7. In H₂O₂ each oxygen is −1.", "", 7],
  ["Chemistry", "Reaction order and units", "Can the units of the rate constant identify total order?", "If rate = k[A]ᵐ[B]ⁿ, overall order is m+n. With molarity M and seconds, k has units M^(1−m−n) s⁻¹.", "A constant in M⁻¹ s⁻¹ indicates total order two. The individual exponents still need experimental evidence.", "", 8],
  ["Chemistry", "Isoelectronic radii", "How do you order ions with equal electron counts?", "Within an isoelectronic series, more protons draw the same electron population closer.", "For ten electrons, radius decreases from N³⁻ to O²⁻ to F⁻ to Na⁺ to Mg²⁺. Check the electron count before using this rule.", "", 9],
  ["Chemistry", "First-row exceptions", "Why is nitrogen different from phosphorus?", "The small 2p orbitals of nitrogen allow strong pπ–pπ overlap. Nitrogen cannot expand the octet in the usual Lewis model.", "N₂ has a strong triple bond. Nitrogen reaches four ordinary covalent bonds in NH₄⁺, while phosphorus can form PCl₅.", "", 10],
  ["Chemistry", "Inert pair trend", "Why does the lower oxidation state become more stable down a heavy p-block group?", "The outer ns² pair becomes less available for bonding. A state two units below the group maximum gains relative stability.", "Compare Tl(I) with Tl(III), or Pb(II) with Pb(IV). The ligand and medium still affect relative stability.", "", 10],
  ["Chemistry", "Spin-only moment", "How many electrons enter the magnetic moment formula?", "For n unpaired electrons, μ ≈ √[n(n+2)] Bohr magnetons in the spin-only approximation.", "A d¹ ion has μ ≈ 1.73 BM. A d⁵ ion can be high or low spin in a complex, so count after splitting.", "ZWkzofo0yNH02wv5B0K1z m9fnus4d 1ldo47x16 m6qkunic", 11],
  ["Chemistry", "Crystal field splitting", "When is an octahedral d⁶ ion diamagnetic?", "When Δ₀ exceeds the pairing cost, the lower three t₂g orbitals fill before eg. Low-spin d⁶ is t₂g⁶eg⁰.", "High-spin d⁶ has four unpaired electrons. Oxidation state alone cannot identify the spin state.", "pieJs8E9oF42ebVlrYjWj E9DjAHp6zNm7G7fAB13fI 9iACcg94N0lF1hJD0qBrt 1lgsyk75j lv40v8tx", 12],
  ["Chemistry", "Geometrical isomers", "How many geometrical arrangements does octahedral MA₃B₃ have?", "Facial places the three A ligands on one face, all mutually cis. Meridional has a trans A pair.", "For MA₄B₂ the alternatives are cis and trans. Exchanging a coordinated ligand with a counterion instead gives ionisation isomerism.", "", 12],
  ["Chemistry", "Chromatography", "Which distances define the retention factor?", "Rf is distance travelled by solute divided by distance travelled by solvent front, both measured from the original baseline.", "For a spot at 3 cm and front at 5 cm, Rf = 0.60. Compare values only under the same conditions.", "", 13],
  ["Chemistry", "Separation by distillation", "When is a fractionating column helpful?", "For miscible volatile liquids with close boiling points, repeated vapour–liquid equilibration enriches the more volatile component.", "Simple distillation works better for a volatile solvent with a nonvolatile solute. An azeotrope limits ordinary fractional distillation.", "", 13],
  ["Chemistry", "Unsaturation count", "How do you predict the total of rings and π bonds?", "For ordinary neutral closed-shell compounds with C, H, N, O and halogens X, the index is (2C + 2 + N − H − X)/2.", "C₆H₆ gives 4. A ring and three π bonds fit, but the formula alone does not prove the structure.", "", 14],
  ["Chemistry", "Resonance and acidity", "How do you compare phenol with an aliphatic alcohol?", "Compare conjugate bases. Phenoxide delocalises charge into the ring while an ordinary alkoxide lacks that stabilisation.", "Electron-withdrawing substituents can stabilise phenoxide further. An ortho or para group may also contribute through resonance.", "", 14],
  ["Chemistry", "Peroxide effect", "Which hydrogen halide gives the usual radical anti-Markovnikov addition?", "With HBr, radical addition places Br so that the more stable carbon radical forms. Hydrogen transfer then gives the product.", "Propene gives 1-bromopropane by this path. The propagation energetics do not support the same chain for HCl or HI.", "", 15],
  ["Chemistry", "Alkyne stereochemistry", "Which partial reduction gives a trans alkene?", "A dissolving-metal reduction gives net anti addition. A poisoned palladium catalyst gives syn addition.", "But-2-yne gives trans-but-2-ene by the former path and cis-but-2-ene by the latter. A terminal alkene cannot display this pair.", "", 15],
  ["Chemistry", "Substitution pathways", "Which conditions favour a one-step backside attack?", "SN2 is favoured by low steric hindrance and a strong nucleophile. Its idealised rate is k[RX][Nu]. SN1 ionisation gives rate k[RX].", "SN2 inverts the local tetrahedron. R/S labels also depend on priority changes, and an achiral centre shows no optical inversion.", "", 16],
  ["Chemistry", "Aryl halide resistance", "Why is chlorobenzene much less reactive than benzyl chloride in ordinary substitution?", "The aryl C–Cl bond has partial double-bond character and the carbon is sp². A benzylic C–Cl bond is attached to an sp³ carbon.", "Distinguish Ph–Cl from Ph–CH₂Cl. Electron-withdrawing substituents can enable other aromatic substitution mechanisms.", "", 16],
  ["Chemistry", "Carbonyl conversion map", "Which functional group follows a primary alcohol on oxidation?", "Primary alcohol → aldehyde → carboxylic acid. Secondary alcohol → ketone. Reduction of the corresponding aldehyde or ketone reverses the first change.", "Ethanol → ethanal → ethanoic acid keeps both carbons. A ketone cannot give a same-skeleton acid by that simple sequence.", "", 17],
  ["Chemistry", "Haloform reaction", "Which carbonyl group gives the iodoform test?", "A methyl ketone RCOCH₃ gives RCOO⁻ and yellow CHI₃ under the test conditions. Ethanal and alcohols oxidisable to suitable carbonyls can also respond.", "Propan-2-ol tests positive through acetone. Propan-1-ol gives propanal and lacks the required methyl carbonyl unit.", "", 17],
  ["Chemistry", "Amine basicity", "Why is aniline usually a weaker base than an alkylamine?", "The nitrogen lone pair of aniline is delocalised into the ring. Protonation removes that resonance contribution.", "Compare the availability of the lone pair. Solvation and steric effects also matter when ordering alkylamines in water.", "", 18],
  ["Chemistry", "Hofmann bromamide rearrangement", "How does the carbon count change from amide to amine?", "A primary amide RCONH₂ rearranges to a primary amine RNH₂. The carbonyl carbon is lost.", "Benzamide gives aniline, not benzylamine. Ordinary carbonyl reduction would retain that carbon.", "", 18],
  ["Chemistry", "Reducing sugars", "How can a disaccharide show mutarotation?", "A free anomeric centre can open to a carbonyl form and close to either anomer.", "Maltose has a free anomeric centre. Sucrose links both anomeric centres and does not show mutarotation before hydrolysis.", "", 19],
  ["Chemistry", "Peptide links", "How many water molecules correspond to a linear peptide chain?", "A peptide bond is the amide linkage –CO–NH– between residues. Joining n free amino acids into one unbranched open chain accounts for n−1 water molecules.", "Four residues give three peptide bonds. A cyclic chain of four would have four links.", "", 19],
  ["Chemistry", "Qualitative analysis", "How can a red complex and a blue precipitate point to one ion?", "Fe³⁺ gives a blood-red complex with thiocyanate and a deep blue precipitate with ferrocyanide.", "These observations support the cation assignment. They do not by themselves identify the counterion.", "", 20],
  ["Chemistry", "Acid–base titration", "What balances at an equivalence point?", "For complete neutralisation, moles of available H⁺ equal moles of reacting OH⁻. Count the stoichiometric equivalents per formula unit.", "10 mL of 0.10 M H₂SO₄ requires 20 mL of 0.10 M NaOH for full neutralisation. Equivalence pH need not be seven.", "", 20],
  ["Mathematics", "Inclusion and exclusion", "Why is an overlap subtracted when counting a union?", "n(A ∪ B) = n(A) + n(B) − n(A ∩ B). The two separate counts include every shared member twice.", "If 25 study Physics, 15 study Chemistry and 5 study both, 35 study at least one. Exactly one would give 30.", "", 1],
  ["Mathematics", "Inverse functions", "When does a function have an inverse on its entire codomain?", "Each output must have exactly one preimage. Check both injectivity and surjectivity before solving y = f(x) for x.", "The square function from ℝ to [0,∞) repeats values. Restricting the domain to [0,∞) gives the inverse √x.", "", 1],
  ["Mathematics", "Complex conjugates", "How can you divide by a complex number?", "For z = a + ib the conjugate is a − ib. Their product is a² + b². Multiply numerator and denominator by the denominator’s conjugate.", "1/(2+i) = (2−i)/5. The denominator must be nonzero.", "", 2],
  ["Mathematics", "Row operations", "Which elementary row operation leaves a determinant unchanged?", "Adding a multiple of another row preserves the determinant. Swapping two rows negates it. Scaling one row by k multiplies it by k.", "After triangularising a matrix, multiply the diagonal entries and undo the sign and scale changes.", "", 3],
  ["Mathematics", "Choosing a committee", "When does order matter in selection?", "Selecting r objects out of n distinct ones gives n!/[r!(n−r)!] subsets. Ordering the chosen objects adds a factor r!.", "Two committee members from five give 10 pairs. Naming a chair and secretary instead gives 20 assignments.", "", 4],
  ["Mathematics", "Binomial coefficient sums", "How do you separate the even and odd coefficients?", "For positive integer n, substitute 1 and −1 into (1+x)ⁿ. The total is 2ⁿ and the alternating sum is zero.", "Each parity contributes 2ⁿ⁻¹. For n = 4 the even sum is 1 + 6 + 1 = 8.", "", 5],
  ["Mathematics", "Telescoping series", "Which adjacent terms cancel?", "Split 1/[k(k+1)] as 1/k − 1/(k+1). Write out the first and last pairs before summing.", "From k = 1 to n, the sum is 1 − 1/(n+1). The final denominator is n+1.", "", 6],
  ["Mathematics", "Continuity at a join", "What must agree for differentiability?", "First check the two one-sided limits and the function value. Then compare the one-sided difference quotients.", "The absolute value function is continuous at zero, but its slopes −1 and +1 disagree.", "", 7],
  ["Mathematics", "Area between curves", "Why can an ordinary definite integral miss some of the area?", "Find all intersections and integrate upper curve minus lower curve separately on each interval of fixed order.", "Between y = x and y = x² on [0,1], the area is 1/2 − 1/3 = 1/6.", "", 8],
  ["Mathematics", "Linear differential equations", "How can a first-order equation become a product derivative?", "For y′ + P(x)y = Q(x), take μ = exp(∫P dx). Then (μy)′ = μQ. Integrate before dividing by μ.", "For y′ + 2y = 4, μ = e²ˣ gives y = 2 + Ce⁻²ˣ. Check by differentiation.", "", 9],
  ["Mathematics", "Separable equations", "Which solutions can disappear during separation?", "For dy/dx = f(x)g(y), first check constant roots of g(y) = 0. Otherwise integrate dy/g(y) = f(x) dx on suitable intervals.", "Dividing y′ = xy by y skips y = 0. The family y = C exp(x²/2) includes it at C = 0.", "", 9],
  ["Mathematics", "Parabola parameters", "How can one parameter describe a point of y² = 4ax?", "Set y = 2at. Substitution gives x = at². The tangent at that point is ty = x + at² for a ≠ 0.", "For a = 1 and t = 2 the point is (4,4). The tangent 2y = x + 4 passes through it.", "", 10],
  ["Mathematics", "Lines in space", "How do you check whether two lines meet?", "Write each line as a point plus an independent parameter times its direction vector. Solve two coordinate equations and verify the third.", "Nonparallel lines in space can be skew. A zero component of the direction means the corresponding coordinate is constant.", "", 11],
  ["Mathematics", "Skew line distance", "Which direction is perpendicular to both lines?", "For nonparallel directions u and v, use the unit normal along u × v. The distance is the magnitude of the projection of the joining vector onto that normal.", "For parallel lines the cross product vanishes. Project the joining vector perpendicular to their common direction instead.", "", 11],
  ["Mathematics", "Vector area", "Which area does the magnitude of a cross product represent?", "The parallelogram area is the product of the side lengths and the sine of their included angle. A triangle using the same vectors has half this area.", "Perpendicular sides of lengths 3 and 4 give a triangle area of 6. Parallel vectors give zero.", "", 12],
  ["Mathematics", "Variance under scaling", "Which changes affect the spread of a distribution?", "If Y = aX + b, then Var(Y) = a² Var(X). Standard deviation changes by the absolute value of a.", "For variance 4 and Y = 3 − 2X, the new variance is 16. The shift by 3 changes the mean only.", "", 13],
  ["Mathematics", "Inverse trigonometric ranges", "Can an inverse sine undo sine at every angle?", "The principal value of arcsin lies in [−π/2,π/2]. Reduce to an angle in that interval with the same sine.", "arcsin(sin(5π/6)) = π/6. Arccos instead uses [0,π].", "", 14],
  ["Physics", "Self-inductance", "How quickly does the current change?", "For constant inductance the induced emf is −L dI/dt. Use the change in current divided by elapsed time for the average emf.", "A change of 4 A in 0.2 s with L = 5 mH gives an emf magnitude of 0.10 V. Convert millihenries to henries first.", "83k075So4TBkW6BiTsIdr lv9s25n4 lvb295dx", 14],
  ["Chemistry", "Dissociation and particle count", "How many independent ions form per formula unit?", "If a fraction α of the formula units dissociates into ν particles each, the ideal particle factor is i = 1 + α(ν − 1).", "For CaCl₂ at 50% dissociation, i = 2. Real ion interactions can also change the apparent factor.", "PTdAXVBQXWBplAWwMPuDX m6qrqq03 m9e5jayt", 5],
  ['Chemistry','Hydrocarbon combustion','Which atoms enter each product?','CₓHᵧ needs x + y/4 moles of O₂ per mole for complete combustion. For an alkane y = 2x + 2, giving (3x + 1)/2.','Water contains two H atoms. Distinguish oxygen atoms from O₂ molecules.','nta26:69112173 lgZ0ZnOGvoPshY5c2Oqdb lsapf7l1 1ldsch1gp',1],
  ['Mathematics','Complex division','Which conjugate makes the denominator real?','For real a and b, (a + bi)(a − bi) = a² + b². Multiply both numerator and nonzero denominator by the conjugate, then compare real and imaginary parts.','Check for excluded denominator zeros. A purely imaginary number has zero real part.','nta26:6911212 luxwe3b8 lv3ve9bf',2],
  ['Physics','Nuclear decay bookkeeping','Which emitted particle changes the mass number?','Each α reduces A by 4 and Z by 2. Each β⁻ increases Z by 1, and each β⁺ decreases Z by 1. A is the nucleon count and Z the proton count.','Balance mass numbers first. An emitted electron increases the daughter charge number.','advanced-2022-p2:2 advanced-2018-p2:5 advanced-2023-p1:14',18],
  ['Chemistry','Ligand denticity','How many donor atoms of one ligand bind the same metal?','Denticity counts simultaneous donor sites per ligand. For equivalent ligands, subtract sites occupied by other donors from the coordination number and divide by the number of these ligands.','Exclude counter-ions. A ligand can have several possible donor atoms without using all of them together.','1kticxdxx 1ktedymra EvOEJJTwU1Bs8d7Wl5jgy2xukfjj8zhk',12],
  ['Chemistry','Counting sigma and pi bonds','How many single connections does the complete structure have?','Each bonded pair contributes one σ bond. A double bond adds one π bond and a triple adds two. In an acyclic connected molecule with N atoms including hydrogen, σ = N − 1.','Check the total against half the valence sum for ordinary neutral structures.','m6qrrniw lv2erjb4 jaoe38c1lsfpmwq9',14],
];
export const cards=recallRows.map(([subject,title,hint,formula,trap,keys,unit])=>({subject,title,hint,formula,trap,unit,ids:keys?keys.split(' ').map(id=>id.includes(':')?id:'main:'+id):[]}));
export type CardReview={due:number;step:number;last:number;remembered:boolean};
// Self-ratings are independent of PYQ performance and delayed concept tests.
export function rateRecall(old:CardReview|undefined,today:number,remembered:boolean):CardReview{
  if(old?.last===today&&old.remembered===remembered)return old;
  const step=!remembered?0:!old?1:today>=old.due?Math.min(4,old.step+1):old.step;
  const due=remembered&&old&&old.due>today?old.due:today+intervals[step];
  return {step,due,last:today,remembered};
}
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
  priorReasons?:Record<string,string[]>;
  journal?:import('./evidence').Journal;
  recall?:Record<string,CardReview>;
  challenges?:Record<string,{at:number;size:number;correct:number}>;
  confidence?:Record<string,string>;
  reminders?:Reminder[];levels?:Record<string,string>;important?:Record<string,boolean>;
  trials?:Record<string,Trial[]>;
  solutions?:Record<string,number>; tasks?:Record<string,Task>;notes?:Record<string,string>;viewed?:Record<string,1>;help?:Record<string,1>;
  drills?:Record<string,{id:string;due:number;origin:string;state:string;next?:string;passedBy?:string}>;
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
      const pass=correct&&!help&&d.origin!==id&&!log.trials?.[id]?.length&&!log.journal?.byId[id]?.length;
      const delayed=pass&&now>=d.due;
      drills[c.title]={...d,state:!pass?'Needs further practice':delayed?'Passed delayed revision':'Correct on a new question',passedBy:pass?id:undefined,id:delayed?'':d.next||'',next:undefined};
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
  const known=new Set([...Object.keys(log.trials||{}),...Object.keys(log.viewed||{}),...Object.keys(log.flags||{}),...Object.keys(log.notes||{}),...Object.keys(log.solutions||{}),...Object.keys(log.help||{})]);
  const tasks={...log.tasks};
  const days=new Map<number,Set<string>>();
  function activity(id:string,d:number){
    if(!days.has(d))days.set(d,new Set());
    days.get(d)!.add(id);
  }
  for(const [d,entry] of Object.entries(log.days||{}))entry.ids.forEach(id=>activity(id,+d));
  for(const [id,r] of Object.entries(log.items)){
    const trial=log.trials?.[id]?.at(-1);
    latest.set(id,{at:r.at,ok:r.correct,misses:r.misses,reason:r.reason,seconds:trial?.seconds,uncertain:!!log.flags?.[id]||trial?.help||log.journal?.byId[id]?.at(-1)?.confidence==='Low'||log.confidence?.[id]==='Low'});
    known.add(id);activity(id,dateKey(r.at));
  }
  const used=new Set<string>()
  for(const r of history){
    if(r.path||(r.id&&used.has(r.id)))continue;
    used.add(r.id)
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
      if(!prior||prior.at<r.at)latest.set(id,{at:r.at,ok:!missed,reason:r.reasons?.[id],misses,seconds:(r.result?.times?.[positions.get(id)??-1]||0)/1000,uncertain:!!r.result?.responses[positions.get(id)??-1]?.review||!!r.result?.responses[positions.get(id)??-1]?.guessed});
      else prior.misses=misses;
    }
  }
  for(const [id,r] of latest){
    if((!r.ok||r.uncertain)&&(!tasks[id]||tasks[id].last<r.at)){
      tasks[id]=schedule(undefined,r.at);
      if(r.ok)tasks[id].status='Check confidence';
    }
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
  const groups=new Map<string,{label:string;subject:string;chapter:string;rows:Row[];done:number;right:number;misses:number;last:number;slow:number;unsure:number;repeat:number;due:number}>();
  for(const r of all.values()){
    if(r.exam!==exam||!practiceAnswer(r.question)||r.chapter.startsWith('Mixed ·'))continue;
    const label=chapterKey(r);
    if(!groups.has(label))groups.set(label,{label,subject:r.question.subject,chapter:r.chapter,rows:[],done:0,right:0,misses:0,last:0,slow:0,unsure:0,repeat:0,due:0});
    const g=groups.get(label)!;
    g.rows.push(r);
    const recent=profile.latest.get(r.id);
    if(profile.tasks[r.id]?.due<=Date.now())g.due++;
    if(recent){g.repeat+=Number(!recent.ok&&recent.misses>1);g.done++;g.slow+=Number((recent.seconds||0)>180);g.unsure+=Number(!!recent.uncertain);g.right+=Number(recent.ok);g.misses+=recent.misses;g.last=Math.max(g.last,recent.at)}
  }
  return [...groups.values()].map(g=>{
    const accuracy=g.done?g.right/g.done:0;
    const state=!g.done?'Not started':g.done<5?'Building evidence':accuracy<.5?'Needs attention':accuracy<.7?'Developing':accuracy<.85?'On track':'Strong';
    return {...g,accuracy,state};
  }).sort((a,b)=>a.label.localeCompare(b.label));
}
export function planFor(groups:ReturnType<typeof syllabus>,plan:Plan,when:number){
  const rotation=subjects[when%3];
  const delta=plan.date?Date.parse(plan.date)/day-when:Infinity;
  const final=delta>=0&&delta<=7,month=delta>=0&&delta<=30;
  const total=Math.max(1,...groups.map(g=>g.rows.length));
  const score=(g:typeof groups[number])=>(plan.weak.includes(g.label)?7:0)+(plan.done.includes(g.label)?-6:0)+
    (g.done>=5?(1-g.accuracy)*(month?10:7)+(g.slow+2*g.unsure)/g.done:0)+(g.subject===rotation?3:0)+Math.min(1,g.misses/5)+
    Math.min(4,g.repeat*2)+Math.min(5,g.due)+(final&&g.done?5:0)+
    (g.last?Math.min(1,(when-dateKey(g.last))/14):1)+g.rows.length/total;
  return groups.slice().sort((a,b)=>score(b)-score(a))[0];
}
export function drillOption(c:typeof cards[number],origin:string,profile:Profile,all:Map<string,Row>,exclude:string[]=[]){
  const source=all.get(origin)?.question
  const stems=new Set<string>()
  const identity=(q:Row['question'])=>{
    const v=q.question_value, text=v?.text?.toLowerCase().replace(/[\s$]+/g,'');
    if(!text||text.includes('[fig')||v.img_url)return v?.img_url||text;
    // Long word problems which differ only by substituted numbers are poor transfer checks.
    return text.length>65?text.replace(/\d+(?:\.\d+)?/g,'#'):text
  }
  for(const id of c.ids)if(profile.known.has(id)||id===origin){
    const q=all.get(id)?.question
    if(q&&identity(q))stems.add(identity(q)!)
  }
  const rank=(id:string)=>{
    const q=all.get(id)!.question
    const a=archive(origin),b=archive(id)
    return 3*Number(q.bank?.chapter===source?.bank?.chapter)+2*Number(q.practice_answer?.kind===source?.practice_answer?.kind&&!!q.multiple===!!source?.multiple)+Number(!!a?.level&&a.level===b?.level)+Number(!!a?.topic&&a.topic===b?.topic)
  }
  return c.ids.filter(id=>{
    const q=all.get(id)?.question
    if(!q||id===origin||profile.known.has(id)||exclude.includes(id)||!practiceAnswer(q)||q.bank?.exam!==source?.bank?.exam)return false
    const key=identity(q)
    if(key&&stems.has(key))return false
    if(key)stems.add(key)
    return true
  }).sort((a,b)=>rank(b)-rank(a))
}
export const options=['Dark','Light','System'] as const;
export function pref(key:string,fallback:string){try{return localStorage.getItem('wtfish.'+key)||fallback}catch{return fallback}}
export function remember(key:string,v:string){try{localStorage.setItem('wtfish.'+key,v)}catch{}}
