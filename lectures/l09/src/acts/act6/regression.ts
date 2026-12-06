import {equation} from './equations';
import {Clock, Stage, P, anchor, axes, credit, curve, dot, ease, enter, fraction, ink,
  mix, motion, until, xTick, yTick, type Ink, type XY} from './drawing';
import {jointEndpoints,profiles} from './observations';
import {budgetColors,lossField,valleyAxes,valleyFit,valleyXY} from './experiments';

const domain={n0:7.70,n1:10.35,d0:8.19,d1:11.85};
function at(n:number,d:number):XY {
  return [mix(308,923,(n-domain.n0)/(domain.n1-domain.n0)),mix(662,254,(d-domain.d0)/(domain.d1-domain.d0))];
}
const log6=Math.log10(6);
const cloud=jointEndpoints.map(([n,c,l])=>({n,d:c-n-log6,l,p:at(n,c-n-log6)}));
const terminals=profiles.flatMap((profile,i)=>profile.points.map(([n,l])=>{
  const c=Math.log10(profile.budget),d=c-n-log6;
  // The two printed panels were digitized independently. Land each carried point
  // on its nearest published (N,C,loss) site before admitting the rest of the pool.
  let closest=0,dist=Infinity;
  jointEndpoints.forEach(([pn,pc,pl],j)=>{
    const r=(pn-n)**2+(pc-c)**2+(pl-l)**2;
    if(r<dist){dist=r;closest=j;}
  });
  return {from:valleyXY(n,l),unpooled:at(n,d),to:cloud[closest].p,group:i,closest};
}));
const carried=new Set(terminals.map(p=>p.closest));
const lossColor=(l:number):Ink=>l<2.35?P.green:l<2.68?P.cyan:l<3.05?P.blue:l<3.65?P.purple:P.magenta;

// Published, rounded Hoffmann loss coefficients. The allocation exponents in the
// readout are Table 2 estimates and are kept separate from the loss exponents.
function fittedContour(g:Stage,level:number,a:number,t:number) {
  const {n0,n1,d0,d1}=domain;
  const E=1.69,A=406.4,B=410.7,alpha=.34,beta=.28;
  const modelAt=(d:number)=>-Math.log10((level-E-B*10**(-beta*d))/A)/alpha;
  const lo=Math.max(n0,modelAt(d1)),edge=modelAt(d0),hi=Number.isFinite(edge)?Math.min(n1,edge):n1;
  if(!(hi>lo))return;
  curve(g,u=>{
    const n=mix(lo,hi,u),d=-Math.log10((level-E-A*10**(-alpha*n))/B)/beta;
    return at(n,Math.max(d0,Math.min(d1,d)));
  },lossColor(level),a,2.5,t,true);
}
export function endpointFit(g:Stage,b:Clock) {
  const rotate=motion(b,'opening','echo'),pool=motion(b,'pool','runs'),join=enter(b,'joint');
  const old=until(b,'method',44);
  valleyAxes(g,old);
  for(let i=0;i<profiles.length;i++)valleyFit(g,i,budgetColors[i],old);
  const newAxes=enter(b,'method',42);
  axes(g,lossField,newAxes);
  ink(g,'Training tokens D',286,181,33,newAxes,'left');
  ink(g,'Parameters N',616,778,30,newAxes);
  for(const [v,s] of [[8,'100M'],[9,'1B'],[10,'10B']] as const)xTick(g,at(v,10)[0],lossField.bottom,s,newAxes);
  for(const [v,s] of [[9,'1B'],[10,'10B'],[11,'100B']] as const)yTick(g,286,at(9,v)[1],s,newAxes);
  for(const l of [2.15,2.25,2.37,2.52,2.70,2.91,3.16,3.45,3.80,4.22,4.72])
    fittedContour(g,l,.87*join,motion(b,'joint','beta'));
  for(const {from,unpooled,to,group} of terminals){
    const x=mix(mix(from[0],unpooled[0],rotate),to[0],pool);
    const y=mix(mix(from[1],unpooled[1],rotate),to[1],pool);
    dot(g,x,y,5.5,budgetColors[group],1-pool);
  }
  for(const [i,r] of cloud.entries()){
    const a=carried.has(i)?pool:ease((pool-.38*(r.n-domain.n0)/(domain.n1-domain.n0))/.62);
    dot(g,...r.p,4.9,lossColor(r.l),a);
  }
  const rx=1083;
  ink(g,'L(N, D)',rx,210,41,1,'left');
  g.line([rx,253,1665,253],P.green,2.6,1,false,true);
  const formula=enter(b,'loss');
  ink(g,'L  =  E',rx,340,43,formula,'left');
  ink(g,'+',1275,340,32,formula);
  fraction(g,1356,340,'A','N','α',P.cyan,formula);
  ink(g,'+',1440,340,32,enter(b,'alpha'));
  fraction(g,1520,340,'B','D','β',P.green,enter(b,'alpha'));
  g.tex('\\operatorname{Huber}(\\log \\hat{L} - \\log L)',rx,449,28,'formula',{a:join,align:'left',color:P.white});
  ink(g,'L-BFGS',1655,449,27,join,'right');
  const min=enter(b,'minimize'),powers=enter(b,'model'),d=enter(b,'data');
  g.glass([rx,499,583,142],P.orange,min);
  g.tex('C \\approx 6ND',rx+31,545,31,'formula',{a:min*until(b,'model'),align:'left',color:P.white});
  equation(g,'nJoint',rx+31,550,37,powers);
  equation(g,'dJoint',rx+303,550,37,d);
  const allocation=enter(b,'exponents')*until(b,'forty');
  g.tex('a = \\frac{\\beta}{\\alpha + \\beta}',rx+31,608,22,'formula',{a:allocation,align:'left',color:P.white});
  g.tex('b = \\frac{\\alpha}{\\alpha + \\beta}',rx+303,608,22,'formula',{a:allocation,align:'left',color:P.white});
  ink(g,'≈ 40B',rx+31,608,28,enter(b,'forty'),'left',P.gold);
  ink(g,'Gopher Budget',rx+183,608,26,enter(b,'forty'),'left');
  const gap=enter(b,'gap'),drift=enter(b,'fit');
  ink(g,'0.50 / 0.50',rx,704,30,gap,'left',P.lightCyan);
  ink(g,'0.46 / 0.54',1662,704,30,gap,'right',P.orange);
  const z=motion(b,'gap','fit'),cx=1374;
  g.path([[cx-12,666],[cx+8,686],[cx-8,703],[cx+10,722],[cx-3,741]].map(([x,y])=>[mix(cx,x,z),mix(704,y,z)]),
    P.gold,3.5,gap,true);
  ink(g,'Tiny Gap → Growing Ratio Drift',rx,779,29,drift,'left');
  anchor(g,b,'方法三联合曲面回归 · Method 3: Joint Surface','method','model');
  anchor(g,b,'报出 0.46 与 0.54 · Reported (0.46, 0.54)','model','gap');
  anchor(g,b,'微差埋下悬念伏笔 · Subtle Fit Divergence','gap');
  credit(g,'Hoffmann et al., 2022 · Huber / L-BFGS',join);
}
