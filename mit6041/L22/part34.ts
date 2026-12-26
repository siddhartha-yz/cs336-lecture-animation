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
 const a=id.slice(0,5),j=Number(id.slice(3,5))
 const th='@Theta',hat='@hat{@Theta}',err='@tilde{@Theta}',mean='E[@Theta@mid X]',variance='@operatorname{var}',cov='@operatorname{Cov}'
 function bar(x:number,y:number,u:number,v:number,c:string,a=1){
  if(u>x&&v>y)g.poly([[x,y],[u,y],[u,v],[x,v]],{fill:c,a})
 }
 function curve(f:(t:number)=>Point,start:number,d:number,c:string,w=6,a=1,area?:number){
  const p=at(start,d)
  if(a*p<=0)return
  const ps=Array.from({length:121},(_,i)=>f(p*i/120))
  if(area!==undefined)g.poly([[ps[0][0],area],...ps,[ps[120][0],area]],{fill:c,a:a*.48*clamp(p*6)})
  g.path(ps,c,w,a*clamp(p*6),true)
 }
 function under(x:number,y:number,w:number,s:number,e:number,c:string=K,d=1){
  line(x-w/2,y,x+w/2,y,c,s,5,1-at(e,.7),d)
 }
 function lhs(y:number,l:string,r:string,s:number,v:number,n=65,x=820,c:string=W,f:string=K){
  if(l)q(l,x-62,y,n,s,c,1,1.65,'right')
  q('=',x,y,n,v,W,1,.48); q(r,x+60,y,n,v+.4,f,1,2,'left')
 }
 const X=(r:number)=>192+(r-3)*111,Y=(h:number)=>704-(h-4)*92
 const lo=(r:number)=>Math.max(4,r-1),hi=(r:number)=>Math.min(10,r+1)
 const mid=(r:number)=>(lo(r)+hi(r))/2
 function strip(s=0,o=1){
  line(142,766,1182,766,L,0,4,o,.7,true);line(142,766,142,67,L,0,4,o,.7,true)
  q('x',1212,766,52,0,C,o);q('@theta',142,37,51,0,G,o)
  for(const h of [4,10]){
   line(132,Y(h),152,Y(h),G,s,4,o);q(String(h),85,Y(h),47,s,G,o)
  }
  for(const r of [3,5,9,11]){
   line(X(r),756,X(r),776,C,s+4,4,o);q(String(r),X(r),814,47,s+4,C,o)
  }
  const p=at(s+6,6)
  if(p>0){
   const h=4+6*p
   g.poly([[X(3),Y(4)],[X(5),Y(4)],[X(h+1),Y(h)],[X(h-1),Y(h)]],{fill:C,fillAlpha:.29,line:C,a:o*clamp(8*p),st:5})
  }
 }
 function section(r:number,s:number,o=1){
  const x=X(r),top=Y(hi(r)),bottom=Y(lo(r))
  line(x,766,x,top-38,H,s,4,o,2.2)
  line(x,bottom,x,top,K,s+2.2,11,o,1.54)
  for(const y of [top,bottom])g.dot(x,y,9,K,o*at(s+2.2+(y===top?1.4:0),.4),true)
 }
 function graph(o=1){
  for(const [r,h,s,d] of [[3,5,652.6,6.8],[5,9,660,4.6],[9,11,665,2.9]])
   line(X(r),Y(mid(r)),X(h),Y(mid(h)),K,s,8,o,d)
 }
 const first=hat+'='+mean,sign=err+'='+hat+'-@Theta',zero='E['+err+'@mid X]',product='E['+err+'h(X)]',orth=cov+'('+err+','+hat+')'
 function dial(y:number,r:number,s:number,o=1){
  line(315,y,1610,y,L,0,4,o,1,true)
  line(960,y-23,960,y+23,W,0,5,o)
  q('@Theta',960,y+86,63,0,G,o)
  const x=960+r*464
  g.dot(x,y,14,K,at(s)*o,true)
  q(hat,x,y-78,64,s,K,o)
  line(960,y,x,y,H,s,9,o,.7)
 }
 if(id.startsWith('a3')){
  if(j===1){
   q(first,960,303,93,0,K)
   word('Signal processing',488,601,53,1056,C)
   word('Communications',982,601,53,1057,G)
   word('Control theory',1459,601,53,1058,W)
   under(1108,414,535,1079,1084)
   return
  }
  if(j===2){
   q(first,960,118,72,0,K)
   q(sign,960,306,77,1100,H)
   dial(591,at(1105,2)-2*at(1111,2)+at(1116,2),1102)
   return
  }
  if(j===3){
   q(first,488,97,65,0,K);q(sign,1407,97,65,0,H)
   row(291,[['E['+err,1124,H,2.2],['@mid X]',1126.8,W,2.3]],77,535)
   q('=',830,291,72,1130)
   row(291,[['E['+hat,1131,K,2.2],['-@Theta',1133,G,2],['@mid X]',1135,W,2.4]],73,1220)
   q('=',830,465,72,1139.5)
   q('E['+hat+'@mid X]-',907,465,71,1141,K,1,2.4,'left')
   q('E[@Theta@mid X]',1322,465,71,1144.1,G,1,2.5,'left')
   under(1086,539,334,1159,1185,K)
   q('=',830,667,72,1185)
   q(hat+'-',1081,667,74,1187,K,1,2.4)
   q(hat,1464,667,74,1192.8,G,1,2.1)
   q('=0',1651,667,74,1195.8)
   return
  }
  if(j<=5){
   q(sign,960,122,68,0,H)
   q(zero+'=0',960,295,84,0,G)
   q('E['+err+'@mid X=x]=0',960,480,75,1238,C)
   under(960,557,693,1248,1268,C)
   under(960,378,575,1270,1283,G)
   if(j===5){
    const o=1-at(1304)
    line(403,693,1517,693,L,0,3,o)
    const z=456*(1-at(1304,3.5))
    for(const h of [1,-1])line(960,693,960+h*z,693,h>0?K:H,h>0?1294:1297,12,o,1.5)
    q('E['+err+']=0',524,701,70,1305,G)
    q(hat,1113,701,83,1313,K)
    word('unbiased',1347,705,60,1316,K)
    under(1347,775,276,1316.6,1328,K,2.8)
   }
   return
  }
  if(j<=7){
   q(zero+'=0',960,97,63,0,G)
   row(277,[['E['+err,1350,H,2.3],['h(X)',1353,K,2.5],['@mid X]',1357,W,2.5]],75,536)
   under(560,351,185,1364,1380,K)
   q('=',955,277,78,1381.5)
   row(277,[['h(X)@cdot',1383,K,2.2],[zero,1385.6,G,2.5]],73,1388)
   under(1518,356,392,1389.6,1405,G,1.9)
   q('0',1518,415,54,1391.4,G)
   q('=0',1004,450,76,1394.1)
   q('E['+zero.replace('@mid X','h(X)@mid X')+']=0',951,580,64,1402)
   row(768,[['E['+err,1412,H,2.4],['h(X)]',1415,K,2.5],['=0',1418,W,2]],76,967)
   line(533,580,438,734,K,1422,4,1,2,true)
   word('Iterated',296,594,46,1425,K)
   word('expectations',296,678,46,1428,K)
   return
  }
  if(j<=9){
   q(orth,960,652,70,0,W,1-at(1465))
   q(product+'=0',563,108,65,1462,K)
   q('E['+err+']=0',1368,108,65,1463,G)
   q(cov+'('+err+',h(X))',474,299,75,1465,W,1,2.5)
   q('=',852,299,76,1469)
   row(299,[['E['+err,1471,K,2.5],['h(X)]-',1474,K,2.4]],76,1211)
   row(443,[['E['+err+']@cdot',1478,G,2.5],['E[h(X)]',1483,W,2.5]],74,1264)
   under(1211,365,419,1491,1499,K,2)
   under(1110,505,220,1501,1510,G,2)
   row(588,[['=',1495],['0-',1497,K,2.3],['0',1506,G],['=0',1510,W]],79,1048)
   if(j===9){
    q(orth,489,761,73,1531,W,1,2.5)
    q('=0',902,761,73,1544,G)
    q('h(X)='+hat,1429,761,63,1536,K)
    under(694,828,696,1556,1559,H,2.1)
   }
   return
  }
  if(j===10){
   q(orth+'=0',960,144,78,0,H)
   row(378,[['E['+err+'h(X)@mid X]=',1568],['h(X)',1574,K],[zero,1578,G]],65)
   q(product+'=0',960,599,73,1583,C)
   under(960,239,827,1592,1598,H)
   return
  }
  if(j<=12){
   q(orth+'=0',960,119,78,0,G)
   q(first,960,299,72,0,K)
   const r=at(1604,2)-at(1625,3)+at(1641,3)-.64*at(1656,1.8)+.64*at(1661,2)-.64*at(1673,2)
   // Keep the sign convention of the blackboard during the speaker's slip.
   dial(578,r,1603,1-at(1678))
   q('E[(@Theta-'+hat+')^2]',960,647,78,1681,C)
   under(960,725,490,1684,1698,C)
   return
  }
  q(sign,565,126,70,0,H);q('@Theta='+hat+'-'+err,1327,126,70,1712,G)
  q(orth+'=0',960,308,69,0,W)
  row(500,[[variance+'(@Theta)=',1731,G],[variance+'('+hat+')+',1733,C],[variance+'('+err+')',1735,H]],67)
  if(j>13){
   const p=.49+.28*at(1772,4)+.12*at(1788,4)+.11*at(1802,4)
   bar(266,634,1654,668,G,at(1748,2))
   bar(266,691,266+1388*p,752,C,at(1756,2))
   bar(266+1388*p,691,1654,752,H,at(1780,2))
   word('Total variance',960,824,53,1817,G)
  }
  return
 }
 const slope='@frac{'+cov+'(X,@Theta)}{'+variance+'(X)}',dx='(X-E[X])'
 const linear=hat+'_L',loss='E[(@Theta-aX-b)^2]'
 const exact=linear+'=E[@Theta]+'+slope+dx
 function fit(p:number,s:number,o=1){
  line(X(3),Y(7-4*p),X(11),Y(7+4*p),G,s,7,o,s>2000?8.6:5.5)
 }
 if(j<=2){
  strip();graph()
  q(mean,1534,148,74,0,K)
  for(const h of [5,9])g.dot(X(h),Y(h),14,K,span(1851,1857),true)
  if(j===1){
   q('@int @theta f_{@Theta@mid X}(@theta@mid x)@,d@theta',1528,414,56,1872)
   q('@int@!@cdots@!@int',1528,647,70,1878,L)
  }else{
   q(hat+'=aX+b',1534,385,67,1905,G)
   const p=.35-.56*at(1919,1.3)+1.06*at(1922,2.8)
   fit(p,1913)
   under(1534,461,430,1926,1929,G)
  }
  return
 }
 if(j<=4){
  q(hat+'=aX+b',960,117,80,0,G)
  q(loss,960,299,77,1942)
  if(j===3){
   under(960,376,620,1954,1967)
   q('@min_{a,b}',441,297,70,1968.6,K)
  }else{
   row(467,[['=',1980],['E[@Theta^2]+',1982,G],['a^2 E[X^2]+',1986,C],['b^2+',1990,K],['@cdots',1993]],68)
   row(638,[['h(a,b)',2002,K,2.3]],76,960)
   word('quadratic',1367,636,55,2007)
   under(1367,693,255,2009,2014,K,2.1)
   q('@partial_a h=0,@qquad @partial_b h=0',960,800,58,2016)
  }
  return
 }
 if(j===5){
  q(hat+'=aX+b',960,105,79,0,G)
  q('@partial_a h=@partial_b h=0',960,240,61,0)
  row(446,[[linear+'=',2024],['E[@Theta]+',2026], [slope+'@cdot',2028,K,2.4],[dx,2031,C]],71)
  under(1115,565,340,2035,2054,K,2.8)
  q('a',1115,622,66,2038,K)
  q('b=E[@Theta]-aE[X]',960,760,68,2042,G)
  return
 }
 if(j<=9){
  const no=span(2196,2218,1.7)
  strip(0,1-no);graph(.72*(1-no));fit(.9,2067.5,1-no)
  const x=1522
  q(linear+'=E[@Theta]+',x,126,65,0,G)
  q(slope+dx,x,279,53,0,C)
  q(cov+'(X,@Theta)>0',x,477,60,2093,K,1-span(2195,2219,1.1))
  q(cov+'(X,@Theta)=0',x,487,60,0,K,span(2196.4,2217,1.2))

  q(linear+'=E[@Theta]',637,405,92,0,G,no)
  const news=span(2105,2195)
  line(X(3),Y(7),X(11),Y(7),W,2106,4,news,2)
  line(X(7),766,X(7),Y(7),W,2123,4,news,1.4)
  const step=at(2137,2.6)
  line(X(7),Y(7),X(7+2*step),Y(7),K,0,8,step*news)
  line(X(9),Y(7),X(9),Y(8.8),H,2147,8,news,2)
  g.dot(X(9),Y(8.8),11,H,at(2149)*news,true)
  q('X>E[X]',x,681,65,2139,K,1-at(2195))
  under(x,764,290,2163,2186,K)
  return
 }
 q(exact,960,147,62,0,G)
 const mse='E[('+linear+'-@Theta)^2]',goal='(1-@rho^2)@sigma_{@Theta}^2'
 row(365,[[mse+'=',2234],[goal,2238,K,2.3]],77)
 under(1265,455,414,2240,2246,G,2.1)
 const p=.35+.32*at(2277,3)+.33*at(2290,3)-at(2311,3.5)+.64*at(2345,5)
 bar(335,554,1585,596,G,at(2250))
 bar(335,620,335+1250*(1-p*p),674,H,at(2254))
 q('@sigma_{@Theta}^2',233,578,58,2250,G)
 q('E[('+linear+'-@Theta)^2]',175,653,40,2254,H)
 q('@rho=1@quad@Longrightarrow@quad '+mse+'=0',960,789,60,2297,C,1-at(2310))
 q('@rho=0@quad@Longrightarrow@quad '+mse+'=@sigma_{@Theta}^2',960,789,60,2318,C,1-at(2334))
 if(j===12)row(793,[[linear+'-@Theta',2362,H],['@longmapsto',2367],[mse,2369,K]],61)
}
