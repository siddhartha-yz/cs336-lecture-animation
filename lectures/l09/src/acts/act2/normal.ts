import {Clock, Stage, P, area, axes, bracket, ease, enter, glass, ink, line, mix, ring,
  sample, span, stroke, until, type Ink} from './canvas';

// Em coordinates of the accented glyph's ink centre and top, measured in the
// registered 128 px Film Latin stack used by draw.ts. The whole string is typeset
// in one pass, so an accent never changes kerning, advance or a following parenthesis.
const accents = {
  '经验样本均值 · Empirical Mean μ':[15.10294,-.296875],
  'μ = (1/n) ΣXᵢ':[.33594,-.367188],
  '(μ − μ)²':[.72494,-.367188],
  'Var(μ)':[2.28394,-.367188],
  'Var(μ) = nσ² / n²':[2.28394,-.367188],
  'f = mean(yᵢ)':[.19531,-.523438],
} as const;
export function hat(g:Stage,s:keyof typeof accents,x:number,y:number,size:number,a:number) {
  ink(g,s,x,y,size,a);
  const [center,top]=accents[s], cx=x+size*center, cy=y+size*top;
  const show=s.startsWith('经验')?ease((a-.76)/.24)*a:a;
  g.path([[cx-size*.17,cy],[cx,cy-size*.12],[cx+size*.17,cy]],P.white,1.9,show,true);
}

const mu=624, sigma=130, topTrack=407, lowTrack=694;
const xLeft=212,xRight=1036;
// Densities have the same integrated area on both tracks, including while n changes.
function bell(g:Stage,base:number,sd:number,c:Ink,a:number) {
  const top=(x:number)=>base-24500/(sd*Math.sqrt(2*Math.PI))*Math.exp(-.5*((x-mu)/sd)**2);
  const x=(u:number)=>mix(mu-3.1*sd,mu+3.1*sd,u);
  area(g,x(0),x(1),u=>top(x(u)),()=>base,c,a*.80,200);
  stroke(g,u=>[x(u),top(x(u))],P.white,a,0,1,1.45);
  line(g,[x(0),base],[x(1),base],P.white,a,1.3);
}

function tracks(g:Stage,a:number) {
  for(const y of [topTrack,lowTrack]){
    g.line([xLeft,y,xRight,y],P.axis,1.6,a,true,true);
    for(const k of [-2,-1,0,1,2]) {
      const x=mu+k*sigma;
      line(g,[x,y],[x,y+8],P.axis,a,1.4);
    }
  }
  line(g,[mu,245],[mu,lowTrack+14],P.gold,a,2.2,true);
  ink(g,'μ',mu,208,38,a,'center',P.gold);
}

// Reproducible independent standard-normal draws for four experiments.
// Coordinates, each sample mean and its squared error come from these same draws.
let state=33609;
function uniform() {state=(Math.imul(1664525,state)+1013904223)>>>0;return (state+.5)/4294967296;}
const trials=Array.from({length:4},()=>Array.from({length:4},()=>
  Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform())));

export function gaussian(g:Stage,b:Clock) {
  const open=enter(b,'open'),draw=enter(b,'draw'), average=enter(b,'mean'), error=enter(b,'track');
  const interlude=enter(b,'interlude'), searching=open*until(b,'draw');
  glass(g,[211,167,358,68],P.gold,interlude);
  ink(g,'Statistics Interlude · 1/3',390,201,25,interlude,'center');
  tracks(g,open);
  bell(g,topTrack,sigma,P.cyan,open*mix(.46,1,span(b,'forget','draw')));
  // The lower track is available for the estimator before any estimate is placed there.
  bell(g,lowTrack,sigma/2,P.green,average);
  const x=1112;
  line(g,[x,238],[1685,238],P.cyan,open,1.8);
  line(g,[x,238],[x,262],P.cyan,open,2.4);
  ink(g,'X₁, …, Xₙ',x,316,46,searching);
  ink(g,'μ = ?',1564,316,44,searching,'center',P.gold);
  const search=span(b,'problem','interlude');
  g.line([1396,316,1420+44*search,316],P.gold,2.2,searching,true,true);
  // The unknown parameter remains fixed. Move a pair of probes across the
  // observation density to introduce what a single draw can tell us about it.
  for(const sign of [-1,1]) {
    const z=sign*mix(1.67,.54,search), bx=mu+sigma*z;
    const by=topTrack-24500/(sigma*Math.sqrt(2*Math.PI))*Math.exp(-.5*z*z);
    ring(g,bx,by,10,P.gold,searching*enter(b,'estimate'),2.1);
  }
  ink(g,'Xᵢ ∼ N(μ, σ²)',x,316,48,draw);
  ink(g,'高斯独立抽样 · i.i.d. Gaussian N(μ, σ²)',x,178,30,enter(b,'gaussian'),'left',P.white,'anchor');

  const transitions=[span(b,'repeat','experiment'),span(b,'again','same'),span(b,'square','estimates')];
  const values=trials[0].map((z,j)=>transitions.reduce((v,t,i)=>mix(v,trials[i+1][j],t),z));
  const mean=values.reduce((s,z)=>s+z,0)/values.length, estimate=mu+sigma*mean;
  const drop=span(b,'draw','observations');
  values.forEach((v,j)=>{
    const t=ease((drop-.12*j)/.60);
    sample(g,mu+sigma*v,mix(topTrack-49,topTrack+24,t),P.cyan,draw*t,6.5);
  });
  sample(g,estimate,lowTrack+23,P.green,average,8.3);
  ring(g,estimate,lowTrack+23,14,P.white,average,1.4);
  hat(g,'μ = (1/n) ΣXᵢ',x,499,43,average);
  hat(g,'经验样本均值 · Empirical Mean μ',x,422,30,average*until(b,'track'));
  bracket(g,Math.min(estimate,mu),Math.max(estimate,mu),748,P.white,error);
  ink(g,'期望平方距离 · Expected Squared Error',x,604,30,error,'left',P.white,'anchor');
  hat(g,'(μ − μ)²',x,694,42,error);
  ink(g,'= '+(mean*mean).toFixed(3)+' σ²',x+201,694,37,error);
  line(g,[x,747],[1685,747],P.axis,.9*open,1.6);
  if(error>0)g.data([x,736,Math.max(.3,415*mean*mean),17],P.gold,.86*error);
  // Unroll the expected squared distance into contributions from repeated draws.
  const side=Math.abs(estimate-mu);
  if(side>.1)g.data([967-side,650-side,side,side],P.green,.84*error);
  const hist=[average,...transitions];
  trials.forEach((trial,i)=>{
    const z=trial.reduce((sum,v)=>sum+v,0)/trial.length;
    const xx=x+65*i,len=45*Math.min(1.5,Math.abs(z));
    if(len>.1)g.data([xx,802-len,len,len],P.cyan,.85*error*hist[i]);
  });
}

export function variance(g:Stage,b:Clock) {
  const n=4*(1+span(b,'double','half')), sd=sigma/Math.sqrt(n), open=enter(b,'open');
  tracks(g,1);bell(g,topTrack,sigma,P.cyan,1);bell(g,lowTrack,sd,P.green,1);
  glass(g,[211,167,358,68],P.gold,1);
  ink(g,'Statistics Interlude · 2/3',390,201,25,1,'center');
  bracket(g,mu-sigma,mu+sigma,302,P.cyan,open);
  ink(g,'Var(Xᵢ) = σ²',mu+sigma+37,300,26,open);
  // The upper whiskers span ±σ. The lower brace measures one standard deviation.
  bracket(g,mu,mu+sd,727,P.green,open);
  ink(g,'σ/√n',mu+sd+84,749,27,open);
  hat(g,'Var(μ)',213,794,29,open);
  g.rect([349,779,362,26],P.white,1.4,open,true,true);
  g.data([349,779,362*4/n,26],P.green,.86*open);
  const left=1097,sum=enter(b,'sum'),div=enter(b,'divide'),result=enter(b,'result'),logs=enter(b,'logs');
  ink(g,'方差除以 n · MSE = σ² / n',left,168,31,enter(b,'cancel')*until(b,'double'),'left',P.white,'anchor');
  const row=(y:number,c:Ink,a:number)=>line(g,[left,y-18],[left,y+18],c,a,4.2);
  row(279,P.cyan,sum);
  ink(g,'Var(ΣXᵢ) = nσ²',left+28,279,38,sum);
  row(384,P.green,div);
  hat(g,'Var(μ) = nσ² / n²',left+28,384,37,div);
  ink(g,'= σ² / n',left+353,384,36,result);
  row(488,P.gold,logs);
  ink(g,'log MSE = −1 · log n + C',left+28,488,35,logs);
  ink(g,'样本翻倍误差减半 · 2× Data → ½ Error',left,168,29,enter(b,'double'),'left',P.white,'anchor');
  const doubled=span(b,'double','half');
  line(g,[234,541],[434,541],P.white,enter(b,'mean'),1.6);
  sample(g,mix(234,434,doubled),541,P.gold,enter(b,'mean'),7.8);
  ink(g,'n',234,578,25,enter(b,'mean'),'center');ink(g,'2n',434,578,25,enter(b,'mean'),'center');
  const r=1692,l=1330,y=565,bot=735, slope=enter(b,'slope');
  axes(g,l,y,r,bot,open);
  const u=span(b,'slope','half');
  g.path([[l+18,y+15],[l+18+286*u,y+15],[l+18+286*u,y+15+124*u]],P.gold,2.4,slope,true);
  line(g,[l+18,y+15],[l+18+286*u,y+15+124*u],P.gold,slope,4.3);
  ink(g,'−1.0',l-27,y+72,40,slope,'right',P.gold);
  ink(g,'参数估计斜率 −1 · Parametric Slope −1',1691,790,28,slope,'right',P.white,'anchor');
  ink(g,'Regression    d/n',1691,844,24,enter(b,'regression'),'right');
}
