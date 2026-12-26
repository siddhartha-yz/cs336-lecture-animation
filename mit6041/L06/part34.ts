import {Stage,Clock,PALETTE as P,mix,clamp,type Point} from '../../studio/core';
import {kit} from './part12';
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:F,pink:H}=P;
const R=String.raw,ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const X=ink('X',C),Y=ink('Y',G),A=ink('A',K),E=R`\mathrm{E}`,m=E+'['+X+']',p='p_{'+X+'}(x)',q=R`p_{${X}\mid ${A}}(x)`, c=R`\mid ${A}`;
const law=R`(1-p)^{k-1}p`;
export function paint(g:Stage,b:Clock,id:string){
 const {at,span,M,T,line,bar,ellipse,under,flip}=kit(g,b)
 const j=Number(id.slice(3,5))
 if(id.startsWith('a3')){
  if(j===1){
   const a=at(1094,2)
   T('Probability',960-447*a,272,0,68,C)
   M('P(B)',960-447*a,429,88,1076,1.26)
   line(705,429,1174,429,1095,K,5,1.1,1,true)
   T('Conditional probability',1433,272,1097,61,K)
   M(R`P(B\mid ${A})`,1433,429,88,1098,1.4)
   M(p,513,644,78,1108.4,1.37)
   M(q,1433,644,78,1110.7,1.52)
   return
  }
  const s=at(1185),gone=at(1212,2.35),norm=at(1251,2.6),move=at(1368,2)
  // Equal masses remain equal. The new heights follow a single scale factor.
  line(114,616,848,616,0,W,4)
  line(116,617,116,198,0,L,4)
  M('x',873,616,51,0,1,G)
  M(p,485,110,70,1118,1.56,W,1-at(1209))
  M(q,485,110,70,1210.1,1.35)
  for(let i=1;i<=4;i++){
   let u=61+165*i
   const a=at(1122.6+i*.47,1.1)
   const h=204*(i===1?1-gone:1+norm/3)
   bar(u,614,66,h*a,C,a)
   if(i>1)bar(u,614,66,h*a,G,a*at(1226,1.65))
   M(String(i),u,667,51,1122.33+i*.47,.66)
   M(R`\tfrac14`,u,354,58,1126+i*.32,.68,W,1-at(i===1?1212:1249.55))
   if(i>1)M(R`\tfrac13`,u,274,60,1251+(i-2)*1.76,1.34,K)
  }
  for(let i=0;i<5;i++)line(162,598-39*i,287,550-39*i,1211.21+i*.33,F,6,.63,1-at(1214.64))
  line(332,748,783,748,1197.1,K,4,1.46)
  for(let u of [332,783])line(u,748,u,719,1197.1+(u-332)/332,K,4,.41)
  M('A',558,798,57,1199,.8,K)
  M('P('+X+'=x)',1384,140,66,1140.05,2.26,W,1-at(1157))
  M(q+'=P('+X+'=x'+c+')',1384,140,61,1158.4,2.32)
  under(1172,201,282,1165,1171)
  const early=1-at(1368)
  M(A+R`=\{${X}\ge 2\}`,1384,278,63,1187,1.83,W,early)
  M(q+R`=\tfrac13,`,1194,408,60,1261.4,2.36,W,early)
  M('x=2,3,4',1567,408,60,1264.98,2.56,W,early)
  M(E+'['+X+c+R`]=\sum_x x\,${q}`,1384,580,58,1305,2.54,W,early)
  under(1603,674,246,1317.22,1321.4)
  M(R`=\tfrac13\cdot2+`,1098,756,56,1337.7,2.4,W,early)
  M(R`\tfrac13\cdot3+`,1285,756,56,1342,1.62,W,early)
  M(R`\tfrac13\cdot4`,1479,756,56,1345.24,1.62,W,early)
  M('=3',1653,756,61,1362.44,1.56,K,early)
  line(556,335,556,565,1354,K,5,1.5,span(1353,1367))
  const eq=E+'[a'+X+'+b'+c+']=a'+E+'['+X+c+']+b'
  M(eq,1384,286,57,1386.42,2.46)
  M(m,1053,463,55,1399.4,2.41,W,1-at(1403.86,.32))
  M(E+'[g('+X+')]',1053,463,55,1404.18,1.25)
  M(R`=\sum_x`,1297,463,55,1405.52,2.18)
  M('g(x)',1458,463,55,1408.32,1.56)
  M(p,1616,463,55,1412.12,2.13)
  M(E+'[g('+X+')'+c+']',1043,711,53,1428.2,2.49)
  M(R`=\sum_x g(x)`,1377,711,53,1431.62,2.38)
  M(q,1625,711,53,1434.5,2.48)
  under(1110,772,88,1447.32,1450.1)
  under(1626,772,246,1450.42,1454.1)
  return
 }
 if(j<=3){
  const seq=1-at(1534)
  const side=at(1494.33,1.72)
  T('Geometric',960-478*side,337-206*side,0,67,C)
  M(X,960-478*side,478-200*side,88)
  for(let i=0;i<3;i++)flip(148+i*124,473,50,1496.5+.36*i,'T',K,seq)
  M(R`\ldots`,516,472,65,1498.14,.74,W,seq)
  flip(678,473,51,1499.1,'H',G,seq)
  M('k-1',270,600,59,1517.6,1.32,K,seq)
  M('k',678,600,59,1513.6,.66,G,seq)
  M(R`p_{${X}}(k)=${law}`,1336,221,77,1507.34,2.5)
  M(R`k=1,2,\ldots`,1336,355,60,1536.7,1.5,C)
  const alpha=at(1534,1.36)
  line(89,739,802,739,1534.13,L,4)
  for(let i=0;i<9;i++){
   const x=145+72*i
   bar(x,737,36,314*Math.pow(.69,i)*at(1534.28+i*.164),C,alpha)
   if(i<4)M(''+(i+1),x,783,47,1536+i*.24,.47)
  }
  M(R`\ldots`,776,782,48,1539,.81)
  M(m+R`=\sum_{k=1}^\infty k\,p_X(k)`,1336,538,64,1553,2.46)
  M(R`=\sum_{k=1}^\infty k(1-p)^{k-1}p`,1336,763,62,1560,2.51,K)
  under(1336,863,543,1573.2,1579)
  return
 }
 if(j<=9){
  const intro=1-at(1616.56)
  M(R`p_{${X}}(k)=${law}`,960,379,76,0,1,W,intro)
  M('Y',154,528,86,1616,1,G)
  line(610,628,610,182,1623.24,L,4,1.48)
  for(let i=0;i<3;i++)flip(708+i*98,521,40,1628.32+i*.92,'T',K)
  M(R`\cdots`,1005,517,65,1631.5,.76)
  flip(1104,521,40,1632.3,'H',G)
  M('p_Y(k)',1377,514,58,1635.43,2.14,G)
  M(R`=(1-p)^{k-1}p`,1592,638,60,1638.14,2.49)
  M(R`k\ge1`,1592,756,54,1643.72,1.72)
  M('X',154,283,86,1655,1,C)
  flip(343,280,40,1674,'T',K)
  flip(469,280,40,1677,'T',K)
  line(311,195,512,195,1680,F,5,.88,1-at(1718))
  const wave:Point[]=Array.from({length:141},(_,i)=>[681+i*3.21,279+6*Math.sin(i*Math.PI/5)])
  for(let i=0;i<14;i++)g.path(wave.slice(i*10,i*10+11),C,5,at(1685.14+i*.24,.47),true)

  for(let i=0;i<14;i++)g.path(wave.slice(i*10,i*10+11).map(([u,y])=>[u,y+306]),G,4,at(1733.14+i*.15,.5),true)
  line(682,307,1137,307,1745.3,W,3,1.37)
  M('X',879,434,56,1756.4,1,C)
  line(305,375,1144,375,1752.7,L,4,2.28)
  for(const x of [305,1144])line(x,375,x,329,1753+(x-305)/467,L,3,.63)
  flip(1179,280,39,1759.42,'H',G)
  M('X-2',1364,279,61,1767.8,1.68,C)
  M(R`\mid X>2`,1608,279,61,1787.62,2.32,W)
  under(1608,332,189,1790.45,1817,K)
  ellipse(934,273,296,82,K,span(1803,1836))
  ellipse(934,524,296,99,K,span(1823,1836))
  M(R`p_{X-2\mid X>2}(k)`,753,95,68,1844.34,1.79,C)
  under(1524,323,386,1837.15,1842.31)
  M(R`=p_X(k)`,1208,95,68,1853.68,2.01,G)
  T('Memorylessness',911,768,1895,58,K)
  return
 }
 // Same tails, same scale factor, then subtract the two completed trials.
 const crop=at(1946.32,2.84),scale=at(1966,6.36),slide=at(2000.2,5.4)
 const parts=[210,1190]
 M('p_X(k)',543,139,71,0,1,C)
 line(158,643,906,643,0,L,4)
 const p0=.31,restore=at(2027,1.18)
 for(let i=0;i<9;i++){
  const u=210+i*78
  bar(u,642,36,381*(1-p0)**i,C,i<2?1-.74*crop*(1-restore):1)
  if(i<2)for(let k=0;k<5;k++)line(u-38,589-k*46,u+38,553-k*46,1945.55+i+k*.28,F,4,.67,1-restore)
  M(''+(i+1),u,695,44)
 }
 line(337,754,877,754,1951,K,5,1.52,1-restore)
 M('X>2',595,811,54,1952.47,.98,K,1-restore)
 line(1053,643,1810,643,1956.1,L,4)
 M(R`p_{X\mid X>2}(k)`,1426,136,65,1957,1.73,W,1-at(1998.1))
 M(R`p_{X-2\mid X>2}(k)`,1426,136,65,1999.23,1.8,C)
 for(let i=0;i<9;i++){
  const u=1261+i*78-156*slide
  const t=at(1957.1+.17*i,1.29)*(i<7?1:clamp((1801-u)/70))
  bar(u,642,36,381*(1-p0)**i*mix((1-p0)**2,1,scale),G,t)
 }
 for(let i=0;i<9;i++)M(''+(i+1),1105+i*78,695,44,1957.16+i*.14,.52)
 M(R`p_{X-2\mid X>2}(k)=p_X(k)`,1422,800,57,2028,2.23,K)
 under(1426,217,424,2035,2045)
}
