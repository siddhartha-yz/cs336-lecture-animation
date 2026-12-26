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
 const mu='@mathbb E[@Theta]',cond='@mathbb E[@Theta@mid X=x]',random='@mathbb E[@Theta@mid X]'
 const risk='@mathbb E[(@Theta-c)^2]',variance='@mathbb E[(@Theta-@mathbb E[@Theta])^2]'
 function uniform(y:number,w:number,a=1){
  const u=at(2139,1.75),k=960-w/2
  line(k-235,y,k+w+237,y,L,0,4,a)
  line(k-172,y+48,k-172,y-220,L,0,4,a)
  q('f_{@Theta}(@theta)',k-177,y-277,56,0,V,a)
  q('@theta',k+w+301,y,58,0,K,a)
  box(k,y-169,w*u,169,V,a*.6)
  line(k,y,k,y-169,V,2138.4,5,a,.7)
  line(k,y-169,k+w,y-169,V,2139,5,a,1.75)
  line(k+w,y-169,k+w,y,V,2140.75,5,a,.8)
  q('4',k,y+63,56,2141,W,a)
  q('10',k+w,y+63,56,2143,W,a)
  q('@tfrac16',k-237,y-169,61,2144,W,a)
 }
 if(is('uniform','risk')){
  const intro=1-at(2133,1.66)
  prior(410,592,1100,369,0,V,intro)
  word('Prior',961,741,61,2120,V,intro)
  const a=at(2133,1.66)
  uniform(397,890,a)
  const x=842,z=1185
  arrow(x,489,x,410,2155,K)
  q('c',x,553,65,2156,K)
  line(x,336,z,336,K,2166,6)
  q('@Theta',z,165,58,2179,G)
  g.dot(z,336,12,G,at(2179),true)
  line(z,336,z,227,G,2180,4)
  q('(@Theta-c)^2',960,716,73,2172,W,1-at(2188))
  q(risk,960,716,78,2189,G,1,2.38)
  under(960,797,482,2196,K)
 }
 if(is('derivative','middle')){
  const u=at(2267.8,1.3),a=1-at(2266,1.68)
  q(risk,960,716,78,0,G,1-at(2219.8))
  q(risk,557,139,78,2217,W,a,2.49)
  q('@min_c',608,716,72,2207,K,1-at(2219.8))
  q('=',265,341,74,2220.7,W,a)
  q('@mathbb E[@Theta^2]',486,341,75,2222,C,a,2.48)
  q('-2c@,@mathbb E[@Theta]',876,341,75,2223.85,G,a,2.48)
  q('+c^2',1234,341,75,2226.12,K,a,2.39)
  under(881,417,955,2231,K,2236.5)
  q('@dfrac{d}{dc}',267,552,63,2236,W,a)
  arrow(389,556,565,556,2240,W,a)
  q('-2@,@mathbb E[@Theta]',876,553,75,2245.15,G,a,2.49)
  q('+2c',1234,553,75,2247.55,K,a,2.36)
  q('=0',1474,553,75,2250,W,a)
  q('c='+mu,997-37*u,748,78,2255,K)
  uniform(369,748,u)
  arrow(960,476,960,375,2275.62,K,1,1.88)
  row(551,[['c',2277.34],['=7',2278.07,K,1.78]],74)
 }
 if(is('variance')){
  uniform(369,748)
  arrow(960,476,960,375,0,K)
  row(551,[['c',0],['=7',0,K]],74)
  q('c='+mu,960,748,78,0,K,1-at(2296))
  q(risk,960,744,75,2297,W,1-at(2306))
  row(746,[[variance,2307,G,2.44],['=@operatorname{Var}(@Theta)',2315,K,2.1]],67)
  under(716,835,602,2321,G,2325)
  under(1325,835,421,2326,K)
 }
 if(is('condition','conditional')){

  prior(192,427,579,218,0)
  q('f_{@Theta}(@theta)',482,122,66,0,V)
  arrow(801,382,1080,382,2336,K)
  q('X=x',941,295,60,2338,K)
  density(1134,427,543,218,2354,1,2342)
  q('f_{@Theta|X}(@theta|x)',1387,122,66,2356,C)
  q(risk,487,594,66,0,W)
  q('c='+mu,487,756,60,0,V)
  q('@mathbb E[(@Theta-c)^2@mid X=x]',1395,594,63,2387,W,1,2.49)
  q('c=',1152,756,68,2399,G)
  q(cond,1474,756,66,2414,G,1,2.42)
  under(939,356,154,2379,K,2388)
  under(486,828,319,2399,V,2405)
  under(1468,828,458,2421,G)
  under(1395,653,717,2433,K,2442)
  under(1387,179,343,2368,C,2379)
 }
 function apparatus(){
  function block(x:number,y:number,s:number,c:string){
   const p:Point[]=[[x-174,y-96],[x+174,y-96],[x+174,y+96],[x-174,y+96],[x-174,y-96]]
   for(let k=0;k<4;k++)line(...p[k],...p[k+1],c,s+k*.61,5,1,.63)
  }
  q('@Theta',199,303,78,0,V)
  arrow(145,385,299,385,2450,V)
  block(484,385,2452,V)
  word('Apparatus',484,385,57,2455,W)
  arrow(658,385,937,385,2457,C,1,2.4)
  q('X',802,312,74,2459,C)
  block(1126,385,2463,C)
  word('Calculate',1126,385,56,2468,W)
  arrow(1300,385,1459,385,2471,G,1,2.1)
  q(cond,1584,306,57,2475,G,1,2.43)
  under(1584,372,428,2481.98,G,2487)
  q('f_{@Theta|X}(@theta|x)',1117,692,62,2495,C,1-at(2513))
  arrow(1331,676,1570,460,2499,G,1-at(2513))
  line(802,385,802,687,C,2517,5,1,2.7)
  arrow(802,687,937,687,2520,C)
  block(1126,687,2522,H)
  q('g',1126,687,84,2526,H)
  arrow(1300,687,1459,687,2528.4,H)
  q('g(X)',1605,688,74,2531.4,H,1,2.25)
  under(1584,372,428,2541,G,2547)
  under(1605,770,202,2557,H,2567)
  under(1584,372,428,2573,G)
 }
 if(is('machine','rival'))apparatus()
 function comparison(y:number,l:string,r:string,s:number,o:number,f:number,n=55){
   q(l,534,y,n,s,G,1,2.45)
   q('@leq',960,y,68,o,W,1,.84)
   q(r,1388,y,n,f,H,1,2.44)
 }
 const first='@mathbb E[(@Theta-@mathbb E[@Theta|X=x])^2|X=x]',other='@mathbb E[(@Theta-g(x))^2|X=x]'
 const next='@mathbb E[(@Theta-@mathbb E[@Theta|X])^2|X]',second='@mathbb E[(@Theta-g(X))^2|X]'
 const total='@mathbb E[(@Theta-@mathbb E[@Theta|X])^2]',alt='@mathbb E[(@Theta-g(X))^2]'
 if(is('pointwise','average')){
  q(cond,536,113,62,0,G)
  q('g(x)',1388,113,62,0,H)
  comparison(307,first,other,2588,2595,2596,47)
  under(531,383,720,2604,G,2612)
  q('X=x',959,495,69,2610,C,1-at(2639))
  arrow(548,399,548,451,2639,G)
  arrow(1389,399,1389,451,2640,H)
  comparison(525,next,second,2640.3,2641.4,2642.2,52)
  arrow(548,610,548,668,2654,G)
  arrow(1389,610,1389,668,2654,H)
  comparison(749,total,alt,2655,2656.3,2657,59)
  under(537,819,636,2666,G)
  under(1387,819,505,2685,H)
 }
 if(is('best','job')){

  comparison(697,total,alt,0,0,0,60)
  q(random,960,303,95,0,G)
  under(960,411,504,2697,K)
  q('f_{@Theta|X}(@theta|x)',461,485,62,2728,C)
  arrow(674,464,703,376,2732,C)
  under(951,753,71,2715,K,2722)
  under(461,551,329,2739,C,2747)
  const f=at(2764,2.6)
  density(1063,539,476,115,2764,f,2764)
 }
 if(is('many','cost')){
  const an=at(2795.2,1.15)
  q('X',953,163,78,0,C,1-an)
  row(163,[['X_1',2796,C], [',@ldots,',2797], ['X_n',2798,C]],75)
  q(random,960,404,85,0,G,1-at(2801))
  q('@mathbb E[@Theta@mid X_1,@ldots,X_n]',960,404,85,2802.4,G,1,2.36)
  prior(435,750,370,113,2815,V,at(2814))
  q('f_{@Theta}(@theta)',623,818,53,2814,V)
  const v=at(2821,2.56)
  graph(435,750,370,158,p=>gaussian(p,.5,.075),K,2821,v,2.56)
  under(960,498,707,2840,K,2847)
  // The last slide mentions multidimensional integrals, not an integrand.
  q('@int@!@cdots@!@int',1336,688,86,2855,C)
  arrow(1154,649,1062,499,2863,C)
  under(960,498,707,2885,K)
 }
 if(is('final')){
  const x=256,w=1364,y=517,h=359
  density(x,y,w,h)
  q('f_{@Theta|X}(@theta|x)',1371,127,64,0,C)
  under(1371,194,375,2910,C,2917)
  const r=x+w*peak,u=x+w*center
  line(r,y-h*post(peak),r,y,K,2917,5)
  q('@theta_{@mathrm{MAP}}',r,621,64,2919,K)
  line(u,y-h*post(center),u,y,G,2922,5)
  q(cond,u+166,689,68,2924,G)
  under(u+166,768,506,2926.6,G)
 }

}
