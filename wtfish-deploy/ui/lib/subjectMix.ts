/** Allocate the requested total evenly, skipping exhausted subject pools. */
export function splitQuestions(capacities: number[], total: number) {
  const result = capacities.map(() => 0);
  if (!Number.isInteger(total) || total < 1 || total > 100) return result;
  let left = Math.min(total, capacities.reduce((a,b) => a+b, 0));
  while (left > 0) {
    for (let i=0; i<capacities.length && left>0; i++) {
      if (result[i] < capacities[i]) {
        result[i]++;
        left--;
      }
    }
  }
  return result;
}

/** Pick without replacement, keeping each subject together in the exam. */
export function sampleSections(pools:string[][], counts:number[]) {
  return pools.flatMap((pool, i) => {
    const ids=pool.slice();
    const take=counts[i];
    if (!Number.isInteger(take) || take<0 || take>ids.length) throw Error("Invalid section size");
    for (let j=0; j<take; j++) {
      const k=j+Math.floor(Math.random()*(ids.length-j));
      [ids[j],ids[k]]=[ids[k],ids[j]];
    }
    return ids.slice(0,take);
  });
}
