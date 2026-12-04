// Hashimoto (2021), Fig. 1a–b, as printed on CS336 p.22. Registered centres in
// the original 1540 × 336 excerpt preserve the small departures from straight lines.
export const regressionX = [168,194,225,260,299,333,358,364,389,397,408,435,465,491,495,511,518,528,540,553,559,572,583,595,609,621,629,639,645];
export const regressionY = [
  [55.5,60,66,73.5,82,89.5,93,97.5,102,104.5,104,112.5,118,123,126,129,130.5,131,135,137.5,141,140.5,143.5,148,151.5,150,151.5,156,156.5],
  [126.5,132.5,139.5,147,155,162.5,168.5,171,177,177.5,180,185.5,192.5,197,199.5,203.5,204,207,208.5,212,213,215,217,220.5,222.5,225,226.5,228.5,230.5],
  [137,143.5,151,158,165.5,172.5,178,178,184,186,187,195.5,200.5,206,207,209.5,214,214,215.5,219.5,220,225,227,228,231.5,235,237,238.5,239.5],
];
export const interceptY = [66,182,214,227,232,230,222,211,182,70];

// https://github.com/yegcjs/mixinglaws/tree/main/data/2Mix . Hold the
// evaluation weights at ½ GitHub + ½ Pile-CC in all three observed slices.
// q is the GitHub training proportion. The observations are checkpoint losses,
// the fits average the two domain laws c + k exp(t(q−½)) (Ye et al., Eq. 1).
export const fractions = [.25,.375,.5,.625,.75];
type Domain = readonly [offset: number, amplitude: number, exponent: number];
type Slice = {budget: string; loss: number[]; domains: [Domain,Domain]};
export const slices: Slice[] = [
  {budget:'70M · 10B tokens', loss:[2.64559,2.62592,2.60929,2.62416,2.64978], domains:[[1.31998,.16631,-2.39055],[3.60841,.13273,2.98561]]},
  {budget:'70M · 30B tokens', loss:[2.47153,2.45878,2.44739,2.46024,2.48003], domains:[[1.10987,.22234,-1.64260],[3.42318,.14641,2.59763]]},
  {budget:'160M · 30B tokens',loss:[2.18823,2.17373,2.16833,2.18490,2.20360], domains:[[.92420,.18501,-1.77765],[3.08230,.15111,2.53613]]},
  // Target, never observed here: project the 160M checkpoints from 8k–30k to
  // 60k steps, sharing one step-decay exponent per validation domain across q
  // (least squares, 0.9868 / 0.9266). Fit the two mixture laws to those predictions.
  {budget:'160M · 60B tokens',loss:[],domains:[[.62668,.43206,-.65198],[2.93007,.23334,1.80833]]},
];
export function mixtureLoss(slice: Slice, q: number) {
  return slice.domains.reduce((sum,[c,k,t]) => sum + .5*(c+k*Math.exp(t*(q-.5))), 0);
}
export function bestShare(slice: Slice) {
  const [[,a,k],[,b,h]]=slice.domains;
  return .5 + Math.log(-b*h/(a*k))/(k-h);
}

// Five matched seed-2 runs, final checkpoints at 38,157 / 69,369 steps.
// https://github.com/allenai/DataDecide/blob/main/perplexity_metrics_by_group.csv
// The ranks below use Pile validation perplexity. The ≈80% aggregate from the
// paper uses 25 corpora and downstream decisions, a separate statistic.
export const recipes = [
  {name:'Dolma − Reddit',small:13.56849,large:8.25050},
  {name:'Dolma − FLAN',small:13.59706,large:8.30866},
  {name:'Dolma 1.7',small:13.66352,large:8.29209},
  {name:'Dolma 1.6',small:13.93328,large:8.50033},
  {name:'Dolma 75% + DCLM 25%',small:13.97442,large:8.38267},
];

// Muennighoff et al., Fig. 1 left, source crop on CS336 p.24. The measured
// circles stop at seven passes. The solid fit and dashed fresh-data projection
// beyond the last circle are distinct from these seven observations.
export const epochObservations = [[1,2.847],[2,2.690],[3,2.615],[4,2.578],[5,2.560],[6,2.539],[7,2.525]] as const;
export const repeatProfile = [[1,2.847],[1.4,2.763],[2,2.698],[3,2.630],[4,2.589],[5,2.564],[6,2.545],[7,2.526],[10,2.491],[15,2.459],[22,2.436],[40,2.421],[60,2.417],[100,2.415]];
export const freshProfile = [[1,2.847],[1.4,2.758],[2,2.685],[3,2.595],[4,2.543],[5,2.510],[6,2.482],[7,2.459],[10,2.411],[15,2.357],[22,2.323],[40,2.272],[60,2.245],[100,2.215]];
export const repeatScale = 15.4; // R★_D, fitted decay scale in extra epochs (Appendix A).

// Kim et al. (2025), Figs. 2 and 8, reproduced on CS336 p.25. The x labels in
// the lecture are rounded. Use the actual seed sizes for evaluating the fits.
export const epochs = [1,2,4,8,16,32,64,128];
export const validationByEpoch = [4.98,4.15,3.81,3.78,3.94,4.30,4.65,4.96];
export const validationBySize = [3.84,3.79,3.75,3.77];
export const seedBillions = [.209,.419,.839,1.67];
export const attainable = [
  {label:'Standard Baseline', c:1.89, k:1.30, p:.23, values:[3.75,3.48,3.25,3.05]},
  {label:'Regularized', c:1.96, k:1.03, p:.23, values:[3.43,3.22,3.03,2.88]},
  {label:'Regularized + Ensembled', c:1.90, k:.88, p:.24, values:[3.17,2.98,2.81,2.68]},
];
