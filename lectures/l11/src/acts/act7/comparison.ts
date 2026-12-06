import {Clock, Stage, P, enter, travel, leave, mix, math, inscription, line, arrow, point, curve} from './geometry';

export function parameterizations(g: Stage, b: Clock) {
  const a=enter(b,'open'), sp=enter(b,'standard'), mu=enter(b,'maximal');
  const widen=travel(b,'drift','widen'), shrink=travel(b,'wider','smaller');
  const columns=[{x:221,w:700,color:P.gloss,name:'Standard Parameterization',a:sp},
    {x:1000,w:700,color:P.gold,name:'Maximal Update μP',a:mu}];
  for(const col of columns) {
    const {x,w,color,name}=col;
    // Open ruled columns keep the initialization and rate on the same horizontal baselines.
    line(g,x,191,x+w,191,color,a,3);
    line(g,x,191,x,723,color,a,2);
    line(g,x,723,x+w,723,color,a,2);
    math(g,name,x+38,236,41,col.a,P.white,'left');
    math(g,'Init. σ',x+38,344,32,col.a,P.white,'left');
    math(g,'Layer η',x+38,443,32,col.a,P.white,'left');
    line(g,x+35,289,x+w-35,289,color,col.a*.75,1.4);
    line(g,x+35,506,x+w-35,506,color,col.a*.75,1.4);
  }
  g.tex('\\frac{1}{\\sqrt{p}}',665,344,32,'formula',{a:enter(b,'init'),color:P.white});
  g.tex('\\text{constant } \\eta_0',665,443,34,'formula',{a:enter(b,'fixed'),color:P.white});
  g.tex('\\frac{1}{\\sqrt{p}}',1456,344,32,'formula',{a:enter(b,'mup')*leave(b,'minimum'),color:P.white});
  g.tex('\\frac{\\min(1,\\, \\sqrt{q/p})}{\\sqrt{p}}',1456,344,30,'formula',{a:enter(b,'minimum'),color:P.white,write:enter(b,'minimum',42)});
  g.tex('\\frac{\\eta_0}{p}\\;\\text{(Adam)}',1456,443,30,'formula',{a:enter(b,'layerRate'),color:P.white});
  // The left graph locates an optimum on the base-rate axis. The right arrows measure
  // actual per-layer steps under a *fixed* base rate. Their units are deliberately separate.
  const cx=692, center=mix(cx,469,widen), baseline=659;
  line(g,273,baseline,873,baseline,P.gloss,a,1.7);
  const basin=(u:number,mid:number):[number,number]=>{
    const x=mix(303,840,u);
    return [x,baseline-21-90*(1-Math.exp(-((x-mid)**2)/24200))];
  };
  curve(g,t=>basin(t,cx),P.lightCyan,sp*.68,1,2.5,true);
  curve(g,t=>basin(t,center),P.cyan,enter(b,'drift'),1,3.7);
  point(g,center,baseline-21,7,P.cyan,enter(b,'drift'));
  math(g,'base η₀',845,691,21,sp,P.white,'right');
  const r=1548;
  line(g,r,534,r,664,P.gold,mu,2.6);
  for(const [i,scale] of [1,.68,.39].entries()) {
    const y=546+51*i;
    arrow(g,[r,y],[r-264*mix(1,scale,shrink),y],P.gold,enter(b,'layerRate'),3.5);
  }
  math(g,'fan-in p ↑',1040,604,27,enter(b,'wider'),P.white,'left');
  inscription(g,b,[['open','标准与 μP 终极对照 · Standard vs μP Summary'],
    ['wider','宽扇入层按比例缩步长 · Wider Fan-In → Smaller Step'],
    ['derive','无穷宽不变量生出算法 · Invariants Yield Algorithms']]);
  math(g,'Infinite width',1698,780,28,enter(b,'invariants'),P.gold,'right');
}

// Lingle (2024), A Large-Scale Exploration of μ-Transfer, first version, Table 1.
// Each column is a distinct measured run at the specified base LR. No interpolation selects a minimum.
// https://arxiv.org/html/2404.05728v1#S1.T1
export const rates=['2⁻¹⁰','2⁻⁸','2⁻⁶','2⁻⁴','2⁻²'] as const;
export const widths=[128,512,2048] as const;
export const widthInk=[P.cyan,P.green,P.gold] as const;
export const baselineLoss=[
  [3.846,3.743,3.695,3.884,4.143],
  [3.114,2.993,2.953,3.221,3.506],
  [2.711,2.553,2.511,2.563,3.244],
] as const;
export const projectionBias=[
  [3.838,3.735,3.705,3.911,4.269],
  [3.108,2.986,2.947,2.970,3.557],
  [2.710,2.552,2.529,2.672,3.418],
] as const;
export const ablations=[
  {name:'SwiGLU',rows:[[3.800,3.740,3.715,4.090,7.024],[3.070,2.975,2.953,3.175,6.863],[2.677,2.536,2.505,2.553,4.571]]},
  {name:'Squared ReLU',rows:[[3.808,3.735,3.686,3.999,4.484],[3.071,2.964,2.929,3.184,7.299],[2.666,2.516,2.482,2.532,3.259]]},
  {name:'RMSNorm gains (vector)',rows:[[3.842,3.744,3.689,3.670,3.681],[3.101,2.992,2.951,2.950,3.412],[2.692,2.553,2.609,2.605,3.169]]},
] as const;
export const decayLoss=[
  [3.760,3.679,3.694,3.741,4.011],
  [3.057,2.963,2.957,3.139,3.373],
  [2.686,2.535,2.502,3.123,6.594],
] as const;
export const lionLoss=[
  [3.708,3.736,4.057,4.344,10.380],
  [2.952,2.947,3.416,3.961,10.285],
  [2.519,2.511,3.151,10.377,10.377],
] as const;
export const minimum=(row:readonly number[])=>row.indexOf(Math.min(...row));
