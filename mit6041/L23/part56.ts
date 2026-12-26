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
 const left='@Theta_n^-',right='@Theta_n^+',gd='@hat@Theta_n',avg='@frac{X_1+@cdots+X_n}{n}',pct='95@%',sigmaHat='@hat@sigma',Z='@Phi(1.96)=1-@frac{0.05}{2}',risk='@frac{1.96@sigma}{@sqrt n}',acc='@frac{z@sigma}{@sqrt n}',eq='@approx 0.95'
 function data(y:number){
  // Crosses traced schematically from the lecturer's board, not simulated measurements.
  flow(138,y,1792,1871.56,L)
  const dots=[-503,-460,-413,-310,-153,-102,-73,-22,34,67,173,299,548]
  const center=dots.reduce((a,b)=>a+b,0)/dots.length
  dots.forEach((v,j)=>cross(1040+v-center,y,C,1885.2+.48*j,13))
  q('@hat@theta_n=2.37',1040,740,83,1900.8,G)
  line(1040,655,1040,y+33,G,1893,5,1,1,true)
 }
 function ci(y:number,start:number){
  band(640,1230,y,G,start)
  q(left,640,y-186,74,1942,G)
  q(right,1230,y-186,74,1945,G)
  line(640,y-121,640,y-48,G,1946,5,1,1,true)
  line(1230,y-121,1230,y-48,G,1954,5,1,1,true)
  q('[',481,y-186,103,1953)
  q(']',1389,y-186,103,1956)
  q(',',935,y-186,72,1955)
 }
 function level(y:number,start:number,n=72){
  row(y,[['P(',start],[left+'@le',start+.5,G],[T,start+1,K],['@le'+right,start+1.6,G],[')@ge',start+3],['1-@alpha',start+4,C],[',@quad@forall@theta',start+6,W]],n)
 }
 if(is('boss','points','ends','capitals')){
  if(is('boss')){
   q('M_n='+avg,960,264,82,0,C)
   q('@hat@theta_n=2.37',960,578,101,1844,G)
   bar(960,704,227,1853,1864,K)
  }else{
   data(468)
   q("M_n="+avg,960,264,82,0,C,1-at(1891))
   q("@hat@theta_n=2.37",960,655,85,0,G,1-at(1884))
   bar(1060,531,531,1908,1913,C)
   band(640,1230,387,G,1932)
   q(left,640,201,74,1942,G)
   q(right,1230,201,74,1945,G)
   line(640,266,640,339,G,1946,5,1,1,true)
   line(1230,266,1230,339,G,1956.66,5,1,1.8,true)
   q('[',481,201,103,1953)
   q(']',1389,201,103,1954.2)
   q(',',935,201,72,1955)
   bar(640,116,66,1961,1965,K)
   bar(1230,116,66,1962,1966,K)
   word('random variables',938,75,47,1977,G)
  }
 }
 if(is('outputs')){
  q('@hat@theta_n=2.37',960,687,75,0,G,1-at(2006))
  box(860,402,483,216,'Estimator',2002)
  q('X',277,402,101,2005,C)
  flow(365,402,602,2007)
  line(1117,354,1417,284,W,2010,5,1,1,true)
  q(D,1545,260,89,2011,G)
  line(1117,456,1321,540,W,2015,5,1,1,true)
  row(567,[['['+D+'^-,',2016,G],[D+'^+]',2020,G]],74,1530)
  q('x',277,680,88,2033,C)
  row(773,[[d,2037],['@qquad['+d+'^-,',2039,G],[d+'^+]',2040,G]],62,1530)
 }
 if(is('level')){
  q('['+left+','+right+']',960,151,95,0,G)
  level(410,2049)
  row(601,[['@alpha',2059,C],['=0.05',2063]],67,494)
  row(601,[['1-@alpha',2064,C],['=0.95',2066]],67,1354)
  bar(1354,679,240,2074,2080,K)
  bar(877,514,230,2081,2086,G)
 }
 if(is('observed','fixed')){
  data(470)
  ci(389,0)
  q('1.97',640,561,67,2096,G)
  q('2.56',1230,561,67,2099,G)
  bar(644,620,83,2143,2146,K)
  bar(1230,620,83,2145,2148,K)
  q(T,1657,201,75,2128,K)
  word('constant',1657,329,56,2140,K)
  bar(1657,259,26,2165,2169,K)
 }
 if(is('cover','days','frequency')){
  const o=1-at(2198)
  q('['+left+','+right+']',960,259,86,0,G,o)
  level(618,0,68)
  bar(873,695,192,2185,2193,K)
  const x=900
  line(144,454,1767,454,L,2199,5)
  line(x,113,x,490,K,2201,5)
  q(T,x,527,65,2202,K)
  band(534,947,384,G,2207,1,18,2.2)
  band(719,1132,245,G,2218,1,18,2.2)
  band(1299,1642,384,H,2229,1,18,2)
  q('1-@alpha=0.95',960,774,63,2236,C)
  pointer(851,234,2247,2255,G)
  pointer(1464,369,2263,2267,H)
 }
 function normal(y:number){
  const x=960,u=166,v=287
  const p=(k:number):Point=>[x+k*u,y-v*Math.exp(-.5*k*k)]
  line(248,y,1672,y,L,2330.2,4,1,1.9)
  trace(z=>p(7.6*z-3.8),C,2332,6,1,2.65)
  for(const sign of [1,-1]){
   const b=x+sign*1.96*u,start=(sign===1?2339:2346)
   const f=(z:number)=>p(sign*(1.96+1.84*z))
   fill(f,K,f(1)[0],y,at(start+.5))
   line(b,y+13,b,y-43,K,start,5)
  }
  q('2.5@%',1500,y-174,54,2342,K)
  line(1485,y-122,1358,y-34,K,2343,4,1,1,true)
  q('1.96',1285,y+73,58,2346,K)
 }
 if(is('table','tails')){
  q(gd+'='+avg,960,148,77,0,C)
  q('95@%',960,428,98,2284,G,1-at(2316))
  q(Z,960,382,70,2320,W,1-at(2329))
  normal(710)
  q(Z,960,298,61,2331)
 }
 const standard='P@left(@frac{|@hat@Theta_n-@theta|}{@sigma/@sqrt n}@le 1.96@right)'
 const event='P@left(@hat@Theta_n-'+risk+'@le@theta@le@hat@Theta_n+'+risk+'@right)'
 function aligned(y:number,start:number){
  row(y,[['P(',start],[gd+'-'+risk,start+.4,G],['@le@theta@le',start+1.6,K],[gd+'+'+risk,start+2.4,G],[')',start+3.3],[eq,start+4,C]],64)
 }
 if(is('normalize','invert','labels')){
  row(140,[[gd+'=',0,G],[avg,0,C]],67)
  row(349,[[standard,2354], [eq,2361,C]],67)
  row(549,[['-'+risk+'@le',2371,G],[gd+'-'+T,2373,K],['@le'+risk,2376,G]],61)
  aligned(742,2380)
  bar(568,838,181,2391,5000,H)
  bar(1133,838,182,2399.8,5000,H,3.5)
 }
 function length(z:number,y:number,start:number){
  const ul=960-z,ur=960+z
  band(ul,ur,y,G,start)
  g.dot(960,y,18,C,at(start),true)
  q(gd,960,y-109,71,start,C)
 }
 if(is('width','general','approximate','unknown','bound')){
  aligned(149,0)
  if(is('width')){
   const h=at(2421,3),k=at(2440,2.6)
   length(633-209*h-155*k,500,0)
   q('n@uparrow',439,699,74,2421,C)
   q('@sigma@downarrow',1444,699,74,2440,C)
   q('2@cdot'+risk,960,699,76,2425,G)
  }else if(is('general','approximate')){
   q(Z,480,380,63,2461,W)
   q('@Phi(z)=1-@frac{@alpha}{2}',1430,380,63,2477,C)
   row(628,[['P(',2483],[gd+'-'+acc,2483.5,G],['@le@theta@le',2484.4,K],[gd+'+'+acc,2485.3,G],[')',2487],['@approx 1-@alpha',2488,C]],63)
   bar(1396,279,131,2501,2510,K)
   word('CLT',960,797,58,2511,K)
  }else{
   q('n',710,403,83,2547,C)
   q('@sigma',1200,403,83,2557,H)
   word('?',1297,401,83,2559,H)
   row(630,[['X_i@sim@mathrm{Bernoulli}(@theta)',2580,C],['@quad@Longrightarrow',2582],['@sigma@le@tfrac{1}{2}',2584,K]],69)
   bar(1435,753,110,2589,2597,K)
  }
 }
 const root='@sqrt{@theta(1-@theta)}',estimate='@sqrt{@hat@Theta_n(1-@hat@Theta_n)}'
 if(is('bernoulli','plugin','generic')){
  q('X_i@sim@mathrm{Bernoulli}(@theta)',960,119,69,0,C)
  row(322,[[s+'=',2618],[root,2623,K,2.35]],76)
  bar(1037,419,208,2633,2637,K)
  row(530,[[gd,2637,G],['='+avg,2641,C]],64)
  row(751,[[sigmaHat+'=',2650],[estimate,2652,G,2.45]],76)
  bar(960,833,246,2660,2665,K)
  bar(829,631,53,2671,2674,G)
  bar(745,830,40,2674,2678,K)
 }
 const dev='(X_i-@theta)^2',sd='@sigma^2',sx='S_n^2',sq='@hat@sigma_n^2',sum='@sum_{i=1}^n',f='@frac{1}{n}',u='@frac{1}{n-1}'
 if(is('squares','convergence','sample','same','correction','hundred')){
  row(118,[[sd,0,C],['=@mathbb E[',2717],[dev+']',2721,K]],70)
  row(338,[[sq+'=',2733,C],[f+sum,2736],[dev,2740,K],['@xrightarrow{P}',2749],[sd,2755,C]],63)
  bar(1127,451,79,2768,2778,K)
  row(578,[[sx+'=',2781,G],[u+sum,2784],['(X_i-@hat@Theta_n)^2',2789,G],['@xrightarrow{P}',2817],[sd,2820,C]],63)
  q(gd+'@xrightarrow{P}'+T,960,780,67,2809,G,1-at(2829))
  bar(668,450,85,2833,2836,K)
  bar(649,694,91,2836,2842,K)
  row(779,[['@mathbb E[S_n^2]',2844,G],['=@sigma^2',2847,C]],68,960,1-at(2857))
  row(779,[['@frac{1}{100}',2859,C],['@qquad@frac{1}{99}',2862,G]],65,960,1-at(2879))
  bar(647,687,93,2881,2887,K,3.8)
 }
 if(is('interval','approximations')){
  const h='@frac{1.96@hat@sigma}{@sqrt n}'
  q(gd+'='+avg,960,135,68,0,C)
  row(383,[[sx+'='+u+sum+'(X_i-@hat@Theta_n)^2',2892,G],['@quad@Longrightarrow',2899],[sigmaHat+'=@sqrt{S_n^2}',2901,K]],63)
  row(635,[['[',2905],[gd+'-'+h+',',2907,G],[gd+'+'+h,2911,G],[']',2913]],68)
  bar(936,244,294,2924,2935,C)
  bar(1562,491,162,2938,2948,K)
 }

}
