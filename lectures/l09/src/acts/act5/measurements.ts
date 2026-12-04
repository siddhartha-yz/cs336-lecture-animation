// McCandlish et al. (2018), SVHN / SGD, Fig. 6, left. Approximate digitization of
// five constant-batch traces at six training classification error levels (0–1 loss).
// Pixels 195 and 332 are 10² and 10³ steps in the source plot. E is computed at
// the crossing, never read off a different run. The right-hand fit is independent.
import {P, type Color} from './geometry';

export const errors=[.50,.30,.20,.15,.10,.085];
const batches=[16,32,64,128,256];
const stepPixels=[
  [188,219,252,279,318,334], [168,194,222,247,280,296],
  [154,175,199,220,252,267], [149,161,184,201,232,247],
  [147,157,172,187,218,229],
];
export const runColors=[P.purple,P.blue,P.cyan,P.green,P.gold];
export const runs=stepPixels.map((pixels,i)=>{
  const steps=pixels.map(x=>100*10**((x-195)/137)),hit=steps[4];
  return {batch:batches[i],steps,hit,examples:batches[i]*hit,color:runColors[i]};
});
// Ordinary least squares on S = Smin + Emin/B, for the selected 0.10 crossing.
const inverse=runs.map(r=>1/r.batch);
const meanX=inverse.reduce((s,x)=>s+x,0)/runs.length;
const meanS=runs.reduce((s,r)=>s+r.hit,0)/runs.length;
export const eMin=runs.reduce((s,r,i)=>s+(inverse[i]-meanX)*(r.hit-meanS),0)/
  inverse.reduce((s,x)=>s+(x-meanX)**2,0);
export const sMin=meanS-eMin*meanX;

// Kaplan et al. (2020), Fig. 10, 3M-parameter empirical Bcrit series (blue).
// Both axes are logarithmic. The original horizontal axis decreases to the right.
// These independently digitized observations are not samples of the fitted power law.
const webPixels=[[268,518],[327,507],[386,480],[447,451],[488,420],[529,355],
  [570,332],[610,314],[651,300],[672,303],[692,284],[713,263],[733,232],[753,231],[773,168],[794,227]];
export const web=webPixels.map(([x,y])=>({loss:10*(.6)**((x-264)/(549-264)),
  batch:10**(3+(583-y)/143)}));

// Yang et al. (2022), Fig. 1, reproduced on CS336 L09 p.40. Values are training
// sweep losses, not held-out measurements. Keep the actual half-octave samples and
// the irregular right shoulders. The MLP section separately illustrates width.
export type Sweep={width:number;color:Color;start:number;standard:number[];pinned:number[]};
export const widths:Sweep[]=[
  {width:256,color:P.blue,start:-15.5,standard:[6.04,5.86,5.66,5.43,5.2,4.99,4.79,4.63,4.53,4.48,4.52,4.62,5.26],
    pinned:[6.99,6.81,6.62,6.43,6.22,6.00,5.79,5.54,5.35,5.11,4.89,4.71,4.57,4.49,4.47,4.57,4.77]},
  {width:512,color:P.cyan,start:-16.5,standard:[6.09,5.90,5.70,5.47,5.24,5.00,4.76,4.56,4.41,4.32,4.29,4.32,5.93],
    pinned:[6.99,6.81,6.62,6.43,6.22,6.00,5.79,5.54,5.29,5.03,4.79,4.57,4.40,4.29,4.25,4.33,4.77]},
  {width:1024,color:P.green,start:-17.5,standard:[6.12,5.93,5.74,5.51,5.27,5.02,4.78,4.54,4.34,4.20,4.15,4.73,6.71],
    pinned:[6.99,6.81,6.62,6.43,6.22,6.00,5.79,5.54,5.27,4.99,4.71,4.47,4.27,4.12,4.04,4.11,4.46]},
  {width:2048,color:P.gold,start:-17.5,standard:[5.83,5.59,5.34,5.05,4.79,4.54,4.31,4.14,4.07,5.19,6.60],
    pinned:[6.99,6.81,6.62,6.43,6.22,6.00,5.79,5.54,5.26,4.97,4.67,4.40,4.16,3.99,3.89,3.92,4.29]},
];

// Tay et al. (2021), appendix, parameter-count panels. Model IDs pair both axes.
// x is the fractional position on the original log-parameter axis. Table 3 also
// reports 76.5 and 79.9 for NL12-XXL and NL32-XL, respectively.
export const tay=[
  ['NL24',189,-1.667,74.6],['NL32',226,-1.642,72.9],['NL36',242,-1.626,75.6],
  ['Large',265,-1.605,76.0],['NL32-LG',302,-1.568,76.1],['NL8-XL',302,-1.598,74.8],
  ['NL6-XXL',386,-1.519,73.6],['NL8-XXL',424,-1.500,75.5],['XL',448,-1.487,78.0],
  ['NL12-XXL',478,-1.46,76.5],['NL32-XL',488,-1.49,79.9],['NL6-XXXL',572,-1.433,75.3],
  ['NL12-XXXL',665,-1.360,77.9],
].map(([name,x,ppl,glue])=>({name:String(name),x:(Number(x)-128)/565,ppl:Number(ppl),glue:Number(glue)}));
