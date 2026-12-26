import {Stage,Clock,PALETTE as P,onAt,mix,clamp,texBounds,type Point} from '../../studio/core'
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:H,purple:V}=P
const pi=Math.PI
const tx=(s:string)=>s.replaceAll('@','\\')
export function paint(g:Stage,b:Clock,id:string){
 const t=b.frame/60,at=(s:number,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60))
 const span=(s:number,e:number,d=.75)=>at(s,d)*(1-at(e,d))
 function q(s:string,x:number,y:number,n=62,start=0,c:string=W,a=1,d=1.68,align:'center'|'left'|'right'='center'){
  const w=at(start,d)
  if(w*a>0)g.tex(tx(s),x,y,n,'formula',{align,a:a*clamp(6*w),color:c,write:w})
 }
 function row(y:number,z:[string,number,string?,number?][],n=63,x=960,a=1){
  const widths=z.map(([s])=>texBounds(tx(s),0,0,n,'left')[2])
  let u=x-(widths.reduce((m,v)=>m+v,0)+17*(z.length-1))/2
  z.forEach(([s,start,c,d],i)=>{q(s,u,y,n,start,c,a,d,'left');u+=widths[i]+17})
 }
 function word(s:string,x:number,y:number,n=54,start=0,c:string=W,a=1){
  g.text(s,x,y,n,'anchor',{a:a*at(start,.75),color:c,align:'center'})
 }
 function line(x:number,y:number,u:number,v:number,c:string=L,start=0,w=4,a=1,d=1,arrow=false){
  const p=at(start,d);g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,a*clamp(p*8),arrow,true)
 }
 const B=P.bg
 function arc(x:number,y:number,rx:number,ry:number,c:string,s=0,a=1,d=1.3,w=5,angle=0){
  const p=at(s,d),u=Math.cos(angle),v=Math.sin(angle)
  if(a*p>0)g.path(Array.from({length:85},(_,i)=>{const z=pi*(2*p*i/84-.5),h=rx*Math.cos(z),k=ry*Math.sin(z);return [x+h*u-k*v,y+k*u+h*v]}),c,w,a,true)
 }
 function node(x:number,y:number,v:string,c:string=C,s=0,r=64,f=0,a=1){
  const o=a*at(s,.74)
  g.dot(x,y,r,c,o,true);q(v,x,y,Math.round(r*(v.length>2?.64:1.03)),0,B,o)
  if(f)arc(x,y,r+12,r+12,K,0,f*o,1,5)
 }
 // Parallel reverse transitions take distinct lanes. The tip stops on the rim.
 function edge(x:number,y:number,u:number,v:number,c:string=W,s=0,r=64,lane=0,a=1,d=1.45,w=5){
  const h=Math.hypot(u-x,v-y),dx=(u-x)/h,dy=(v-y)/h,k=Math.sqrt(r*r-lane*lane)+7
  line(x+dx*k+dy*lane,y+dy*k-dx*lane,u-dx*k+dy*lane,v-dy*k-dx*lane,c,s,w,a,d,true)
 }
 function loop(x:number,y:number,c:string,s=0,r=64,dir=-pi/2,a=1,d=1.44,w=5){
  const p=at(s,d),u=Math.cos(dir),v=Math.sin(dir),f=(t:number):Point=>{
   const z=pi*(1.33+1.34*t),h=r*(1.19+.79*Math.cos(z)),k=r*.82*Math.sin(z)
   return [x+h*u-k*v,y+k*u+h*v]}
  if(p*a>0){const pts=Array.from({length:55},(_,i)=>f(p*i/54));g.path(pts,c,w,a,true)
    const [xx,yy]=f(p*.91),[uu,vv]=f(p);g.line([xx,yy,uu,vv],c,w,a,true,true)}
 }
 function bar(x:number,y:number,dx:number,s:number,e=5000,c:string=K,d=1.6){
  line(x-dx,y,x+dx,y,c,s,5,1-at(e,.7),d)
 }
 function rectangle(x:number,y:number,w:number,h:number,c:string,a=1){
   g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{fill:c,a})
 }
 function graph(s:number){
  const r=60
  node(575,120,'1',G,s,r,span(801,807)+span(841,845)+span(966,976))
  node(1369,120,'2',V,s,r)
  node(960,344,'3',C,s,r,span(769,778)+span(836,841)+span(889,904))
  node(728,585,'i',K,s,r,span(851,856));node(1478,585,'j',H,s,r)
  edge(960,344,575,120,G,777,r);edge(960,344,1369,120,V,781,r)
  edge(960,344,728,585,K,784,r);loop(960,344,C,787,r,0)
  q('p_{31}',829,136,59,810,G)
  q('p_{3i}',713,403,59,845,K)
  bar(829,191,59,814,820);bar(829,191,59,838,845)
  bar(713,458,58,850,856)
 }
 function trajectories(x:number,y:number,u:number,v:number,s:number,o=1){
  for(let j=0;j<4;j++){
   const p=at(s+j*2.8,2.5)
   if(p*o>0)g.path(Array.from({length:71},(_,k)=>{
    const h=p*k/70,z=Math.sin(pi*h)
    return [mix(x,u,h),mix(y,v,h)+.77*z*((j-1.5)*45+26*Math.sin(4*pi*h+j)+10*Math.sin((9-j)*pi*h))]
   }),[G,K,V,H][j],4,o,true)
  }
 }
 function definition(y:number){
  row(y,[['r_{ij}(n)=',1249,C],['P(',1240],['X_n=j',1243,G],['@mid',1244],['X_0=i',1244.5,K],[')',1246]],66)
 }
 function recursion(y:number,first=false){
  if(first)row(y,[['r_{ij}(n)=',1778,C],['@sum_{k=1}^{m}',1783],['p_{ik}@cdot',1787,K],['r_{kj}(n-1)',1792,G,2.15]],60)
  else row(y,[['r_{ij}(n)=',1593,C],['@sum_{k=1}^{m}',1595],['r_{ik}(n-1)@cdot',1599,G],['p_{kj}',1603,K]],60)
 }
 if(t<730){
   q('X_n',1192,345,104,688,C)
   node(1192,534,'j',C,0,75)
   node(694,534,'i',C,712,75);q('X_0',694,345,104,712,C)
   edge(694,534,1192,534,W,716,75)
   q('n',944,459,64,718,K)
   word('State',960,167,64,0,W,1-at(699))
   bar(1192,427,85,702,708)
 }else if(t<981){
   graph(0)
   row(768,[['n=',754],['0,1,2,@ldots',758,K]],68,960,1-at(776))
   row(769,[['p_{ij}',810,C],['=P(',820],['X_{n+1}=j',828,G],['@mid',828],['X_n=i',829,K],[')',830]],61,960,1-at(913))
   bar(1317,826,105,865,883,K)
   if(t>=914){
     row(769,[['P(',914],['X_{n+1}=j',916,G],['@mid',918],['X_n=i',918,K],[',@ X_{n-1},@ldots,X_0',922,L,2.5],[')',925],['=p_{ij}',932,C]],58)
     bar(1121,831,207,924,940,L,2.5)
     bar(815,831,92,940,949,K)
     bar(1121,831,207,949,960,L)
     bar(1510,831,88,961,978,C)
   }
 }else if(t<1010){
   graph(0)
   row(769,[['p_{ij}',0,C],['=P(' ,0],['X_{n+1}=j',0,G],['@mid',0],['X_n=i',0,K],[')',0]],62)
   bar(1262,831,130,984,1003)
 }else if(t<1107){
   const show=span(1034,1049)+at(1069)
   g.dot(879,407,42,C,1,true)
   function flight(offset:number,s:number,a:number,x:number,y:number){
    const p=at(s,2.25)
    if(p*a>0)g.path(Array.from({length:90},(_,j)=>{const u=mix(x,y,j*p/89);return [879+700*u,407+u*(313*u+offset)]}),G,5,a,true)
   }
   flight(-402,1024,1,0,1);flight(19,1026,1-at(1035),0,1)
   flight(-402,1056,span(1055,1075),-.51,0)
   g.dot(522,693,36,V,span(1055,1075),true)
   line(922,383,1205,220,K,1034,7,show,1.5,true)
   word('Position',879,548,58,0,C)
   word('Velocity',1190,126,58,0,K,show)
   q('?',1671,464,90,1026,K,1-at(1035))
   bar(879,611,134,1049,1054,C);bar(879,611,134,1070,1080,C)
   bar(1190,185,134,1071,1080,K)
   word('State',360,413,65,1081)
   line(487,408,808,408,W,1083,4,1,1.2,true)
 }else if(t<1165){
   graph(0)
   row(768,[['2',1136,C],['@not@longrightarrow',1139,H],['5',1140,G]],68,960,span(1136,1147))
   row(768,[['p_{ij}=P(',1149,C],['X_{n+1}=j',1151,G],['@mid',1152],['X_n=i',1153,K],[')',1154]],61,960)
   bar(829,191,63,1115,1123);bar(713,458,63,1156,1161)
 }else if(t<1222){
   graph(0)
   row(764,[['X_0=3',1179,C],['@longrightarrow',1184],['X_{10}=?',1186,K]],66)
   bar(1233,834,144,1197,1212,K)
 }else if(t<1277){
   node(402,418,'i',K,0,80);node(1518,418,'j',G,1232,80)
   trajectories(487,417,1433,417,1227)
   q('n',960,185,73,1228)
   definition(714)
   bar(564,795,98,1261,1275,C,2)
 }else if(t<1335){
   definition(162)
   q('r_{ij}',459,429,74,1280,C,1,2.5)
   q('(0)',590,429,74,1285,C,1,2.45)
   row(429,[['=1',1291],['@quad i=j',1293,G]],68,862)
   row(561,[['=0',1296],['@quad i@ne j',1298,H]],68,862)
   line(1143,336,1143,616,L,1304,3,1,2)
   row(429,[['r_{ij}(1)',1306,C],['=',1323],['p_{ij}',1326,K]],68,1436)
   bar(1436,518,202,1330,5000,K,2.8)
 }else if(t<1656||t>=1697&&t<1799){
   const first=t>=1697,mid=first?732:1160,left=272,right=1648
   const s=first?1709:1356,center=353,r=57
   const y=[131,353,575],o=first?1:at(1350)
   const old=first?0:1-at(1350)
   row(179,[['r_{ij}(1)=',0,C],['p_{ij}',0,K]],68,960,old)
   row(435,[['r_{ij}(n)=',1342,C],['?',1345,K]],68,960,old)
   node(left,center,'i',C,0,r,0,o)
   node(right,center,'j',V,first?1731:0,r,0,o)
   for(let j=0;j<3;j++){
    const yy=y[j],h=[s+2,s+9,s+6][j],name=['1','k','m'][j]
    if(first&&j===1){q('@vdots',mid,center,65,1717,L);continue}
    const focus=j===0?span(1394,1442)+span(1498,1514)+span(1551,1564):j===2?span(1448,1458)+span(1479,1485):0
    node(mid,yy,name,first?K:G,h,r,focus,o)
    edge(left,center,mid,yy,first?K:G,h+1,r)
    edge(mid,yy,right,center,first?G:K,first?1732:h+2,r)
   }
   q('@vdots',mid,238,49,1365,L,first?0:1);q('@vdots',mid,465,49,1365,L,first?0:1)
   if(!first){
    q('0',left,100,56,1360,C);q('n-1',mid-209,106,56,1362,G,1-at(1390));q('n',right,100,56,1367,V)
    trajectories(336,337,1096,146,1406)
    q('r_{i1}(n-1)',680,102,52,1430,G)
    q('p_{1j}',1460,137,54,1401,K)
    q('r_{im}(n-1)',680,568,52,1446,G);q('p_{mj}',1460,572,54,1453,K)
    q('r_{ik}(n-1)',810,406,45,1465,G);q('p_{kj}',1407,405,47,1465,K)
    bar(678,150,132,1438,1442,G);bar(1460,193,65,1559,1567,K)
    row(761,[['r_{i1}(n-1)@cdot',1503,G],['p_{1j}',1526,K]],67,960,1-at(1591))
    bar(1148,829,65,1544,1552);bar(1148,829,65,1571,1587)
    recursion(753)
    q('@forall i,j',1614,754,52,1618,V)
   }else{
    q('p_{i1}',462,141,56,1714,K);q('p_{im}',462,578,56,1720,K)
    line(809,623,1583,623,W,1739,4,1,2.45)
    for(const x of [809,1583])line(x,606,x,642,W,1739,4)
    q('n-1',1196,679,56,1740,G)
    trajectories(792,148,1586,337,1742)
    trajectories(792,559,1586,370,1746)
    q('r_{1j}(n-1)',1227,78,52,1768,G)
    q('r_{mj}(n-1)',1266,571,52,1774,G)
    recursion(777,true)
   }
 }else if(t<1697){
   recursion(181)
   node(390,473,'i',K,0,67);node(1518,473,'j',G,0,67)
   edge(390,473,1518,473,G,1665,67)
   q('P(X_0=i)',390,325,56,1661,K);q('r_{ij}(n)',960,370,56,1667,C)
   row(732,[['P(X_n=j)=',1675],['@sum_{i=1}^{m}',1679],['P(X_0=i)@cdot',1683,K],['r_{ij}(n)',1686,C]],64)
 }else{
   recursion(214)
   recursion(623,true)
   bar(960,362,474,1800,1816,G)
   bar(960,772,474,1818,1832,K)
 }

}
