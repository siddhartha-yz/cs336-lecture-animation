// Kaplan et al. (2020), arXiv:2001.08361, p. 8, Fig. 5. Coordinates read
// from the PDF's plotted vector vertices after undoing each panel's log-x
// and percent-y transforms. Preserve the end of each measured series.
import type {Pt} from './marks';
export const ffnSweep: Pt[][] = [
  [[.5,.701],[1,0],[2,.040],[4,.293],[8,1.778],[22,4.726],[40,8.350]], // d_model / n_head = 64
  [[8,1.566],[22,4.799],[40,7.767]],                                    // n_head = 8
];
export const aspectSweep: {name:string; values:Pt[]}[] = [
  {name:'50M', values:[[4,2.657],[11.25,1.371],[32,.477],[50,0],[90,.060],[256,.715],[384,2.084],[720,4.552]]},
  {name:'274M',values:[[2.48,1.062],[25.21,0],[208,.498],[1696,7.814]]},
  {name:'1.5B',values:[[3.71,2.077],[12.52,.501],[33.33,0],[266.66,.584],[714.72,2.769]]},
];

// D'Angelo et al. (2024), arXiv:2310.04415v2. Six Fig. 19 checkpoint
// coordinates (two per WD setting). The reference y=x is not the observations.
export const checkpoints = [
  {wd:0, train:3.2992,val:3.3449}, {wd:0, train:3.5794,val:3.5911},
  {wd:0.1, train:3.3895,val:3.3681}, {wd:0.1, train:3.6529,val:3.7031},
  {wd:0.3, train:3.4699,val:3.4497}, {wd:0.3, train:3.7480,val:3.7402},
];
// Fig. 23, solid AdamW traces, GPT-2 124M / OpenWebText. Samples of the
// vector polylines at 25 equally spaced iterations from 10,000 to 50,000.
// Each pair is [no decay, lambda=0.3]. EMA traces are not part of this comparison.
export const constantLoss=[
  [3.6359,3.5924,3.5613,3.5517,3.5192,3.4978,3.4965,3.4914,3.4838,3.4693,3.4593,3.4477,3.4396,3.4288,3.4251,3.4011,3.4160,3.3996,3.3917,3.3915,3.3825,3.3833,3.3809,3.3801,3.3723],
  [3.7246,3.6918,3.6707,3.6692,3.6441,3.6317,3.6371,3.6389,3.6358,3.6265,3.6231,3.6173,3.6122,3.6065,3.6062,3.5849,3.6018,3.5903,3.5861,3.5868,3.5800,3.5840,3.5852,3.5873,3.5796],
];
export const cosineLoss=[
  [3.6313,3.5828,3.5486,3.5358,3.5001,3.4750,3.4695,3.4612,3.4486,3.4308,3.4151,3.4009,3.3885,3.3743,3.3656,3.3372,3.3474,3.3273,3.3174,3.3145,3.3040,3.3047,3.3022,3.3024,3.2956],
  [3.7102,3.6705,3.6440,3.6362,3.6012,3.5782,3.5743,3.5636,3.5490,3.5260,3.5082,3.4865,3.4683,3.4464,3.4300,3.3913,3.3920,3.3636,3.3434,3.3326,3.3125,3.3064,3.2983,3.2937,3.2853],
];
