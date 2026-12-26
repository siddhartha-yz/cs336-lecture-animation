import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core'
const {white:W,cyan:C,green:G,gold:K,gloss:L,coral:H,purple:U}=P
const R=String.raw,pi=Math.PI
type Curve=(u:number)=>number
const arc=(x:number,y:number,u:number,v:number,p=1):Point[]=>Array.from({length:81},(_,i)=>[x+Math.cos(i*p*pi/40)*u,y+Math.sin(i*p*pi/40)*v])
function sample(f:Curve,l:number,r:number,y:number,a=0,b=1):Point[]{
 return Array.from({length:121},(_,i)=>{let z=mix(a,b,i/120);return [mix(l,r,z),y-f(z)]})
}
const bell=(u:number)=>Math.exp(-u*u/2)
export function paint(g:Stage,b:Clock,id:string):void{
 const t=b.frame/60,at=(s:number,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60))
 const span=(s:number,e:number,d=.8)=>at(s,d)*(1-at(e,d))
 function q(s:string,x:number,y:number,h=60,p=1,c:string=W,a=1,align:'center'|'left'|'right'='center'){
  if(p>0&&a>0)g.tex(s,x,y,h,'formula',{write:p,color:c,a:a*clamp(6*p),align})
 }
 function word(s:string,x:number,y:number,h=56,a=1,c:string=W){g.text(s,x,y,h,'anchor',{a,color:c,align:'center'})}
 function line(x:number,y:number,u:number,v:number,c:string=L,p=1,w=4,a=1,dash=false){
  g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,clamp(p*10)*a,false,true,dash)
 }
 function box(l:number,u:number,r:number,d:number,c:string,a=1){
  if(r>l&&d>u)g.poly([[l,d],[l,u],[r,u],[r,d]],{fill:c,a})
 }
 function under(x:number,y:number,w:number,s:number,e:number,c:string=K){
  line(x-w/2,y,x+w/2,y,c,at(s,.62),5,1-at(e,.62))
 }
 function area(f:Curve,l:number,r:number,y:number,a:number,z:number,c:string=C,h=1){
  if(z>a&&h>0)g.poly([[mix(l,r,a),y],...sample(f,l,r,y,a,z),[mix(l,r,z),y]],{fill:c,a:h})
 }
 function graph(f:Curve,l:number,r:number,y:number,c:string=C,p=1,a=1){
  if(p>0)g.path(sample(f,l,r,y,0,p),c,6,a*clamp(p*6),true)
 }
 function axis(l:number,r:number,y:number,x='x',a=1){
  g.line([l-32,y,r+40,y],L,4,a,true,true)
  q(x,r+74,y,48,1,W,a)
 }
 function coin(x:number,y:number,k:number,a=1){
  g.poly(arc(x-k*.12,y,k*.82,k),{fill:P.orange,line:K,a,st:4})
  g.poly(arc(x,y,k*.82,k),{fill:K,line:W,a,st:3})
  g.path(arc(x,y,k*.72,k*.89),P.orange,4,a,true)
  q('H',x,y,k*.9,1,P.bg,a)
 }
 const l=128,r=817,m=1407,y=609,h=281,x0=234,x1=718
 function uniform(a=1,z=1){
  box(x0,y-h,x1,y,C,.55*a)
  g.path([[l,y],[x0,y],[x0,y-h],[x1,y-h],[x1,y],[r,y]],C,6,a,true)
  axis(l,r,y,'x',a)
  q('a',x0,672,53,1,C,a);q('b',x1,672,53,1,C,a)
  q('f_X(x)',458,154,62,1,C,a*z)
 }
 const height=R`\frac{1}{b-a}`,mean=R`\mathrm E[X]`
 if(t<1230.9){
  const early=1-at(1070.3),late=at(1112,1.8)
  uniform(1,1-at(1081))
  for(const [i,u] of [358,545].entries()){
   const p=at(1035+i*4.8,2.24)*early
   box(u,y-h,u+76*p,y,K)
   q(R`\delta`,u+38,676,54,1,K,p)
  }
  word('Uniform',m,374,77,early,G)
  q(R`P(X=x)=0`,m,502,64,at(1028.4,1.47),W,1-at(1034))
  q(R`\delta\cdot f_X(x)`,m,553,66,1,K,span(1045,1070.3))
  const normal=span(1072,1110,.87)
  q(R`(b-a)\cdot h=1`,m,145,66,at(1078.3,2),W,normal)
  q('h='+height,m,322,63,at(1084,2.45),K,normal)
  q(height,474,222,59,at(1084,2),K)
  q(R`f_X(x)=`,1169,528,59,at(1094.9,1),C,normal)
  q(height+R`,\quad a\le x\le b`,1551,528,53,at(1095.04,1.27),W,normal)
  q(R`0,\quad`,1380,699,54,at(1101.5,1.35),W,normal)
  word('otherwise',1597,699,53,at(1103.65,2.4)*normal)
  q(mean+'=',1104,168,57,at(1112.2))
  q(R`\int_a^b x\cdot`,1345,168,56,at(1122.5,2.56))
  q(height+R`\,dx`,1530,168,55,at(1127,2.59))
  const balance=at(1140,2.2)
  g.poly([[476,y],[433,692],[519,692]],{fill:K,a:balance})
  line(476,y,476,y-h,W,at(1144),4,1,true)
  q(R`\frac{a+b}{2}`,476,773,59,at(1146.7,2.12),K)
  q(R`=\frac{a+b}{2}`,1346,331,58,at(1152.47,2.4),K)
  q(R`\mathrm{var}(X)=\int_a^b\left(x-\frac{a+b}2\right)^2`+height+R`\,dx`,m-19,503,46,at(1175,2.5))
  q(R`=\frac{(b-a)^2}{12}`,m,655,56,at(1187.22,2.3))
  q(R`\sigma_X=`,1314,795,54,at(1193.9,1.9),G)
  q(R`\frac{b-a}{\sqrt{12}}`,1518,795,52,at(1196.05,2.56),G)
  under(476,597,480,1199.2,1215)
  return
 }
 const cum=R`F_X(x)=P(X\le x)`
 const mass=[1,3,2],xs=[1,2,4]
 function discrete(a=1){
  axis(l,r,y,'x',a)
  xs.forEach((x,i)=>{
   const u=l+136*x,v=y-108*mass[i]
   line(u,y,u,v,G,1,8,a);g.dot(u,v,11,G,a,true)
   q(''+x,u,677,54,1,W,a)
   q(R`\frac{`+mass[i]+'}{6}',u,v-75,46,1,G,a)
  })
 }
 if(t<1342.5){
  const fade=at(1297,1.6),second=at(1315.88,.77)
  q(R`\sum_k p_X(k)`,470,376,72,1,G,1-fade)
  q(R`\int_{-\infty}^{\infty} f_X(t)\,dt`,m,376,72,at(1240),C,1-fade)
  q('=1',490,599,68,at(1245),G,1-fade)
  q('=1',m,599,68,at(1245.8),C,1-fade)
  word('Cumulative distribution function',951,782,61,span(1270.34,1297),K)
  q(cum,mix(960,m,fade),134,60,at(1293.75,2.58))
  uniform(fade*(1-second))
  const p=at(1300,3)
  box(x0,y-h,mix(x0,523,p),y,K,1-second)
  q('x',523,687,58,p,K,1-second)
  q(R`=\int_{-\infty}^{x} f_X(t)\,dt`,m,369,56,at(1309.28,2.37),C,1-second)
  discrete(at(1316.67,.79))
  q(R`=\sum_{k\le x}p_X(k)`,m,369,56,at(1320.22,2.45),G)
  return
 }
 const dl=1090,dr=1755,top=248
 function ramp(p:number,a:number,extend=1){
  line(dl,y,1215,y,C,extend,7,a)
  line(1215,y,1215+385*p,y-(y-top)*p,C,1,7,a)
  line(1600,top,dr,top,C,extend,7,a)
  line(1050,top,1600,top,L,1,3,a,true)
  q('1',1011,top,52,1,W,a)
 }
 if(t<1501.7){
  const run=.37*at(1365,6)+.63*at(1374,9.8)
  uniform()
  axis(dl,dr,y)
  q(cum,m,117,61)
  const px=mix(x0,x1,run),qx=mix(1215,1600,run)
  box(x0,y-h,px,y,G)
  line(px,y,px,y-h,K,at(1365),6,1-at(1406))
  line(dl,y,1215,y,C,at(1356.83,5),8)
  line(1215,y,qx,y-(y-top)*run,C,1,7,at(1365))
  line(1600,top,dr,top,C,at(1396,3),7)
  line(1600,top,1030,top,L,at(1403.2,2.14),3,1,true)
  q('1',990,top,52,at(1405.4,1.8),W)
  for(const [u,v] of [[1215,'a'],[1600,'b']] as const){
   q(v,u,672,53,1,C)
   line(u,y,u,v=='b'?top:y+14,L,at(1384.93),3,1,true)
   g.dot(u,v=='b'?top:y,14,K,span(1457,1486),true)
  }
  q(R`\frac{d}{dx}`,1203,782,58,at(1437.4,2.39))
  q('F_X(x)',1344,782,58,at(1439.83,2.38))
  q('=f_X(x)',1556,782,58,at(1442.9,2.54),K)
  line(1330,top+253,1494,top+99,K,at(1428),7,1-at(1434))
  return
 }
 function stairs(a:number){
  const p=[at(1516,1.58),at(1570.8,1.65),at(1587,1.6)]
  line(dl,y,dl+132,y,G,at(1510,3),7,a)
  for(let j=0;j<3;j++){
   const x=dl+132*xs[j],up=y-[1,4,6][j]*60,bot=up+60*mass[j]
   line(x,bot,x,up,L,p[j],3,a,true)
   line(x,up,j<2?dl+132*xs[j+1]:dr,up,G,p[j],7,a)
   g.dot(x,bot,10,G,p[j]*a,true);g.dot(x,bot,6,P.bg,p[j]*a,true)
   g.dot(x,up,11,G,p[j]*a,true)
   q(''+xs[j],x,675,55,1,W,a)
   q(R`\frac{`+mass[j]+'}{6}',x-56,(bot+up)/2-(j===0?41:9),44,at([1526.1,1576.68,1588.96][j],1.69),K,a)
  }
 }
 if(t<1650.4){
  const flip=at(1594,.77),on=at(1594.79,.95)
  discrete(1-flip)
  q(cum,m,108,61)
  axis(dl,dr,y);stairs(1)
  q(R`F_X(1)=P(X\le1)`,445,797,54,at(1541,2.24),W,1-flip)
  q(R`=\tfrac{1}{6}`,749,797,53,at(1554),K,1-flip)
  q('p_X(k)',488,106,55,1,G,1-flip)
  q('F_X(x)',488,106,55,1,C,on)
  axis(l,r,y,'x',on)
  line(l,y,x0,y,C,1,6,on)
  line(x0,y,x1,top,C,1,6,on)
  line(x1,top,r,top,C,1,6,on)
  line(l,top,x1,top,L,at(1607),3,flip,true)
  q('1',79,top,50,at(1607),W,on)
  return
 }
 if(t<1759.4){
  q('F_X(x)',953,114,61,1,K)
  const grow=at(1673.4,2.23)
  coin(920-grow*657,442,111,grow)
  word('Continuous',477,430,57,1-at(1672.75,.67),C)
  word('Discrete',1421,430,57,1-grow,G)
  for(const k of [0,1]){
   const v=k?655:256,p=at(k?1694.1:1687,2.36)
   line(413,445,834,v,k?C:G,p,6)
   q(R`\tfrac12`,609,k?627:265,55,p,W)
  }
  q(R`\$\,\tfrac12`,1133,252,88,at(1691,1.53),K)
  const wheel=at(1698.4,1.56)
  const turn=at(1700.5,3.7)*pi*3.52,xc=1049
  for(let i=0;i<32;i++){
   let u=turn+i*pi/16,v=u+pi/16
   g.poly([[xc,651],[xc+126*Math.cos(u),651+126*Math.sin(u)],[xc+126*Math.cos(v),651+126*Math.sin(v)]],{fill:i%2?C:P.blue,a:wheel})
  }
  g.path(arc(xc,651,126,126),W,4,wheel,true)
  g.poly([[xc,544],[xc-17,495],[xc+17,495]],{fill:K,a:wheel})
  q(R`[0,1]`,1462,653,65,at(1703),C)
  word('Uniform',1462,793,51,at(1712.3),C)
  word('Mixed',1480,371,65,at(1756.8),K)
  return
 }
 // The OCW picture deliberately overlays two kinds of marks.
 const guide=at(1765,3)
 axis(l,r,y);q('X',477,124,59,1,W)
 for(const [x,name] of [[x0,'0'],[476,R`\tfrac12`],[x1,'1']] as const)q(name,x,697,54,1,W)
 const mid=476,dot=at(1782,1.42)
 box(x0,415,x1,y,C,.64*guide)
 line(x0,415,x1,415,C,guide,6)
 g.line([mid,y,mid,212],K,8,guide,true,true)
 q(R`\tfrac12`,560,218,55,at(1783),K)
 line(x0,415,x1,415,W,at(1795,3),6,1-at(1805))
 const vis=at(1847,1.25)
 word('Impulse function',m,420,60,span(1825.89,1839),W)
 q(cum,m,118,59,at(1851,2.14),W)
 axis(dl,dr,y,'x',vis)
 const left=1160,right=1672,height1=370,bx=(left+right)/2
 const j1=at(1867.6,8),j2=at(1881,2.6),j3=at(1890.4,9.2)
 const lo=y-height1/4,hi=lo-height1/2
 line(dl,y,left,y,C,at(1864,2.45),7)
 line(left,y,bx,lo,C,j1,7)
 line(bx,lo,bx,hi,K,j2,5,1,true)
 g.dot(bx,lo,11,C,j2,true);g.dot(bx,lo,6,P.bg,j2,true);g.dot(bx,hi,11,K,j2,true)
 line(bx,hi,right,y-height1,C,j3,7)
 line(right,y-height1,dr,y-height1,C,at(1900.14),7)
 q(R`\tfrac12`,bx,699,54,vis)
 q('1',right,693,52,vis)
 q('0',left,693,52,vis)
 for(const [v,k,p] of [[lo,R`\tfrac14`,j1],[hi,R`\tfrac34`,j2],[y-height1,'1',j3]] as const)q(k,1001,v,46,1,L,p)
 q(R`\tfrac12`,1508,405,57,1,K,j2)
}
