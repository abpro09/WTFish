// Keyed to original IDs and displayed option order. These notes supplement the
// source material and never change the scoring key or the archived wording.
export const methods:Record<string,[string,string,string]>={
  'nta26:6911211':[
    'Complete the square before adding. The kth product is (x + k)² − 1 for k = 1,…,n. The mean of the squares must be 5.',
    'Centre the integers 1,…,n at (n+1)/2. Their mean squared distance is (n²−1)/12. Thus (x+(n+1)/2)² + (n²−1)/12 = 5. A root gap of 2 makes the square equal to 1. This gives n = 7, α = −5 and n + α = 2.',
    'The larger root is −3. Using it in place of α would give 4. Only choice C uses the smaller root and satisfies both conditions.'
  ],
  'main:m6rk3fqa':[
    'Set the launch kinetic energy equal to the magnitude of the surface potential energy. The escaping mass cancels.',
    'Compare M/R directly. Relative to Earth the planet has (1/8)/(1/2) = 1/4 as much M/R. Escape speed therefore halves to 5.6 km/s.',
    'D uses the ratio of squared speeds, B would need equal M/R and A would need a ratio of 9/16. Only C gives 1/4 when the speed ratio is squared.'
  ],
  'main:1lgrhjnmi':[
    'Use v² = 2gR and g = GM/R². Surface gravity here is unchanged because 16/4² = 1.',
    'With g unchanged and radius four times larger, speed doubles. Equivalently the squared speed ratio is 16/4 = 4.',
    'The planet comes first in the ratio. A and B put its speed below Earth’s, while C gives the squared ratio. D is 2 to 1.'
  ],
  'main:m9gxgbfa':[
    'Divide the range by the maximum height. This cancels u² and g and gives 4 cot θ = 3.',
    'Use a 3–4–5 triangle, so sin θ = 4/5 and cos θ = 3/5. Then sin 2θ = 24/25, giving n = 24.',
    'B omits the factor of 2 in the double angle. For A or C the ratio R/H would fail the required value of 3. D checks directly.'
  ],
  'main:lv9s25lo':[
    'At the highest point the vertical kinetic energy at launch has become gravitational potential energy.',
    'At fixed angle the vertical speed halves. Its square falls to one quarter, so 64 m becomes 16 m.',
    'The time to the apex halves. The height depends on the square of that time, so 32 m would be too high.'
  ],
  'main:jaoe38c1lsc3x2ws':[
    'With unchanged material and cross section, each fifth of the wire has resistance R/5.',
    'Each branch has conductance 5/R. Adding five conductances gives 25/R, hence the answer is R/25.',
    'B counts only the shortening of a single branch. A parallel combination must have less resistance than any individual branch.'
  ],
  'main:m9e5j3sx':[
    'At minimum deviation the internal angles are equal. Each is 30°. At the first face sin i = √2 sin 30° = 1/√2.',
    'Equivalently use the minimum-deviation formula to get δ = 30°. Then 2i = A + δ = 90°, giving i = 45°.',
    'Both the internal angle and the minimum deviation happen to be 30°. The requested external angle is 45°.'
  ]
};
