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
 const h0='H_0',h1='H_1',A='@alpha',B='@beta',T='@xi',J="@xi'",ratio='L(x)',sd='@mathcal{N}(0,1)'
 function disk(x:number,y:number,r:number,c:string,a=1){g.dot(x,y,r,c,a,true)}
 function coin(x:number,y:number,r:number,s=0){
  const a=at(s,1)
  disk(x,y,r,K,a);arc(x,y,r*.9,P.bg,s,Math.max(2,r*.029),a)
  for(let i=0;i<48;i++){let theta=pi*i/24,dx=Math.cos(theta)*r,dy=Math.sin(theta)*r
    line(x+.925*dx,y+.925*dy,x+.976*dx,y+.976*dy,P.bg,0,r*.017,a)}
  q('H',x,y,r*.98,s,P.bg,a)
 }
 function die(x:number,y:number,r:number,i:number,s=0,a=1){
  const c=C,r0=r*.74,R=r*.24,k=.5*r,d=at(s,.88)*a
  box(x-r0,y-r,x+r0,y+r,c,d);box(x-r,y-r0,x+r,y+r0,c,d)
  for(const u of [-1,1])for(const v of [-1,1])disk(x+u*r0,y+v*r0,R+.02*r,c,d)
  if(i%2)disk(x,y,.14*r,W,d)
  for(const u of [-1,1]){
   if(i>1)disk(x+k*u,y-k*u,.14*r,W,d)
   if(i>3)disk(x+k*u,y+k*u,.14*r,W,d)
   if(i===6)disk(x+k*u,y,.14*r,W,d)
  }
 }
 const lt='@sum_i X_i',sq='@sum_i X_i^2',gt='@,>@,',prob='@mathbb P'
 function ca(x:number,y:number,end:number,ht:number,start=0,cut=0,mark=0,show=true){
   axis(x,y,end);const w=end-x-20
   const k=id.startsWith("a4")?1.5:2, u=(k===2?12.59159:11.07050)/(.59*2*k)
   const f=(v:number)=>ht*Math.pow(u*v,k)*Math.exp(k*(1-u*v))
   const d=at(start,2.35)
   if(d>0)g.path(trace(u=>[x+w*u*d,y-f(u*d)]),C,7,clamp(d*6),true)
   if(show){
    const b=.59+.41*at(mark,1.75)
    if(b>.59)g.poly([[x+.59*w,y],...trace(u=>{const v=mix(.59,b,u);return [x+w*v,y-f(v)]}),[x+b*w,y]],{fill:K,a:.88})
    line(x+.59*w,y+8,x+.59*w,y-.54*ht,K,cut,5)
   }
 }
 const fair='H_0:@ @ p=@tfrac12',other='H_1:@ @ p@ne@tfrac12'
 const dist='@left|S-@frac n2@right|'
 function split(x:number,y:number,w:number,start=0,h=104){
  const k=y-h/2
  axis(x-w,y,x+w,start)
  line(x,k,x,y+20,C,start,5)
  line(x-.63*w,k,x-.63*w,y+20,K,start,5)
  line(x+.63*w,k,x+.63*w,y+20,K,start,5)
  line(x-.63*w,y,x+.63*w,y,C,start,8)
  line(x-w,y,x-.63*w,y,G,start,8)
  line(x+.63*w,y,x+w-25,y,G,start,8)
  q('@tfrac n2',x,y+63,51,start,C)
  q('@tfrac n2-@xi',x-w*.63,y+63,51,start,K)
  q('@tfrac n2+@xi',x+w*.63,y+63,51,start,K)
 }
 const heads='S=472',mid='@frac n2=500'
 function normalCoin(bars=0,z0=0,level=0,y=542,center=true){
  const x=960,w=182,h=297
  axis(217,y,1703,bars)
  bell(x,y,w,h,C,bars)
  area(x,y,w,h,-1.96,1.96,C,z0,.60)
  area(x,y,w,h,-3.65,-1.96,G,level,.98)
  area(x,y,w,h,1.96,3.65,G,level,.98)
  tick(x,y,'500',bars)
  if(center)q('0.95',x,y-115,58,z0,W)
  for (const j of [-1,1])line(x+j*w*1.96,y+17,x+j*w*1.96,y-125,K,z0,5)
 }
 const dielaw='p_i=@tfrac16'
 const rhs='@sum_{i=1}^{6}@frac{(N_i-np_i)^2}{np_i}'
 function dice(words=0,counts=0,expected=0){
   for(const i of arr(6)){
     let x=304+263*i
     die(x,175,75,i+1,words===0||i===0?0:words+.15*i)
     q('p_'+(i+1)+'=@tfrac16',x,364,48,words?1758+.45*i:0,C)
     q('N_'+(i+1),x,551,64,counts?counts+i*1.45:0,K)
     q('@tfrac n6',x,733,61,expected?expected+i:0,G,1,.81)
   }
 }
 if(id==='a3_01_coin'){
 coin(970,428,178)
 q(fair,443,425,71,1162,C);q(other,1483,425,71,1169,G)
  return
 }
 if(id==='a3_02_family'){
 q(fair,485,244,77,0,C);q(other,1400,244,77,0,G)
 coin(485,537,149)
 for(const [i,v] of ['0.6','0.51','0.48','@vdots'].entries())q(i===3?v:'p='+v,1400,422+115*i,65,[1185.3,1189.5,1194.4,1197][i],G)
  return
 }
 if(id==='a3_03_heads'){
 coin(469,427,175)
 q('n=1000',1274,303,83,1215.1,W)
 q(heads,1274,537,85,1222,K)
 q(fair,1274,742,62,1227,C)
  return
 }
 if(id==='a3_04_region'){
 q(fair,469,198,70,0,C)
 q(heads,1456,198,70,0,K)
 axis(320,571,1616)
 line(695,571,1225,571,C,1252,9)
 line(321,571,695,571,G,1240,9)
 line(1225,571,1586,571,G,1240,9)
 q(h1,485,477,62,1246,G);q(h1,1396,477,62,1246,G)
 q(h0,960,477,62,1254,C)
 word('Outlier',480,679,54,1240,G);word('Outlier',1392,679,54,1240,G)
  return
 }
 if(id==='a3_05_statistic'){
 q('n=1000',960,156,58)
 q('(H,T,@ldots)',960,329,85,1266)
 q('@downarrow',960,474,62,1278)
 q(heads,960,597,80,1279,K)
 word('Statistic',960,734,57,1296,K)
  return
 }
 if(id==='a3_06_distance'){
 q(heads,960,171,85,0,K)
 q(fair,481,414,65,1318,C)
 q('E[S]=@frac n2',1376,409,69,1333,C)
 row(684,[[dist,1339.35,W,2.35],[gt,1347,K],[T,1348,K],['@quad@Longrightarrow@quad H_1',1351,G]],72)
  return
 }
 if(id==='a3_07_level'){
 q(dist+'>'+T,960,131,69)
 split(960,469,695)
 q(h0,960,383,60,0,C)
 q(h1,393,383,60,0,G);q(h1,1528,383,60,0,G)
 row(728,[['P(@text{reject }H_0;H_0)',1382,C],['=',1386],[A,1389,K],['=0.05',1391.4,K]],58)
 q('@alpha=0.05',1518,127,56,1371,K)
  return
 }
 if(id==='a3_08_clt'){
 row(112,[['P('+dist+'>'+T+';H_0)',0,C],['=',0],[A,0,K],['=0.05',0,K]],59)
 row(282,[['P(|S-500|@le@xi;H_0)',1426,C,2.52],['@approx',1435],['0.95',1436,K]],59)
 row(491,[['P(|S-500|@le 31;H_0)',1448,C,2.5],['@approx0.95',1451,K]],59)
 q('@xi=31',960,718,79,1452,K)
 hilite(1288,176,144,1456,1462)
 line(1359,182,1277,228,K,1460,4,1,1.35,true)
 hilite(1288,346,152,1461,1467)
 line(1231,359,946,420,K,1468.35,5,1,2.56,true)
 hilite(950,547,74,1471,1476)
  return
 }
 if(id==='a3_09_cut'){
 q('@alpha=0.05',961,108,60,0,K)
 normalCoin(1481,1487,1491)
 q('@xi=31',960,753,68,1501,K)
  return
 }
 if(id==='a3_10_accept'){
 normalCoin(0,0,0,488)
 q('S=472',637,207,58,0,K)
 const x=960-182*28/Math.sqrt(250)
 line(x,488,x,264,K,1506,4);disk(x,488,10,K,at(1506))
 row(676,[['|472-500|',1506],['=28',1508,K],['<31',1511,C]],66)
 word('Do not reject',875,799,51,1514,C);q(h0,1109,799,55,1514,C)
  return
 }
 if(id==='a3_11_words'){
 q('|472-500|=28<31',960,188,73)
 word('Not rejected',848,388,68,1558,C)
 q(h0,1114,388,67,1558,C)
 word('Accepted',855,578,68,1561,W,1-at(1571))
 q(h0,1114,578,67,1561,W,1-at(1571))
 word('Compatible',964,580,66,1577,C)
 q(fair,960,764,59,1586,C)
  return
 }
 if(id==='a3_12_alternate'){
 coin(463,438,158)
 q(fair,1209,208,73,0,C)
 q(other,1209,419,73,1602,G)
 word('Independent?',1210,635,58,1623,K)
  return
 }
 if(id==='a3_13_evidence'){
 word('Theory',522,314,67,0,C)
 word('Data',1369,314,67,1649,G)
 line(1216,314,695,314,W,1651,5,1,1.5,true)
 word('Speed of light',609,557,55,1666)
 q('c=@text{constant}',1281,557,66,1669,K)
 word("Evidence to the contrary",960,768,54,1684,G)
  return
 }
 if(id==='a3_14_asymmetry'){
 q(fair,504,211,76,0,C)
 q(other,1408,211,76,0,G)
 coin(963,423,119)
 q('n=1000',502,634,72,1733)
 q('p=0.50001',1405,634,72,1725,K)
  return
 }
 if(id==='a4_01_die'){
 dice(1751,1775.5,1825)
 q('E[N_i]=np_i',960,734,65,1812,G,1-at(1823,1.28),2.46)
 hilite(962,806,161,1817,1822)
  return
 }
 if(id==='a4_02_compare'){
 dice()
 for (const j of arr(6)){
   const x=304+263*j
   line(x-43,629,x+43,629,W,1841+.39*j,3,1-at(1856))
   if(j===0)line(x+114,412,x+45,476,K,1857,5,1-at(1867),1.7,true)
 }
  return
 }
 if(id==='a4_03_distance'){
 q(dielaw,960,114,64,0,C)
 row(323,[['N_i',1876,K],['-np_i',1880,G]],86)
 q('(N_i-np_i)^2',960,533,78,1890,K)
 row(748,[['T=',1895],['@sum_i',1896],['@frac{(N_i-np_i)^2}{np_i}',1897,G,2.28]],63)
  return
 }
 if(id==='a4_04_statistic'){
 q('T='+rhs,960,283,82)
 row(591,[['T',1934,G],[gt,1936],[T,1937,K],['@quad@Longrightarrow@quad H_1',1940,G]],72)
  return
 }
 if(id==='a4_05_level'){
 q('T>'+T,960,199,90,0,K)
 q('P(@text{reject }H_0;H_0)=0.05',960,442,74,1962,C,1,2.56)
 row(686,[['P(T>@xi;H_0)',1979,G],['=0.05',1986,K]],75)
  return
 }
 if(id==='a4_06_law'){
 q('T='+rhs,960,191,64)
 ca(274,754,1656,304,2000,2031,2034)
 q('f_T(t)',915,440,63,2019,C)
 word('under',1119,439,53,2023)
 q(h0,1298,439,60,2026.9,C)
 q('0.05',1291,619,58,2036,K)
 tick(1078,754,T,2040,K)
  return
 }
 if(id==='a4_07_distribution'){
 q('T='+rhs,960,191,64)
 q('N_i@sim@mathrm{Binomial}(n,p_i)',960,445,68,2069,K,1,2.53)
 q('p_i=@tfrac16',960,621,61,2075.6,C)
  return
 }
 if(id==='a4_08_approximation'){
 q('N_i-np_i',960,177,78,0,K)
 word('Approximately normal',966,296,53,2089,C)
 row(475,[['(N_i-np_i)^2',2096,K],['@quad@longrightarrow@quad',2098],['@frac{(N_i-np_i)^2}{np_i}',2100,G]],65)
 q('T='+rhs,960,723,67,2106,G,1,2.41)
  return
 }
 if(id==='a4_09_table'){
 word('Chi-square',960,126,65,0,C)
 ca(278,637,1640,370)
 tick(1068,637,T,2127,K)
 q('P(T>@xi;H_0)=0.05',960,801,60,2120)
  return
 }
 if(id==='a4_10_pmf'){
 axis(165,585,1757)
 for(const i of arr(6)){
  const x=335+i*241
  die(x,715,59,i+1)
  stem(x,585,276,C,2156+i*.62)
  q('@tfrac16',x,225,52,2162,C)
 }
 q('P(X=i)=p_i',961,87,60,2168)
 word("PMF?",960,832,47,2178,K)

  return
 }
}
