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
 function box(x:number,y:number,u:number,v:number,c:string,a=1){
  if(u>x&&v>y)g.poly([[x,y],[x,v],[u,v],[u,y]],{fill:c,a})
 }
 const hilite=(x:number,y:number,w:number,s:number,e:number,c:string=K)=>line(x-w/2,y,x+w/2,y,c,s,6,1-at(e),.86)
 const arr=(n:number)=>Array.from({length:n},(_,i)=>i)
 function trace(f:(u:number)=>Point,n=120){return arr(n+1).map(i=>f(i/n))}
 function arc(x:number,y:number,r:number,c:string,s=0,w=5,a=1){
  g.path(trace(u=>[x+r*Math.cos(2*pi*at(s)*u),y+r*Math.sin(2*pi*at(s)*u)],68),c,w,a*at(s),true)
 }
 const norm=(z:number)=>Math.exp(-z*z/2)
 function axis(x:number,y:number,u:number,start=0,a=1){line(x,y,u,y,L,start,3,a,1,true)}
 function bell(x:number,y:number,s:number,h:number,c:string,start=0,a=1,width=3.6){
  const d=at(start,2)
  if(d*a>0)g.path(trace(u=>{const z=width*(2*u*d-1);return [x+s*z,y-h*norm(z)]}),c,7,a*clamp(d*8),true)
 }
 function area(x:number,y:number,s:number,h:number,l:number,r:number,c:string,start=0,a=.68,d=1.55){
  const z=mix(l,r,at(start,d))
  if(z>l&&a>0)g.poly([[x+l*s,y],...trace(u=>{const v=mix(l,z,u);return [x+v*s,y-h*norm(v)]},72),[x+z*s,y]],{fill:c,a})
 }
 function tick(x:number,y:number,label:string,start=0,c:string=W,n=48,a=1){
  line(x,y-10,x,y+11,c,start,4,a,.5)
  q(label,x,y+53,n,start,c,a,1)
 }
 const cum=(x:number)=>{const u=1/(1+.2316419*Math.abs(x)),v=norm(x)/Math.sqrt(2*pi)*u*(.31938153+u*(-.356563782+u*(1.781477937+u*(-1.821255978+u*1.330274429))));return x>0?1-v:v}
 function ogive(x:number,y:number,s:number,h:number,c:string,start=0,a=1){
  const d=at(start,2)
  g.path(trace(u=>{const z=3.6*(2*u*d-1);return [x+z*s,y-h*cum(z)]}),c,7,a*clamp(6*d),true)
 }
 function stem(x:number,y:number,h:number,c:string,start=0,a=1,r=9){
  const d=at(start,1.1)
  line(x,y,x,y-h,c,start,5,a,1.1)
  g.dot(x,y-h*d,r,c,a*clamp(d*6),true)
 }
 const sd='@sigma@sqrt n',zn='@frac{S_n-n@mu}{@sigma@sqrt n}'
 const bin='@frac{S_n-np}{@sqrt{np(1-p)}}'
 const std='@mathcal N(0,1)'
 const fn='P(Z_n@le c)',fz='P(Z@le c)'
 const mean='@frac{X_1+@cdots+X_n}{n}',poll='P(|M_n-f|@ge 0.01)',thr='@frac{0.01@sqrt n}{@sigma}',alt='0.02@sqrt n'
 const upper='P(|Z|@ge '+alt+')',expr='P(|Z|@ge '+thr+')'
 const target='P(S_n@le 21)'
 const er='0.0456'
 function split(x:number,y:number,p:string,start:number,s=1){
  q('X_i',x,y,72*s,0,C)
  ;[-1,1].forEach((v,i)=>{
   const st=start+2+8*i,c=i?G:K
   line(x+v*90*s,y+30*s,x+v*309*s,y+186*s,c,st,5,1,1.3,true)
   q(i?'0':'1',x+v*339*s,y+234*s,74*s,st+1,c)
   q(i?'1-'+p:p,x+v*309*s,y+42*s,65*s,st+2,c)
  })
 }
 function tails(x:number,y:number,s:number,h:number,start:number,e:number){
  axis(x-s*3.85,y,x+s*3.85,start);bell(x,y,s,h,C,start)
  ;[-1,1].forEach((v,i)=>{
   line(x+v*2*s,y,x+v*2*s,y-h*norm(2)-56,K,e+i,4)
   area(x,y,s,h,i?2:-3.65,i?3.65:-2,K,e+2+i,.96)
  })
 }
 function errorLines(){
  q('n=10@,000',310,105,62,1293,C)
  q('P(|Z|@ge 2)',1054,103,68,1312,K)
  q('=2P(Z@ge 2)',1208,264,66,1330,W,1,2.16)
  q('=2@big(1-P(Z@le 2)@big)',1370,417,64,1351,W,1,2.45)
  q('=2(1-0.9772)',1211,572,63,1367,G,1,2.32)
  q('='+er,1111,719,69,1377.5,K,1,2.38)
 }
 function reverse(){
  q(upper,846,104,61,1490,K,1,2.4)
  q('=0.05',1395,104,61,1499,W,1,2.28)
  tails(563,577,121,333,1505,1511)
  ;[-1,1].forEach((v,i)=>q((i?'':'-')+alt,563+v*260,640,49,1514+i*4,K,1,2.3))
  line(997,372,832,508,K,1530,4,1,1,true)
  q('0.025',1002,332,51,1531,K)
  line(144,727,800,727,G,1538,4,1,2)
  line(144,705,144,743,G,1538,4)
  line(800,705,800,743,G,1540,4)
  q('0.975',467,788,62,1543,G,1,2.1)
 }
 function parameters(){
  row(90,[['n=36,',1725,C],['p=0.5',1727,G],['@qquad '+target,1730,K]],65)
  q('@mathbb E[S_n]=np=18',490,231,59,1739,C,1,2.45)
  q('@mathrm{var}(S_n)=np(1-p)=9',1322,231,59,1763.5,G,1,2.5)
  q('@sigma_{S_n}=3',960,361,63,1771,K)
 }
 function comparison(){
  q(target,492,123,72,0,C)
  q('@approx P(Z@le 1)',1120,123,72,1834,W,1,2.35)
  q('@approx0.8413',1611,123,62,1846.8,K,1,2.25)
 }
 if(id==='a3_01_poll'){
 word('Poll',960,146,77)
 line(183,404,1737,404,L,922,4)
 const part=at(924,2)
 box(183,334,183+643*part,398,K);box(826,334,826+911*part,398,G)
 q('f',505,271,62,928,K)
 const d=at(934,4)
 arr(11).forEach(i=>{
  let x=232+i*139
  if(d>i/11)line(x,418,x,519,W,934+i*.33,4,1,1,true)
 })
 q('X_1,@quad X_2,@quad@ldots,@quad X_n',960,658,69,937,C)
  return
 }
 if(id==='a3_02_bernoulli'){
 split(960,177,'f',941.5,1.25)
 q('M_n',631,686,74,960,G)
 q('='+mean,1071,686,70,962,C,1,2.35)
 hilite(1094,658,428,970,974,K)
  return
 }
 if(id==='a3_03_precision'){
 row(126,[['M_n=',0,G],[mean,0,C]],64)
 row(355,[['|M_n-f|',986,G],['@ge 0.01',999,K]],69)
 line(225,545,1690,545,W,989,4)
 tick(960,545,'f',989,G)
 ;[-1,1].forEach(v=>{
  const x=960+v*451
  tick(x,545,'f'+(v<0?'-':'+')+'0.01',999,K)
  line(960,534,x,534,K,1000,7)
 })
 q('95@%',960,473,63,994,K,1-at(1004))
 q(poll+'@le0.05',960,770,70,1007,W,1,2.25)
 hilite(1110,828,344,1015,1021)
  return
 }
 if(id==='a3_04_standard'){
 row(115,[['M_n=',0,G],[mean,0,C]],63)
 q('|M_n-f|@ge0.01',960,303,69,0,K)
 q('@left|@frac{X_1+@cdots+X_n-nf}{n}@right|@ge0.01',960,498,62,1054,W,1,2.5)
 q('Z_n='+zn,960,730,62,1046,C,1-at(1068),2.4)
 q('@sigma@sqrt n',960,735,66,1074,G,1-at(1083.7))
 q('@left|@frac{X_1+@cdots+X_n-nf}{@sigma@sqrt n}@right|',747,724,63,1085,C,1,2.25)
 q('@ge'+thr,1401,724,62,1088,G,1,2.27)
 hilite(749,819,230,1094,1105,C)
  return
 }
 if(id==='a3_05_gaussian'){
 q('@left|@frac{X_1+@cdots+X_n-nf}{@sigma@sqrt n}@right|@ge'+thr,960,159,62)
 row(380,[['|Z_n|',1111,C],['@ge'+thr,1118,W]],65)
 row(625,[[poll,1124,G],['@approx',1130],[expr,1135,K,2.23]],61)
 q('Z@sim '+std,960,799,54,1145,K)
  return
 }
 if(id==='a3_06_deviation'){
 q(expr,960,134,71,0,K)
 row(364,[['@sigma',1155,C],['=@sqrt{f(1-f)}',1164,W,2.46],['@le',1171],['@frac12',1174,K,2.5]],76)
 row(622,[[expr,1181,W,2.3],['@le',1195,G],[upper,1196,G,2.45]],58)
 hilite(1030,468,157,1187,1194)
  return
 }
 if(id==='a3_07_axis'){
 row(111,[['@sigma=@sqrt{f(1-f)}',0,C],['@le@frac12',0,K],['@quad@Longrightarrow@quad',1233],['@frac{1}{@sigma}@ge2',1235,K,2.38]],60)
 axis(154,450,1792,1207)
 line(1213,413,1213,483,K,1211,5)
 q(thr,1213,563,58,1215,K,1,2.45)
 line(753,413,753,483,G,1221,5)
 q(alt,753,535,58,1223,G,1,2.48)
 line(794,366,1171,366,W,1239,4,1-at(1246),1.5,true)
 ;[[1213,402,K,1249],[753,305,G,1258]].forEach(z=>{
  const [x,y,c,s]=z as [number,number,string,number]
  line(x,y,1750,y,c,s,7,1,2.4,true)
  arr(20).forEach(i=>{const u=mix(x,1704,i/20);line(u,y-2,u+19,y-35,c,s+1.65+i*.102,3,1,.5)})
 })
 row(766,[[expr,1263,K],['@le',1265],[upper,1266,G]],57)
 hilite(1321,832,607,1274,1281,G)
  return
 }
 if(id==='a3_08_table'){
 q(upper,960,159,73,0,K)
 q('n=10@,000',960,404,73,1293,C)
 q('0.02@sqrt{10@,000}',960,644,71,1299,W)
  return
 }
 if(id==='a3_09_tails'){
 errorLines()
 tails(469,610,98,281,1320,1326)
 tick(273,610,'-2',1327);tick(665,610,'2',1327)
 q('0.2@cdot1000',443,230,59,1308,H,1-at(1319),2.3)
 area(469,610,98,281,-3.55,2,G,1345,.62,2)
 hilite(1353,486,345,1358,1365,G)
 hilite(1195,780,200,1384,1390)
 q('0.0456<0.05',470,759,59,1389,K)
  return
 }
 if(id==='a3_10_reverse'){
 errorLines()
 row(314,[['n',1406,C],['@longleftarrow',1419],['0.05',1422,K]],67,422)
 q('0.2@cdot1000',445,467,59,1428,H,1-at(1435))
 hilite(516,516,143,1431.5,1435,H)
 q('0.02@sqrt{10@,000}',445,467,59,1436.5,C)
 q('=0.02@cdot100',441,617,63,1441,W,1,2.39)
 hilite(535,677,125,1444.5,1447)
 hilite(354,677,155,1448,1455)
 q('=2',445,769,69,1456,K,1,2)
 hilite(1112,790,270,1467,1473)
 line(846,712,846,117,G,1472,4,1,2,true)
  return
 }
 if(id==='a3_11_tailspec'){
 q('n',296,104,65,0,C)
 reverse()
  return
 }
 if(id==='a3_12_quantile'){
 reverse()
 row(357,[['@Phi^{-1}(0.975)',1556,G],['=1.96',1573,K]],61,1445)
 row(560,[[alt,1580,C,2.39],['=',1585],['1.96',1587.4,K,2.37]],65,1445)
 row(737,[['n',1596,C],['=',1601],['9604',1603,K,2.39]],75,1445)
  return
 }
 if(id==='a3_13_directions'){
 ;[10000,9604].forEach((n,i)=>{
  const c=i?G:C,y=224+327*i
  q('n='+n,488,y,79,i?1613:0,c)
  q(i?'0.05':'0.0456',1438,y,79,i?1617:1609,K)
  if(!i)line(814,y,1117,y,c,1610,6,1,1.3,true)
  else line(1117,y,814,y,c,1634,6,1,1.3,true)
 })
 hilite(478,298,311,1629,1633,C);hilite(1438,625,267,1633,1639)
  return
 }
 if(id==='a4_01_binomial'){
 q('S_n=X_1+@cdots+X_n',960,108,71,0,C)
 q('S_n@sim@mathrm{Binomial}(n,p)',960,320,66,1647,K)
 q('X_i@sim@mathrm{Bernoulli}(p)',960,500,62,1654,C)
 q('Z_n='+bin,960,724,65,1667,G)
  return
 }
 if(id==='a4_02_fixed'){
 row(94,[['0<p<1',0,C],['@qquad p=f',1682,K]],56)
 q('X_i@sim@mathrm{Bernoulli}(p)',960,224,59,1687,C)
 word('independent',960,326,50,1693,K)
 q('S_n=X_1+@cdots+X_n@sim@mathrm{Binomial}(n,p)',960,462,59,1697,G,1,2.32)
 row(685,[['Z_n=',1705,K],[bin,1706,W,2.31],['@quad P(Z_n@le c)@to@Phi(c)',1711,G,2.35]],58)
  return
 }
 if(id==='a4_03_numbers'){
 q(target,960,223,82,0,K)
 row(391,[['n=36,',1726,C],['p=0.5',1730,G]],69)
 row(555,[['@mathbb E[S_n]',1737],['=np',1740,C],['=18',1742,K]],67)
 row(729,[['@mathrm{var}(S_n)',1751],['=np(1-p)',1756,G],['=36@cdot@tfrac14',1763],['=9',1766,K]],58)
  return
 }
 if(id==='a4_04_subtraction'){
 parameters()
 q('S_n@le 21',350,597,66,1779,W)
 line(582,595,761,595,L,1785,4,1,1.3,true)
 // 下笔减 3，学生指出后在原位换成 18。用手写横线作独立分母，不跳变。
 ;[997,1513].forEach((x,i)=>{
  const d=at(i?1818.45:1815.9,.92),s=i?1795.8:1792
  q(i?'21-':'S_n-',x-57,526,67,s,W)
  q('3',x+76,526,67,s+1.1,H,1-d,1.25)
  q('18',x+88,526,67,i?1819.5:1816.97,C,d,1.42)
  line(x-148,589,x+148,589,W,i?1803:1800.4,4,1,1.33)
  q('3',x,652,69,i?1804:1801.25,K,1,1.28)
 })
 q('@le',1256,589,69,1795,W)
 hilite(619,283,114,1814,1822,C)
 q('=1',1512,793,68,1823,K)
  return
 }
 if(id==='a4_05_lookup'){
 comparison()
 axis(216,719,1700)
 bell(960,719,193,381,C,1832)
 area(960,719,193,381,-3.6,1,G,1837)
 tick(1153,719,'1',1838,K)
 line(1153,719,1153,719-381*norm(1),K,1839,5)
  return
 }
 if(id==='a4_06_exact'){
 comparison()
 q('P(S_n=k)=@binom{36}{k}@left(@frac12@right)^{36}',960,346,63,1858,G,1,2.45)
 row(613,[[target,1873,C],['=@sum_{k=0}^{21}@binom{36}{k}@left(@frac12@right)^{36}',1876,W,2.4],['@approx 0.8785',1888,G,2]],61)
 hilite(1624,195,201,1893,1902,K)
 hilite(1372,716,230,1893,1902,G)

  return
 }
}
