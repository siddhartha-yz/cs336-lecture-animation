import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:F,pink:H}=P;
const R=String.raw,ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
import {X,Y,J,fx,fy,d,kit,surf,seq} from './part12'

const E=R`\mathrm E`,l=R`\ell`,cx=R`f_{${X}\mid ${Y}}(x\mid y)`,cy=R`f_{${Y}\mid ${X}}(y\mid x)`,jdiv=R`\frac{${J}}{${fy}}`,den=R`\frac{1}{\ell x}`,log=R`\frac1\ell\log\frac{\ell}{y}`
export function paint(g:Stage,b:Clock,id:string){
 const {at,span,M,T,line,bar,ellipse,under}=kit(g,b)
 const j=Number(id.slice(3,5)),u=1393
 if(id.startsWith('a5')){
  if(j<=5){
   M(R`P(x\le ${X}\le x+\delta)\approx ${fx}\,\delta`,955,132,68)
   under(1236,198,297,1926,1932)
   M(R`P(x\le ${X}\le x+\delta\mid ${Y}\approx y)`,642,321,61,1948,2.3)
   M(R`\approx ${cx}\,\delta`,1368,321,61,1959,2.25)
   ellipse(909,321,56,54,K,at(1974,1))
   M(R`P(${Y}=y)=0`,960,473,59,1986,2,F,1-at(2045))
   M(R`0<P(y\le ${Y}\le y+\delta)`,960,601,59,1997,2,G,1-at(2045))
   M(R`${Y}\approx 1.3`,960,761,63,2035,2,K,1-at(2045))
   M(R`\frac{${J}\,\delta^2}{${fy}\,\delta}`,596,574,68,2056,2.3)
   M(R`=${jdiv}\,\delta`,1096,574,68,2064,2.4)
   M(R`${cx}=${jdiv}`,960,779,57,2074,2.3)
   return
  }
  if(j===6||j===9){
   M(R`${cx}=${jdiv}`,960,181,74)
   M(R`${fy}>0`,960,345,54,0,1,G)
   if(j===6){
    M(R`p_{X\mid Y}(x\mid y)=\frac{p_{X,Y}(x,y)}{p_Y(y)}`,960,583,68,2087,2.3,C)
    under(1239,727,462,2100,2110)
   }else{
    M(R`=\frac{${fx}\,${fy}}{${fy}}`,1091,528,68,2193,2.2)
    line(1144,498,1270,436,2198,K,5);line(1012,623,1169,550,2199,K,5)
    M(R`=${fx}`,989,770,73,2202,1.2,C)
    under(984,830,268,2208,2215)
   }
   return
  }
  const first=j<=8,cut=first?.67:.68-.43*span(2310,2316,2)-.635*at(2406,2.2)
  const slice=first?at(2127,1):at(2255,1.5),norm=first?at(2174,2):at(2377,3)
  const {val,mass}=surf(g,b,1,1,0,first?0:span(2242,2252),slice,cut,!first,1,true)!
  M(first?cx+'='+jdiv:J,u,119,60,0,1,W,1-at(2372))
  const X0=1093,Y0=577,s=551,active=first?at(2135,1.5):at(2260,2)
  const amp=first?62:46
  const raw=span(2406,2412.3,2)
  const scale=amp*mix(3,1/mass,norm*(1-raw))
  const col=first?C:G
  line(X0,Y0,X0+s+24,Y0,0,col,4,1,active)
  line(X0,Y0,X0,217,0,L,3,1,active)
  const arr=seq(90,t=>[X0+s*t,Y0-val(t)*scale])
  g.poly([...arr,[X0+s,Y0],[X0,Y0]],{fill:K,a:active*.75})
  g.path(arr,W,4,active,true)
  M(first?'x':'y',1729,Y0,54,0,1,col,active)
  M(first?'y':'x',504,819,60,0,1,first?G:C,slice)
  if(first){
   M(R`y=\mathrm{constant}`,u,716,54,2147.9,1.7,G)
   under(u,779,326,2153,2165)
  }else{
   M(R`\int ${J}\,dy=${fx}`,u,711,59,2286,2.2,W,1-at(2315))
   M(cy,u,705,60,2323,2.65,W,1-at(2373))
   M(R`\int ${cy}\,dy=1`,u,710,56,2377,2.36,W,1-raw)
   M(R`${cy}=\frac{${J}}{${fx}}`,u,120,53,2373,2.3,W,1-raw)
  }
  return
 }
 // The two break points, and the distributions on the segment that remains.
 const a=.64,z=.39,start=188,len=677,x=start+len*a,y=start+len*z
 function stick(t:number,n:number,col:string,h=443,S=0){
  bar(start+len*n/2,h+22,len*n,44,col,at(S))
  line(start,h+29,start+len*n,h+29,S,L,3,.7)
 }
 function density(t:number,n:number,col:string,label:string,clock:number,ht:number){
  const h=108/n,x=start+len*n
  line(start,t,922,t,clock,W);line(start,t+6,start,t-h-48,clock,L)
  bar(start+len*n/2,t,len*n,h,col,.86*at(clock+1,1.5))
  M('0',start,t+48,44,clock+1)
  M(label,x,t+48,51,clock+1,1,col)
  M(n==1?R`\frac1\ell`:R`\frac1x`,112,t-h,52,ht,2.4,col)
 }
 function support(shift=0){
  const s=529,left=167,bot=727
  const pt=(x:number,y:number):Point=>[left+x*s+shift*y*260,bot-y*s*(1-.7*shift)+shift*(x*47-30)]
  g.poly([pt(0,0),pt(1,0),pt(1,1)],{fill:C,a:.72})
  const p=pt(1.16,0),q=pt(0,1.17)
  g.path([pt(0,0),p],C,5,1,true)
  g.path([pt(0,0),q],G,5,1,true)
  M('x',p[0]+42,p[1],56,0,1,C);M('y',q[0],q[1]-48,56,0,1,G)
  M(l,696,807,50);M('0',124,773,47)
  return pt
 }
 if(j===1){
  const h=at(2466,2)
  bar(960,487,1300,65,K)
  line(310,319,1610,319,2460,L,4)
  line(310,294,310,343,2460,L);line(1610,294,1610,343,2461,L)
  M('1',960,238,68,2461,1,W,1-at(2469))
  M(l,960,238,73,2470,1.4,K)
  line(1142,394,1142,514,2477,C,7)
  M(X,1142,602,77,2479)
  return
 }
 if(j<=5){
  density(342,1,C,l,2485,2502.4)
  if(j<=3){
   stick(0,1,K,593)
   bar((x+start+len)/2,615,len*(1-a),44,P.bg,at(2508,2))
   line(x,536,x,652,0,C,6);M('x',x,699,54,0,1,C)
   line(y,536,y,652,2523,G,6)
   M('y',y,699,54,2524,1,G)
   M(fx,u,144,62)
   M(R`0\le x\le\ell`,u,295,61,2491,1.4,C)
   M(R`=\frac1\ell`,1668,144,60,2501,2)
   M(cy,u,540,58,2525,2,G)
   M(R`0\le y\le x`,u,705,62,2537.7,2.6)
   return
  }
  density(739,a,G,'x',2566,2579.8)
  M(R`${fx}=\frac1\ell`,u,130,61)
  M(cy,u-116,306,61)
  M(R`=\frac1x`,u+198,306,62,2583,1.8,G)
  M(R`${J}=${fx}\,${cy}`,u,529,55,2597,2.4)
  M(R`=\frac1\ell\cdot`,1238,718,70,2618,1.3,C)
  M(R`\frac1x`,1392,718,70,2622,1.4,G)
  M(R`=${den}`,1596,718,67,2626,1.42)
  return
 }
 if(j<=7){
  const turn=at(2658,3),pt=support(turn)
  M(J+'='+den,u,207,73)
  M(R`0< x\le\ell`,u,409,60,2640,1.7,C)
  M(R`0\le y\le x`,u,522,60,2644,1.7,G)
  T('0 elsewhere',u,710,2652,56,L)
  if(turn>0){
   const scale=turn*85,v=(x:number,y:number):Point=>{const [p,q]=pt(x,y);return [p,q-scale/x]}
   const end=.5-.35*at(2663.4,3)
   for(let i=0;i<=30;i++){
    const t=1-i/30*(1-end)
    g.poly([pt(t,0),pt(t,t),v(t,t),v(t,0)],{fill:G,a:.19*turn})
    g.path([v(t,0),v(t,t)],G,3,turn,true)
   }
   for(let i=0;i<=6;i++)g.path(seq(65,t=>v(mix(end,1,t),i/6*mix(end,1,t))),C,3,turn,true)
   const q=pt(end,0);line(q[0],q[1],q[0],q[1]-scale/end,2666,K,4,2)
  }
  return
 }
 if(j<=10){
  density(607,a,G,'x',0,0)
  M(cy,499,230,69)
  M(R`${E}[${Y}\mid ${X}=x]`,u,128,69)
  M(R`=\int y\,${cy}\,dy`,u,304,62,2717,2.37)
  M(R`${cy}=\frac1x`,515,351,56,2732,2.3,G)
  M(R`=\int_0^x y\,\frac1x\,dy`,u,499,67,2750,2.37)
  M(R`=\frac{x^2}{2x}`,1259,716,63,2755,1.5,W)
  M(R`=\frac x2`,1471,716,66,2758,1.4,K)
  line((start+x)/2,607,(start+x)/2,445,2775,K,7,1.4)
  M('x/2',(start+x)/2,672,55,2780,1,K)
  return
 }
 if(j<=14){
  const pt=support(),q=pt(z,z),w=pt(1,z)
  M(fy,u,103,67)
  M(R`=\int ${J}\,dx`,u,251,62,2806,2)
  M(den,u,418,62,2830,1.8,W,1-at(2880))
  line(167,q[1],811,q[1],2838,L,4,2.3)
  M('y',116,q[1],51,2841,1,G)
  M('0',246,q[1]-71,55,2845)
  M('0',762,q[1]-71,55,2847)
  line(q[0],q[1],w[0],w[1],2849,K,9,2.5)
  M('x=y',349,362,57,2860,1.72,G)
  line(q[0],q[1],q[0],727,2866,K,4,2.1)
  M('y',q[0],791,51,2871,1,K)
  M(R`=\int_y^\ell ${den}\,dx`,u,431,62,2881,2.5)
  under(u,523,351,2899,2916)
  M('='+log,u,623,65,2920,2.1,K)
  return
 }
 const X0=175,Y0=668,s=631
 line(X0,Y0,X0+s+60,Y0,0,G);line(X0,Y0,X0,78,0,L)
 M('y',915,Y0,57,0,1,G);M(l,X0+s,Y0+60,57)
 const reveal=at(2934,3)*.91+.09*at(2948,3.5)
 g.path(seq(145,t=>{const y=1-.989*t*reveal;return [X0+s*y,Y0+122*Math.log(y)]}),G,6,at(2934),true)
 if(j===15){
  M(fy,u,103,67)
  M(R`=\int ${J}\,dx`,u,251,62)
  M(R`=\int_y^\ell ${den}\,dx`,u,431,62)
  M('='+log,u,623,65,0,1,K)
  return
 }
 M(fy+'='+log,585,166,57)
 M(E+'['+Y+']',u,116,70)
 M(R`=\int y\,${fy}\,dy`,u,265,63,2969,2)
 M(R`=\int_0^\ell\frac{y}{\ell}\log\frac{\ell}{y}\,dy`,u,436,62,2976,2.4)
 M(R`=\frac{\ell}{4}`,u,643,79,2995,1.7,K)
 M(R`\ell\ \to\ \frac\ell2\ \to\ \frac\ell4`,508,788,60,3025,2.6,K)
 under(u,739,247,3039,3047)
}
