import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,type Point} from '../../studio/core'
const {white:W,cyan:C,green:G,gold:K,coral:F,pink:H,gloss:L,bg:B}=P, R=String.raw
const ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`
const pi=R`\pi`, rho=R`\rho`, ij=ink('i',C), jj=ink('j',G)
const rec=R`r_{ij}(n)=\sum_k r_{ik}(n-1)\,p_{kj}`,bal=R`\pi_j=\sum_k\pi_k\,p_{kj}`
type Piece=[string,number?,string?,number?]
export function paint(g:Stage,b:Clock,id:string){
 const t=b.frame/60,at=(s:number,d=.88)=>onAt(b,Math.round(60*s),Math.round(60*d))
 const span=(s:number,e:number,d=.68)=>at(s,d)-at(e,d)
 function M(f:string,x:number,y:number,n=68,s=0,c:string=W,d=1.25,a=1){
  const q=at(s,d)
  g.tex(f,x,y,n,'formula',{color:c,a:a*clamp(q*6),write:q})
 }
 function row(x:number,y:number,n:number,parts:Piece[],a=1){
  if(!parts.some(([,s=0])=>s<=t))return
  let u=x
  for(const [f,s=0,c=W,d=1.24] of parts){
   const w=measureTex(f,n).width
   M(f,u+w/2,y,n,s,c,d,a); u+=w+17
  }
 }
 function T(v:string,x:number,y:number,s=0,c:string=W,n=51,a=1){
  g.text(v,x,y,n,'anchor',{color:c,a:at(s,.7)*a,align:'center'})
 }
 function line(x:number,y:number,u:number,v:number,s=0,c:string=L,w=5,d=.95,a=1,arrow=false,dash=false){
  const h=at(s,d)
  g.line([x,y,mix(x,u,h),mix(y,v,h)],c,w,a*clamp(h*5),arrow,true,dash)
 }
 function under(x:number,y:number,w:number,s:number,e:number,c:string=K){
  line(x-w/2,y,x+w/2,y,s,c,6,.74,1-at(e))
 }
 function oval(x:number,y:number,w:number,h:number,s:number,c:string=K,d=1.25,a=1){
  const q=at(s,d)
  if(q<=0)return
  g.path(Array.from({length:85},(_,i)=>[x+w*Math.sin(i*q*Math.PI/42),y-h*Math.cos(i*q*Math.PI/42)]),c,5,a,true)
 }
 function node(p:Point,label:string,s=0,c:string=C,r=54,a=1){
  const q=at(s,.62)*a
  g.dot(...p,r,c,q,true)
  if(label) M(label,...p,r*(label.length>1?.61:1.03),0,B,1,q)
 }
 function arc(p:Point,z:Point,s=0,c:string=W,h=0,r=54,d=.8,a=1,w=5){
  const [x,y]=p,[u,v]=z,l=Math.hypot(v-y,u-x),m=(u-x)/l,n=(v-y)/l
  const pt=(j:number,k:number):Point=>[x+m*j-n*k,y+n*j+m*k]
  const k=Math.atan2(3*h,l)
  const i=(r+7)*Math.cos(k),j=(r+7)*Math.sin(k)
  const q=at(s,d)
  if(q>0)g.bezier(pt(i,j),pt(l/3,h),pt(2*l/3,h),pt(l-i,j),c,{st:w,t:q,a:a*clamp(q*6),arrow:true,main:true})
 }
 function loop(p:Point,s=0,c:string=W,angle=-Math.PI/2,r=54,a=1,d=1.1,w=5){
  const u=Math.cos(angle),v=Math.sin(angle)
  const pt=(x:number,y:number):Point=>[p[0]+r*(x*u-y*v),p[1]+r*(x*v+y*u)]
  const q=at(s,d)
  if(q>0)g.bezier(pt(.91,-.68),pt(3.8,-2.2),pt(3.8,2.2),pt(.91,.68),c,{st:w,t:q,a:a*clamp(q*5),arrow:true,main:true})
 }
 function bar(x:number,y:number,w:number,h:number,c:string,a=1){
  g.poly([[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],{fill:c,a})
 }
 function two(s=0,a=1){
  const U:Point=[650,208],V:Point=[1270,208]
  node(U,'1',s,C,66,a);node(V,'2',s,G,66,a)
  arc(U,V,s,W,-101,66,.83,a);arc(V,U,s,W,-101,66,.83,a)
  loop(U,s,W,Math.PI,66,a);loop(V,s,W,0,66,a)
  for(const [v,x,y] of [[5,357,208],[5,960,67],[2,960,350],[8,1563,208]])M('0.'+v,x,y,53,0,W,1,a*at(s,.82))
 }
 // 3 1124 long_run
 // 3 1149 limit
 // 3 1172 initial
 if(t<1217){
  node([390,310],'i',0,C,70)
  node([1530,310],'j',0,G,70)
  arc([390,310],[1530,310],1127,W,0,70,2.3)
  M('0',390,456,62,1131,C)
  M('n',1530,456,62,1133,G)
  M('r_{ij}(n)',960,177,78,1135,W,2.1)
  M(R`\Pr(X_n=j\mid X_0=i)`,960,438,67,1149,W,2.3)
  row(454,688,77,[[R`\lim_{n\to\infty}`,1163],['r_{ij}(n)',1153,C],[R`\stackrel{?}{=}`,1156.4],[R`\pi_j`,1160,G]])
  under(415,542,121,1176,1182,C)
  under(1540,532,111,1184,1188,K)
  under(415,542,121,1189,1193,C)
  under(966,529,651,1195,1205,G)
  return
 }
 // 3 1217 classes
 // 3 1240 single
 // 3 1259 not_periodic
 if(t<1276){
  const left=1-at(1240,1.4)
  const q:Point[]=[[321,245],[606,245],[606,518],[321,518],[1253,245],[1538,245],[1396,518]]
  q.forEach((p,i)=>node(p,i===0?'i':i===5?'j':'',0,i<4?C:G,53,i<4?left:1))
  q.forEach((p,i)=>arc(p,q[i===3?0:i===6?4:i+1],0,W,i===4?-41:0,53,.88,i<4?left:1))
  arc(q[5],q[4],0,W,-41,53)
  loop(q[6],0,W,0,53)
  oval(463,382,323,258,1218,C,1.4,left)
  oval(1395,382,323,258,1220,G)
  M(R`r_{ij}(n)=0`,463,755,68,1227,C,1.6,left)
  M(R`\pi_j>0`,1395,755,68,1231,G,1.38,1-at(1239))
  T('One recurrent class',537,237,1241,G,58)
  under(536,301,456,1251,1256,G)
  T('Not periodic',537,454,1260,K,58)
  for(let j=0;j<6;j++){
   const x=321+88*j,s=1266+j*.62
   if(j%2)bar(x,722,38,115*at(s,.55),C,1-at(1272))
   else g.dot(x,722,11,G,span(s,1272),true)
  }
  return
 }
 // 3 1276 theorem
 // 3 1309 intuition
 if(t<1319){
  T('One recurrent class',556,230,0,G,63)
  T('Not periodic',1400,230,0,K,63)
  M(R`r_{ij}(n)\longrightarrow\pi_j`,960,489,85,1281,C,2.34)
  M(R`n\to\infty`,960,671,62,1286)
  under(556,302,510,1290,1296,G)
  under(1400,302,310,1292,1296,K)
  under(745,569,236,1313,1318)
  return
 }
 // 3 1319 coupling
 // 3 1350 same_law
 // 3 1371 memory
 if(t<1388){
  const u=[277,201,355,215,402,339,280,418],v=[626,679,524,638,531,604,545,418]
  const tm=[0,1324,1326,1327.4,1329,1331,1336,1339.25]
  const X=(j:number)=>185+j*140
  ;[u,v].forEach((ys,k)=>{
   const c=k?G:C
   ys.forEach((y,j)=>{
    if(j)line(X(j-1),ys[j-1],X(j),y,tm[j],c,6,1.12)
    g.dot(X(j),y,18,c,at(j?tm[j]+.76:k?1322:0,.55),true)
   })
   M(k?"i'":'i',109,ys[0],68,1322+k*.5,c)
  })
  g.dot(X(7),418,24,K,at(1340),true)
  line(X(7),455,X(7),755,1341,K,3,1.4,1,false,true)
  line(119,755,1791,755,1319,W,4,1.6,1,true)
  M('n',1814,755,53,1321)
  for(let i=-1;i<=1;i++){
   const z=418+i*153
   line(X(7)+24,418,1485,z,1351+.2*i,K,6,1.55)
   for(let j=-1;j<=1;j+=2){
    line(1485,z,1724,z+j*52,1354+.12*i,W,4,1.36)
    g.dot(1724,z+j*52,12,W,at(1355.1),true)
   }
  }
  T('Same distribution',1468,108,1355,K,53)
  under(181,342,125,1370,1375,C)
  under(181,711,125,1370,1375,G)
  oval(X(7),418,65,65,1375,K,1.1,1-at(1381))
  return
 }
 // 3 1388 recursion
 // 3 1409 both_limits
 if(t<1444){
  const a=at(1401,1.5)
  M('r_{ij}(n)',468,164,75)
  M('=',710,164,75,1392)
  M(R`\sum_k r_{ik}(n-1)\,p_{kj}`,1153,164,75,1395,W,2.34)
  T('Steady state',960,440,1389,G,59,1-a)
  M(R`n\to\infty`,235,421,54,1405,K)
  line(468,268,468,552,1408,C,6,1.8,1,true)
  M(R`\pi_j`,468,681,83,1412,C)
  M('=',710,681,75,1415)
  M(R`\sum_k`,903,681,76,1416)
  M(R`n-1\to\infty`,1090,352,57,1420,K,1.9)
  under(1120,253,264,1424,1432,G)
  line(1080,416,1080,552,1425,G,6,1.5,1,true)
  M(R`\pi_k\cdot`,1080,681,78,1432,G)
  M('p_{kj}',1265,681,70,1436)
  under(940,827,989,1440,1443)
  return
 }
 // 3 1444 singular
 // 3 1482 normalization
 if(t<1516){
  M(bal,960,138,73)
  M(R`j=1,\ldots,10`,960,301,58,1451,C,1.73)
  T('10 equations',467,480,1453,C,57)
  M(R`\pi_1,\ldots,\pi_{10}`,1431,480,67,1456,G,1.87)
  T('Singular',467,665,1463,F,58,1-at(1483))
  M(R`\pi_1=\cdots=\pi_{10}=0`,1431,665,58,1468,F,2.27,1-at(1483))
  M(R`\sum_j\pi_j=1`,960,689,76,1490,K,2.35)
  under(960,820,404,1495,1501)
  return
 }
 // 4 1516 balance
 if(t<1538){
  M(bal,960,254,79)
  M(R`\sum_j\pi_j=1`,960,558,74,0,K)
  T('Balance equations',960,777,1524,C,61)
  under(960,385,508,1524,1532,C)
  return
 }
 // 4 1538 coin
 if(t<1555){
  g.dot(406,359,152,K,1,true)
  oval(406,359,134,134,0,B)
  M('H',406,359,137,0,B)
  M(R`\Pr(H)=\tfrac12`,1080,359,81,1543,W,2.13)
  T('Long-run frequency',769,654,1550,K,56)
  M(R`\tfrac12`,1294,654,73,1551,K)
  return
 }
 // 4 1555 frequency
 if(t<1609){
  M(R`\pi_j`,960,135,97,0,G)
  M(R`\Pr(X_n=j)`,960,307,70,1559,W,1.84)
  T('Frequency of visits',960,454,1565,G,55)
  const yy=[656,578,656,742,742,656,578,578,742,656,742,656,656,578,656]
  yy.forEach((y,j)=>{if(j)line(64+112*j,yy[j-1],176+112*j,y,1569+j*.75,L,4,.7)})
  yy.forEach((y,j)=>{
   const x=176+112*j,s=1569+j*.75
   const h=y===656
   node([x,y],h?'j':'',s+.38,h?G:C,h?37:21)
  })
  under(961,373,330,1585,1591,G)
  under(961,518,481,1591,1596,G)
  return
 }
 // 4 1609 incoming
 // 4 1645 first
 // 4 1684 product
 // 4 1702 accounting
 // 4 1723 sum
 // 4 1744 equivalence
 if(t<1795){
  const j:Point=[917,428],p:Point[]=[[241,142],[241,428],[241,725]]
  node(j,'j',0,G,68)
  p.forEach((pt,i)=>{
   node(pt,['1','2','m'][i],1613+.23*i,C,53)
   arc(pt,j,1614+.59*i,W,0,68,1.14)
   line(988,428,1488,pt[1],1618+.31*i,L,4,1,1,true)
   arc(pt,j,1730+1.27*i,C,0,68,.98,1-at(1742),9)
  })
  M(R`\vdots`,242,569,53,1616)
  loop(j,1627,K,-Math.PI/2,67,1,2.42,6)
  M(R`\pi_jp_{jj}`,1110,193,50,1630.5,K,2.28)
  M(R`\pi_1`,244,256,58,1647,C)
  M('p_{1j}',582,190,56,1655,C)
  arc(p[0],j,1657,C,0,68,1.67,1-at(1674),9)
  under(242,303,103,1661,1664);under(581,233,125,1665,1672)
  row(1271,69,59,[['1'+R`\to j:`,1678],['\\pi_1',1686,C],['p_{1j}',1690,G]])
  under(1565,122,206,1696,1701,K)
  row(1271,814,59,[[R`k\to l:`,1706],[R`\pi_kp_{kl}`,1718,K,1.52]],1-at(1740))
  M(R`\pi_2p_{2j}`,513,375,49,1731,C)
  M(R`\pi_mp_{mj}`,512,697,49,1733,C)
  M(R`\sum_k\pi_kp_{kj}`,1039,729,65,1738.9,W,2.23)
  M(R`\pi_j=`,737,729,65,1752,G,1.52)
  under(719,805,119,1763,1768,G)
  under(1039,842,365,1768,1773,C)
  under(719,805,119,1774,1778,G)
  p.forEach((pt,i)=>arc(pt,j,1779+.67*i,C,0,68,1.1,1-at(1784),8))
  return
 }
 // 4 1795 chain
 // 4 1807 first_balance
 // 4 1836 second_balance
 // 4 1862 dependent
 // 4 1891 solution
 if(t<1917){
  two()
  const U:Point=[650,208],V:Point=[1270,208]
  row(246,465,62,[[R`\pi_1`,1808,C,1.86],['=',1812],[R`\pi_1\cdot`,1816,C,2.18],['0.5+',1820,W,2.02],[R`\pi_2\cdot`,1831,G,1.94],['0.2',1834]])
  row(246,581,62,[[R`\pi_2`,1838,G,2.25],['=',1842],[R`\pi_1\cdot`,1846,C,1.7],['0.5+',1849,W,1.9],[R`\pi_2\cdot`,1853,G,1.8],['0.8',1855.6]])
  loop(U,1818,C,Math.PI,66,1-at(1827),1.26,8)
  arc(V,U,1828,G,-101,66,1.2,1-at(1836),8)
  arc(U,V,1848,C,-101,66,1.2,1-at(1852),8)
  loop(V,1854,G,0,66,1-at(1859),1.4,8)
  row(411,693,59,[[R`0.5\,\pi_1`,1868,C,2.15],['=',1870],[R`0.2\,\pi_2`,1871,G,2.19]])
  under(653,742,465,1874,1884)
  M(R`\pi_1+\pi_2=1`,646,802,60,1893,K,2.31)
  line(1049,595,1219,595,1898,K,5,1,1,true)
  M(R`\pi_1=\frac27`,1505,506,69,1901.5,C,2.29)
  M(R`\pi_2=\frac57`,1505,740,69,1905,G,2.3)
  return
 }
 // 4 1917 jumping
 // 4 1943 probabilities
 // 4 1981 assumptions
 two()
 const U:Point=[650,208],V:Point=[1270,208]
 arc(U,V,1922,K,-101,66,1,1-at(1926),9)
 arc(V,U,1934,K,-101,66,1,1-at(1937),9)
 arc(U,V,1938,K,-101,66,1,1-at(1942),9)
 const a=1-at(1982)
 M(R`\pi_1=\tfrac27`,621,470,70,0,C,1,a)
 M(R`\pi_2=\tfrac57`,1300,470,70,0,G,1,a)
 M(R`\Pr(X_{10^{12}}=1)\approx\tfrac27`,957,624,62,1952,W,2.23,a)
 M(R`\Pr(X_{2\cdot10^{12}}=1)\approx\tfrac27`,957,765,62,1960,W,2.3,a)
 under(1195,830,179,1966,1973)
 T('One recurrent class',962,532,1985,C,56)
 T('Not periodic',962,710,1989,G,56)
 loop(U,2003,K,Math.PI,66,1-at(2011),1.4,8)
 loop(V,2005,K,0,66,1-at(2011),1.4,8)

}
