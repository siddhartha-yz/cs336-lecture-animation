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
 function dot(x:number,y:number,c:string,s:number,r=40,a=1){g.dot(x,y,r,c,a*at(s,.6),true)}
 function oval(x:number,y:number,w:number,h:number,c:string,s:number,u=5000,d=1.7){arc(x,y,w,h,c,s,1-at(u),d,4)}
 function classes(origin=0){
  const s=(v:number)=>origin?0:v
  for(const [x,y,p] of [[785,150,0],[1195,150,60],[989,303,62]])dot(x,y,C,s(p))
  loop(785,150,C,s(59),40,-2.36);loop(1195,150,C,s(61),40,-.8)
  for(const [x,y,u,v,p,l] of [[785,150,989,303,62,0],[989,303,1195,150,64,0],[785,150,1195,150,62,13],[1195,150,785,150,64,13]])edge(x,y,u,v,C,s(p),40,l)
  dot(780,625,G,s(67));dot(1010,520,G,s(69));dot(1190,625,G,s(70))
  edge(785,150,780,625,G,s(66),40);edge(1195,150,1190,625,G,s(68),40)
  edge(780,625,1010,520,G,s(69),40);edge(1010,520,1190,625,G,s(71),40);edge(1190,625,780,625,G,s(72),40)
  loop(1190,625,G,s(73),40,.45)
  oval(990,601,340,178,G,s(74))
  if(!origin){
    edge(780,625,1010,520,K,76,40,0,1-at(84));edge(1010,520,1190,625,K,78,40,0,1-at(84))
    edge(1190,625,780,625,K,82,40,0,1-at(86));edge(785,150,989,303,K,87,40,0,1-at(91))
    edge(1195,150,1190,625,K,91,40,0,1-at(96));oval(1190,625,54,54,K,93,96)
    line(1330,600,1435,536,W,100,4,1-at(340),2.5)
    word("Not",1592,524,57,102,W,1-at(340));word("periodic",1592,604,57,105,W,1-at(340))
  }
  edge(785,150,430,505,H,s(344),40,0,1,2.6)
  dot(430,505,H,s(347));dot(221,505,H,s(348))
  edge(430,505,221,505,H,s(349),40,16);edge(221,505,430,505,H,s(350),40,16)
  loop(221,505,H,s(351),40,1.8);oval(328,530,212,153,H,s(351.5))
  if(!origin){
   oval(328,530,224,165,K,356,358,.75);oval(990,601,351,189,K,358,361)
   oval(785,150,56,56,K,363,371)
   edge(785,150,780,625,K,367,40,0,1-at(374));edge(785,150,430,505,K,371,40,0,1-at(375))
   oval(990,601,351,189,K,376,401);oval(328,530,224,165,K,401,425)
   const a=1-at(433)
   row(385,[['@pi_j',383,G],['=@sum_k@pi_k p_{kj}',390]],48,1580,a)
   q('@sum_j @pi_j=1',1580,523,49,394,G,a)
   row(179,[['@pi_j',412,H],['=@sum_k@pi_k p_{kj}',416]],48,306,a)
   q('@sum_j @pi_j=1',306,295,49,420,H,a)
   oval(221,505,54,54,K,425,432)
   oval(785,150,0,55,K,434,456)
   edge(785,150,780,625,K,437,40,0,1-at(441));edge(785,150,430,505,K,441,40,0,1-at(446))
   q('?',330,765,60,445,H);q('?',1510,587,60,449,G)
  }
 }
 // Rotary handset and dial. When the line is occupied, lift only the receiver.
 function phone(x:number,y:number,r:number,c:string,s=0,a=1,lift=0){
  a*=at(s)
  const face=(pts:Point[],color:string,dx=0,dy=0)=>g.poly(pts.map(([u,v])=>[x+r*(u+dx),y+r*(v+dy)]),{fill:color,a})
  if(a>0&&r>.5){
    const pts:Point[]=Array.from({length:90},(_,i)=>{const u=i/89,v=pi*u;return [x-r*(84+16*lift*u+(49+lift*25)*Math.sin(v)+6*Math.sin(v*28)),y+r*(42-(108+74*lift)*u+5*Math.cos(v*28))]})
    g.path(pts,c,4,a,true)
  }
  face([[-114,77],[-108,46],[-78,-17],[-78,-48],[-57,-48],[-53,-24],[53,-24],[57,-48],[78,-48],[78,-17],[108,46],[114,77]],c)
  face([[-130,-44],[-125,-80],[-108,-95],[-69,-108],[-32,-112],[32,-112],[69,-108],[108,-95],[125,-80],[130,-44],[69,-44],[65,-63],[46,-72],[-46,-72],[-65,-63],[-69,-44]],c,-16*lift,-74*lift)
  dot(x,y+r*25,B,0,r*44,a);dot(x,y+r*25,c,0,r*18,a)
  for(let j=0;j<10;j++){
   const p=.28+j*.54
   dot(x+r*31*Math.cos(p),y+r*(25-31*Math.sin(p)),W,0,r*6.2,a)
  }
 }
 function wire(x:number,y:number,u:number,z:number,c:string,s:number,d=1.8,a=1,w=5){
  const p=at(s,d)
  if(!p)return
  g.path(Array.from({length:50},(_,j)=>{const v=p*j/49;return [mix(x,u,v),mix(y,z,v)+34*Math.sin(pi*v)]}),c,w,a*clamp(p*7),true)
 }
 if(t<952){
  phone(539,423,1.52,C,0,1,at(932,1.9))
  word('Erlang',1190,328,86,918,G)
  word('Poisson process',1190,461,54,925,W,1-at(940))
  wire(719,452,1470,452,K,942,2.5)
  q('B@;?',1200,622,79,945,K)
  return
 }
 if(t<1022){
  oval(462,422,318,303,W,0)
  const house=(x:number,y:number,r:number,c:string,s:number)=>{
    const a=at(s)
    rectangle(x-r,y,r*2,r*1.25,c,a)
    rectangle(x+.41*r,y-.68*r,.28*r,.69*r,c,a)
    g.poly([[x-1.26*r,y],[x,y-.98*r],[x+1.26*r,y]],{fill:c,a})
    rectangle(x-.65*r,y+.33*r,.4*r,.4*r,B,a)
    rectangle(x+.2*r,y+.33*r,.42*r,.94*r,B,a)
  }
  house(338,367,72,G,955);house(548,315,85,C,956.2);house(471,528,76,K,957.5)
  for(let j=0;j<10;j++){
   const h=(j-4.5)*49
   wire(462+318*Math.sqrt(1-h*h/303**2),422+h,1570,422+h,G,961+j*1.58,2.58)
  }
  q('B',1205,111,75,970,G);bar(1205,164,45,981,985)
  q('=10',1315,111,70,1000,G)
  for(let j=0;j<12;j++)phone(1655,155+49*j,.207,j===0||j===11?H:K,1001+.22*j)
  q('12',1655,75,60,1003,K)
  word('Busy',1785,150,48,1006,H);word('Busy',1785,701,48,1007,H)
  return
 }
 function timeline(y:number,s:number,a=1){
  line(267,y,1661,y,W,s,4,a,1.9,true)
 }
 if(t<1113){
  phone(960,264,1.18,C,0,1,span(1029,1039,1.25))
  timeline(510,1026)
  const a=1-at(1047)
  line(608,510,608,434,K,1031,8,a)
  line(608,434,1312,434,C,1035,7,a,3.85)
  line(1312,434,1312,510,G,1039,8,a)
  word('Start',608,592,52,1030,K,a);word('End',1312,592,52,1040,G,a)
  word('Poisson',470,244,65,1049,C)
  q('@lambda',470,351,71,1072,K)
  for(const [j,x] of [385,480,608,911,1040,1321,1361,1544].entries()){
   line(x,453,x,511,K,1054+.86*j,6,1,.65);dot(x,453,K,1054+.86*j,10)
  }
  bar(961,588,612,1081,1088,K,3.9)
  line(608,428,1312,428,G,1089,7,1,3.82)
  line(608,428,608,453,G,1089,5);line(1312,428,1312,453,G,1093,5)
  q('@mathrm{Exp}(@mu)',1470,238,71,1096,G)
  row(669,[['@mathrm{E}[T]',1100],['=',1101],['@dfrac{1}{@mu}',1102,G]],61)
  return
 }
 if(t<1181){
  phone(388,430,1.26,C,0,1,span(1149,1171,1.32))
  q('@mathrm{Exp}(@mu)',1167,117,68,0,G)
  line(750,640,1660,640,W,0,4,1,1,true);line(750,640,750,160,W,0,4,1,1,true)
  const pts=(f:number,c:string,a:number)=>{
   const v:Point[]=Array.from({length:121},(_,j)=>[750+7*j*f,640-427*Math.exp(-3.6*j*f/120)])
   if(f)g.poly([[750,640],...v,[750+840*f,640]],{fill:c,a})
  }
  pts(1,G,at(1116,4.4));pts(.32,K,span(1118,1125,1.5));pts(.07,H,span(1136,1145,1.25))
  q('15@ @mathrm{s}',812,714,56,1137,H,1-at(1145))
  word('Dial-up',385,662,56,1151,C,1-at(1172))
  line(732,747,1711,747,K,1157,9,1-at(1173),5.1)
  word('Hours',1212,806,49,1163,K,1-at(1173))
  return
 }
 if(t<1241){
  timeline(408,0)
  q('@mathrm{Poisson}(@lambda)',576,157,68,0,C)
  q('@mathrm{Exp}(@mu)',1344,157,68,0,G)
  for(const [j,x] of [339,608,911,1321,1544].entries()){
   line(x,354,x,408,C,1189+j*.7,8);dot(x,354,C,1189+j*.7,12)
  }
  line(608,298,1321,298,G,1193,7,1,3.15)
  word('Discrete time',960,623,60,1202,W,1-at(1222))
  for(let j=0;j<23;j++)line(296+60*j,386,296+60*j,437,W,1227+.24*j,4,1,.44)
  line(896,502,956,502,K,1234,6);line(896,489,896,515,K,1234,5);line(956,489,956,515,K,1234,5)
  q('@delta',926,597,71,1235,K)
  return
 }
 const y=249,x0=124,x1=424,xp=810,xi=1110,xm=1496,xb=1796,r=62
 const states=['0','1','i-1','i','B-1','B'],xs=[x0,x1,xp,xi,xm,xb]
 if(t<1284){
   phone(960,222,1,C,0,1,at(1247))
   for(const [j,x] of xs.entries())node(x,550,states[j],j===5?H:C,1267+j*.56,62)
   q('@cdots',619,550,64,1270);q('@cdots',1305,550,64,1270)
   row(767,[['B',1255,C],['@qquad 10',1258,K],[',@,12',1260,K]],64,960,1-at(1267))
   word('Free',153,706,50,1272,C);word('Busy',1765,706,50,1278,H)
   return
 }
 if(t<1771){
 for(const [j,x] of xs.entries()){
  const focus=[0,span(1370,1406),span(1288,1300)+span(1549,1557),span(1297,1322)+span(1408,1431)+span(1584,1592),0,span(1704,1746)][j]
  node(x,y,states[j],j===5?H:C,0,r,focus)
  loop(x,y,W,j===3?1318:1320,r)
 }
 q('@cdots',619,y,64);q('@cdots',1305,y,64)
 for(let j=0;j<3;j++){
  const x=xs[2*j],u=xs[2*j+1],m=(x+u)/2
  edge(x,y,u,y,G,j===1?1310:1320,r,22);edge(u,y,x,y,K,j===1?1314:1320,r,22)
  q('@lambda@delta',m,y-94,47,[1357,1352,1362][j],G)
  q(['@mu@delta','i@mu@delta','B@mu@delta'][j],m,y+91,47,[1394,1422,1430][j],K)
 }
 const fade=1-at(1324)
 edge(xi,y,xi+224,y,G,1305,r,22,fade)
 edge(xi+224,y,xi,y,K,1320,r,22,fade)
 if(t<1324){
  row(577,[['i-1',1289,C]],78,960,1-at(1296))
  q('i',960,577,75,1298,C)
  q('@longrightarrow i+1',1234,577,68,1307,G);q('i-1@longleftarrow',689,577,68,1313,K)
  loop(960,592,W,1319,69,pi/2)
  return
 }
 if(t<1486){
  q('O(@delta^2)',960,612,80,1334,H,1-at(1339))
  row(611,[['i@to i+1',1340,G],[':@qquad @lambda',1344,C],['@delta',1347,K]],73,960,1-at(1365))
  row(557,[['1@to0',1366,K],[':@quad @mathrm{Exp}(@mu)',1378,W]],63,960,1-at(1407))
  row(744,[['@mathrm{Poisson}(@mu)',1386,C],['@quad@mu@delta',1395,K]],63,960,1-at(1407))
  const x=491
  for(let j=0;j<3;j++){
    const v=499+136*j
    line(x-139,v,x+170,v,W,1408+j*.78,3)
    dot(x+[-32,24,107][j],v,K,1411+j*1.13,16)
    q('@mu@delta',x+299,v,54,1412+j*1.63,K,1,1.25)
    line(x+414,v,1134,632,C,1417+j*.57,4)
  }
  q('i',235,630,67,1408,C)
  q('i@mu@delta',1369,632,78,1422,K)
  bar(1368,702,113,1469,1482)
  return
 }
 const mid=960
 line(mid,193,mid,302,W,1510,5,1-at(1598),2.12)
 edge(xp,y,xi,y,K,1515,r,22,1-at(1519))
 edge(xi,y,xp,y,G,1520,r,22,1-at(1524))
 if(t<1548){
  word('Birth',741,558,61,1490,G);word('Death',1179,558,61,1491,K)
  line(694,682,1206,682,G,1516,6,1,2,true);line(1206,775,694,775,K,1520,6,1,2,true)
  q('@approx',960,730,51,1524)
  return
 }
 if(t<1700){
  const a=1-at(1617)
  q('@pi_{i-1}',496,525,73,1551,C,a)
  q('@lambda',679,525,73,1557,G,a);q('@delta',745,525,73,1558,G,a)
  q('=',909,525,73,1582,W,a)
  q('i@mu',1076,525,73,1587,K,a);q('@delta',1162,525,73,1588,K,a);q('@pi_i',1290,525,73,1589,C,a)
  bar(631,614,162,1566,1581,G)
  for(const x of [745,1162])line(x-34,576,x+35,472,H,1592,5,a,1.5)
  row(733,[['@lambda@pi_{i-1}',1594,G],['=',1595],['i@mu@pi_i',1596,K]],66,960,a)
  row(583,[['@pi_0',1604,C],['@to@pi_1',1606,C],['@to@pi_2',1610,C],['@to@cdots',1614,C]],49,1622,a)
  q('@pi_i=@pi_0@,@dfrac{@lambda^i}{@mu^i i!}',583,534,65,1620,C,1,2.46)
  q('@sum_{i=0}^{B}@pi_i=1',1320,534,61,1637,W)
  row(764,[['@pi_0=',1647,G],['@left(@sum_{i=0}^{B}@dfrac{@lambda^i}{@mu^i i!}@right)^{-1}',1649,W,2.43]],56)
  bar(868,815,111,1662,1667);bar(533,638,230,1667,1673)
  oval(xp,y,77,77,K,1676,1679);oval(xi,y,77,77,K,1679,1685);bar(402,631,47,1689,1697)
  return
 }
 if(t<1771){
  phone(566,619,1,C,1708,1,at(1712))
  q('@pi_i',956,542,76,1722,C,1-at(1734))
  line(1657,503,1776,335,H,1731,6,1,2,true)
  row(550,[['@pi_B',1738,H],['=',1742],['@mathrm{P}(@text{busy})',1743.5,K,2.3]],72,1246)
  row(755,[['@lambda,@,@mu',1754,G],['@longrightarrow',1757],['B@;?',1760,H]],65,1162)
  return
 }
 }
 if(t<1965){
  phone(430,248,.94,C)
  row(179,[['@lambda',1779,C],['=30',1781],['@,/ @mathrm{min}',1792]],61,1102)
  row(333,[['@mu',1783,G],['=@dfrac13',1785],['@,/ @mathrm{min}',1801]],61,1102)
  if(t<1870){
   row(546,[['@dfrac1{@mu}',1811,G],['=',1813],['3@ @mathrm{min}',1815,K]],68,955,1-at(1842))
   q('B@to @infty',961,746,67,1833,H,1-at(1842))
   for(let j=0;j<3;j++){
    const v=560+j*98,s=[1843,1851,1853][j]
    line(512,v,1024,v,j===0?C:G,s,24,1,2.6)
    q('30',440,v,47,s)
   }
   q('30',1284,560,67,1847,C,1-at(1852))
   row(656,[['3@times30',1854],['=90',1858,K]],65,1420)
   bar(1519,728,77,1866)
   return
  }
  const lo=478,hi=1470
  line(lo,565,hi,565,W,0,5,1,1,true)
  for(const [j,x] of [660,827,994,1361].entries()){
    const c=[C,K,C,H][j],s=[1887,0,1889,1935][j]
    line(x,525,x,593,c,s,9)
    q(['85','90','95','106'][j],x,653,60,s,c)
  }
  q('B@;?',827,472,54,1874,H,1-at(1894))
  line(832,483,1294,483,K,1895,5,1-at(1934),3.5,true)
  row(790,[['@pi_B',1914,H],['=@mathrm{P}(@text{busy})',1919],['@approx 1@%',1926,K],['@quad@longrightarrow B=106',1934,H]],60)
  line(827,468,1361,468,K,1945,5)
  for(const x of [827,1361])line(x,456,x,484,K,1945,5)
  return
 }
 word('Erlang',940,137,74,0,G)
 phone(542,425,1.38,C)
 row(370,[['@pi_B',0,H],['=@pi_0@,@dfrac{@lambda^B}{@mu^B B!}',0]],63,1236,1-at(1999))
 word('Markov chains',1240,566,55,1975,K,1-at(1998))
 for(let j=0;j<2;j++){
  const x=840+456*j,y=277
  rectangle(x,y,450,407,P.paper,at(2003+j*.38))
  q(j?'@pi_B':'B',x+225,354,62,2006,B)
  line(x+48,422,x+403,422,B,2007,3)
  q(j?'@approx 1@%':'106',x+225,543,72,2009,B)
 }

}
