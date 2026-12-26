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
 const {m,l,txt,rect,mark,high,graph,bulb,at,span}=studio(g,b)
 const t=b.frame/60
 const x=(h:number)=>247+270*h
 const fish=(u:number,y:number,r:number,c:string,a=1)=>{
  const p:Point[]=Array.from({length:55},(_,i)=>[u+r*Math.cos(i*Math.PI/27),y+.53*r*Math.sin(i*Math.PI/27)])
  g.poly(p,{fill:c,a})
  g.poly([[u-r*.68,y],[u-r*1.52,y-r*.47],[u-r*1.52,y+r*.47]],{fill:c,a})
  g.dot(u+.64*r,y-.1*r,.112*r,P.bg,a,true)
  g.path([[u+.33*r,y-.37*r],[u+.22*r,y],[u+.34*r,y+.36*r]],P.bg,3,a,true)
 }
 const axis=(y:number,s=0,a=1)=>{
  l(x(0),y,x(5.3),y,s,L,4,a,1.6,true)
  for(let n of [0,2,5]){
   const k=n===5?Math.max(s,861):s
   l(x(n),y-19,x(n),y+19,k,W,4,a)
   m(String(n),x(n),y+71,k,54,W,1,a)
  }
 }
 const exp='@operatorname{Exp}(@lambda)'
 if(t<750){
  txt('Poisson',960,206,0,W,81)
  fish(899+76*at(721.7,2.3),499,146,C,at(721.36))
  l(1101,375,1462,116,725,L,6);l(1102,373,1102,444,726,K,4)
  m('@lambda',961,742,730,65,G)
  return
 }
 if(t<1223){
  const a=1-at(862)
  const axisY=241
  if(t<1297){
   axis(axisY,748)
   rect(x(0),205,x(2)-x(0),34,C,at(760,1.5))
   fish(x(1.27),149,49,C,span(766,797))
   m('@lambda=0.6',1324,123,756,63,G,1.7,a)
  }
  if(t<859){
   axis(525,777,a*(1-at(802)))
   rect(x(0),488,x(2)-x(0),34,C,span(779,802))
   rect(x(2),488,x(3.74)-x(2),34,G,span(781,802))
   fish(x(3.74),427,53,G,span(782,802))
   m('N_2=0',518,128,798,63,K)
   m('P(0,2)',662,462,812,68,C)
   m('=e^{-0.6@cdot2}',1015,462,824.9,66,W,2.42)
   m('P(T_1>2)',632,684,834,65,G)
   m('=@int_2^@infty',958,684,841.8,66,W,2.38)
   m('f_{T_1}(t)@,dt',1264,684,845.4,66,W,2.44)
   high(1022,557,294,853,858)
   return
  }
  if(t<984){
   m('N_2=0',518,132,868,61,C)
   rect(x(2),205,x(5)-x(2),34,G,at(876,2))
   fish(x(3.3),141,56,G,at(878))
   fish(x(4.6),141,47,G,span(890,900))
   l(x(3.3),203,x(3.3),310,895,K,5)
   m('T_1',x(3.3),363,895,55,K)
   m('P(2<T_1<5)',575,482,921,65,G,2.25)
   m('=@int_2^5 f_{T_1}(t)@,dt',1233,482,930,65,W,2.42)
   m('P(0,2)',659,718,941,70,C)
   m('[1-P(0,3)]',1050,718,949.9,70,G,2.42)
   high(1087,784,213,954,962);high(1042,784,395,963,977)
   return
  }
  if(t<1075){
   fish(x(3.18),135,48,G,span(992,997))
   fish(x(.59),135,48,C,at(998));fish(x(1.53),135,48,C,at(999))
   m('N_2@ge2',1240,125,1004,67,K)
   m('@sum_{k=2}^{@infty}',364,481,1009,68,C,2.4)
   m('P(k,2)',657,481,1014,68,C)
   m('=1-P(0,2)-',1115,481,1036,63,W,2.4)
   m('P(1,2)',1519,481,1041.6,63)
   high(401,611,154,1025,1035)
   l(x(1.53),189,x(1.53),288,1054,G,6)
   m('Y_2',x(1.53),346,1056,53,G)
   m('P(Y_2@le 2)',960,745,1071.3,71,G,2.49)
   return
  }
  m('E[@text{number of fish}]',510,447,1084,55)
  rect(x(2),205,x(3.72)-x(2),34,G,at(1114,1.7))
  fish(x(3.72),135,48,G,at(1152))
  m('=0.6@cdot2+',990,447,1126,64,C,2.42)
  m('P(0,2)',1295,447,1164,64,G,2.38)
  m('@cdot1',1499,447,1176.6,64,G,1.9)
  m('E[@text{time}]',510,700,1181,55)
  m('=2+',893,700,1193,63,C)
  m('P(0,2)@cdot',1145,700,1196.2,63,G,2.3)
  m('@frac1{0.6}',1426,700,1219.5,64,G,2.44)
  return
 }
 if(t<1297){
  l(190,315,1742,315,0,W,4,1,1,true)
  rect(190,282,895,32,C,at(1225,1.7))
  m('0',190,391,0,52)
  m('4',1085,391,1229,54,C)
  m('N_4=0',642,169,1231,71,C)
  l(1085,297,1607,297,1234,K,14)
  fish(1607,202,53,K,at(1236))
  m(exp,1357,158,1265,63,G,2.46)
  m('E[@text{remaining time}]',623,620,1249,61)
  m('=@frac{1}{@lambda}',1128,620,1285.7,75,G)
  m('=@frac{1}{0.6}',1436,620,1288.4,75,K,2.47)
  return
 }
 if(t<1596){
   const p=[397,621,773,1012,1125,1558],u=(i:number)=>[0,1,1,0,0,1][i],yy=[163,379,601]
   const labels=['@lambda_1','@lambda_2','@lambda_1+@lambda_2']
   yy.forEach((y,j)=>{
    l(315,y,1704,y,[1316,1319,1295][j],L,4,1,1.48,true)
    m(labels[j],165,y,[1317,1320,1428.4][j],j==2?47:61,[C,G,K][j])
   })
   for(let i=0;i<p.length;i++){
    const x=p[i],j=u(i),y=yy[j],s=1323+i*.57,c=j?G:C
    mark(x,y,c,s)
    l(x,y+13,x,562,1330+i*.88,L,2,span(1329,1381)*.74)
    const unknown=i===1||i===4
    mark(x,601,c,1331+i*.88,unknown?1-at(1432):1)
    if(unknown)mark(x,601,W,1432)
    if(unknown)rect(x-30,42,60,554,K,.19*span(i===1?1541:1546,1562))
   }
   for(const [v,s,c] of [[316,1351,C],[948,1358,K]] as const)
    for(const y of yy)rect(v,y-121,235,142,c,.2*span(s+(y===601?10:0),1381))
   for(const y of yy)rect(1490,y-108,96,130,K,.27*span(1392,1429))
   for(let i=0;i<3;i++)
    m([labels[0]+'@delta',labels[1]+'@delta','(@lambda_1+@lambda_2)@delta'][i],1326,yy[i]-79,[1394,1398,1411][i],48,[C,G,K][i],2.3,1-at(1431))
   for(const [i,s] of [[1,1436],[4,1504]]){
    const x=p[i]
    l(x,643,x,709,s,K,4,span(s,1590),.65)
    m('P(@text{1st})=@frac{@lambda_1}{@lambda_1+@lambda_2}',x,784,s===1436?1462:1516,54,C,2.22,1-at(1591))
   }
   for(let i=0;i<2;i++){
    const x=p[i===0?1:4],a=at(i?1522:1481)
    g.dot(x,678,37,K,a,true);g.dot(x,678,28,P.bg,a,true);g.dot(x,678,25,K,a,true)
   }
   txt('Independent',1482,760,1563,G,49)
   return
 }
 if(t<2023){
   const xs=[998,653,1465],cols=[C,G,K],names=['X','Y','Z']
   const start=[1946,1888,2015]
   const end=[1954,1892,2030]
   for(let i=0;i<3;i++){
    const y=138+172*i,off=at(start[i],1.4),al=1-at(end[i],1.7)
    const s=1626+i*3.25,x=xs[i],c=cols[i]
    bulb(mix(524+i*444,149,at(1624,2)),mix(328,y,at(1624,2)),mix(103,47,at(1624,2)),1-off,(1-at(end[i]+2))*at(1602+i*.54))
    const base=254+399*(i!==1?at(1891,2):0)+345*(i===2?at(1953,1.7):0)
    l(base,y,x,y,s,c,8,al,2.43)
    mark(x,y,c,s+2,al,48)
    m(names[i],(254+x)/2,y-63,1641+i*1.33,57,c,1,al*(1-at(1840)))
    l(x,y,1714,y,1693+i*5,L,3,al*.7,2)
    for(let j=0;j<2;j++)mark(x+(1714-x)*(.38+j*.51),y,c,1695+i*5+j*2,al*.72,35)
   }
   m('@operatorname{Exp}(@lambda)',960,616,1593,57,C,1,1-at(1627))
   m('E[@max(X,Y,Z)]',960,719,1661.9,78,W,2.33,1-at(1740))
   l(254,601,1465,601,1741,W,3)
   for(const [x,s] of [[254,1742],[653,1748],[998,1750],[1465,1753]])l(x,562,x,630,s,W,4)
   for(let i=0;i<3;i++){
    const x=[254,653,998][i],w=[399,345,467][i],c=[G,C,K][i]
    rect(x,574,w,26,c,at([1748,1751,1753.7][i],1.7))
    const rate=['3@lambda','2@lambda','@lambda'][i],s=[1830,1931,1976][i]
    m(rate,x+w/2,514,s,60,c,1.9,1-at(s+7))
    m('@frac1{'+rate+'}',x+w/2,742,[1842,1943.8,1981][i],66,c,2.38)
    if(i>0)m('+',x,742,[1936,1980][i-1],65)
   }
   return
 }
 const q=[451,699,889,1175,1263,1540]
 for(let i=0;i<3;i++){
  const y=213+i*187
  l(321,y,1714,y,0,L,4,1,1,true)
  m(['@lambda','@lambda p','@lambda(1-p)'][i],168,y,[0,2115,2144][i],51,[W,C,G][i])
 }
 for(let i=0;i<q.length;i++){
  const j=[1,2,2,1,2,1][i],x=q[i],s=2047+i*3.88,c=j===1?C:G
  mark(x,213,W,2039+i)
  l(x,219,x,212+j*187-65,s,c,3,1-at(2076))
  mark(x,213+j*187,c,s+.97)
 }
 m('p',883,774,2049,67,C,1.9,1-at(2076));m('1-p',1189,774,2053,67,G,1.9,1-at(2076))
 rect(1116,102,114,330,K,.2*at(2079))
 m('@lambda@delta',672,771,2086,73,W,1.9,1-at(2156))
 m('@cdot p',833,771,2091,70,C,1.9,1-at(2156))
 m('=(@lambda p)@delta',1218,771,2105,72,K,2.46,1-at(2156))
 txt('Thinning out',1182,765,2158,G,56)
 high(555,471,417,2154,2162,C)
}
