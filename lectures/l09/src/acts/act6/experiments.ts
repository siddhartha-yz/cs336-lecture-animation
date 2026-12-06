import {equation} from './equations';
import {Clock, Stage, P, anchor, axes, bead, circle, clamp, credit, curve, dot, ease, enter,
  ink, mix, motion, ruler, through, until, xTick, yTick, type Ink, type XY} from './drawing';
import {learningTraces, envelope, profiles} from './observations';

export const lossField={left:286,right:941,top:223,bottom:698};
const optimumField={left:1104,right:1680,top:223,bottom:698};
const budgetGopher=Math.log10(5.76e23);
const spectrum:Ink[]=[P.purple,P.magenta,P.cyan,P.blue,P.lightCyan,P.green,P.orange,P.gold];
function shade(f:number) {return spectrum[Math.min(spectrum.length-1,Math.trunc(clamp(f)*spectrum.length))];}
function optimum(c:number,n:number):XY {
  return [mix(1125,1657,(c-17)/7.2),mix(649,270,(n-7.8)/3.35)];
}
function projectionAxes(g:Stage,a=1) {
  axes(g,optimumField,a);
  ink(g,'Optimal parameters N',1104,184,32,a,'left');
  for(const v of [8,9,10,11])yTick(g,1104,optimum(17,v)[1],['100M','1B','10B','100B'][v-8],a);
  for(const [v,s] of [[18,'10¹⁸'],[20,'10²⁰'],[22,'10²²']] as const)xTick(g,optimum(v,9)[0],698,s,a);
  ink(g,'Compute C · FLOPs',1380,780,29,a);
}
function powerFit(g:Stage,n:number,exponent:number,color:Ink,a:number,extent:number) {
  curve(g,u=>{
    const c=mix(18,budgetGopher,u);
    return optimum(c,Math.log10(n)+exponent*(c-budgetGopher));
  },color,a,3.1,extent,true);
}
function target(g:Stage,a:number) {
  const x=optimum(budgetGopher,10)[0];
  g.line([x,optimumField.bottom,x,optimumField.top+30],P.gold,2.2,a,false,true,true);
  ink(g,'Gopher Budget',1660,219,21,a,'right',P.gold);
}
const leftLoss=(c:number,l:number):XY=>[mix(301,923,(c-16.7)/5.65),
  mix(658,250,Math.log(l/2)/Math.log(6.55/2))];
const envelopeLoss=through(envelope.map(([c,l])=>[c,l]));

const leftTrace=learningTraces.map(({shade:s,knots})=>({color:shade(s),pts:knots.map(([c,l])=>leftLoss(c,l))}));
export function lowerEnvelope(g:Stage,b:Clock) {
  axes(g,lossField);
  ink(g,'Training loss',286,184,32,1,'left');
  for(const l of [2,3,4,6])yTick(g,286,leftLoss(18,l)[1],String(l));
  for(const [v,s] of [[17,'10¹⁷'],[19,'10¹⁹'],[21,'10²¹']] as const)xTick(g,leftLoss(v,3)[0],698,s);
  ink(g,'Compute C · FLOPs',615,780,29);
  projectionAxes(g);
  const first=motion(b,'opening','envelope'),show=motion(b,'plot','axes');
  leftTrace.forEach(({color,pts},i)=>{
    const aa=clamp((first*.59+show*.91-i*.0018)/.76);
    if(aa<=0)return;
    const segment=(pts.length-1)*aa,index=Math.trunc(segment);
    const visible=pts.slice(0,index+1);
    if(index+1<pts.length){
      const [x,y]=pts[index],[endX,endY]=pts[index+1];
      visible.push([mix(x,endX,segment-index),mix(y,endY,segment-index)]);
    }
    g.path(visible,color,3,aa*.96,true);
  });
  // Each sweep leg starts and ends on a named word; the slows at the slices are continuous.
  const stops=[0,4,9,14,18,22,envelope.length-1].map(i=>envelope[i][0]);
  const words=['sweep','lowest','flops','identity','parameters','winner','fit'];
  let c=stops[0];
  for(let i=1;i<stops.length;i++)c+=(stops[i]-stops[i-1])*motion(b,words[i-1],words[i]);
  const lo=stops[0],hi=stops.at(-1)!,scan=(c-lo)/(hi-lo);
  const cursor=leftLoss(c,envelopeLoss(c)),active=enter(b,'sweep');
  g.line([cursor[0],244,cursor[0],678],P.gold,2.9,active,false,true);
  curve(g,u=>{const x=mix(lo,hi,u);return leftLoss(x,envelopeLoss(x));},P.gold,enter(b,'lowest'),3.8,scan);
  bead(g,cursor,P.gold,active);
  const close=enter(b,'tricky');
  if(close){
    // The last few measured losses nearly coincide. Isolate that part of the
    // published envelope without inventing an error bar or another training run.
    const a=leftLoss(21.26,2.37),z=leftLoss(21.94,2.08);
    g.rect([a[0],a[1],z[0]-a[0],z[1]-a[1]],P.lightCyan,2.2,close,true,true);
  }
  const identity=enter(b,'identity');
  for(const [C,L,N] of envelope){
    const a=ease((c-C+.035)/.10)*enter(b,'lowest');
    const col=shade((N-7.8)/2.25);
    dot(g,...leftLoss(C,L),4.4,col,a);
    dot(g,...optimum(C,N),5.8,col,a*identity);
  }
  // A winning parameter count is a model identity. Only the scanner position is continuous.
  for(const [i,[C,,N]] of envelope.entries()){
    const prev=envelope[i-1]?.[0],next=envelope[i+1]?.[0];
    const before=prev===undefined?1:ease((c-(C+prev)/2)/.05);
    const after=next===undefined?1:ease(((C+next)/2-c)/.05);
    const selected=before*after;
    if(selected<=0)continue;
    const col=shade((N-7.8)/2.25);
    circle(g,...optimum(C,N),11,col,identity*selected);
    const size=10**N,readout=size>=1e9?(size/1e9).toFixed(1)+'B':(size/1e6).toFixed(0)+'M';
    ink(g,'N ≈ '+readout,1671,183,28,identity*selected*until(b,'fit'),'right',col,'number');
  }
  const fit=enter(b,'fit'),extend=motion(b,'fit','estimate');
  powerFit(g,67e9,.50,P.green,fit,extend);
  target(g,enter(b,'gopher',15));
  const read=enter(b,'estimate');
  circle(g,...optimum(budgetGopher,Math.log10(67e9)),8,P.green,read);
  const [gx,gy]=optimum(budgetGopher,Math.log10(67e9));
  g.line([1425,gy,gx-11,gy],P.green,2.1,read,false,true);
  ink(g,'≈ 67B',1394,326,46,read,'right',P.green);
  equation(g,'envelopePowers',1106,837,32,enter(b,'halves'));
  anchor(g,b,'方法一下包络扫描 · Method 1: Lower Envelope','opening','symmetric');
  anchor(g,b,'对称半对半指数 · Exponents (0.50, 0.50)','symmetric','estimate');
  anchor(g,b,'Gopher 预算预测 ~67B · Predicts ~67B Params','estimate');
}

export const budgetColors:Ink[]=[P.lightCyan,P.green,P.blue,P.cyan,P.purple,P.magenta,P.pink,P.orange,P.gold];
export const valleyXY=(n:number,loss:number):XY=>[
  mix(309,925,(n-7.56)/2.84),mix(661,252,(loss-2.12)/1.14),
];
export function valleyAxes(g:Stage,a=1) {
  axes(g,lossField,a);
  ink(g,'Terminal training loss',286,184,32,a,'left');
  for(const l of [2.2,2.6,3.0])yTick(g,286,valleyXY(9,l)[1],l.toFixed(1),a);
  for(const [v,s] of [[8,'100M'],[9,'1B'],[10,'10B']] as const)xTick(g,valleyXY(v,2.5)[0],698,s,a);
  ink(g,'Parameters N',617,780,30,a);
}
// Dashed quadratics are model fits, independently trained endpoints are solid.
export function valleyFit(g:Stage,i:number,color:Ink,a:number,extent=1,near=false) {
  const [center,minimum,k,first,last]=profiles[i].fit;
  const l=near?Math.max(first,center-.31):first,r=near?Math.min(last,center+.31):last;
  curve(g,u=>{
    const n=mix(l,r,u);
    return valleyXY(n,minimum+k*(n-center)**2);
  },color,a,near?3.9:2.0,extent,!near);
}
export function valleyPoints(g:Stage,i:number,a:number,sweep=1) {
  const points=profiles[i].points,min=points[0][0],range=points.at(-1)![0]-min;
  for(const [n,l] of points){
    const on=ease((sweep*1.08-(n-min)/range)/.08);
    dot(g,...valleyXY(n,l),5.7,budgetColors[i],a*on);
  }
}
const labels=['6×10¹⁸','10¹⁹','3×10¹⁹','6×10¹⁹','10²⁰','3×10²⁰','6×10²⁰','10²¹','3×10²¹'];
export function equalSweeps(g:Stage,b:Clock) {
  valleyAxes(g);
  const sweep=motion(b,'sweep','terminal'),rest=motion(b,'tiny','complete'),fit=enter(b,'valley');
  const central=4,opening=motion(b,'method','popular');
  for(const [i] of profiles.entries()){
    const build=ease((rest-.037*i)/.69);
    const show=i===central?1:build;
    // The opening profile supplies the apparatus. The scan adds only independent final observations.
    if(i===central){
      valleyPoints(g,i,.77,.18+.82*opening);
      valleyFit(g,i,budgetColors[i],.66,.18+.82*opening);
      valleyPoints(g,i,enter(b,'sweep'),sweep);
    }
    else valleyPoints(g,i,show,build);
    valleyFit(g,i,budgetColors[i],fit*show,.02+.98*fit);
  }
  const ends=profiles[central].points;
  circle(g,...valleyXY(...ends[0]),12,P.gold,enter(b,'tiny')*until(b,'starved'));
  circle(g,...valleyXY(...ends.at(-1)!),12,P.gold,enter(b,'starved')*until(b,'complete'));
  const start=motion(b,'pick','ladder'),nine=enter(b,'nine');
  ink(g,'Fixed FLOP budgets',1087,202,35,1,'left');
  for(const [i,color] of budgetColors.entries()){
    const x=1093+70*i,selected=ease((rest-.04*i)/.65);
    g.data([x,264,34,37],color,i===central?.90:mix(.18,.89,start));
    g.line([x+17,307,x+17,319+11*selected],color,2.2,start,false,true);
  }
  ink(g,'9',1664,202,43,nine,'right',P.gold);
  ink(g,labels[0],1091,375,27,enter(b,'low'),'left');
  ink(g,labels[8],1684,375,27,enter(b,'high'),'right');
  const n=.40*(7.5**sweep),d=1e20/(6*n*1e9)/1e9;
  ink(g,'N',1090,443,39,1,'left',P.cyan);
  ink(g,n.toFixed(2)+'B',1662,443,34,enter(b,'within'),'right',P.white,'number');
  ruler(g,1100,495,555,n/3,P.cyan);
  ink(g,'D',1090,569,39,1,'left',P.green);
  ink(g,d.toFixed(1)+'B',1662,569,34,enter(b,'within'),'right',P.white,'number');
  ruler(g,1100,621,555,.40/n,P.green);
  ink(g,'6 N D = 10²⁰ FLOPs',1090,728,35,enter(b,'same'),'left',P.gold);
  anchor(g,b,'方法二等算力剖面 · Method 2: IsoFLOPs','method','record');
  anchor(g,b,'仅取匹配终点损失 · Terminal Losses Only','record','valley');
  anchor(g,b,'九档预算弯出 U 谷 · 9 Budgets, U-Valleys','valley');
  credit(g,'Hoffmann et al., 2022',enter(b,'method'));
}

export function valleyOptima(g:Stage,b:Clock) {
  valleyAxes(g);projectionAxes(g);
  const fit=enter(b,'quadratic');
  const project=.41*motion(b,'project','counts')+.34*motion(b,'counts','flops')+.25*motion(b,'flops','extrapolate');
  const observed=profiles[4].points.reduce((best,p)=>p[1]<best[1]?p:best);
  circle(g,...valleyXY(...observed),14,P.gold,enter(b,'tested')*until(b,'quadratic'));
  for(const [i,profile] of profiles.entries()){
    valleyPoints(g,i,.88);valleyFit(g,i,budgetColors[i],.77);
    const f=ease((motion(b,'quadratic','project')-.035*i)/.72);
    valleyFit(g,i,P.gold,fit*f,clamp(1.3*f),true);
    const [n,l]=profile.fit,from=valleyXY(n,l),to=optimum(Math.log10(profile.budget),n);
    circle(g,...from,9,P.gold,f);
    const u=ease((project-i*.04)/.66);
    dot(g,...to,6,budgetColors[i],u);
    // A sample leaves its fitted vertex and deposits a copy at (log C,log N).
    // The arch clears the ordinate labels of the second plot.
    if(u>0&&u<1){
      const a=ease(u/.43),gate=ease((u-.43)/.25),z=ease((u-.68)/.32);
      const p:XY=[mix(from[0],964,a)+174*gate+(to[0]-1138)*z,
        mix(from[1],473,a)+(to[1]-473)*z];
      bead(g,p,budgetColors[i],Math.sin(Math.PI*u));
    }
  }
  const ext=motion(b,'extrapolate','estimate');
  powerFit(g,63e9,.49,P.cyan,enter(b,'extrapolate'),ext);
  const cmp=enter(b,'match');
  powerFit(g,67e9,.5,P.green,cmp,1);
  target(g,enter(b,'budget'));
  const t=enter(b,'estimate'),dest=optimum(budgetGopher,Math.log10(63e9));
  circle(g,...dest,7,P.cyan,t);
  circle(g,...optimum(budgetGopher,Math.log10(67e9)),13,P.green,cmp);
  // Two distinct callouts: the measurements differ by only 0.027 dex at this scale.
  ink(g,'63B',1171,355,42,t,'left',P.cyan);
  ink(g,'0.49 / 0.51',1304,355,28,enter(b,'d'),'left');
  ink(g,'67B',1171,287,36,enter(b,'first'),'left',P.green);
  ink(g,'0.50 / 0.50',1304,287,28,enter(b,'first'),'left');
  g.path([[1481,355],[1547,355],[dest[0]-10,dest[1]+3]],P.cyan,2.1,t,true);
  const target1=optimum(budgetGopher,Math.log10(67e9));
  g.path([[1481,287],[1547,287],[target1[0]-14,target1[1]-4]],P.green,2.1,enter(b,'first'),true);
  anchor(g,b,'谷底二次抛物线 · Quadratic Valley Fit','quadratic','n');
  anchor(g,b,'指数 0.49 与 0.51 · Exponents (0.49, 0.51)','n','confirm');
  anchor(g,b,'与方法一高度吻合 · 63B Matches 67B','confirm');
}
