import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core'
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:F,pink:H,purple:V}=P
const R=String.raw
export function studio(g:Stage,b:Clock){
 const at=(s:number,d=1)=>onAt(b,Math.round(60*s),Math.round(60*d))
 const span=(s:number,e:number,d=.7)=>at(s,d)-at(e,d)
 const m=(f:string,x:number,y:number,s=0,n=65,col:string=W,d=1.9,a=1)=>{
  const u=at(s,d)
  if(u*a>0)g.tex(f.replaceAll('@',String.fromCharCode(92)),x,y,n,'formula',{a:a*clamp(6*u),write:u,color:col})
 }
 const txt=(f:string,x:number,y:number,s=0,c:string=W,n=54,a=1)=>g.text(f,x,y,n,'anchor',{color:c,a:a*at(s,.75)})
 const l=(x:number,y:number,z:number,w:number,s=0,c:string=L,r=4,a=1,d=1,arrow=false)=>{
   const u=at(s,d)
   g.line([x,y,mix(x,z,u),mix(y,w,u)],c,r,a*clamp(6*u),arrow,true)
 }
 const rect=(x:number,y:number,w:number,h:number,c:string,a=1)=>g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{fill:c,a})
 const graph=(x:number,y:number,w:number,h:number,f:(q:number)=>number,s=0,c:string=C)=>{
  const v=at(s,2.1)
  const points=Array.from({length:101},(_,i)=>[x+w*i*v/100,y-h*f(i*v/100)] as Point)
  g.poly([[x,y],...points,[x+w*v,y]],{fill:c,a:.29*v})
  g.path(points,c,5,v,true)
 }
 const mark=(x:number,y:number,c:string,s=0,a=1,h=67)=>{
  let u=at(s,.7)
  l(x,y+14,x,y-h,s,c,6,a,.65);g.dot(x,y-h*u,14,c,a*u,true)
 }
 const high=(x:number,y:number,w:number,s:number,e:number,c:string=K)=>l(x-w/2,y,x+w/2,y,s,c,5,1-at(e),.82)
 const bulb=(x:number,y:number,r:number,on:number,a=1)=>{
  g.dot(x,y,r,W,a,true);g.dot(x,y,r-5,P.bg,a,true);g.dot(x,y,r-5,K,a*on,true)
  rect(x-.45*r,y+r*.77,r*.9,.42*r,W,a)
  const wire:Point[]=[[-.23,.91],[-.32,-.21],[-.1,.05],[.09,-.19],[.3,.05],[.21,.91]]
  g.path(wire.map(([u,v])=>[x+r*u,y+r*v] as Point),P.bg,5,a*on,true)
  for(let i=0;i<3;i++)rect(x-.39*r,y+r*(1.24+.16*i),r*.78,.09*r,L,a)
 }
 return {m,txt,l,rect,graph,mark,high,bulb,span,at}
}
export function paint(g:Stage,b:Clock,id:string){
 const {at,span,m,l,rect,txt,mark,high,graph,bulb}=studio(g,b)
 const t=b.frame/60
 const axis=(y:number)=>l(190,y,1735,y,0,W,4,1,1,true)
 const series=[279,387,651,735,1126,1396,1447,1611]
 const pk='P(k,@tau)',pmf=pk+'=@frac{(@lambda@tau)^k}{k!}e^{-@lambda@tau}'
 if(t<103){
  txt('Poisson process',960,168,0,W,74)
  axis(468)
  series.forEach((x,i)=>mark(x,468,C,24+i*.53))
  m('t',1788,468)
  for(const [x,s] of [[651,58],[1396,67]])rect(x-61,338,122,217,G,span(s,75)*.33)
  if(t>=74){
   txt('Bernoulli',960,730,75,G)
   for(let i=0;i<=32;i++)l(190+47*i,521,190+47*i,561,81+(i%4)*1.1,L,3)
   rect(190+9*47,527,47,34,K,at(86.5))
   rect(190+20*47,527,47,34,C,at(91.4))
   m('@delta',190+9.5*47,618,95,50,K)
  }
  return
 }
 if(t<198){
  const x=330+368*at(138,3)-393*at(149,2)
  axis(327);series.forEach(v=>mark(v,327,C))
  rect(x,212,491,133,G,.35)
  m('@tau',x+245,148,0,67,G)
  rect(1197,212,473,133,K,.35*at(151))
  m(pk,530,520,108,74)
  m('@tau@ @mathrm{fixed}',1295,520,123,61,G)
  m('@sum_{k=0}^{@infty}P(k,@tau)=1',949,734,129,62,W,2.43)
  high(566,605,200,177,189)
  return
 }
 if(t<343){
  const u=at(238,2.5)
  l(267,264,1653,264,0,W)
  rect(267,217,mix(400,77,u),47,K)
  m('@delta',mix(467,305,u),148,0,60,K)
  for(let i=1;i<18;i++)l(267+i*77,214,267+i*77,279,244+.34*i,G,3)
  for(let x of [459,767,1306])mark(x,214,C,262+x*.003,1,47)
  const a=1-at(278)
  m('P(1,@delta)@approx @lambda@delta',713,395,201,66,C,2,a)
  m('P(0,@delta)@approx 1-@lambda@delta',713,564,207,66,G,2,a)
  m('P(N_@delta@ge2)@approx0',713,731,214,66,W,2,a)
  m('O(@delta^2)',1423,557,222,75,K,2.4,a)
  l(1183,357,1183,779,219,L,4,a)
  m('@tau',954,332,277,58,G)
  m('@frac{@tau}{@delta}',573,543,285,72,G)
  m('@cdot @lambda@delta',847,543,289,72,C)
  m('=@lambda@tau',1222,543,297,72,K)
  high(1400,602,99,305,314,G)
  m('@lambda',841,727,315,66,C)
  txt('per unit time',1126,727,317)
  return
 }
 if(t<443){
  m(pmf,960,187,0,78,C)
  m('E[N_@tau]=@lambda@tau',566,433,0,68)
  m('@mathrm{var}(N_@tau)=@lambda@tau',1324,433,344,68,G)
  high(955,311,893,368,374)
  m('k=0,1,2,@ldots',955,592,377,57,K)
  l(380,795,1540,795,382)
  for(let i=0;i<32;i++)mark(396+i*36,795,G,385+.099*i+(i%2?23:0),1,47)
  return
 }
 const exp='@operatorname{Exp}(@lambda)'
 if(t<515||t>=617){
  axis(282)
  m('0',194,348,0,51)
  mark(718,282,C,454);mark(1453,282,G,488)
  m('T_1',449,168,456,69,C);m('T_2',1084,168,491,69,G)
  if(t<515){
   m(exp,462,440,461,70,C)
   m(exp,1088,440,496,70,G)
   high(719,332,77,468,480)
   l(459,516,733,645,502,W,4,1,1.5);l(1090,516,807,645,503.4,W,4,1,1.3)
   txt('Independent',772,712,504.7,K,58)
  }else{
   m('Y_2=T_1+T_2',968,421,618,70,K)
   m('Y_k',345,635,647,65,C)
   m('f_{Y_k}(y)=@frac{@lambda^k y^{k-1}e^{-@lambda y}}{(k-1)!}',939,635,650,65,W,2.4)
   m('y@ge0',1554,635,667,58,G)
   txt('Erlang',358,753,654,C)
   m('@lambda,k',826,818,692,53,K)
   txt('parameters',1131,817,695.42,W,48)
  }
  return
 }
 bulb(417,268,115,1)
 l(178,577,833,577,518)
 rect(178,534,347,41,C,at(536))
 m('0',178,643,520,55);m('t',525,647,537,58,C)
 l(525,566,808,566,545,K,9)
 bulb(1436,268,115,1,at(561))
 l(1125,577,1740,577,562)
 l(1125,566,1408,566,568,K,9)
 m(exp,608,774,578,59,K)
 m(exp,1356,774,582,59,K)
 m('=',979,774,590,72)
}
