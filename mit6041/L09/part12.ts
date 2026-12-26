import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:F,pink:H}=P;
const R=String.raw,ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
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

export const X=ink('X',C),Y=ink('Y',G),J=R`f_{${X},${Y}}(x,y)`,fx=R`f_{${X}}(x)`,fy=R`f_{${Y}}(y)`,d=R`\delta`
export function seq(n:number,fn:(x:number)=>Point):Point[]{return Array.from({length:n+1},(_,i)=>fn(i/n))}
function bell(x:number){return .52*Math.exp(-((x-.19)**2)/.047)+Math.exp(-((x-.73)**2)/.025)}
// Smooth positive two-lobe joint, and the 1×1 uniform special case.
export function surf(g:Stage,b:Clock,turn:number,h:number,flat:number,mark:number,slice:number,cut:number,xcut=true,a=1,section=false){
 const {M}=kit(g,b)
 const f=(x:number,y:number)=>mix(.92*Math.exp(-((x-.25)**2/.029+(y-.71)**2/(.0027+.069*x)))+.65*Math.exp(-((x-.69)**2/.033+(y-.3)**2/.054)),.66,flat)
 const Q=(x:number,y:number,z=0):Point=>[mix(165+x*623,97+x*594+y*258,turn),mix(740-575*y,596+147*x-311*y,turn)-z*h*turn*320]
 function pl(p:Point[],c:string,w:number=3,t=1){g.path(p,c,w,a*t,true)}
 function roof(x:number,y:number):Point{return Q(x,y,f(x,y))}
 const rect=(r:number)=>[[.43,.2],[.67,.2],[.67,.44],[.43,.44]].map(([x,y])=>Q(x,y,r))
 for(let j=0;j<=10;j++){
  pl([Q(0,j/10),Q(1,j/10)],P.axis,2,.63)
  pl([Q(j/10,0),Q(j/10,1)],P.axis,2,.63)
 }
 g.poly(rect(0),{fill:K,a:a*mark})
 if(h>0&&turn>0){
  const rows=14
  for(let i=rows;i>=0;i--){
   const y=i/rows,top=seq(35,x=>roof(x,y))
   g.poly([...top,Q(1,y),Q(0,y)],{fill:C,a:a*h*turn*(.145+.24*flat)})
   pl(top,C,2.2,h*turn)
  }
  for(let i=0;i<=12;i++)pl(seq(32,y=>roof(i/12,y)),P.lightCyan,2,h*turn)
  if(mark>0){
   for(let j=0;j<=7;j++){
    const y=.2+.24*j/7,p=seq(10,u=>roof(.43+u*.24,y))
    g.poly([...p,Q(.67,y),Q(.43,y)],{fill:K,a:a*mark*turn*h*.23})
    pl(p,K,3,mark*turn*h)
   }
   for(const x of [.43,.67])for(const y of [.2,.44])pl([Q(x,y),roof(x,y)],K,3,mark*h)
  }
 }
 const along=(x:number,y:number)=>xcut?Q(x,y):Q(y,x)
 const edge=seq(64,t=>xcut?roof(cut,t):roof(t,cut))
 if(slice>0){
  g.poly([...edge,along(cut,1),along(cut,0)],{fill:K,a:slice*a*.78})
  pl(edge,W,4,slice)
  pl([along(cut,1),along(cut,0)],K,6,slice)
 }
 pl([Q(0,0),Q(1.04,0)],C,5);pl([Q(0,0),Q(0,1.04)],G,5)
 M('x',Q(1.12,0)[0],Q(1.12,0)[1],53,0,1,C,a)
 M('y',Q(0,1.15)[0],Q(0,1.15)[1],53,0,1,G,a)
 if(section){
  const val=(t:number)=>xcut?f(cut,t):f(t,cut),mass=seq(99,t=>[0,val(t)]).reduce((s,p)=>s+p[1],0)/100
  return {val,mass}
 }
}
export function paint(g:Stage,b:Clock,id:string){
 const {at,span,M,T,line,bar,ellipse,under}=kit(g,b)
 const j=Number(id.slice(3,5))
 if(id.startsWith('a1')){
 if(j<=2){
  T('Quiz',913,162,0,70,W)
  const u=at(48,2)
  line(309,648,1520,648,26,L,4)
  line(921,231,1040,231,66,K,4,1.6,1,true)
  const s=at(32,2),spread=at(38,2.6)
  const left=921-s*86-434*spread,right=921-s*86+434*spread
  line(left,472,right,472,37,C,10,2.5)
  for(const v of [left,right])line(v,420,v,524,39,C,6)
  T('Spread',921-s*86,557,39,46,C)
  line(921-s*86,320,921-s*86,486,32,K,6)
  T('Average',921-s*86,263,32,44,K)
  T('Quiz 1',507,765,49,54,G,u)
  T('Quiz 2',1304,765,59,54,K)
  line(630,765,1176,765,61,G,5,2,1,true)
  return
 }
 if(j<=6){
  T('Discrete',511,128,0,60,C);T('Continuous',1370,128,0,60,G)
  const x=511,y=1370
  const a=1-at(126,2)
  for(let i=0;i<15;i++)bar(204+i*43,601,23,bell(i/14)*300,C,a)
  g.path(seq(90,t=>[1065+617*t,601-300*bell(t)]),G,6,a,true)
  M('p_X(x)',x,251,68,91,1,C);M('f_X(x)',y,251,68,82,1,G)
  M(R`F_X(x)=P(X\le x)`,941,367,62,131,2)
  M(R`\sum_x xp_X(x)`,x,514,69,146,2,C)
  M(R`\int x f_X(x)\,dx`,y,514,69,150,2,G)
  line(784,515,1097,515,164,K,5,2,1,true)
  M('p_{X,Y}(x,y)',x,666,61,175,1.7,C)
  M('f_{X,Y}(x,y)',y,666,61,176,1.7,G)
  M(R`p_{X\mid Y}(x\mid y)`,x,782,58,188,2,C,1-at(201))
  M(R`f_{X\mid Y}(x\mid y)`,y,782,58,189,2,G,1-at(201))
  M(R`f_{X\mid A}(x)`,1370,782,63,202,1.6,K)
  M(R`P(A)>0`,511,782,59,217,1.6,K)
  under(1370,837,301,224,232)
  return
 }
 const x=(t:number)=>103+761*t,f=(t:number)=>589-402*bell(t)
 line(92,589,904,589,0,W);line(103,590,103,113,0,L)
 M('x',924,626,51,0,1,C);M('f_X',154,114,54,0,1,C)
 g.path(seq(100,t=>[x(t),f(t)]),C,6,1,true)
 const u=j<=8?.21:.61,v=j<=8?.8-.59*at(304,2):.678
 const paint=(u:number,v:number,c:string,a:number)=>g.poly([...seq(70,t=>[x(mix(u,v,t)),f(mix(u,v,t))]),[x(v),589],[x(u),589]],{fill:c,a})
 if(j<=8){
  const whole=span(290,303)
  paint(0,1,G,.76*whole)
  paint(u,v,K,at(253,2)*(1-whole)*.85)
  M('a',x(u),651,51,252,1,K)
  M('b',x(v),651,51,253,1,K,1-at(303))
  M(R`P(a\le ${X}\le b)`,1378,134,69,247,2)
  M(R`=\int_a^b f_X(x)\,dx`,1378,279,68,258,2)
  M(R`f_X(x)\ge0`,1378,438,62,284,2,G)
  M(R`\int_{-\infty}^{\infty}f_X(x)\,dx=1`,1378,585,62,294,2)
  M(R`P(${X}=a)=0`,1378,761,64,310,2.2,K)
 }else{
  paint(u,v,K,.87*at(323))
  const q=at(333,2)
  bar((x(u)+x(v))/2,589,x(v)-x(u),589-f(u),K,q)
  line(x(u),589,x(u),f(u),327,K,4)
  line(104,f(u),x(u),f(u),337,K,3)
  M('x',x(u)-15,648,55,324,1,C)
  M('x+'+d,x(v)+41,648,55,325,1,K)
  M(R`P(x\le ${X}\le x+${d})`,1400,172,62,327,2)
  M(R`\approx ${fx}\,${d}`,1400,332,72,338,2,K)
  if(j===9){
   T('Probability',1400,554,349,51,W)
   line(1207,601,1593,601,353)
   T('Length',1400,654,357,51,C)
   under(1400,393,324,362,370)
  }else{
   M(R`\mathrm E[g(X)]=\sum_x g(x)\,p_X(x)`,1381,534,61,375,2)
   M(R`\mathrm E[g(X)]=\int g(x)\,${fx}\,dx`,1381,714,60,385,2)
   T('PMF',955,534,382,46,G); T('PDF',955,714,385.4,46,C)
   under(1592,786,165,412,417);under(1408,784,106,417,421)
   line(x(.06),749,x(.95),749,426,C,4,2.5,1,true)
  }
 }
 return
 }
 if(j===1){
  M(R`P(a\le ${X}\le b)=\int_a^b f_X(x)\,dx`,960,247,74)
  M(R`P((${X},${Y})\in S)`,626,574,71,448,2)
  M(R`=\iint_S ${J}\,dx\,dy`,1245,574,71,473,2.4)
  return
 }
 const small=j>=7,turn=small?at(685,3):at(506,3),flat=span(609,622,2),region=small?at(666):at(491)-at(529)+span(632,640)
 surf(g,b,turn,turn,flat,region,0,.5)
 M(R`P((${X},${Y})\in S)`,1390,126,62)
 M(R`=\iint_S ${J}\,dx\,dy`,1390,287,64)
 if(!small){
  M('S',506,553,61,490,1,P.bg,span(492,506))
  M(R`\int_{-\infty}^{\infty}\!\!\int_{-\infty}^{\infty}`,1117,535,57,548.6,2.3)
  M(R`${J}\,dx\,dy`,1430,535,56,553.6,2.45)
  M('=1',1709,535,61,558.4,1.8,K)
  M(R`${J}\ge0`,1390,707,63,566,2,G)
  under(1410,594,320,579,591)
  M(R`[0,1]^2`,501,806,49,610,1.4,G,flat)
 }else{
  line(371,740,520,740,647,K,10,2,1-turn)
  line(165,625,165,487,653,K,10,2,1-turn)
  M(d,446,799,58,649,1,K,1-turn);M(d,102,544,58,655,1,K,1-turn)
  M(R`\approx ${J}\cdot`,1322,473,65,700,2)
  M(R`\delta^2`,1603,473,64,709,1.4,K)
  T('Probability',1390,658,722,49)
  line(1201,705,1579,705,726);T('Area',1390,754,731,49,C)
 }
}
