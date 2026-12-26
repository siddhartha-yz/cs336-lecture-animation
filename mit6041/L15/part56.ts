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
 const {m,l,txt,rect,mark,high,at,span}=studio(g,b)
 const t=b.frame/60
 const bus=(x:number,y:number,s:number,c:string,people=false,a=1)=>{
  const w=a*at(s,.94)
  g.poly([[x-129,y-86],[x+92,y-86],[x+130,y-29],[x+130,y+35],[x-129,y+35]],{fill:c,a:w})
  for(let j=0;j<4;j++){
   const z=x-121+j*52
   rect(z,y-73,45,52,P.bg,w)
   if(people){
    g.dot(z+22,y-55,11,K,w,true)
    rect(z+10,y-39,25,18,K,w)
   }
  }
  g.poly([[x+88,y-72],[x+91,y-72],[x+119,y-24],[x+88,y-24]],{fill:P.bg,a:w})
  for(let z of [x-85,x+81]){
   g.dot(z,y+34,27,P.bg,w,true)
   g.dot(z,y+34,18,L,w,true)
   g.dot(z,y+34,8,P.bg,w,true)
  }
  rect(x-129,y+3,259,7,W,w)
  rect(x+112,y-11,18,10,K,w)
 }
 const interval=(x:number,z:number,y:number,c:string,s:number,a=1)=>rect(x,y-33,(z-x)*at(s,1.65),33,c,a)
 if(t<2516){
  const start=557,stop=1492,mid=1045
  const h=406
  const back=at(2426,4)
  const arr=[142,259,463,start,stop,1586,1786]
  const film=span(2421,2438)
  l(106,h,1825,h,0,L,4,1,1,true)
  for(const x of arr)mark(x,h,W,0,1-film)
  for(let j=0;j<7;j++){
   const x=mix(197+j*253,1715-j*253,back),v=j%3===1||j===3
   const y=h-82+(j-3)*80*4*back*(1-back)
   g.dot(x,y,34,v?K:C,film,true)
   m(v?'T':'H',x,y,0,46,P.bg,1,film)
  }
  const a=1-at(2328),p=1-film
  bus(start,211,2178,C,false,p)
  bus(stop,211,2181,G,false,p)
  m('@lambda=4/@mathrm{hr}',516,662,2189,65,C,2,a)
  m('E[T]=15@ @mathrm{min}',1334,662,2198.9,63,G,2.42,a)
  const shades=span(2233,2257)
  for(let x of [963,1127]){
   g.dot(x,151,67,W,shades,true);g.dot(x,151,60,P.bg,shades,true)
   l(x-33,152,x-8,129,2233,L,5,shades)
  }
  l(1028,139,1062,139,2233,W,7,shades)
  m('t',mid,275,2236,65,K,1.6,p)
  l(mid,298,mid,450,2237,K,6,p)
  interval(start,mid,h,C,2244,p)
  interval(mid,stop,h,G,2281,p)
  m('12',805,492,2254,62,C,1.6,a)
  m('11',1259,492,2284,62,G,1.6,a)
  m('12+11=23',1012,789,2294,63,W,2,a)
  const k=1-at(2505)
  high(1025,519,936,2476,2486,K)
  m('T_1',1269,490,2364,58,G,1.35,p)
  m("T_1'",803,490,2367,58,C,1.35,p)
  m('T_1@sim @operatorname{Exp}(@lambda)',1384,613,2384,57,G,2.4,k)
  m('E[T_1]=15',1376,744,2395,57,G,2.3,k)
  m("T_1'@sim @operatorname{Exp}(@lambda)",585,613,2451,57,C,2.4,k)
  m("E[T_1']=15",599,744,2466,57,C,2.2,k)
  m("E[T_1'+T_1]=30",960,94,2479.9,62,K,2.47,k)
  m('15@quad @mathrm{or}@quad30@,?',959,696,2508,80)
  return
 }
 if(t<2692){
  let v=[222,574,719,1222,1339,1698],x=v[2]
  l(130,389,1812,389,0,W,4,1,1,true)
  const a=1-at(2583)
  for(let i=0;i<v.length;i++){
   mark(v[i],389,i===2?G:C,0)
   m(['100','101','102','@cdots','110','@cdots'][i],v[i],252,2533+1.45*i,51,W,1,a)
  }
  bus(x,120,2550,G,false,a)
  interval(x,v[3],389,G,2559,a)
  m('E[T]=@frac{1}{@lambda}',959,612,2571,70,W,2.4,a)
  const u=at(2584)
  for(let i=0;i<5;i++)rect(v[i],394,v[i+1]-v[i]-4,75,[C,G,K,G,C][i],u)
  l(1035,195,1035,377,2582,K,5,u,1.4,true)
  m('t',1035,143,2582,67,K)
  high(970,490,490,2589,2610)
  high(1280,490,111,2594,2606)
  txt('Bus',464,691,2638,C,54,1-at(2664))
  txt('Time',1410,691,2642,K,54,1-at(2664))
  txt('Renewal process',953,701,2680,G,60)
  return
 }
 if(t<2841){
  const values=[5,5,10,5,10],p=41,y=340
  let x=240
  l(x-85,y,1782,y,0,L,4)
  for(let i=0;i<5;i++){
   const k=values[i],w=k*p,c=k===10?G:C,s=2700+1.65*i
   mark(x,y,W,s,1,23)
   m(String(k),x+w/2,212,s+.65,63,c,.9)

   x+=w
  }
  mark(x,y,W,2709,1,23)
  m('E[T]=7.5',960,413,2725,67,W,2.45)
  rect(379,509,646,46,G,at(2744,1.6))
  rect(1029,509,323,46,C,at(2746,1.6))
  m('10',705,532,2745,39,P.bg)
  m('5',1190,532,2747,39,P.bg)
  high(702,572,646,2763,2768,G)
  high(1191,572,323,2770,2775,C)
  m('@frac{2}{3}',489,696,2749,67,G)
  m('@frac{1}{3}',1045,696,2758,67,C)
  m('@cdot10+',691,696,2776,67,G,2.34)
  m('@cdot5',1194,696,2786,64,C)
  m('@ne 7.5',1472,696,2794,66,W,2.37,1-at(2803))
  m('>7.5',1472,696,2804,66,K)
  return
 }
 if(t<2891){
  txt('Family',522,256,0,C,60);txt('Person',1393,256,2844,G,60)
  const family=(x:number,n:number,s:number,c:string)=>{
   for(let j=0;j<n;j++){
    const u=x+(j%3-1)*118,y=j<3?453:587
    g.dot(u,y,42,c,at(s+.13*j),true)
   }
   m(String(n),x,757,s+.6,75,c)
  }
  family(522,4,2843,C);family(1393,6,2847,G)
  high(1392,332,223,2874,2889,K)
  return
 }
 if(t<2934){
  for(let j=0;j<4;j++)bus(343+j*407,421,j?2896+j*.41:0,C,false,j===1?1-at(2913):1)
  bus(750,421,2913,G,true)
  txt('Bus',660,134,2899,C,60)
  txt('Passenger',1301,134,2905,K,60)
  high(750,526,256,2915,2934)
  for(let i=0;i<4;i++)l(683+i*52,653,683+i*52,491,2918+i*.32,K,4,1-at(2924),1,true)
  return
 }
 const chips=[[0,0],[-.61,.13],[.16,.59],[.04,-.62],[.38,-.24],[-.39,-.38],[.64,.24],[-.28,.54]]
 const cookie=(x:number,y:number,r:number,p:number,s:number)=>{
  g.dot(x,y,r,K,at(s),true)
  for(let i=0;i<p;i++)g.dot(x+chips[i][0]*r,y+chips[i][1]*r,.103*r,P.bg,at(s+.11*i),true)
 }
 const x=959,y=440
 cookie(x,y,292,8,2933)
 txt('Cookie',401,558,2946,K,58)
 l(501,523,695,463,2946.4,K,4)
 txt('Chocolate chip',1503,302,2948,G,58)
 const u=x+.38*292,v=y-.24*292
 l(1313,332,u+29,v,2949,G,4)
 g.dot(u,v,43,G,at(2951),true);g.dot(u,v,29,P.bg,at(2951),true)
 high(400,611,200,2956,2967,K);high(1503,358,365,2957,2967,G)
}
