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
 function device(x:number,y:number,base:number,o=1){
  const h=at(base+2,1)
  q(T,x-432,y,100,base,K,o)
  flow(x-360,y,x-205,base+1,K,o)
  g.rect([x-184,y-94,368,188],C,4,h*o,true)
  q('p_X(x;@theta)',x,y,66,base+5,C,o)
  line(x,y-229,x,y-110,V,base+4,6,o,1,true)
  word('noise',x,y-281,55,base+4,V,o)
  flow(x+200,y,x+355,base+7,C,o)
  q('X',x+430,y,92,base+7,C,o)
 }
 function estimate(start:number){
  flow(1010,339,1193,start,G)
  box(1390,339,367,188,'Estimator',start+.7,G)
  flow(1588,339,1714,start+5.5,G)
  q(D,1790,339,87,start+8,G)
 }
 if(is('intro','topics')){
  word('Classical statistics',960,145,86,0,W)
  line(660,488,1260,488,L,25,4,1,2.3)
  line(960,456,960,520,K,28,8)
  q(T,960,572,80,30,K)
  word('Estimation',538,308,60,35,G)
  word('Hypothesis testing',1360,308,59,38,C)
  bar(538,362,153,42,57,G)
  word('Maximum likelihood',540,728,55,49,G)
  word('Mean',1360,728,55,57.8,C)
  g.dot(1080,488,17,G,at(61.3),true)
  q(d,1080,405,72,63,G)
  band(836,1324,488,G,65)
  line(960,516,960,446,K,67,8)
  bar(1080,626,273,72,80,K)
 }
 if(is('model','notation','normal','estimate','random','error')){
  const first=is('model','notation','normal')
  const shift=first?at(161,2):1
  const x=960-423*shift
  if(first){
   g.rect([x-184,245,368,188],C,4,1,true)
   q(T,x-432,339,100,85,K)
   flow(x-360,339,x-205,88,K)
   q('p_X(x;@theta)',x,339,66,99,C)
   line(x,110,x,228,V,95,6,1,1,true)
   word('noise',x,58,55,95,V)
   flow(x+200,339,x+355,97,C)
   q('X',x+430,339,92,98,C)
   word('constant',x-432,494,55,108,K,1-at(159))
   bar(x,437,128,123,129,C)
   const o=span(133,159)
   q('p_{X@mid@Theta}(x@mid@theta)',530,683,71,135,W,o)
   q('p_X(x;@theta)',1390,683,71,149,C,o)
   bar(594,755,15,142,159,K)
   bar(1416,755,15,151,159,K)
  }else device(537,339,0)
  if(is('normal','estimate')){
   let o=1-at(189)
   line(171,763,950,763,L,162,4,o)
   gaussian(560,763,105,229,C,162,o,.6)
   line(560,538,560,785,K,165,5,o)
   q(T,560,825,54,165,K,o)
   q('X@sim@mathcal N(@theta,1)',1370,654,84,165,W,o)
   estimate(173)
   q('X=(X_1,@ldots,X_n)',537,632,73,197,C)
   q('@theta=(@theta_1,@ldots,@theta_m)',1360,632,73,204,K)
  }
  if(is('random','error')){
   estimate(0)
   word('constant',165,477,50,323,K)
   word('random',1720,477,50,335,G)
   word('random',959,477,50,342,C)
   const o=1-at(371)
   row(682,[['p_X(x;@theta)',0,C],['@longrightarrow',348,W],['p_{@hat@Theta}(u;@theta)',355.2,G]],68,960,o*at(344))
   bar(645,760,165,359,366,C)
   bar(1200,760,187,363,370,G)
   row(690,[[D,372,G],['-',374],[T,375,K]],103)
  }
 }
 if(is('family')){
  const u=at(224,1.24),v=at(226,1.3),x=560+400*(u+v)
  line(107,620,1810,620,L,0,4)
  q('X@sim@mathcal N(@theta,1)',960,138,85,0,C)
  gaussian(560,620,121,316,L,0,u*.63)
  gaussian(960,620,121,316,L,0,v*.63)
  gaussian(x,620,121,316,C,0,1,.72)
  line(x,304,x,651,K,0,6)
  q(T,x,735,90,0,K)
 }
 if(is('coin','many')){
  const o=1-at(266),r=at(266)
  // The raised rim and split face represent a coin with unknown bias.
  for(const [j,x] of [492,1428].entries()){
   const a=j?o:1
   g.dot(x,260,167,K,a,true)
   arc(x,260,149,149,B,0,a,1,5)
   for(let k=0;k<40;k++){
    const c=Math.cos(k*pi/20),s=Math.sin(k*pi/20)
    line(x+132*c,260+132*s,x+139*c,260+139*s,B,0,4,a)
   }
   q(T,x,260,151,0,B,a)
   q(j?'@theta=@tfrac{3}{4}':'@theta=@tfrac{1}{2}',x,543,81,243+j*1,K,a)
   line(x-304,710,x+304,710,L,245,4,a)
   g.dot(x+(j?152:0),710,18,j?C:G,a*at(245.4),true)
  }
  bar(490,638,143,255,260,G)
  bar(1428,638,143,257,260,C)
  q('@theta@ne@tfrac12',1410,256,83,271,C)
  line(1000,526,1800,526,L,274,4,r)
  band(1000,1384,526,C,285)
  band(1416,1800,526,C,287)
  arc(1400,526,16,16,K,287,1,1,5)
  q('@tfrac{1}{2}',1400,435,57,287,K)
  for(const [j,s] of [297.5,300.4,302].entries()){
   const x=1480+80*j
   g.dot(x,526,15,K,at(s),true)
   line(x,546,1330+194*j,651,K,s+.1,3)
   q(['0.6','0.7','0.8'][j],1330+194*j,711,58,s+.4,K)
  }
 }
 const ml='@hat@theta_{@rm ML}',map='@hat@theta_{@rm MAP}',arg='@underset{@theta}{@arg@max}',px='p_X(x;@theta)'
 if(is('choose','likelihood','bayes','posterior','flat')){
  const start=is('choose','likelihood')
  const y=start?355:128
  row(y,[[ml,0,G],['=',391],[arg,394,K],[px,401,C]],76)
  if(start){
   q('x',960,129,86,397,C)
   row(587,[['@theta',410,K],['@longmapsto',411],[px,414,C]],73)
   bar(960,681,295,421,424,C)
   bar(938,480,151,425,431,K)
  }else{
   row(320,[[map,437,G],['=',441],[arg,443,K],['p_{@Theta@mid X}(@theta@mid x)',453,V]],76)
   bar(1250,222,163,464,470,C);bar(1250,400,207,470,477,V)
   const o=at(488)
   q(map+'='+arg,488,588,69,488,G,o)
   line(826,588,1553,588,W,491,4)
   q('p_{@Theta}(@theta)',1390,508,69,493,V)
   q('p_{X@mid@Theta}(x@mid@theta)',1034,508,69,498,C)
   q('p_X(x)',1186,668,68,501,W)
   line(1071,718,1303,635,H,516,6,1-at(528))
   bar(1185,431,339,524,530,K)
   bar(1390,564,153,534,540,V)
   q('p_@Theta(@theta)=@text{constant}',960,802,61,540,V)
   bar(1250,222,163,550,576,C);bar(1034,564,192,554,576,C)
  }
 }
 const prod='@prod_{i=1}^{n}@theta e^{-@theta x_i}',sum='@sum_{i=1}^{n}x_i'
 if(is('exponential','density','product')){
  row(120,[['X_1,@ldots,X_n',0,C],['@quad@mathrm{i.i.d.}',586],['@quad@mathrm{Exp}(@theta)',589,K]],69)
  const x=215,y=577
  const f=(v:number):Point=>[x+626*v,y-305*Math.exp(-4.62*v)]
  line(142,y,905,y,L,590,4)
  line(x,y+35,x,204,L,590,4)
  fill(f,C,x+626,y,.67*at(595))
  trace(f,C,593)
  q(T,143,265,62,595,K)
  q('0',x,644,55,597,L)
  q('f_X(x;@theta)=@theta e^{-@theta x}',1370,337,66,593,W)
  q('x@ge0',1370,466,63,595,C)
  q('f_{X_1,@ldots,X_n}(x_1,@ldots,x_n;@theta)',956,752,62,604,W,1-at(646))
  bar(1369,531,112,613,618,K)
  row(561,[['p_X',622,L],['@longrightarrow',627,W],['f_X',632,C]],67,1370)
  row(738,[['f_{X_1,@ldots,X_n}(x_1,@ldots,x_n;@theta)',648],['=',650],[prod,651,C,2.5]],57)
  bar(1487,844,205,657,665,C)
 }
 if(is('logarithm','derivative')){
  row(136,[[arg,0,K],[prod,0,C]],66)
  row(357,[[arg,678,K],['@big(',686],['n@log@theta-',693,C],['@theta'+sum,700,G],['@big)',702]],64)
  row(572,[['@frac{n}{@theta}-',709,C],[sum,711,G],['=0',713]],62)
  row(776,[['@frac{n}{@theta}='+sum,715],['@Longrightarrow',718,K],[ml+'=@frac{n}{x_1+@cdots+x_n}',720,G]],58)
 }
 const value=ml+'=@frac{n}{x_1+@cdots+x_n}',est='@hat@Theta_n=@frac{n}{X_1+@cdots+X_n}'
 if(is('reciprocal','cases')){
  q(value,960,181,86,0,G)
  if(is('reciprocal')){
   row(442,[['@overline x=@frac{x_1+@cdots+x_n}{n}',730.4,C],['@quad@Longrightarrow',732],[ml+'=@frac{1}{@overline x}',733,G]],70)
   row(704,[['X@sim@mathrm{Exp}(@theta)',737,C],['@quad@Longrightarrow',739],[T+'=@frac{1}{@mathbb E[X]}',740,K]],70)
  }else{
   word('numbers',960,366,60,757,L)
   q(est,960,576,86,773,C)
   word('random variables',960,762,60,782,C)
   bar(960,422,125,798,801,G)
   bar(960,821,246,802,810,C)
  }
 }

}
