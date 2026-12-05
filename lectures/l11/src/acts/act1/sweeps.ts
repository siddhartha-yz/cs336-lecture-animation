import {Clock, Stage, P, axes, bead, clamp, credit, ease, ink, mix,
  on, retire, ring, trace, travel, type XY} from './ink';
import {learningSweeps, rates} from './measurements';
import {rateSeal} from './heat';

const box={left:297,right:1202,top:247,bottom:714};
const colors=[P.cyan,P.green,P.purple,P.orange] as const;
const maxRate=.047, minLoss=2.0, maxLoss=4.40;
const fraction=(rate:number)=>Math.log(rate/.001)/Math.log(maxRate/.001);
const screenX=(u:number)=>mix(box.left+22,box.right-17,u);
const screenY=(loss:number)=>mix(box.bottom-20,box.top+13,(loss-minLoss)/(maxLoss-minLoss));
const knots=rates.map(fraction);

// Monotone cubic Hermite interpolation in log η. Each measured site is retained;
// the little 0.3B plateau is visibly flat, even at the scale of the magnified trough.
function curve(values:number[]) {
  const slopes=values.slice(1).map((v,i)=>(v-values[i])/(knots[i+1]-knots[i]));
  const tangent=values.map((_,i)=>{
    if(i===0)return slopes[0];
    if(i===slopes.length)return slopes[i-1];
    const l=slopes[i-1],r=slopes[i];
    return l*r<=0?0:2*l*r/(l+r);
  });
  const at=(u:number):XY=>{
    let j=0;
    while(j+2<knots.length && knots[j+1]<u)j++;
    const width=knots[j+1]-knots[j],t=clamp((u-knots[j])/width),v=1-t;
    const loss=v*v*((1+2*t)*values[j]+t*width*tangent[j])+
      t*t*((3-2*t)*values[j+1]-v*width*tangent[j+1]);
    return [screenX(u),screenY(loss)];
  };
  // Clip the right rising wings to the common, absolute-loss viewport.
  let lo=fraction(.03),hi=1;
  if(at(hi)[1]<screenY(maxLoss)){
    for(let j=0;j<24;j++){const mid=(lo+hi)/2;if(at(mid)[1]<screenY(maxLoss))hi=mid;else lo=mid;}
  }
  return {at,end:hi};
}
const curves=learningSweeps.map(s=>curve(s.loss));
const pin=fraction(.01),pinX=screenX(pin),maskLeft=fraction(.004),maskRight=fraction(.021);

function plotAxes(g:Stage,a:number) {
  axes(g,box,a);
  ink(g,'C4 Loss',box.left,195,34,a,'left','formula');
  ink(g,'log Base LR η₀',box.right,765,30,a,'right','formula');
  for(const v of [2,2.5,3,3.5,4]){
    const y=screenY(v);
    g.line([box.left-8,y,box.left,y],P.white,1.5,a);
    ink(g,v.toFixed(1),box.left-31,y,23,a,'right','number');
  }
  for(const [rate,name] of [[.001,'10⁻³'],[.003,''],[.006,''],[.01,''],[.03,'']] as const){
    const x=screenX(fraction(rate));
    g.line([x,box.bottom,x,box.bottom+9],P.white,1.5,a);
    if(name)ink(g,name,x,765,26,a,'center','number');
  }
}
function sizes(g:Stage,a:number,labels:readonly number[]) {
  ink(g,'MiniCPM',1328,267,37,a);
  for(const [i,s] of learningSweeps.entries()){
    const y=322+87*i, length=52+131*Math.log10(Number.parseFloat(s.name)/.04);
    g.line([1327,y+17,1704,y+17],P.blue,1.4,.64*a,false,true);
    g.data([1327,y-12,length,22],colors[i],.87*a);
    ink(g,s.name,1706,y-14,29,labels[i],'right','number');
  }
}
function wings(g:Stage, a:number, reach:number, left:number, right:number, samples:number) {
  curves.forEach(({at,end},i)=>{
    const color=colors[i],stop=mix(1,right,reach);
    trace(g,at,color,a,0,left*reach,4.3);
    trace(g,at,color,a,Math.min(1,stop),end,4.3);
    // Actual measurements have a white edge; the interpolated line is continuous between them.
    for(const k of knots){
      if(k>end)continue;
      const outside=Math.max(left*reach-k,k-Math.max(right,stop));
      const alpha=Math.max(ease((outside+.006)/.025),1-ease((right-left)/.025));
      bead(g,...at(k),color,a*samples*alpha,6.8);
    }
  });
}
function shutter(g:Stage,left:number,right:number,a:number) {
  if(a<=0)return;
  const x0=screenX(left),x1=screenX(right),top=box.top+7,bottom=box.bottom-8;
  g.glass([x0,top,x1-x0,bottom-top],P.gold,a);
  // Hairline engraved lamellae make a physical blind. The traces stop at its jambs.
  for(let j=1;j<12;j++){
    const x=mix(x0,x1,j/12);
    g.line([x,top+9,x,bottom-9],P.gold,1.3,.34*a);
  }
}
function pointer(g:Stage,x:number,y:number,a:number) {
  g.path([[x-11,y],[x,y+13],[x+11,y],[x,y-13],[x-11,y]],P.gold,2.8,a,true);
}
export function whereIsMinimum(g:Stage,b:Clock) {
  const a=on(b,'test'),sweep=on(b,'sweep',64),heights=on(b,'heights');
  ink(g,'多规模同扫基础率 · Sweep Base η₀ Across Sizes',208,103,35,a);
  plotAxes(g,a);
  const tiny=on(b,'tiny'),wider=on(b,'wider');
  sizes(g,a,[tiny,wider,wider,wider]);
  const reach=.38*a+.62*sweep;
  wings(g,a,reach,maskLeft,maskRight,on(b,'plot'));
  shutter(g,maskLeft,maskRight,a);
  const recap=on(b,'five')*retire(b,'picture');
  for(const [i,s] of ['E','Δh','σ','η','z'].entries()){
    const x=1342+i*79;
    const focus=i===2?on(b,'init'):i===3?on(b,'layer'):on(b,'five');
    bead(g,x,679,[P.cyan,P.green,P.gold,P.purple,P.orange][i],recap*mix(.58,1,focus),8);
    ink(g,s,x,727,28,recap,'center','formula');
  }
  // A vertical probe compares absolute loss at one visible rate on the left wing.
  const leftProbe=fraction(.0023),[probeX,hi]=curves[0].at(leftProbe);
  const [,lo]=curves[3].at(leftProbe),lower=travel(b,'heights','lower');
  const probeA=heights*retire(b,'look');
  g.line([probeX,hi,probeX,mix(hi,lo,lower)],P.white,1.9,probeA,false,true,true);
  bead(g,probeX,mix(hi,lo,lower),P.gold,probeA,8);
  const probe=travel(b,'horizontal','column');
  const x=pinX+84*Math.sin(3*Math.PI*probe)*on(b,'horizontal');
  pointer(g,x,210,a);
  ink(g,'Drift Left or Stack Vertically?',1711,174,28,on(b,'horizontal'),'right');
  ink(g,'纵轴绝对损失各异 · Different Vertical Heights',207,833,28,heights);
  ink(g,'谷底漂移还是对齐？ · Drift Left or Align?',1710,833,30,on(b,'where'),'right');
  // The shared compositor freezes this exact drawing and puts its only timer at (960,831).
}
export function alignedMinima(g:Stage,b:Clock) {
  const a=on(b,'real'),open=travel(b,'real','sweep'),named=on(b,'rate',21);
  const left=mix(maskLeft,pin,open),right=mix(maskRight,pin,open);
  plotAxes(g,1);
  wings(g,1,1,left,right,1);
  shutter(g,left,right,1-open);
  pointer(g,pinX,210,1-open);
  const rail=on(b,'answer',52);
  g.line([pinX,box.top+3,pinX,mix(box.top+3,box.bottom-4,rail)],P.gold,3.2,rail,false,true);
  ink(g,'η₀ = 10⁻²',pinX,765,31,named,'center','formula');
  sizes(g,1,colors.map(()=>1));
  ink(g,'谷底齐聚十负二次方 · Minima Stack at 10⁻²',208,103,35,named);
  for(let i=1;i<4;i++){
    const lock=on(b,['yes','valley','stack','base'][i],20);
    ring(g,...curves[i].at(pin),10.5,P.gold,lock,2.4);
  }
  const upper=curves[1].at(pin),bottom=curves[3].at(pin);
  const align=travel(b,'once','vertical');
  bead(g,pinX,mix(upper[1],bottom[1],align),P.gold,on(b,'once')*retire(b,'transfer'),7);
  const small=curves[0].at(fraction(.006)),slight=on(b,'smallest');
  ring(g,...small,13,P.cyan,slight,2.7);
  const tickY=small[1]-46;
  g.path([[small[0],tickY+9],[small[0],tickY],[pinX,tickY],[pinX,tickY+9]],P.cyan,2.1,slight,true);
  ink(g,'诚实保留微模型略偏 · Tiny Model Slightly Off',208,838,29,slight);
  const transfer=on(b,'transfer',27);
  rateSeal(g,transfer);
  g.glass([1314,630,397,118],P.green,transfer);
  ink(g,'μP Success:',1512,666,30,transfer,'center');
  ink(g,'Base LR Transfers Zero-Shot!',1512,711,25,transfer,'center');
  ink(g,'零样本迁移学习率 · Zero-Shot LR Transfer',1711,813,28,transfer,'right');
  credit(g,a);
}
