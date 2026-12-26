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
 function dot(x:number,y:number,s:number,c:string=G,a=1,r=10){g.dot(x,y,r,c,a*at(s,.52),true)}
 function bar(x:number,y:number,u:number,s:number,c:string=K,a=1){
  line(x,y,u,y,c,s,10,a,1.36)
  line(x,y-20,x,y+20,c,s,6,a,.43);line(u,y-20,u,y+20,c,s+.96,6,a,.43)
 }
 const min='@min_{@theta_0,@theta_1}@sum_{i=1}^n(y_i-@theta_0-@theta_1x_i)^2'
 const mdl='y@approx@theta_0+@theta_1x', exact='Y=@theta_0+@theta_1 X+W', iid='W_i@sim N(0,@sigma^2)'
 // Direct redrawing of slide at 620 s: six crosses, not scores or simulated data.
 const sat:Point[]=[[.082,.088],[.211,.81],[.365,.234],[.541,.184],[.773,.815],[.893,.947]]
 const sx=(u:number)=>199+907*u, sy=(v:number)=>708-512*v
 const yhat=(x:number,m=0)=>.16+.664*x+m*(x-.38)
 function crosses(x:number,y:number,s:number,c:string=G,a=1){
  line(x-10,y-10,x+10,y+10,c,s,6,a,.36);line(x-10,y+10,x+10,y-10,c,s+.12,6,a,.36)
 }
 function satplot(start=0,m=0,alpha=1,rs=0,draw=1){
  axis(179,708,1162)
  line(199,747,199,119,L,4,3,1,1,true)
  q('x',1144,761,53,1,C);q('y',126,135,53,1,G)
  for(let i=0;i<6;i++){
   const [x,y]=sat[i],u=sx(x),v=sy(y),h=sy(yhat(x,m))
   if(draw)line(u,h,u,v,K,rs+(i===1?0:3+i*.68),5,draw)
   crosses(u,v,start+i*.58)
  }
  line(sx(0),sy(yhat(0,m)),sx(.97),sy(yhat(.97,m)),C,0,6,alpha)
 }
 const fit='@widehat{@theta}_1=@frac{@sum_{i=1}^n(x_i-@bar x)(y_i-@bar y)}{@sum_{i=1}^n(x_i-@bar x)^2}'
 const b0='@widehat{@theta}_0=@bar y-@widehat{@theta}_1@bar x'
 const cv='@operatorname{cov}(X,Y)',vr='@operatorname{var}(X)'
 const bars='@bar x=@frac{x_1+@cdots+x_n}{n},@qquad@bar y=@frac{y_1+@cdots+y_n}{n}'
 const mmdl="y@approx@theta_0+@theta x+@theta'x'+@theta''x''"
 const mm="(y_i-@theta_0-@theta x_i-@theta'x_i'-@theta''x_i'')^2"
 const h='y@approx@theta_0+@theta_1 h(x)'
 function mean(){
  row(187,[['@mathbb E[Y]=',1151,G],['@theta_0+',1154,W],['@theta_1@mathbb E[X]',1157,C,2.5]],66)
  row(412,[['@theta_0=',1167,W],['@mathbb E[Y]-',1170,G],['@theta_1@mathbb E[X]',1174.25,C,2.53]],66)
 }
 function moment(){
  row(156,[['@mathbb E[X]=',1281.1,C],['@mathbb E[W]=0',1284.3,K]],60)
  row(573,[[cv,1323,G,2.52],['=',1327,W],['@theta_1@cdot',1335,W], [vr,1337,C,2.35]],65)
 }
 function sampled(){
  row(115,[['@widehat{@theta}_1=',0],[ '@frac{@frac1n@sum_{i=1}^n(x_i-@bar x)(y_i-@bar y)}{@frac1n@sum_{i=1}^n(x_i-@bar x)^2}',0,C]],61)
  row(409,[[vr+'@quad',1389],[ '@longleftarrow',1391],['@frac1n@sum_{i=1}^n(x_i-@bar x)^2',1393,C,2.5]],58)
  row(629,[[cv+'@quad',1406],['@longleftarrow',1410],['@frac1n@sum_{i=1}^n(x_i-@bar x)(y_i-@bar y)',1415,G,2.5]],58)
 }
 // Original board is a schematic without tick marks. Ten crosses on a rising curve.
 // Smooth quadratic and degree-ten interpolant go through the same x-positions.
 const xn=arr(10).map(j=>(1-Math.cos((2*j+1)*pi/20))/2)
 const q2=(u:number)=>.16+.56*u*u
 const perturb=[.015,-.031,.024,-.024,.033,-.037,.042,-.011,.026,-.022]
 function over(u:number){
  let v=.182
  for(let i=0;i<10;i++)v*=2*(u-xn[i])
  v*=512
  for(let i=0;i<10;i++){
   let w=perturb[i]
   for(let j=0;j<10;j++)if(j!==i)w*=(u-xn[j])/(xn[i]-xn[j])
   v+=w
  }
  return v+q2(u)
 }
 const xy=(u:number,v:number):Point=>[210+885*u,682-570*v]
 function sketch(){
  axis(102,721,1176)
  line(152,763,152,93,L,0,4,1,1,true)
  q('x',1160,786,56,0,C);q('y',96,97,56,0,G)
  xn.forEach((u,i)=>dot(...xy(u,q2(u)+perturb[i]),1745.7+i*.68,G,1,12))
 }
 function plot(f:(u:number)=>number,s:number,c:string,a=1,d=3.8){
  const p=at(s,d)
  if(p*a>0)g.path(trace(r=>{const z=r*p;return xy(z,f(z))},220),c,6,a*clamp(6*p),true)
 }
 function quad(){
  sketch()
  q('h(x)=x^2',1480,372,62,1769,C)
  q('y@approx@theta_0+@theta_1 x^2',1480,526,59,1775,K)
  plot(q2,1760,K)
 }
 if(id==='a3_01_variables'){
 q(min,960,210,71,0,K)
 word('Derivatives',546,523,52,1061,W)
 q('@theta_0,@ @theta_1',548,660,67,1064,C)
 line(826,573,1062,573,W,1067,6,1,1.35,true)
 word('Linear equations',1386,522,55,1080,G)
 q('@theta_0,@ @theta_1',1386,660,67,1084,C)
 hilite(959,322,844,1071,1078)
  return
 }
 if(id==='a3_02_solution'){
 q(mdl,960,95,64,0,C)
 q(bars,960,294,57,1094,G,1,2.6)
 q(fit,960,527,68,1099,C,1,2.5)
 q(b0,960,750,65,1103,K)
 hilite(960,817,558,1108,1114)
  return
 }
 if(id==='a3_03_independent'){
 q(mdl,960,123,67,0,C)
 row(368,[['Y=',1118,G],['@theta_0+@theta_1X+',1122,C],['W',1127,K]],76)
 q('W@perp X',960,589,67,1129,K)
 hilite(960,646,215,1135,1140,H)
 q('@mathbb E[W]=0',960,777,60,1146,K)
  return
 }
 if(id==='a3_04_expected'){
 q(exact,960,93,64,0,W)
 row(274,[['@mathbb E[Y]=',1151,G],['@theta_0+',1154,W],['@theta_1@mathbb E[X]',1157,C,2.4]],66)
 q('@mathbb E[W]=0',960,454,56,1161,K)
 row(672,[['@theta_0=',1167,W],['@mathbb E[Y]-',1170,G],['@theta_1@mathbb E[X]',1174.25,C,2.53]],67)
 hilite(960,761,738,1178,1183)
  return
 }
 if(id==='a3_05_intercept'){
 mean()
 hilite(914,485,164,1185,1192,G)
 q('@bar y',861,662,75,1195,G)
 q('-',994,662,73,1199)
 q('@bar x',1222,662,75,1212,C)
 hilite(1230,485,163,1203,1209,C)
 q('@widehat{@theta}_1',1097,662,75,1219,K)
 q('@widehat{@theta}_0=',679,662,75,1226,W)
 hilite(956,760,711,1236,1241)
 hilite(1097,728,88,1243,1251,K)
  return
 }
 if(id==='a3_06_slope'){
 q(fit,960,165,70,0,C)
 q(exact,960,413,67,1269,W)
 word('Assume for simplicity',960,541,46,1277,W)
 row(706,[['@mathbb E[X]=',1281.1,C,2.52],['@mathbb E[W]=0',1284.3,K,2.55]],65)
 hilite(616,281,109,1287,1290,C)
  return
 }
 if(id==='a3_07_multiply'){
 moment()
 row(353,[['YX=',1295,G,2.4],['@theta_0@cdot',1299,W,2.3],['X+',1303,C,2.46],['@theta_1X^2+',1306.4,C,2.4],['XW',1310,K]],65)
 q('@mathbb E[XW]=0',960,758,59,1347,K)
 hilite(960,651,730,1352,1357)
  return
 }
 if(id==='a3_08_ratio'){
 row(141,[[cv,0,G],['=@theta_1',0,W],[vr,0,C]],65)
 q('@theta_1=@frac{'+cv+'}{'+vr+'}',960,370,66,1360,W,1,2.46)
 q('@frac{@sum_{i=1}^n(x_i-@bar x)(y_i-@bar y)}{@sum_{i=1}^n(x_i-@bar x)^2}',960,655,64,1368,C,1,2.3)
 q('@div n',1421,718,54,1378,K)
 q('@div n',1421,612,54,1383,K)
  return
 }
 if(id==='a3_09_estimates'){
 sampled()
 hilite(1167,518,634,1399,1405,C)
 hilite(1141,741,830,1417,1420,G)
  return
 }
 if(id==='a3_10_interpret'){
 q('@theta_1=@frac{'+cv+'}{'+vr+'}',960,157,65,0,W)
 hilite(960,274,500,1426,1433)
 q(fit,960,444,69,1434,C,1,2.6)
 q(b0,960,685,66,1442,G)
 hilite(961,550,921,1456,1467,C)
 hilite(960,764,571,1467,1478,G)
  return
 }
 if(id==='a4_01_explain'){
 q(mdl,1480,432,61,0,C)
 satplot(0,0,1,0,1-at(1524))
 word('SAT',640,795,55,1529,C)
 word('MIT GPA',381,106,56,1533,G)
 hilite(1480,502,408,1539,1545,K)
  return
 }
 if(id==='a4_02_family'){
 word('MIT GPA',1547,433,60,0,G)
 q('y',1547,537,65,0,G)
 const data=['SAT','Family income','Education']
 data.forEach((name,i)=>{
  const s=[1551,1556,1561][i],y=178+255*i
  word(name,477,y,56,s,C)
  q(["x","x'","x''"][i],900,y,63,s+1,K)
  line(989,y,1343,435+(i-1)*40,L,s+2,4,1,1.76,true)
 })
  return
 }
 if(id==='a4_03_multiple'){
 word('Multiple linear regression',960,131,54,0,C)
 row(363,[['y@approx',1571,G],['@theta_0+',1573],['@theta x+',1575,C],["@theta'x'+",1577,C],["@theta''x''",1579,C]],65)
 q("(x_i,x_i',x_i'',y_i)",960,604,67,1593,K)
 q('i=1,@ldots,n',960,773,52,1603)
  return
 }
 if(id==='a4_04_loss'){
 q(mmdl,960,148,70,0,G)
 q(mm,960,392,63,1613,K,1,2.56)
 row(683,[["@min_{@theta_0,@theta,@theta',@theta''}",1624,W,2.5],['@sum_{i=1}^n'+mm,1626,C,2.52]],56)
 hilite(960,236,701,1634,1640)
  return
 }
 if(id==='a4_05_equations'){
 q('@sum_{i=1}^n'+mm,960,193,62,0,C)
 word('Derivatives',563,502,56,1647,G)
 q("@theta_0,@theta,@theta',@theta''",562,649,65,1651,W)
 line(853,567,1059,567,K,1656,5,1,1.45,true)
 word('Linear equations',1395,500,54,1659,G)
 word('Computer',1395,653,54,1662,K)
 word('Matrix notation',960,797,52,1678,C)
 hilite(1398,568,380,1696,1705,G)
  return
 }
 if(id==='a4_06_variables'){
 q(mdl,959,157,68,0)
 word('SAT',585,345,55,1718,C)
 word('MIT GPA',1342,345,55,1722,G)
 line(742,346,1126,346,W,1720,4,1,1.25,true)
 row(549,[['x',1724,C],['@quad@longrightarrow@quad',1727],['x^2',1729,K]],67)
 q('y@approx@theta_0+@theta_1 x^2',960,754,65,1732,K)
  return
 }
 if(id==='a4_07_points'){
 sketch()
 plot(u=>.075+.54*u,1754,C,1-at(1762,1.65))
 q('y@approx@theta_0+@theta_1x',1480,209,59,1754,C,1-at(1762,1.65))
 plot(q2,1762,K)
 q('h(x)=x^2',1480,372,62,1769,C)
 q('y@approx@theta_0+@theta_1 x^2',1480,526,59,1775,K)
  return
 }
 if(id==='a4_08_linear'){
 q(mmdl,960,115,62,0,C)
 row(303,[['y@approx',0,G],['@theta_0+',0,W],['@theta_1 x^2',0,K]],68)
 hilite(979,379,260,1792,1797,K)
 q(h,960,498,68,1803,C)
 row(693,[['(x_i,y_i)',1810,G],['@longrightarrow',1813],['(h(x_i),y_i)',1817,K]],65)
  return
 }
 if(id==='a4_09_choose'){
 quad()
 plot(u=>.075+.54*u,1842,C,1-at(1847))
 q('y@approx@theta_0+@theta_1x',1480,209,59,1827,C,1-at(1847))
  return
 }
 if(id==='a4_10_functions'){
 sketch()
 plot(q2,0,K)
 q(h,1481,315,58,0,C)
 q('h(x)',1480,488,66,1868,K)
 hilite(1481,551,166,1877,1882)
 q('n=10',1480,673,60,1883,G)
  return
 }
 if(id==='a4_11_overfit'){
 sketch()
 plot(q2,0,K,1-.68*at(1909,2))
 plot(over,1910,H,1,7.5)
 row(208,[['h_1(x),h_2(x),@ldots',1895,C]],55,1490)
 word('10th degree',1480,369,56,1903,H)
 q('n=10',1480,673,60,0,G)
 hilite(1480,422,316,1923,1930,H)
  return
 }
 if(id==='a4_12_parameters'){
 sketch()
 plot(q2,0,K,.37)
 plot(over,0,H,1-.68*at(1976,2))
 word('Data points',1462,208,56,1944,G)
 q('10',1462,332,71,1969,G)
 word('Free parameters',1462,515,53,1960,H)
 q('10',1462,650,71,1972,H)

  return
 }
}
