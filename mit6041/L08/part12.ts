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
 // Shape follows the two humps on the OCW transparency. The abscissa is a drawing coordinate.
 const f=(v:number)=>225*bell((v-.19)/.121)+365*bell((v-.81)/.094)+36
 const dots=[.11,.22,.39,.54,.68,.8,.92]
 const pmf=(l:number,r:number,y:number,p:number,a:number)=>{
  dots.forEach((u,i)=>{let x=mix(l,r,u),h=f(u)*clamp(2*p-i/6)
   line(x,y,x,y-h,G,1,8,a);g.dot(x,y-h,13,G,clamp(10*p)*a,true)})
 }
 if(t<101.9){
  axis(287,1540,464)
  const widen=at(31.85,2.2)
  for(const [i,x] of dots.entries())g.dot(287+1253*x,464,12,G,at(22.16+.22*i,.68)*(1-widen),true)
  line(355,464,1480,464,C,widen,16)
  word('Continuous random variables',960,251,70,at(31.85,1.2),C)
  word('Discrete',440,603,55,at(52.7),G)
  g.line([622,603,936,603],W,4,at(58.3),true,true)
  word('Continuous',1174,603,55,at(61),C)
  q(R`F_X(x)`,697,753,62,at(87),K)
  word('Normal',1174,753,56,at(98.6),W)
  return
 }
 if(t<218.3){
  const slide=at(195,6),l=846-527*slide,r=1636-96*slide,y=434
  axis(l,r,y)
  const a=1-slide,px=mix(l,r,.37)
  g.path(arc(366,426,237,258,at(118.65,1.8)),C,5,a,true)
  q(R`\Omega`,368,104,68,at(119),W,a)
  g.poly(arc(418,465,113,90),{fill:G,a:at(169.08,2)*a})
  g.dot(420,455,15,K,at(122)*a,true);q(R`\omega`,419,395,56,at(123),W,a)
  g.bezier([439,449],[718,223],[911,327],[px,421],K,{t:at(125.9,3.1),a,st:5,arrow:true,main:true})
  q('X',762,209,69,at(129),C,a)
  g.dot(px,y,14,K,at(130.5)*a,true);q(R`X(\omega)`,px,323,56,at(131),K,a)
  const x=mix(l,r,.23),z=mix(l,r,.55)
  line(x,y,z,y,G,at(159.8,1.46),14)
  q('a',x,y+67,58,at(160),G);q('b',z,y+67,58,at(160.8),G)
  q(R`P(a\le X\le b)`,1235,717,69,at(163,2.15),W,1-slide)
  q(R`P(\{\omega:a\le X(\omega)\le b\})`,521,775,54,at(181.9,2.16),G,a)
  return
 }
 if(t<303.8){
  axis(319,1540,639)
  const spread=at(259.3,5.2)
  pmf(319,1540,639,at(225,7),1-spread)
  q('p_X(x)',668,126,69,at(221),G,1-spread)
  q(R`\sum_x p_X(x)=1`,1299,126,62,at(234,2.36),W,1-spread)
  area(f,319,1540,639,0,1,C,.69*spread)
  graph(f,319,1540,639,C,spread)
  for(const [s,u] of [[281,.3],[284,.8]]){
   const x=319+1221*u;line(x,639,x,639-f(u),K,at(s,.78),10,1-at(288))
  }
  q('f_X(x)',960,123,78,at(290.81,1.71),C)
  return
 }
 const y=646,l=132,r=842,scale=(u:number)=>mix(l,r,u),mid=1382
 const prob=R`P(a\le X\le b)`,integral=R`\int_a^b f_X(x)\,dx`
 if(t<824.4){
  area(f,l,r,y,0,1,C,.35)
  if(t<464){
   const p=at(346,2),a=.083,z=.335
   for(const [u,s,e] of [[.5,315,319],[.83,319.8,324]])area(f,l,r,y,u-.047,u+.047,K,span(s,e))
   const rect=span(378,389,1.74)
   area(f,l,r,y,a,mix(a,z,at(349,3)),K,1-rect)
   box(scale(a),y-235,scale(z),y,K,rect)
   q('a',scale(a),722,54,p,K);q('b',scale(z),722,54,p,K)
   q(prob,mid,151,68,at(343,1.7))
   q('='+integral,mid,341,64,at(352,2.48),C)
   q(R`(b-a)f_X(a)`,mid,577,58,1,K,rect)
   q(R`\sum_{x\in[a,b]}`,1200,619,61,at(417,2.45),G)
   q(R`p_X(x)`,1480,619,61,at(423.5,2.48),G)
   under(1200,750,222,439,446);under(1280,463,160,444,447)
   under(1480,685,169,447,452)
   g.path(sample(f,l,r,y),C,6,1-rect,true)
   line(scale(a),y-235,scale(z),y-235,K,1,6,rect)
  }else if(t<594.7){
   const dz=.43*(1-at(481,3.41)),a=.27
   area(f,l,r,y,a,a+dz,K,1);line(scale(a),y,scale(a),y-f(a),K,1,6)
   q('a',scale(a),721,54,1,K);q('b',scale(a+dz),721,54,1,K,1-at(481,.9))
   q(prob+'='+integral,mid,135,49)
   q('P(X=a)',mid,308,62,at(472,1.86))
   q(R`=\int_a^a f_X(x)\,dx`,1335,458,57,at(484,2.45),C)
   q('=0',1639,458,64,at(493,1.33),K)
   q(R`f_X(x)\ge0`,mid,635,62,at(543,2.34),G)
   q(R`\int_{-\infty}^{\infty} f_X(x)\,dx=1`,mid,784,51,at(579,2.35))
   area(f,l,r,y,0,at(569.9,3.6),G,.57*at(568))
   graph(f,l,r,y)
  }else if(t<752.8){
   const x=.79,z=x+.118-.079*at(648,3),a=at(613),d=at(617)
   line(scale(x),y,scale(x),y+20,K,a);line(scale(z),y,scale(z),y+20,K,d)
   q('x',scale(x)-14,718,50,a,K)
   q(R`x+\delta`,scale(z)+47,797,46,d,K)
   const rect=at(657,3)
   area(f,l,r,y,x,mix(x,z,at(639.7,3)),K,1-rect)
   box(scale(x),y-f(x),scale(z),y,K,rect)
   graph(f,l,r,y)
   line(l,y-f(x),scale(x),y-f(x),W,at(665),3,1,true)
   q(R`P(x\le X\le x+\delta)`,mid,141,62,at(623,2))
   q(R`=\int_x^{x+\delta} f_X(t)\,dt`,mid,319,61,at(632.9,2.3),C)
   q(R`\approx \delta\cdot f_X(x)`,mid,493,60,at(675.49,2.2),K)
   q(R`\frac{P(x\le X\le x+\delta)}{\delta}\approx f_X(x)`,mid,678,53,at(698.5,2.5))
   under(mid,754,606,719.76,726.8)
  }else{
   graph(f,l,r,y)
   const e=at(784,2),h=at(793,1.5)
   for(const [x,z,p,label] of [[.14,.34,e,'A'],[.68,.88,h,'B']] as const){
    area(f,l,r,y,x,mix(x,z,p),x<.5?G:K)
    q(label,scale((x+z)/2),712,60,p,x<.5?G:K)
   }
   q(R`P(X\in B)=\int_B f_X(x)\,dx`,mid,257,57,at(768,2.19),W,1-at(781))
   q(R`P(X\in A\cup B)`,mid,264,63,at(787,2))
   q(R`=\int_A f_X(x)\,dx`,mid,459,61,at(796,1.5),G)
   q(R`+\int_B f_X(x)\,dx`,mid,644,61,at(797.9,1.53),K)
  }
  axis(l,r,y);q('f_X(x)',376,123,59,1,C)
  return
 }
 const E=R`\mathrm E[X]`
 area(f,l,r,y,0,1,C,.84);graph(f,l,r,y)
 axis(l,r,y)
 q('f_X(x)',384,139,61,1,C)
 // Centroid from the exact polygon that fills the curve.
 let mass=0,moment=0
 for(let j=0;j<120;j++){
  const left=f(j/120),right=f((j+1)/120)
  mass+=left+right;moment+=(j*(left+right)+(left+2*right)/3)/120
 }
 const cx=scale(moment/mass)
 g.poly([[cx,y],[cx-42,y+66],[cx+42,y+66]],{fill:K,a:at(866)})
 q(E,cx,y+135,57,at(868),K)
 line(cx,y,cx,y-f(moment/mass),K,at(872),4)
 q(E+R`=\sum_x x\,p_X(x)`,mid,133,60,at(835,2.38),G,1-at(916))
 q(E+R`=\int_{-\infty}^{\infty}x f_X(x)\,dx`,mid,mix(347,140,at(917,1.5)),54,at(850,2.12),C)
 q(R`\frac{X_1+\cdots+X_n}{n}`,mid,575,64,at(892,2),W,1-at(915))
 q(R`\longrightarrow \mathrm E[X]`,mid,756,62,at(900),K,1-at(915))
 q(R`\mathrm E[g(X)]=\int_{-\infty}^\infty g(x)f_X(x)\,dx`,mid,325,50,at(940.7,2.51))
 q(R`\mathrm{var}(X)=\int_{-\infty}^\infty(x-\mathrm E[X])^2 f_X(x)\,dx`,mid,527,46,at(972.55,2.5))
 q(R`=\mathrm E[X^2]-`,1230,729,60,at(988.6,2.45),K)
 q(R`\mathrm E[X]^2`,1516,729,60,at(992.1,2.5),K)
}
