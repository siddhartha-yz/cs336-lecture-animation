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
 const m=1408,y=649,l=128,r=863,c=(l+r)/2
 const std=R`\frac{1}{\sqrt{2\pi}}e^{-x^2/2}`
 const general=R`\frac{1}{\sigma\sqrt{2\pi}}e^{-(x-\mu)^2/(2\sigma^2)}`
 const normal=R`N(\mu,\sigma^2)`,unit=R`N(0,1)`
 const f=(center=.5,scale=1,height=323)=>(u:number)=>height*bell((u-center)*8/scale)/scale
 function normalPlot(center=.5,scale=1,h=323,a=1,ink:string=C){
  const fn=f(center,scale,h)
  area(fn,l,r,y,0,1,ink,.74*a)
  graph(fn,l,r,y,ink,1,a)
  line(mix(l,r,center),y,mix(l,r,center),y-h/scale,W,1,3,a,true)
  axis(l,r,y,'x',a)
 }
 const e=R`\mathrm E`,v=R`\mathrm{var}`
 if(t<2033.2){
  const slide=at(1964,6),dx=443*(1-slide)
  const curve=f()
  area(curve,l+dx,r+dx,y,0,1,C,.72)
  graph(curve,l+dx,r+dx,y,C)
  axis(l+dx,r+dx,y)
  word('Gaussian',388+dx,175,65,at(1937.9),W)
  word('Normal',692+dx,175,65,at(1940),K)
  q(R`X_1+\cdots+X_n`,m,392,78,at(1972.9,2.53),G)
  word('Independent',m,245,54,at(1977),W)
  word('Noise',m,526,58,span(1996.94,2010),K)
  const special=at(2022,2)
  word('Bernoulli',m,527,53,special,G)
  word('Binomial',m,665,57,at(2024.7),K)
  return
 }
 if(t<2181.7){
  const exp=at(2057,2.34),width=164,norm=at(2149,3.7),base=at(2043,1.72)
  const u=(z:number)=>((z-.5)*4.5)**2/2
  const g0=(z:number)=>width*u(z)
  const f0=(z:number)=>width*bell((z-.5)*4.5)
  const f1=(z:number)=>mix(f0(z),f0(z)/Math.sqrt(2*pi),norm)
  const polar=span(2140,2147.4,1.4)
  const fade=1-polar
  axis(l,r,y,'x',fade)
  graph(g0,l,r,y,G,at(2048.5,3.87),fade)
  area(f1,l,r,y,0,1,C,.77*exp*fade)
  graph(f1,l,r,y,C,exp,fade)
  q(R`x^2/2`,c,169,64,base,G,fade)
  q('0',c,724,51,1,W,fade)
  const move=at(2069,8)*.48,ix=mix(l,r,.5+move)
  line(ix,y,ix,y-Math.max(g0(.5+move),f0(.5+move)),W,at(2064),3,1-at(2093),true)
  g.dot(ix,y-f0(.5+move),10,K,span(2064,2093),true)
  g.dot(ix,y-g0(.5+move),10,G,span(2063,2093),true)
  q('1',c-52,y-width-42,48,1,K,span(2065,2069))
  // The two identical factors give a radially symmetric surface.
  if(polar>0){
   const rotation=.24*at(2142,3.9)
   const iso=(x:number,z:number):Point=>[c+84*(x*Math.cos(rotation)+z*Math.sin(rotation)),593+46*(z*Math.cos(rotation)-x*Math.sin(rotation))-327*bell(x)*bell(z)]
   for(let k=0;k<=24;k++){
    const z=-3+k*.25,pts:Point[]=Array.from({length:62},(_,i)=>iso(-3+6*i/61,z))
    g.poly([...pts,[pts[61][0],pts[61][1]+9],[pts[0][0],pts[0][1]+9]],{fill:P.blue,a:.68*polar})
    g.path(pts,C,2,polar,true)
   }
   for(let j=1;j<=5;j++){
    const radius=j*.43*at(2142.4,2.4)
    g.path(arc(c,593-327*bell(radius),84*radius,46*radius),K,3,polar,true)
   }
  }
  q('f_X(x)='+std,m,181,59,1,C)
  under(1627,271,256,2057.3,2094)
  under(1406,271,131,2099.81,2107.3)
  q(R`\int_{-\infty}^{\infty}f_X(x)\,dx=1`,m,399,58,at(2106.52,2.15))
  q(R`e^{-x^2/2}\, e^{-y^2/2}`,m,596,64,at(2139.62,1.79),K,1-at(2148.7))
  q(unit,m,555,61,at(2156.2,1.37),K)
  q(e+'[X]=0',1239,729,55,at(2163.2,1.21))
  q(v+'(X)=1',1556,729,55,at(2173,1.27))
  return
 }
 if(t<2327.7){
  // Same unit on each axis. A narrower exponent means a faster falloff.
  const translated=at(2192,3.5),center=.5+.107*translated,original=.125
  const sigma=1-.34*at(2238.1,6.22)+.34*at(2298,3.15)+.32*at(2316,2.68)
  const width=1-.34*at(2229,4.58)+.34*at(2298,3.15)+.32*at(2316,2.68)
  const tX=mix(l,r,center),a=1-at(2300.8,1.55)
  normalPlot(center,sigma,274)
  q('0',c,702,48,1,L,1-at(2191.28,.65))
  q(R`\mu`,tX,722,63,1,K,translated)
  graph(f(center,1,274),l,r,y,W,1,.78*span(2235,2300))
  function parabola(s:number,color:string,alpha:number){
   const d=original*s*2.12
   const z=(x:number)=>185*((x-center)/(original*s))**2/2
   const end=at(2193,4.8)
   if(alpha>0&&end>0)g.path(sample(z,l,r,y,center-d,center-d+2*d*end),color,5,alpha,true)
  }
  parabola(width,G,a)
  parabola(1,L,span(2230,2298))
  q(R`(x-\mu)^2`,m,175,71,at(2196.41,2.43),G,a)
  line(m-133,232,m+133,232,G,at(2251.05),4,a)
  q(R`2\sigma^2`,m,300,67,at(2253.61,1.9),G,a)
  q(R`e^{-(x-\mu)^2/2}`,m,484,67,at(2202.03,2.3),C,1-at(2228))
  q(R`f_X(x)=`+general,m,467,51,at(2257.65,2.4),C)
  q(e+R`[X]=\mu`,1201,675,54,at(2208.2),K)
  q(v+R`(X)=\sigma^2`,1583,675,53,at(2298.3),K)
  q('X'+R`\sim `+normal,m,182,63,at(2307.02,2.01))
  return
 }
 if(t<2495.1){
  const scale=1+.38*at(2463.81,3.92),center=.5+.18*at(2472.54,3.13)
  normalPlot(center,scale,314)
  graph(f(.5,1,314),l,r,y,L,1,.8*at(2463.81,3.21))
  q(R`X\sim `+normal,c,160,64,1,C)
  q(R`Y=aX+b`,m,151,67,at(2346.53,2.12),G)
  q(e+'[Y] =',1239,334,58,at(2354.32))
  q(R`a\mu`,1431,334,60,at(2366.71,1.58),K)
  q('+b',1554,334,60,at(2368.59,1.5),K)
  q(v+'(Y)=',1232,490,57,at(2371.2))
  q('a^2',1466,490,59,at(2381.41,2),K)
  q(R`\sigma^2`,1539,490,59,at(2383.5,1.92),K)
  q(R`Y\sim N(a\mu+b,a^2\sigma^2)`,m,687,55,at(2407.18,2.43),G)
  under(1230,748,83,2418.71,2423.7)
  return
 }
 function table(cx:number,cy:number,top:number,col:number,p:number,reveal:number){
  // Φ at the entries shown on the lecture's normal table; four places.
  const v=top===1?[[5478,5517,5557,5596,5636],[5871,5910,5948,5987,6026],[6255,6293,6331,6368,6406]]:[[6985,7019,7054,7088,7123],[7324,7357,7389,7422,7454],[7642,7673,7704,7734,7764]]
  const a=148,b=102,u=cx-a*2.5,o=cy-b*1.5
  line(u+a*.5,o-56,u+a*.5,o+3.6*b,L,1,3,p)
  line(u-.5*a,o+b*.5,u+5.5*a,o+b*.5,L,1,3,p)
  for(let j=0;j<5;j++)q('.0'+(j+2),u+(j+1)*a,o,46,1,C,p)
  for(let i=0;i<3;i++){
   const y=o+(i+1)*b
   q('0.'+(top+i),u,y,46,1,G,p)
   for(let j=0;j<5;j++){
    const x=u+(j+1)*a
    if(i==1&&j==col)box(x-70,y-41,x+70,y+41,K,reveal)
    q('.'+v[i][j],x,y,46,1,i===1&&j===col&&reveal>.45?P.bg:W,p)
   }
  }
  line(u-54,o+b*2+35,u+53,o+b*2+35,G,reveal,5)
  line(u+a*(col+1)-47,o+34,u+a*(col+1)+47,o+34,C,reveal,5)
 }
 if(t<2606.1){
  normalPlot(.5,1,299)
  q('f_X(x)='+general,m,171,55,1,C)
  q(R`P(X<3)`,m,348,64,at(2508.76))
  q(R`=\int_{-\infty}^{3}f_X(x)\,dx`,m,511,52,at(2513.05,2.28))
  const p=at(2512.3,3.86),bound=mix(.61,.875,at(2591.36,1.71))
  area(f(.5,1,299),l,r,y,0,bound*p,K,.95)
  q('3',mix(l,r,bound),722,55,at(2516),K)
  q(R`\int_{-\infty}^{\bar x} e^{-x^2/2}\,dx`,m,721,55,at(2528.42,2.42))
  under(1305,826,92,2542.5,2554.73)
  q('X'+R`\sim `+normal,c,159,62,1,W,1-at(2590))
  q('X'+R`\sim `+unit,c,159,62,at(2591.36,1.71),G)
  return
 }
 if(t<2656){
  const fx=f(.5,1,307),end=.5+.63/8
  area(fx,144,803,y,0,1,C,.46)
  graph(fx,144,803,y,C);axis(144,803,y)
  area(fx,144,803,y,0,end*at(2635,3.15),K,.97)
  q('0.63',mix(144,803,end),713,49,at(2635.85),K)
  q(R`P(X<0.63)`,473,116,53,at(2635.91,1.9))
  q('=0.7357',473,240,55,at(2639.6,1.45),K)
  table(1391,485,5,1,1,at(2636.1,1.53))
  q(unit,1391,143,61,at(2652.05,2.31),C)
  return
 }
 const z=R`\frac{X-\mu}{\sigma}`
 if(t<2796.1){
  const move=at(2684.3,1.8),scale=at(2692.2,2.88),score=at(2753,1.47)
  const center=.621-.121*move
  normalPlot(center,1.33-.33*scale,272)
  q(R`X\sim `+normal,c,142,61,1,C,1-score)
  q(R`P(X\le3)`,m,136,66,at(2665,1.7),W,1-at(2679))
  word('Standardization',m,137,58,span(2679.98,2751),K)
  q('Z=',m-157,320,71,at(2683.31),G)
  q(R`X-\mu`,m+48,265,64,at(2684.11,2.27),G)
  line(m-69,310,m+167,310,G,at(2690.81,.84),4)
  q(R`\sigma`,m+48,352,58,at(2691.61),G)
  q(e+'[Z]=0',m,500,57,at(2688.03,1.48),W,1-score)
  q(v+R`(Z)=\frac{\sigma^2}{\sigma^2}=1`,m,664,53,at(2707.3,2.54),W,1-score)
  q(R`Z\sim `+unit,m,801,59,at(2719.2,2),K,1-score)
  q(R`\mu`,mix(l,r,center),725,54,1,K,1-at(2683.55,.67))
  q('0',c,725,54,1,K,move)
  for(let i=1;i<=3;i++){
   let x=c+i*(r-l)/8
   line(x,y-12,x,y+14,K,at(2764+1.6*i))
   q(''+i,x,725,52,at(2764.52+1.6*i),K)
  }
  q('Z=3',m,523,62,at(2775),K)
  q(R`X=\mu+3\sigma`,m,693,60,at(2780),W)
  return
 }
 if(t<2913.4){
  const a=1-at(2863.5,1.3),fx=f(.5,1,281)
  q(R`X\sim N(2,16)`,494,124,62,1,C,a)
  q(R`\sigma=4`,494,244,57,at(2801),W,a)
  axis(144,804,637,'x',a)
  area(fx,144,804,637,0,.53125*at(2804.4,1.89),C,.81*a)
  graph(fx,144,804,637,C,1,a)
  q('3',495,710,58,at(2804.35),K,a)
  q(R`P(X\le3)`,m,107,61,at(2804.2))
  q(R`=P(X-2\le3-2)`,m,241,57,at(2819.6,2))
  q(R`=P\left(\frac{X-2}{4}\le\frac{3-2}{4}\right)`,m,411,55,at(2823.6,2.26))
  q(R`=P(Z\le 0.25)`,m,609,57,at(2854.55,1.34))
  g.path(arc(1344,410,112,93,at(2858.43,2.02)),K,4,at(2858.43),true)
  q(unit,499,118,57,at(2865.49,1.38),G)
  table(536,487,1,3,at(2865.02,1.38),at(2881.48,2.33))
  q('=0.5987',m,767,68,at(2884.54,2.49),K)
  return
 }
 const left=413,right=1504,mid=959
 q('p_X(x)',left,143,67,1,G)
 q('f_X(x)',right,143,67,at(2936.4),C)
 q('F_X(x)',mid,148,63,at(2946.35),W)
 q(e+'[X],'+v+'(X)',mid,297,58,at(2943.39,1.72))
 q(R`\sum`,left,734,80,at(2965.1,1.53),G)
 q(R`\int`,right,734,80,at(2962.98,1.57),C)
 q('p_{X,Y}(x,y)',left,345,56,at(2979.71,1.49),G)
 q(R`p_{X\mid Y}(x\mid y)`,left,519,56,at(2982.7,2.1),G)
 q('f_{X,Y}(x,y)',right,345,56,at(2992.32,2),C)
 q(R`f_{X\mid Y}(x\mid y)`,right,519,56,at(2999.4,2.24),C)
 under(right,217,242,3013.2,3017.93)
}
