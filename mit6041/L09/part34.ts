import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:F,pink:H}=P;
const R=String.raw,ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
import {X,Y,J,fx,fy,d,kit,surf,seq} from './part12'

const theta=ink(R`\theta`,G),l=R`\ell`,e=R`\frac{\ell}{2}\sin ${theta}`,hit=R`${X}\le ${e}`,p=R`\frac{2\ell}{\pi d}`
const joint=R`f_{X,\Theta}(x,\theta)`
// Fixed stream, source 31:14 with the classroom d=2 ell. One row for each throw.
let seed=604109,total=0
function draw(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
export const sim=Array.from({length:10000},(_,i)=>{
 const x=draw(),th=draw()*Math.PI/2,cross=x<=.5*Math.sin(th)
 if(cross)total++
 return {x,th,cross,total,n:i+1,ratio:total?(i+1)/total:0}
})
export function paint(g:Stage,b:Clock,id:string){
 const {at,span,M,T,line,bar,ellipse,under}=kit(g,b)
 const j=Number(id.slice(3,5)),u=1400
 if(id.startsWith('a3')){
 if(j<=2){
  M(R`\mathrm E[g(${X},${Y})]`,959,158,75)
  M(R`=\iint g(x,y)\,${J}\,dx\,dy`,959,375,71,766,2.4)
  M(R`\sum_x\sum_y g(x,y)\,p_{X,Y}(x,y)`,960,634,65,777,2,C)
  if(j===2){
   line(679,760,1244,760,794,G,4,1.8,1,true)
   M(J,454,760,62,794,1.2);M(fx,1409,760,62,801,1)
  }
  return
 }
 if(j<=10){
  line(139,720,806,720,0,C,5)
  line(207,803,207,97,818,G,5,2)
  M('x',862,720,59,819,1,C);M('y',207,63,58,820,1,G)
  M('x',457,798,55,830,1,C);M('x+'+d,633,798,55,836,2,K)
  line(474,706,474,738,829,K,4);line(591,706,591,738,837,K,4)
  line(474,720,591,720,838.6,K,9,1.7)
  const top=at(872,3)
  bar(532,720,117,605*top,C,.62)
  line(474,719,474,115,872,C,4,2.4);line(591,719,591,115,873,C,4,2.4)
  for(let i=0;i<10;i++)line(479,704-i*58,587,653-i*58,875+i*.45,C,3,.55)
  const y=400-226*at(935,2.5)+226*at(975,2)
  line(475,y,589,y,929,K,9,1.6)
  M(R`P(x\le ${X}\le x+\delta)`,u,101,62,824,2)
  M(R`\approx ${fx}\,\delta`,u,218,62,852,2,K)
  M(R`P=\int`,987,363,59,892,1.4)
  M(R`\int`,1166,363,60,894,1)
  M(R`-\infty`,1048,448,31,911,1.93)
  M(R`\infty`,1090,281,36,913.5,1.9)
  M('x',1192,445,34,918,1.5)
  M(R`x+\delta`,1226,274,32,922.6,2.2)
  M(R`f_{X,Y}(\bar x,y)`,1417,363,56,896.9,2.46)
  M(R`d\bar x\,dy`,1659,363,58,900.6,2.46)
  under(1391,465,610,940,949)
  M(R`\approx\int_{-\infty}^{\infty}`,1126,540,59,952,2.4)
  M(R`\delta`,1274,540,61,955.6,1,K)
  M(J,1440,540,61,957.2,2.36)
  M('dy',1634,540,62,963,2.2)
  under(1391,264,311,988,995);under(1440,593,482,990,995)
  M(fx+'=',1080,708,60,1006.5,1.7,C)
  M(R`\int_{-\infty}^{\infty}`,1270,708,61,1008.4,1.95)
  M(R`${J}\,dy`,1538,708,61,1010.8,2.6)
  M(R`p_X(x)=\sum_y p_{X,Y}(x,y)`,519,84,51,1018,2,W,at(1016,1))
  return
 }
 M(R`${X}\ \perp\ ${Y}`,960,153,87)
 M(R`${J}=${fx}\,${fy}`,960,329,74,1055,2.45)
 M(R`\forall\,x,y`,960,467,57,1063,1,L)
 M(R`P(${X}\in A,\,${Y}\in B)`,650,636,65,1101,2.55)
 M(R`=P(${X}\in A)\cdot`,1132,636,65,1113,2)
 M(R`P(${Y}\in B)`,1475,636,65,1117.2,2.35)
 under(1278,718,690,1132,1138)
 return
 }
 const pi=Math.PI,phi=.67
 function needle(x:number,y:number,h:number,ang:number,s:number,c:string=K,a=1){
  const t=at(s,.79),w=h*Math.cos(ang),z=h*Math.sin(ang)
  line(x-w,y+z,x+w,y-z,s,c,9,.79,a)
  ellipse(x-w*.9,y+z*.9,6,6,P.bg,a*t,true)
 }
 function lines(x:number,w:number,y:number,gap:number,s=0){
  line(x,y,x+w,y,s,W,4,1.5)
  line(x,y+gap,x+w,y+gap,s+1.56,W,4,1.5)
  line(x+51,y+8,x+51,y+gap-8,1187,C,4,1.4)
  M('d',x+95,y+gap/2,60,1188,.95,C)
 }
 if(j<=10){
  const move=at(1235,2),xx=960-move*432
  T("Buffon’s needle",xx,116,0,61,W,1-at(1304))
  lines(xx-408,816,272,383,1168)
  const dist=205-133*at(1211,1.7)+57*at(1272,2)-64*span(1399,1410,2)
  const ang=phi+.79*span(1417,1424,2)
  needle(xx+42,272+dist,158,ang,1192)
  M(R`\ell<d`,xx,780,62,1216,1.47,K)
  g.dot(xx+42,272+dist,11,C,at(1279),true)
  line(xx+42,272,xx+42,272+dist,1286,C,6,2)
  M('X',xx+90,272+dist*.43,62,1290,1,C)
  line(xx-42,272+dist,xx+252,272+dist,1311,G)
  g.path(seq(32,t=>[xx+42+72*Math.cos(t*ang),272+dist-72*Math.sin(t*ang)]),G,4,at(1313),true)
  M(theta,xx+150,272+dist-33,58,1316)
  if(j<=5){
   T('Sample space',u,222,1241,58,C)
   T('Probability law',u,354,1245,58,G)
   T('Event',u,486,1249,58,K)
   M(R`P(\mathrm{intersection})`,u,655,61,1259,1.8)
   under(u,286,346,1265,1322,C)
  }else{
   M(R`0\le ${X}\le\frac d2`,u,130,62,1338,2)
   M(R`0\le ${theta}\le\frac{\pi}2`,u,269,62,1364,2)
   under(u,188,277,1404,1415,C)
   under(u,332,277,1425,1433,G)
   M(R`${X}\ \perp\ \Theta`,u,409,63,1442,1.6,K)
   M(R`${joint}=f_X(x)f_\Theta(\theta)`,u,545,57,1475,2.33)
   M(R`=\frac{2}{d}\cdot`,1283,724,71,1490.6,1.88,C)
   M(R`\frac{2}{\pi}`,1443,724,71,1496.6,1.95,G)
   M(R`=\frac{4}{\pi d}`,1628,724,66,1506,1.8)
  }
  return
 }
 if(j<=13){
  for(const [x,h,s] of [[531,184,0],[1366,80,1528]]){
   const y=258+h,a=at(s)
   line(x-368,258,x+368,258,s,W,5)
   needle(x,y,238,phi,s+1)
   line(x-11,258,x-11,y,1540,C,6,1.6)
   M(X,x-59,y-h*.43,63,1554)
   line(x,y,x+184,y,1547,G,3)
   line(x+184,y,x+184,y-147,1559,G,6,1.74)
   M(theta,x+94,y-31,54,1568)
   M(R`\ell/2`,x+70,y-135,51,1563,1,K)
   M(e,x+266,125,45,1577,2,G)
   M(e+(h===184?'<':'>')+X,x,661,68,h===184?1583:1590,1.5)
   under(x,754,376,1596,1604)
  }
  return
 }
 if(j<=16){
  const f=(t:number)=>703-405*Math.sin(pi/2*t)
  line(165,703,816,703,0,G);line(165,703,165,147,0,C)
  M('x',165,95,55,0,1,C);M(theta,879,703,55)
  M(R`\pi/2`,780,770,48);M('d/2',112,186,45)
  line(165,186,780,186,1606,L,3);line(780,186,780,703,1607,L,3)
  g.poly([...seq(90,t=>[165+615*t,f(t)]),[780,703]],{fill:G,a:.78*at(1616,2)})
  g.path(seq(90,t=>[165+615*t,f(t)]),K,6,at(1611),true)
  const t=.38+.53*at(1635,2.5)
  line(165+t*615,703,165+t*615,f(t),1629,W,8,2)
  M(hit,u,104,68)
  M(R`P=\int_0^{\pi/2}\!\int_0^{(\ell/2)\sin\theta}${joint}\,dx\,d\theta`,u,275,55,1622,2.44)
  M(R`=\frac{4}{\pi d}\int_0^{\pi/2}`,1240,454,60,1646,2)
  M(R`${e}\,d\theta`,1564,454,60,1660,2.3)
  M(R`=\frac{2\ell}{\pi d}\,[-\cos\theta]_0^{\pi/2}`,u,624,61,1669,2.3)
  M('='+p,u,781,63,1686,1.88,K)
  if(j===16){
   T('Intersections',470,78,1710,43,W)
   bar(470,118,304,4,W,at(1715))
   T('Needles',470,153,1717,43,W)
  }
  return
 }
 if(j<=19){
  lines(155,880,319,209)
  M('p='+p,u,132,66,1758,2)
  M(R`d=2\ell`,u,290,65,1765,1.5,C)
  M(R`p=\frac1\pi`,u,458,66,1770,1.7)
  M(R`\ell=3.1\,\mathrm{cm}`,573,139,56,1779,1.7,K)
  function clip(x:number,y:number,angle:number,s:number,yes:boolean){
   const a=at(s,.42),r=Math.cos(angle),h=Math.sin(angle)
   function q(i:number,j:number):Point{return [x+i*r-j*h,y+i*h+j*r-67*(1-a)]}
   const path=[q(23,-5),q(-31,-5),...seq(12,t=>q(-31-7*Math.sin(t*pi),2-7*Math.cos(t*pi))),q(35,9),...seq(12,t=>q(35+11*Math.sin(t*pi),-2+11*Math.cos(t*pi))),q(-35,-13),...seq(12,t=>q(-35-13*Math.sin(t*pi),-13*Math.cos(t*pi))),q(24,13)]
   g.path(path,W,4,a,true)
   if(yes)g.path(path,K,5,at(1804.8,.9),true)
  }
  clip(506,451,-.54,1788,false);clip(627,531,1.44,1790,true)
  clip(863,334,-.35,1792,true);clip(639,642,1.32,1794.4,false)
  clip(387,339,1.73,1797.1,true);clip(421,429,.41,1798.3,false)
  clip(588,631,1.5,1799,false);clip(372,749,1.36,1799.6,true)
  line(155,737,1035,737,1799,L,3)
  M(R`\hat p=\frac48=\frac12`,u,617,65,1806.8,1.9)
  M(R`\hat\pi=2`,u,785,82,1820,1.38,K)
  return
 }
 if(j===20){
  M(R`P=\iint_S f_{X,\Theta}(x,\theta)\,dx\,d\theta`,960,227,70)
  M(R`\int\!\cdots\!\int`,960,462,85,1857,1.9)
  M(R`X_1,\ldots,X_{100}`,960,700,64,1864,1.7,C)
  return
 }
 // A run with horizontal line spacing twice the needle length.
 const n=1+Math.floor(9999*at(1876,24)),res=sim[n-1]
 T('Simulation',435,110,0,58,C)
 const q=at(1873,1)
 for(let i=0;i<=4;i++)line(96,216+i*138,799,216+i*138,0,L,3)
 // Display the first 70 needles slowly; the cumulative estimator uses every throw.
 const start=0
 for(let i=start;i<Math.min(70,n);i++){
  const r=sim[i],v=137+(i*127.7)%620,y=216+(i%4)*138+69*r.x,w=34.5*Math.cos(r.th),z=34.5*Math.sin(r.th)
  g.line([v-w,y+z,v+w,y-z],r.cross?K:C,4,q*at(1876+.18*i,.45),true)
 }
 line(990,699,1804,699,0,L,4)
 line(990,699,990,181,0,L,4)
 const height=(x:number)=>clamp(.5+(3.14-x)/1.35)*502+189
 const row=height(pi)
 line(990,row,1790,row,1879,K,3)
 M(R`\pi`,944,row,52,1879,1,K)
 const points:Point[]=[]
 for(let i=0;i<n;i+=10)if(sim[i].total)points.push([990+800*i/9999,height(sim[i].ratio)])
 if(res.total)points.push([990+800*(n-1)/9999,height(res.ratio)])
 g.path(points,G,5,q,true)
 if(n===10000)M(R`\frac{${res.n}}{${res.total}}\approx ${res.ratio.toFixed(3)}`,1390,109,61,1900,1.5,W)
 T('Monte Carlo',1385,794,1901,56,K)
}
