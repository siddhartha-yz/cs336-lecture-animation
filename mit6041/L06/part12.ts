import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:F,pink:H}=P;
const R=String.raw,ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const X=ink('X',C),x=ink('x',G),E=R`\mathrm{E}`,m=E+'['+X+']',p='p_{'+X+'}('+x+')',v=R`\mathrm{var}`;
const D=R`\Delta`;
export function kit(g:Stage,b:Clock){
 const at=(s:number,d=1)=>onAt(b,Math.round(60*s),Math.round(60*d))
 const span=(s:number,e:number,d=.6)=>at(s,d)-at(e,d)
 function M(f:string,u:number,y:number,n=64,s=0,d=1.3,color:string=W,a=1,align:'center'|'left'|'right'='center'){
  const q=at(s,d)
  if(q*a>0)g.tex(f,u,y,n,'formula',{color,align,a:a*clamp(q*6),write:q})
 }
 function T(f:string,u:number,y:number,s=0,n=53,c:string=W,a=1){
  g.text(f,u,y,n,'anchor',{color:c,a:at(s,.72)*a,align:'center'})
 }
 function line(u:number,y:number,w:number,z:number,s=0,c:string=L,st=4,d=1,a=1,arrow=false){
  const q=at(s,d);g.line([u,y,mix(u,w,q),mix(y,z,q)],c,st,a*clamp(q*6),arrow,true)
 }
 function bar(u:number,y:number,w:number,h:number,c:string,a=1){
  g.poly([[u-w/2,y],[u-w/2,y-h],[u+w/2,y-h],[u+w/2,y]],{fill:c,a})
 }
 function ellipse(u:number,y:number,w:number,h:number,c:string,a=1,fill=false){
  const q:Point[]=Array.from({length:81},(_,i)=>[u+w*Math.cos(i*Math.PI/40),y+h*Math.sin(i*Math.PI/40)])
  if(fill)g.poly(q,{fill:c,a});else g.path(q,c,4,a,true)
 }
 function under(u:number,y:number,w:number,s:number,e:number,c:string=K){
  line(u-w/2,y,u+w/2,y,s,c,5,.7,1-at(e,.63))
 }
 function flip(u:number,y:number,size:number,s:number,letter:string,col:string,a=1){
  const q=at(s,.82),w=size*(.1+.9*Math.abs(Math.cos(q*Math.PI)))
  ellipse(u,y,w,size,col,q*a,true)
  ellipse(u,y,w*.83,size*.83,P.bg,q*a)
  M(letter,u,y,size*.97,0,1,P.bg,a*at(s+.36,.45))
 }
 return {at,span,M,T,line,bar,ellipse,under,flip}
}
export function paint(g:Stage,b:Clock,id:string){
 const {at,span,M,T,line,bar,ellipse,under,flip}=kit(g,b)
 const j=+id.slice(4,5)+10*Number(id[3])
 if(id.startsWith('a1_')){
  if(j<=4){
   const shift=at(106,2),a=1-at(176,1)
   const u=445-143*shift,w=1349-501*shift
   ellipse(u,419,224-52*shift,265,C,1,true)
   M(R`\Omega`,u,420,130,0,1,P.bg)
   const q=at(33,2)
   line(u+237-52*shift,418,w-40,418,33,K,6,2,1,true)
   M('X',(u+w)/2+74,332,88,34,1.06,C)
   line(w,192,w,660,35.87,G,5,1.6)
   M(R`\mathbb R`,w,123,74,36.71,.83,G)
   const sel=at(96,.8)
   g.dot(u+126-28*shift,523,14,W,sel,true)
   g.bezier([u+126-28*shift,523],[u+280,596],[w-170,560],[w,554],K,{st:5,a:sel,t:at(97.6,1.4),arrow:true,main:true})
   g.dot(w,554,12,G,at(99.6),true)
   M('x',w+55,554,56,100,.65,G)
   T('Random variables',960,83,29.57,64,W,1-at(74))
   T('Expectation',960,773,68.3,59,K,1-at(74))
   M(p+'='+R`\mathrm P(${X}=${x})`,1372,330,72,117,2.58)
   under(1533,397,69,124.8,129,C);under(1633,397,46,129.3,132,G)
   T('Probability mass function',1372,175,150,57,C)
   under(1162,395,55,155,159,C)
   M(m+R`=\sum_x ${x}\,${p}`,1372,593,75,179,2.5)
   under(1403,701,51,188,199,G);under(1525,701,221,200,209,K)
   return
  }
  if(j<=7){
   M(m+R`=\sum_x ${x}\,${p}`,960,132,67)
   const a=1-at(269,1.5)
   M(R`\Omega`,410,444,93,0,1,C,a)
   line(532,445,784,445,216,K,4,1,a,true)
   M(X,923,444,90,218,1,W,a)
   line(1014,445,1274,445,220,K,4,1,a,true)
   M('g('+X+')',1457,444,85,221,1.3,W,a)
   M(R`p_{g(X)}`,1457,634,64,259,1.5,K,a)
   M(E+'[g('+X+')]',420,391,72,273.4,1.4)
   M(R`=\sum_x g(${x})\,${p}`,988,391,72,283,2.27)
   under(1174,496,218,292,296);under(962,496,122,296.5,304)
   M('='+R`g(${m})`,1544,391,72,326.75,2.59)
   line(1392,424,1436,356,333.45,F,8,.73)
   M(R`${E}[a${X}+b]=a${m}+b`,960,636,67,345,2.52,K)
   M(R`{}^\circ\mathrm{C}\quad\longrightarrow\quad{}^\circ\mathrm{F}`,960,794,60,361,1.94)
   return
  }
  const S=at(531,2),u=960-469*S
  line(u-381,310,u+381,310,0,L,4)
  // Generic distribution around the mean. Symmetric masses keep the pivot fixed.
  for(let i=-2;i<=2;i++)bar(u+i*137,308,61,[65,117,203,117,65][i+2],C)
  g.poly([[u,315],[u-31,358],[u+31,358]],{fill:K,a:at(386)})
  M(m,u,409,55,389,1,K)
  let r=at(486)-at(489.24),l=at(489.24)-at(492.36)
  line(u,268,u+273,268,486,K,6,.72,r,true);line(u,268,u-273,268,489.24,K,6,.72,l,true)
  const a=1-at(531)
  M(E+'['+X+'-'+m+']',926,545,65,406,2.1,W,a,'right')
  under(736,616,330,419,429);under(818,611,145,436,462)
  M('='+m+'-'+E+'['+m+']',949,545,65,456.5,2.55,W,a,'left')
  M('='+m+'-'+m,949,685,65,469,2.1,W,a,'left')
  M('=0',949,806,65,473,.95,K,a,'left')
  M('|'+X+'-'+m+'|',404,719,61,524,1.53,G,a)
  M(v+'('+X+')',1392,159,70,536.2,1.2,K)
  M('='+E+'[('+X+'-'+m+')^2]',1392,335,64,542,2.24)
  under(1441,395,340,554,562)
  M(R`=\sum_x(${x}-${m})^2\,${p}`,1392,521,64,590.81,2.39)
  M(R`=${E}[X^2]-(${m})^2`,1392,720,62,602.23,2.46)
  const unit=1-at(628)
  M(R`\mathrm{m}\quad\longrightarrow\quad\mathrm{m}^2`,u,631,61,618,1.48,G,unit)
  M(R`\sigma_X=\sqrt{\mathrm{var}(X)}`,u,613,65,632,2.2,K)
  T('Standard deviation',u,771,639,51,C)
  return
 }
 // V and T occupy the same two branches for the whole trip.
 const go=at(695,2.1),exit=at(730,1.27),a=1-exit
 line(353,423,1570,423,0,L,5,1,a)
 for(const u of [353,1570])g.dot(u,423,12,G,a,true)
 T('New York',1570,510,670,52,W,a)
 M(R`200\ \mathrm{miles}`,955,350,60,670.6,1.35,K,a)
 const x1=mix(400,1475,at(677,4.4)),y=212
 const aircraft:Point[]=[[-114,-48],[-81,-49],[-26,-13],[19,-13],[-42,-103],[-7,-103],[80,-14],[118,-10],[140,0],[120,15],[80,15],[-4,100],[-36,100],[19,15],[-26,15],[-113,34],[-99,0]]
 g.poly(aircraft.map(([h,k])=>[x1+h,y+k] as Point),{fill:C,a:at(675.6)*a})
 M(R`200\ \mathrm{mph}`,920,115,62,681,1.6,C,a)
 const step=at(688,4.5),f=379+89*step
 for(let i=0;i<2;i++){
  let cx=f+i*62,cy=549+i*64
  ellipse(cx,cy,44,21,G,a*at(687+i*1.1),true)
  bar(cx-55,cy+19,18,35,G,a*at(687+i*1.1))
 }
 M(R`1\ \mathrm{mph}`,729,602,62,692.1,1.14,G,a)
 flip(959,616,94,695.8,'H',K,a)
 M(R`\frac12`,1282,602,72,699.9,.84,W,a)
 M(R`\frac12`,1282,206,72,702,.84,W,a)
 M(R`T=\frac{200}{V}`,960,794,65,714,1.75,W,a)
 line(102,597,805,597,731.04,L,4)
 M('v',837,599,57,731.26,.56,C)
 for(let i=0;i<2;i++){
  const x=204+i*490,c=i?C:G
  bar(x,595,47,286*exit,c,exit)
  M(i?'200':'1',x,654,64,731.55,.82,c)
  M(R`\tfrac12`,x,242,65,731.47,.68)
 }
 M('p_V(v)',210,97,59,731.47,1.07)
 const a1=1-at(846)
 M(R`\mathrm E[V]=`,1150,170,57,735,1.3,W,a1,'right')
 M(R`\tfrac12\cdot1`,1175,170,57,738.5,2.2,G,a1,'left')
 M(R`+\tfrac12\cdot200`,1364,170,57,742.3,2.3,C,a1,'left')
 M('=100.5',1175,293,60,746.7,1.98,K,a1,'left')
 M(R`\mathrm{var}(V)=`,1150,418,55,752,1.21,W,a1,'right')
 M(R`\tfrac12(1-100.5)^2`,1175,418,55,757,2.4,G,a1,'left')
 M(R`+\tfrac12(200-100.5)^2`,1175,540,55,777,2.5,C,a1,'left')
 M(R`\approx`,1175,645,57,801.4,1.2,K,a1,'left')
 M('100^2',1262,645,57,802.64,1.52,K,a1,'left')
 M(R`\sigma_V\approx\sqrt{100^2}=100`,1350,781,59,818.4,2.35,W,a1)
 const focus=at(825)-at(846)+at(969)-at(975)
 line(450,352,450,591,825,L,3,1,focus)
 for(const end of [235,665])line(450,467,end,467,827.35,K,5,1.72,focus,true)
 M('100.5',450,649,48,826,1,K,focus)
 const a2=1-at(997)
 M(R`T=\frac{200}{V}`,1372,134,65,852,1.29)
 M(R`${E}[T]=\sum_v t(v)p_V(v)`,1372,323,61,870,2.42,W,a2)
 M(R`=\tfrac12\cdot200`,1164,479,61,888,2.11,G,a2)
 M(R`+\tfrac12\cdot1`,1470,479,61,897.1,2.38,C,a2)
 M('=100.5',1363,604,63,906,1.51,K,a2)
 M(R`${E}[T]${E}[V]\approx 10{,}000`,461,776,56,919.4,2.18,W,a2)
 M(R`${E}[TV]=200`,1373,776,64,939.1,2.38,K,a2)
 M(R`\ne`,907,776,70,952,.83,F,a2)
 M(R`${E}[T]=${E}\!\left[\frac{200}{V}\right]`,1372,351,66,1004,2.2)
 M(R`\approx100`,1372,504,65,1020.75,1.43,K)
 M(R`\frac{200}{${E}[V]}`,1300,701,68,1025.1,2.48,C)
 M(R`\approx2`,1518,701,68,1029.2,1.88,C)
 under(1404,795,421,1032.4,1039.2)
}
