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
 const key=id.split('_')[2],is=(...s:string[])=>s.includes(key)
 function graph(x:number,y:number,w:number,h:number,f:(v:number)=>number,c:string,s=0,a=1,d=2,fill=0,st=6){
   const p=at(s,d),n=Math.floor(100*p),pts=Array.from({length:n+1},(_,i):Point=>[x+w*i/100,y-h*f(i/100)])
   if(n<100)pts.push([x+w*p,y-h*mix(f(n/100),f((n+1)/100),p*100-n)])
   if(p*a===0)return
   if(fill)g.poly([[x,y],...pts,[x+w*p,y]],{fill:c,a:a*fill})
   g.path(pts,c,st,a*clamp(p*6),true)
 }
 function arrow(x:number,y:number,u:number,v:number,s=0,c:string=W,a=1,d=1.2){line(x,y,u,v,c,s,5,a,d,true)}
 function under(x:number,y:number,w:number,s:number,c:string=K,e=3000){line(x-w/2,y,x+w/2,y,c,s,5,1-at(e,.7),1.1)}
 function box(x:number,y:number,w:number,h:number,c:string,a=1){
   g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{fill:c,a})
 }
 function gaussian(v:number,m:number,s:number){return Math.exp(-.5*((v-m)/s)**2)}
 const post=(u:number)=>gaussian(u,.257,.066)+.748*gaussian(u,.656,.142)
 function density(x:number,y:number,w:number,h:number,s=0,a=1,axis=0){
  line(x-20,y,x+w+20,y,L,axis,4,a);q('@theta',x+w+64,y,56,axis,K,a)
  graph(x,y,w,h,post,C,s,a,3,.37)
 }
 const peak=.258,center=.50052
 function prior(x:number,y:number,w:number,h:number,s:number,c:string=V,a=1){
  line(x,y,x+w,y,L,0,4,a)
  graph(x,y,w,h,v=>gaussian(v,.5,.157),c,s,a,2.6,.38)
 }
 // The numerator is kept in two independently addressable terms,
 // so the arrows land on the factors, never on the fraction bar.
 function law(y:number,theta:string,x:string,s:number,alpha=1,annotate=false){
   const f=theta+'_{@Theta|X}(@theta|x)',r=theta+'_{@Theta}(@theta)',z=x+'_{X|@Theta}(x|@theta)'
   q(f,532,y,71,s,G,alpha,2.36)
   q('=',827,y,72,s,W,alpha,.89)
   line(897,y,1641,y,W,s,5,alpha,1.38)
   q(r,1055,y-81,68,s,V,alpha)
   q(z,1405,y-81,68,s,C,alpha,2.1)
   q(x+'_X(x)',1250,y+87,68,s,K,alpha)
   if(annotate){
    const a=alpha*(1-at(1273))
    word('Prior',1010,y-325,54,1200,V,a)
    arrow(1010,y-273,1042,y-159,1202,V,a,1.68)
    word('Model',1482,y-325,54,1210,C,a)
    arrow(1480,y-274,1410,y-159,1214.3,C,a,2.7)
   }
 }
 if(is('testing','evidence')){
  const shift=at(1188.4,1.27)
  word('Bayes’ rule',960,209,72,0,W,1-at(1194))
  const prev=1-at(1171)
  q('p_{@Theta}(@theta)',564,511,72,0,V,prev)
  arrow(780,511,1109,511,1154,C,prev,2.45)
  q('p_{@Theta|X}(@theta|x)',1352,511,72,1157,G,prev)
  under(1352,592,391,1162,G,1171)
  under(564,592,240,1166,V,1171)
  q('@Theta',729,439,80,1172,V,1-shift)
  q('X',1169,439,80,1183,C,1-shift)
  for(let j=0;j<6;j++){
   const x=550+j*72
   line(x,669,x,669-[65,129,96,35,111,94][j],V,1174+j*.33,9,1-shift)
  }
  q('p_{@Theta}',730,759,54,1177,V,1-shift)
  law(430,'p','p',1189.57,shift,true)
  under(1398,409,383,1220,C,1234)
  under(1050,409,218,1236,V,1243)
  under(1250,593,217,1244,K,1250)
  under(534,501,387,1251,G,1272)
  q('p_{@Theta|X}(@,@cdot@,|x)',960,731,79,1261,G)
 }
 if(is('density')){
  law(219,'p','p',0)
  law(657,'p','f',1283)
  under(1407,631,363,1287,C,1296)
  under(1250,811,175,1290,K,1296)
  const a=at(1297,1.6)
  if(a){
    const v=1-at(1304,1.3)
    q('@Theta',128,432,60,1297,V,v)
    arrow(174,427,363,427,1299,G,v)
    q('f_{@Theta|X}(@theta|x)',568,432,56,1304,G)
   }
 }
 if(is('parabola','trajectory')){
  const x=185,y=464,w=1373
  const f=(p:number)=>.92-2.98*(p-.52)**2
  line(x,y,x+w+74,y,L);line(x,y,x,98,L)
  q('t',x+w+121,y,57,1373,K)
  q('Z',x,62,60,1377,G)
  graph(x,y,w,338,f,G,1325.3,1,7.7,0,6)
  const h=at(1325.3,7.7)
  g.dot(x+h*w,y-338*f(h),15,G,span(1318.5,1335),true)
  const o=at(1346,1.5)*(1-at(1354))
  graph(x,y,w,338,p=>.78-2.36*(p-.58)**2,V,1346,o,2.8)
  graph(x,y,w,338,p=>1.01-2.74*(p-.45)**2,K,1348,o,2.8)
  const ds=[11,-18,32,-28,-24,19,32,-20,26,-16]
  ds.forEach((v,i)=>{
    const r=(i+.65)/10,u=x+r*w,z=y-338*f(r)
    const a=at(1355+i*.56)
    g.dot(u,z+v,11,C,a,true)
    line(u,z,u,z+v,H,1363+.155*i,4,1,1)
  })
  row(602,[['Z_t',1335,G],['=@Theta_0',1336],['+t@Theta_1',1337],['+t^2@Theta_2',1338.1]],68)
  row(748,[['X_t',1355,C],['=Z_t',1357,G],['+W_t',1357.86,H],['@qquad t=1,2,@dots,n',1378,L]],59)
  under(1095,664,624,1350,K,1355)
  under(694,816,534,1380,C,1386)
  q('f_{@Theta}(@theta)',461,123,54,1396,V)
  q('f_{X|@Theta}(x|@theta)',1431,123,54,1404,C)
  arrow(1482,193,1370,307,1414,C,1-at(1422))
  under(1020,665,737,1407,G,1414)
  under(688,808,468,1414,H,1423)
  arrow(577,116,712,116,1426,V)
  arrow(1247,116,1192,116,1428,C)
  q('f_{@Theta|X}(@theta|x)',956,115,56,1431,G)
 }
 if(is('vector')){
  law(237,'f','f',0)
  row(486,[['@theta',1454,V],['=(@theta_0,@theta_1,@theta_2)',1457,V]],68,553)
  row(486,[['x',1462,C],['=(x_1,@ldots,x_n)',1463.5,C]],68,1390)
  row(688,[['f_{@Theta_0,@Theta_1,@Theta_2|X_1,@ldots,X_n}',1470,G,2.4],['(@theta_0,@theta_1,@theta_2',1477,V],['@mid x_1,@ldots,x_n)',1473,C]],61)
  under(552,550,501,1496,V)
  under(1385,550,469,1498,C)
 }
 if(is('coin','frequency','prior')){
  const a=1-at(1527,1.43)
  law(316,'f','p',0,a)
  under(1408,302,372,1517,C,1527)
  q('p_X(x)=@int f_{@Theta}(@theta)@,p_{X|@Theta}(x|@theta)@,d@theta',960,650,65,1520,W,a,2.42)
  // Edge and face are drawn separately as the coin turns.
  const p=at(1527.36,.77),r=1.86*pi*(at(1529,2.6)+at(1534,3)),rx=143*Math.cos(r)
  for(let j=0;j<2;j++){
   const cx=442+j*15,cy=362
   const ring=(b:number):Point[]=>Array.from({length:73},(_,i)=>[cx+b*rx*Math.cos(i*pi/36),cy+b*143*Math.sin(i*pi/36)])
   g.poly(ring(1),{fill:j?K:P.orange,line:W,st:2,a:p})
   if(j)g.path(ring(.86),B,3,p,true)
  }
  q(rx>=0?'H':'T',458,362,80,0,B,p*at(1528.47)*clamp((Math.abs(rx)-49)/58))
  q('@theta=P(H)',450,605,64,1531,K)
  word('tosses',1083,218,51,1534,L)
  q('n',934,218,70,1534,W)
  word('heads',1546,218,51,1535,C)
  q('X',1400,218,70,1535,C)
  const d=1-at(1588)
  row(450,[['@widehat{@Theta}_n',1547,G],['=',1549],['@dfrac{X}{n}',1552,C,2.34]],82,1230,d)
  under(1244,592,373,1557,K,1565)
  row(718,[['@dfrac{X}{n}',1570,C],['@xrightarrow{P}',1573],['@theta',1575,K]],64,1252,d)
  q('f_{@Theta}(@theta)',1222,374,65,1591,V)
  const a1=at(1612,2),a2=at(1633,3)
  line(834,684,1610,684,L,1598)
  q('0',906,738,49,1605)
  q('1',1548,738,49,1605)
  q('@tfrac12',1227,749,62,1632,K)
  box(906,565,642,119,V,a1*(.54-.4*a2))
  line(906,565,1548,565,V,1617,6,1-.7*a2,2.8)
  graph(906,684,642,251,v=>gaussian(v,.5,.103),G,1634,1,3.2,.46)
  under(1228,812,219,1650,K,1657)
  arrow(774,415,655,415,1664,G)
  q('f_{@Theta|X}(@theta|x)',453,791,61,1666,G)
 }
 // The lecturer says "and so on" after the five masses summing to 0.9.
 // Keep the tail open instead of inventing a final point or renormalizing.
 if(is('posterior','boss','error','map')){
  const masses=[2,3,1,1,2],nums=[1772,1767,1775.35,1776.73,1778.1]
  q('p_{@Theta|X}(@cdot|x)',493,107,62,0,G)
  q('f_{@Theta|X}(@cdot|x)',1361,107,62,1687,C)
  line(142,553,861,553,L,1687)
  q('@theta',918,553,51,1696,K)
  masses.forEach((m,j)=>{
   const x=253+j*108,y=553-m*89,s=1687+j*.73,w=at(s,1.43)
   line(x,553,x,y,G,s,7,1,1.43);g.dot(x,553+(y-553)*w,11,G,w,true)
   q('.'+m,x,y-53,52,nums[j],j===1?K:W,1,.82)
   if(j===1){arrow(362,656,362,567,1851,K);q('@theta^*',362,712,56,1854,K)}
  })
  q('@ldots',796,498,49,1779,W)
  density(1040,553,647,292,1690,1,1689)
  arrow(1467,195,1467,301,1738,K,1-at(1752),2.55)
  under(1361,163,381,1707,C,1725)
  under(493,163,383,1726,G,1739)
  graph(1040,553,647,292,post,K,1714,span(1714,1724),5.2,0,5)
  under(493,167,381,1785,K,1796)
  under(493,168,343,1758,G,1764)
  const e=1-at(1850)
  row(678,[['1',1817],['-0.2',1818,G],['=0.8',1819,H]],64,944,e)
  row(797,[['1',1826],['-0.3',1828,K],['=0.7',1830,H]],64,944,e)
  under(944,852,454,1840,K,1850)
  arrow(150,272,225,318,1811,G,1-at(1823))
  arrow(180,224,297,224,1823,K)
  word('MAP',180,142,51,1862,K)
  row(725,[['p_{@Theta|X}(@theta^*|x)',1867,G],['=@max_{@theta}p_{@Theta|X}(@theta|x)',1872,W,2.4]],61,1175)
  under(1175,820,817,1881,K)
 }
 if(is('peak','nearby','mean','loss')){
  const x=256,y=557,w=1364,h=420,r=x+w*peak,u=x+w*center
  density(x,y,w,h)
  q('f_{@Theta|X}(@theta|x)',1337,114,61,0,C)
  for(let j=0;j<2;j++){
   const k=j?.656:peak,X=x+w*k,Y=y-h*post(k)
   const a=span(j?1900:1904,1915)+span(j?2084:2088,2093)
   arrow(X,Y-94,X,Y-9,0,K,a)
   const m=span(1961,1973)
   graph(X-37,y,74,h,p=>post(k+(p-.5)*74/w),K,1963,m,1.5,.84)
  }
  line(r,y-h*post(peak),r,y,K,1917,5)
  q('@theta_{@mathrm{MAP}}',r,641,64,1923,K)
  under(1337,174,416,1996,C,2005)
  row(790,[['P(@Theta=@theta|X=x)',1952],['=0',1956,H]],65,960,1-at(1979))
  line(u,y-h*post(center),u,y,G,2006,5)
  arrow(u,665,u,567,2009.6,G,1,2.57)
  q('@mathbb E[@Theta|X=x]',u+133,726,63,2018,G)
  under(r,716,205,2033,K,2037)
  under(u+133,798,457,2036,G,2041)
  under(1337,174,416,2067,C,2077)
  under(u+133,798,457,2099,G)
 }

}
