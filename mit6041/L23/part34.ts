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
 const scene=id.split('_')[2],is=(...names:string[])=>names.includes(scene)
 const T='@theta',D='@hat{@Theta}',d='@hat{@theta}',A='@Theta',s='@sigma',E='@mathbb E',F='@frac',m='@operatorname{var}',R='@cdots',M='@mathcal N'
 function band(x:number,u:number,y:number,c:string,start:number,a=1,st=15,d=1.6){
  line(x,y,u,y,c,start,st,a,d)
  line(x,y-29,x,y+29,c,start,7,a,.5)
  line(u,y-29,u,y+29,c,start+d-.5,7,a,.5)
 }
 function trace(f:(z:number)=>Point,c:string,start:number,w=6,a=1,d=2){
  const p=at(start,d)
  if(a*p>0)g.path(Array.from({length:121},(_,i)=>f(i/120*p)),c,w,clamp(p*6)*a,true)
 }
 function fill(f:(z:number)=>Point,c:string,x:number,y:number,a=1){
  if(a>0)g.poly([[f(0)[0],y],...Array.from({length:101},(_,i)=>f(i/100)),[x,y]],{fill:c,a,main:true})
 }
 function gaussian(x:number,y:number,sd:number,h:number,c:string,start:number,a=1,shade=0){
  const f=(z:number):Point=>[x+(z-.5)*7*sd,y-h*Math.exp(-24.5*(z-.5)**2)]
  fill(f,c,x+3.5*sd,y,a*shade*at(start+1.5,1.4))
  trace(f,c,start,7,a)
 }
 function pointer(x:number,y:number,start:number,end=5000,c:string=K){
  line(x,y-95,x,y-8,c,start,6,1-at(end,.7),.9,true)
 }
 function cross(x:number,y:number,c:string,start:number,r=14,a=1){
  line(x-r,y-r,x+r,y+r,c,start,6,a,.4);line(x-r,y+r,x+r,y-r,c,start+.15,6,a,.4)
 }
 function flow(x:number,y:number,to:number,start:number,c:string=W,a=1){
  line(x,y,to,y,c,start,5,a,1.1,true)
 }
 function box(x:number,y:number,w:number,h:number,s:string,start:number,c:string=G,a=1){
  const o=at(start,1)*a;g.rect([x-w/2,y-h/2,w,h],c,5,o,true)
  word(s,x,y,57,start+.3,c,a)
 }
 function bar(x:number,y:number,dx:number,s:number,e=5000,c:string=K,d=1.6){line(x-dx,y,x+dx,y,c,s,5,1-at(e,.7),d)}
 const gd='@hat@Theta_n',thetaMean='@mathbb E_@theta[@hat@Theta_n]',unbias=thetaMean+'=@theta',fD='f_{@hat@Theta_n}',avg='@frac{X_1+@cdots+X_n}{n}',inv='@frac{n}{X_1+@cdots+X_n}',LL='@xrightarrow{P}'
 const mse='@mathbb E_@theta[(@hat@Theta-@theta)^2]',bias='(@mathbb E_@theta[@hat@Theta]-@theta)^2'
 const variance='@operatorname{var}_@theta(@hat@Theta)',risk='@frac{@sigma^2}{n}',noise='X_i=@theta+W_i'
 if(is('quality','above','law')){
  line(191,416,1729,416,L,0,5)
  line(960,323,960,498,K,0,7)
  q(T,960,575,88,0,K)
  const pos=960-375+597*at(826,2.5)-202*at(829,1.6)+319*at(857,1.7)-626*at(863,1.9)+287*at(870,2.3)
  g.dot(pos,416,22,G,1,true)
  q(gd,pos,288,86,0,G,1-at(871))
  q('X_1,@ldots,X_n',500,116,66,846,C)
  flow(736,116,859,849)
  box(1082,116,362,134,'Estimator',849,G)
  flow(1286,116,1409,852)
  q(gd,1530,116,72,853,G)
  row(733,[['@mathbb E[@hat@Theta_n]',873,G],['=',876],[T,878,K]],79,960,1-at(886))
  row(744,[['@theta',904,K],['@longrightarrow',904.8],['f_X(x;@theta)',898,C],['@longrightarrow',897],[fD+'(u;@theta)',887,G]],65)
 }
 if(is('integral','depends','unbiased')){
  const o=1-at(989.5,.6)
  q('@mathbb E[@hat@Theta_n]',363,299,70,0,G,o)
  q(thetaMean,363,299,70,991,G,1,.85)
  q('=',610,299,78,919)
  q('@int',737,298,81,922)
  q(fD,876,298,75,927,W,1,2.5)
  q('(@hat@theta',1050,299,70,931,W,1,2.4)
  q(';@theta)',1188,299,70,936,K)
  q(d,1360,299,71,942,G)
  q('d@hat@theta',1506,299,70,944.5)
  row(592,[['@theta',0,K],['@longrightarrow',0],['f_X(x;@theta)',0,C],['@longrightarrow',0],[fD+'(u;@theta)',0,G]],65)
  bar(1290,668,192,950,954,G)
  bar(811,668,130,955,959,C)
  bar(487,668,31,960,963,K)
  bar(1187,369,43,964,971,K)
  bar(319,385,45,991,1004,K)
  row(788,[[thetaMean,1005,G],['=',1009],[T,1010,K],['@qquad@forall@theta',1012,W]],63)
 }
 if(is('infinite')){
  q('X_1@sim@mathrm{Exp}(@theta)',492,133,72,0,C)
  q('n=1',1440,133,68,1041,K)
  q('@hat@Theta_1=@frac{1}{X_1}',1432,419,88,1048,G)
  const f=(z:number):Point=>[211+675*z,604-328*Math.exp(-4.5*z)]
  line(127,604,939,604,L,1032)
  line(211,639,211,207,L,1032)
  q('0',211,680,57,1034)
  trace(f,C,1032)
  fill(z=>f(z*.161),C,f(.161)[0],604,.87*at(1053.5))
  line(324,612,324,476,K,1057,5)
  row(768,[['@mathbb E_@theta[1/X_1]',1064,G],['=@infty',1067,H],['@ne@theta',1070,K]],75)
 }
 if(is('asymptotic','consistent')){
  q(thetaMean,749,191,75,0,G)
  q('@ne@theta',1076,191,78,1082,H,1-at(1092))
  q('@longrightarrow@theta',1148,191,78,1099,K)
  q('n@to@infty',511,338,60,1093)
  const sd=187-107*at(1142,3.6)-24*at(1157,2.3)
  line(204,752,1716,752,L,1115,4)
  gaussian(960,752,sd,134*176/sd,C,1117,1,.66)
  line(960,278,960,786,K,1121,5)
  q(T,960,832,55,1121,K)
  q(gd+LL+T,1433,547,61,1129,G)
  bar(1433,622,122,1173,1181,G)
 }
 if(is('lawlarge','inverse')){
  row(149,[[gd,0,G],['='+inv,0,W]],70)
  row(413,[[avg,1203,C],[LL,1210],['@mathbb E[X]',1214,W],['=@frac1{@theta}',1226,K]],68)
  q('@mathrm{WLLN}',1140,267,50,1218,H)
  line(1140,296,1026,350,H,1219,4,1,1,true)
  row(674,[[inv,1231,G],[LL,1257],['@frac1{@mathbb E[X]}',1261,W],['=@theta',1266,K]],70)
  q('@forall@theta',1600,675,60,1285,H)
 }
 if(is('loss','moments','variance','bias','balance')){
  const pre=is('loss')
  q('(@hat@Theta-@theta)^2',960,450,92,0,G,1-at(1307))
  q('@mathbb E',773,136,75,1307,C)
  q('[(@hat@Theta-@theta)^2]',997,137,75,1308,C)
  q('@theta',813,175,42,1318.2,K,1,.8)
  bar(813,221,25,1323,1331,K)
  if(pre){
   q(fD+'(@hat@theta;@theta)',960,456,78,1330,G)
   bar(1100,561,54,1338,1343,K)
  }else{
   const v=m+'_{@theta}(@hat@Theta-@theta)',e='(@mathbb E_@theta[@hat@Theta-@theta])^2'
   row(341,[['=',1345],[v+'+',1346,G], [e,1349,K]],67)
   bar(630,419,200,1357,1365,G)
   bar(1285,419,276,1360,1366,K)
   bar(630,419,200,1374,1379,G)
   bar(1285,419,276,1381,1388,K)
   const o=1-at(1426)
   row(557,[['@mathbb E[X^2]',1392],['=',1396],['@operatorname{var}(X)+',1398,G],['(@mathbb E[X])^2',1402,K]],68,960,o)
   q('X=@hat@Theta-@theta',960,739,76,1408,W,o)
   row(557,[['=',1429],[variance+'+',1432,G],[bias,1437,K]],67)
   word('variance',644,717,53,1434,G)
   word('bias',1280,717,53,1440,K)
   bar(644,784,134,1460,1477,G)
   bar(1280,784,93,1480,1484,K)
  }
 }
 if(is('hundred','zero')){
  row(133,[[mse,0,W],['=',0],[variance+'+',0,G],[bias,0,K]],58)
  q('X@sim@mathcal N(@theta,1)',510,350,73,1508,C)
  q('@hat@Theta=100',1398,350,79,1518,G)
  q(variance+'=0',516,560,72,1527,G)
  row(560,[['@mathrm{bias}=',1537],['100-',1540,K],[T,1543,K]],69,1393)
  row(759,[['@theta=0',1551,K],['@Longrightarrow',1553],['@mathrm{bias}^2=100^2',1554,H]],72)
  bar(502,650,176,1561,1564,G)
  bar(1400,650,170,1564,1567,K)
 }
 if(is('data','noise','mean')){
  const o=1-at(1605)
  word('Maximum likelihood',960,433,72,0,L,o)
  q('X_1,@ldots,X_n',960,123,89,1604,C)
  q('@mathbb E[X_i]=@theta',537,298,65,1610,K)
  q(m+'(X_i)=@sigma^2',1356,298,65,1628,V)
  q(avg,960,679,78,1615,C,1-at(1642))
  row(489,[['X_i=',1648,C],[T+'+',1649,K],['W_i',1652,V]],84)
  row(689,[['@mathbb E[W_i]=0',1653,W],[',@qquad@operatorname{var}(W_i)=@sigma^2',1665,V]],58,960,1-at(1676))
  row(712,[[gd+'=',1680,G],['M_n=',1682],[avg,1677,C]],75)
  bar(1321,819,232,1695,1703,C)
  bar(1348,359,181,1712,1716,V)
 }
 if(is('meanproof','risk','coincide')){
  row(124,[[gd+'=',0,G],['M_n=',0],[avg,0,C]],72)
  row(337,[[thetaMean,1724,G],['=@frac{1}{n}@sum_{i=1}^n@mathbb E_@theta[X_i]',1729,W],['=@frac{n@theta}{n}',1734,K],['=@theta',1737,K]],63)
  bar(1392,453,154,1741,1749,K)
  row(557,[['@mathrm{WLLN}:',1751,C],[gd+LL+T,1754,G]],61,960,1-at(1794))
  row(741,[['@mathrm{MSE}=',1763],['@mathbb E_@theta[',1768,C],['(@hat@Theta_n-@theta)^2]',1771.3,C,2.4],['='+risk,1781,G],['@to0',1787,K]],63,960,1-at(1794))
  q('X_i@sim@mathcal N(@theta,@sigma^2)',960,560,65,1802,C)
  q('@hat@Theta_{@rm ML}=M_n',960,738,74,1810,G)
 }

}
