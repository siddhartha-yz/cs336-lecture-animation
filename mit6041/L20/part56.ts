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
 const n21='P(S_n@le 21)',n22='P(S_n<22)',mid='P(S_n@le 21.5)',pt='P(S_n=19)',unit='P(18.5@le S_n@le 19.5)'
 const z19='P(0.17@le Z@le0.50)'
 const sumX='X=X_1+@cdots+X_n',poisson='@mathrm{Poisson}(1)',binom='@mathrm{Binomial}(n,p)'
 const X=(v:number)=>960+76*(v-18),Y=727,h=337
 function density(v:number){return Y-h*norm((v-18)/3)}
 function binomPMF(n:number,p:number,k:number){
  let r=1
  for(let i=0;i<k;i++)r*=(n-i)/(i+1)*p
  return r*(1-p)**(n-k)
 }
 function grid(st=0,d=0,active=0){
  axis(103,Y,1818)
  for(let i=8;i<=28;i++){
   const col=i===active?K:C
   const height=h*Math.sqrt(2*pi)*3*binomPMF(36,.5,i)
   line(X(i),Y,X(i),Y-height,col,st+.102*(i-8),i===active?12:7,1,1.08)
   if(i>=18&&i<=22)tick(X(i),Y,''+i,st+.102*(i-8),i===18?W:col,42)
  }
  bell(960,Y,228,h,W,d)
 }
 function boundary(k:number,c:string,s:number,a=1){
  line(X(k),Y,X(k),density(k)-123,c,s,6,a,1.6)
 }
 function fill(k:number,c:string,s:number,a=.65,d=1.5){
  area(960,Y,228,h,-3.6,(k-18)/3,c,s,a,d)
 }
 function cell(k:number,c:string,s:number){
  ;[-.5,.5].forEach((v,i)=>line(X(k+v),Y,X(k+v),density(k+v),c,s+i*1.1,3))
  area(960,Y,228,h,(k-18.5)/3,(k-17.5)/3,c,s+2,.77,2.3)
 }
 function rule(){
  row(100,[[n21,0,C],['=',0],[n22,0,H]],65)
  q('='+mid,960,245,65,2060,K)
 }
 function bracket(a:number,b:number,y:number,c:string,s:number){
  line(a,y,b,y,c,s,4,1,1.55)
  line(a,y-17,a,y+17,c,s,4)
  line(b,y-17,b,y+17,c,s+1.2,4)
 }
 function interval(s=0,n=10,more=0){
  const x=244,len=1432
  bracket(x,x+len,221,W,0)
  tick(x,221,'0',0);tick(x+len,221,'1',0)
  for(let j=1;j<n;j++){
   const a=x+len*j/n
   line(a,198,a,243,C,s+j*.21,4)
  }
  for(let j=1;j<2*n;j+=2){
   const a=x+len*j/(2*n)
   line(a,198,a,243,C,more+j*.068,4)
  }
 }
 function slices(s=0,n=10,more=5000){
  interval(s,n,more)
  let x=244+1432*3/n,u=x+1432/n
  const v=mix(u,(x+u)/2,at(more+.25,1.55))
  line(x,221,v,221,K,s+4,9)
  bracket(x,v,303,K,s+5)
  q('@tfrac1n',(x+v)/2,366,58,s+6,K)
 }
 function process(){
  q('@lambda=1',369,88,58,2581,C)
  q('X@sim'+poisson,976,87,57,2594,G,1,2.34)
  q('@mathbb E[X]=1',1508,87,57,2599,K,1,2.32)
 }
 function regimes(){
  q(binom,960,99,74)
  ;[0,1].forEach(i=>{
   const x=511+895*i,st=i?2951:2928,c=i?G:C
   q(i?'np@;@text{fixed}':'p@;@text{fixed}',x,255,55,i?2962:2928,c)
   q(i?'n@to@infty,@quad p@to0':'n@to@infty',x,398,62,st,W)
   line(x,473,x,602,c,i?2986:2935,5,1,1.4,true)
   word(i?'Poisson':'Normal',x,691,71,i?2992:2937,c)
  })
 }
 if(id==='a5_01_better'){
 row(165,[[n21,0,C],['@approx0.8785',0,G]],74)
 row(405,[['P(Z@le1)',0,W],['@approx0.8413',0,K]],74)
 line(1264,337,1264,239,K,1906,4,1,1,true)
 hilite(1167,231,300,1913,1921,G)
  return
 }
 if(id==='a5_02_bars'){
 q('@mathbb E[S_n]=18',960,116,66,0,C)
 grid(1929,1941)
 q('S_n@sim@mathrm{Binomial}(36,0.5)',960,253,60,1928,C)
 hilite(961,823,60,1933,1942)
  return
 }
 if(id==='a5_03_normalized'){
 row(105,[['Z_n=',0,C],[bin,0],['@approx'+std,1952,K]],57)
 row(280,[['S_n',1958,C],['@approx@mathcal N(18,9)',1963,W]],60)
 grid()
 hilite(962,823,58,1966,1973)
 hilite(1110,339,198,1977,1982,K)
  return
 }
 if(id==='a5_04_twentyone'){
 q(n21,960,133,73,0,C)
 fill(21,G,1996);grid()
 boundary(21,K,1991)
 q('21',X(21),368,54,1993,K)
  return
 }
 if(id==='a5_05_twentytwo'){
 row(125,[[n21,0,C],['=',2013],[n22,2016,H]],67)
 fill(21,G,0)
 area(960,Y,228,h,1,4/3,H,2039,.81,1.75)
 grid()
 boundary(21,K,0);boundary(22,H,2034)
 bracket(X(21),X(22),828,K,2018)
 q('S_n@in@mathbb Z',960,272,59,2008,G)
  return
 }
 if(id==='a5_06_midpoint'){
 rule()
 fill(21,G,0,.62*(1-at(2082)))
 area(960,Y,228,h,1,4/3,H,0,.71*(1-at(2081)))
 fill(21.5,G,2097,.67,3.2)
 grid()
 boundary(21,C,0);boundary(22,H,0)
 boundary(21.5,K,2057)
 const x=X(21.5)
 line(1450,356,x+8,472,K,2086,4,1,1.3,true)
 q('21.5',1503,316,55,2094,K)
 // 老师在投影上沿正态曲线下方补斜线。
 arr(9).forEach(i=>{
  let p=X(19.25)+18*i
  line(p,Y-15,p+26,density(18+(p+26-960)/76)+19,G,2099.5+i*.305,3,1,.72)
 })
  return
 }
 if(id==='a5_07_correction'){
 q('S_n@le21',960,104,66)
 q('@frac{S_n-18}{3}@le@frac{21-18}{3}=1',960,271,59)
 q('S_n@le21.5',960,436,68,2122,K)
 hilite(879,371,81,2128,2132,C)
 row(612,[['@frac{S_n-18}{3}',2131,C],['@le@frac{21.5-18}{3}',2134,K,2.19],['=1+@frac{0.5}{3}',2139,W,2.4]],59)
 row(794,[['1+@tfrac{0.5}{3}',2141,C],['@approx1.17',2145,K]],59)
  return
 }
 if(id==='a5_08_lookup'){
 row(130,[[mid,0,K],['@approx P(Z@le1.17)',2154,W,2.46],['@approx0.879',2169,G,2.45]],62)
 fill(21.5,G,2158,.68,2.6)
 grid();boundary(21.5,K,0)
 q('21.5',1324,373,54,0,K)
 line(1318,430,X(21.5),496,K,0,4,1,1,true)
  return
 }
 if(id==='a5_09_compare'){
 row(129,[[n21,0,C],['@approx0.8785',0,G]],67)
 row(328,[['P(Z@le1)',0,W],['@approx0.8413',0,C]],67)
 row(522,[['P(Z@le1.17)',2182,W],['@approx0.879',2186.7,K,1.96]],67)
 hilite(1175,198,272,2190,2196,G)
 hilite(1196,396,278,2196,2199,C)
 hilite(1195,591,281,2199,2206)
 row(747,[['21',2209,C],['+@tfrac12',2213,K],['=21.5',2218,K]],77)
  return
 }
 if(id==='a5_10_single'){
 q(pt,960,109,70,0,C)
 q('P(Z=c)=0',960,256,63,2245,H)
 grid(2236,2242)
 line(X(19),727,X(19),density(19),K,2238,11)
 line(X(19),density(19)-86,X(19),density(19)-10,K,2239,4,1,1,true)
  return
 }
 if(id==='a5_11_interval'){
 row(130,[[pt,0,C],['=',2258],[unit,2259,K,2.36]],63)
 grid();cell(19,G,2263)
 line(X(19),727,X(19),density(19),K,0,9)
 q('18.5',786,298,55,2260,G);q('19.5',1266,298,55,2262,G)
 line(830,337,X(18.5),density(18.5),G,2264,4,1,1,true)
 line(1227,337,X(19.5),density(19.5),G,2265,4,1,1,true)
  return
 }
 if(id==='a5_12_area'){
 row(130,[[pt,0,C],['=',0],[unit,0,K]],63)
 grid()
 cell(19,G,2296)
 line(X(19),727,X(19),density(19),K,2286,10)
 line(1260,319,X(19)+5,density(19)-8,K,2288,4,1,1,true)
 bracket(X(18.5),X(19.5),828,G,2292)
  return
 }
 if(id==='a5_13_share'){
 row(113,[[pt,0,C],['=',0],[unit,0,K]],62)
 grid();cell(19,G,0)
 line(X(18.5),727,X(18.5),density(18.5)-100,K,2312,5)
 q('18.5',X(18.5),230,53,2313,K)
 line(X(18.5)+7,325,X(19),325,G,2318,4,1,1,true)
 line(X(18.5)-7,325,X(18),325,C,2323,4,1,1,true)
 line(X(19),727,X(19),density(19),K,2330,9)
 cell(15,H,2341)
  return
 }
 if(id==='a5_14_history'){
 q('S_n@sim'+binom,960,126,63)
 word('De Moivre–Laplace',960,255,62,2367,K)
 ;[.5,.5].forEach((p,i)=>{
  const x=i?1380:518
  axis(x-390,711,x+393,i?2392:2369)
  if(i===0){
   arr(21).forEach(j=>stem(x+(j-10)*35,711,binomPMF(36,p,j+8)*2020,C,2375+.08*j))
   bell(x,711,105,269,W,2388)
   q('p=@tfrac12',x,802,53,2376,C)
  }else{
   q('0<p<1',x,802,53,2394,G)
   q('@frac{S_n-np}{@sqrt{np(1-p)}}',x,545,64,2395,G,1,2.48)
  }
 })
  return
 }
 if(id==='a5_15_nineteen'){
 row(95,[[pt,0,C],['=',2424],[unit,2426,K,2.16]],58)
 q('18.5@le S_n@le 19.5',960,266,60,2431)
 row(463,[['@frac{18.5-18}{3}',2440,K],['@le@frac{S_n-18}{3}',2441,C],['@le@frac{19.5-18}{3}',2443,K]],63)
 row(683,[['0.17',2452.2,K],['@le Z_n',2452.5,C],['@le0.50',2453.5,K]],65)
  return
 }
 if(id==='a5_16_probability'){
 row(105,[[pt,0,C],['@approx',2461],[z19,2464,K,2.35]],61)
 row(289,[['=',2473],['P(Z@le0.50)-',2474,G],['P(Z@le0.17)',2477,C]],62)
 row(490,[['@approx0.6915-',2486,G],['0.5675',2487.6,C]],64)
 q('=0.124',960,708,77,2491,K)
  return
 }
 if(id==='a5_17_exact'){
 row(120,[[pt,0,C],['@approx',0],[z19,0,K],['@approx0.124',0,K]],62)
 row(346,[[pt,2499,C],['=@binom{36}{19}@left(@frac12@right)^{36}',2501,W,2.35],['@approx0.1251',2507,G,2.26]],60)
 q('0.124',756,664,72,2510,K);q('0.1251',1155,664,72,2510,G)
 hilite(820,723,34,2511,2516);hilite(1205,723,34,2511,2516,G)
  return
 }
 if(id==='a5_18_summary'){
 row(128,[['@lim_{n@to@infty}P(Z_n@le c)',0,C],['=P(Z@le c)',0,G]],66)
 word('CDF',960,292,54,2525,G)
 row(489,[[pt,2530,C],['=',2539],[unit,2541,K,2.4]],64)
 row(713,[['@approx',2544],[z19,2545,G],['@approx0.124',2547,G]],64)
  return
 }
 if(id==='a6_01_unit'){
 q('P(S_n=19)@approx0.124',960,409,70,0,K,1-at(2571))
 word('Poisson process',960,429,77,2573,G)
 bracket(244,1676,221,W,2569)
 q('@lambda=1',960,649,72,2582,C)
  return
 }
 if(id==='a6_02_unitcount'){
 bracket(244,1676,221,W,0)
 tick(244,221,'0',2587);tick(1676,221,'1',2589)
 q('X',960,446,77,2590,G)
 word('arrivals',960,551,55,2591)
 row(740,[['X@sim '+poisson,2595,G,2.42],['@qquad@mathbb E[X]=1',2599.5,K,2.48]],65)
  return
 }
 if(id==='a6_03_partition'){
 process();slices(2605,10)
 q('X_i',957,549,75,2614,C)
 word('arrivals',960,680,56,2618)
 q('i',745,155,49,2623,K,1,1.9)
 line(749,178,746,209,K,2625,4,1,1.56,true)
  return
 }
 if(id==='a6_04_iid'){
 process();slices(0)
 row(497,[['X_i',0,C],['@sim@mathrm{Poisson}(@tfrac1n)',2632,G,2.12],['@approx@mathrm{Bernoulli}(@tfrac1n)',2644,K,2.4]],57)
 word('independent',960,673,57,2655,C)
 arr(3).forEach(i=>{
  const x=244+(i*3+1)*143.2
  line(x,222,x+138,222,[C,K,G][i],2662+i*.95,9)
 })
  return
 }
 if(id==='a6_05_sum'){
 process();slices(0)
 word('independent',630,524,58,0,C)
 word('identically distributed',1210,524,58,2672,C)
 row(726,[['X=',2676,G],['X_1+',2677,C],['@cdots+',2679,C],['X_n',2681,C]],76)
  return
 }
 if(id==='a6_06_puzzle'){
 process();slices(0,10,2709)
 q(sumX,960,499,73,0,C)
 row(711,[['n@to@infty',2708],['@qquad X',2714,G],['@stackrel{?}{@sim}@mathrm{Normal}',2715,K]],69)
 hilite(1060,139,237,2719,2725,G)
  return
 }
 if(id==='a6_07_assumptions'){
 q(sumX,960,109,71,0,C)
 row(285,[[poisson,0,G],['@stackrel{?}{=}',0,H],['@mathrm{Normal}',0,K]],71)
 word('independent',610,479,64,2741,C)
 word('identically distributed',1235,479,64,2744,C)
 q('@mathbb E[X_i]=@mathrm{var}(X_i)=@tfrac1n',960,683,61,2752,W,1,2.4)
  return
 }
 if(id==='a6_08_hidden'){
 q(sumX,960,105,66,0,C)
 word('fixed distribution',960,277,67,2789,K)
 ;[0,1,2,3,4,5,6,7].forEach(i=>{
  const x=224+i*210,s=2793+Math.max(0,i-2)*1.16
  arr(4).forEach(j=>stem(x+j*34,665,189/(j===0?1:[1,1,2,6][j]),C,s,1,7))
  axis(x-16,665,x+133,s)
 })
 hilite(960,346,516,2805,2814)
  return
 }
 if(id==='a6_09_trick'){
 process();slices(0,10,2819)
 row(547,[['X_i',0,C],['@sim@mathrm{Poisson}(@tfrac1n)',2821,G,2.11]],70)
 row(737,[['@mathbb E[X_i]',2829],['=@mathrm{var}(X_i)',2832],['=@tfrac1n',2834,K]],61)
 hilite(1163,621,144,2838,2842)
  return
 }
 if(id==='a6_10_fixed'){
 word('fixed distribution',960,146,65,0,C)
 q('X_i@sim@mathrm{Poisson}(@tfrac1n)',960,340,71,0,G)
 line(699,171,1222,121,H,2856,4)
 hilite(1238,439,137,2853,2863)
 row(665,[[poisson,2858,G],['@ne',2862,H],['@mathrm{Normal}',2864,K]],71)
  return
 }
 if(id==='a6_11_dilemma'){
 q(sumX,960,170,73,0,C)
 q('X_i@approx@mathrm{Bernoulli}(@tfrac1n)',960,416,62,2886,K)
 word('independent',960,635,56,2889,C)
  return
 }
 if(id==='a6_12_limits'){
 q('n@to@infty',960,106,68,0,K)
 q(binom,960,333,74,2911)
 ;[-1,1].forEach(i=>line(960,459,960+i*441,712,i===1?G:C,2923,6,1,1.68,true))
  return
 }
 if(id==='a6_13_regimes'){
 regimes()
 hilite(516,318,205,2930,2935,C)
 hilite(1403,321,256,2963,2968,G)
  return
 }
 if(id==='a6_14_slots'){
 word('Bernoulli',390,98,64,0,C)
 interval(2969,18,2974)
 row(458,[['n@to@infty,',2975],['p@to0,',2979,K],['np@;@text{fixed}',2982,G]],68)
 row(705,[[binom,2986,C],['@longrightarrow',2990],['@mathrm{Poisson}(np)',2992,G]],64)
  return
 }
 if(id==='a6_15_cases'){
 regimes()
 hilite(493,476,357,3002,3006,C)
 hilite(1408,476,575,3006,3010,G)
  return
 }
 if(id==='a6_16_numbers'){
 q(binom,960,99,74,0,W,1-at(3016))
 ;[0,1].forEach(i=>{
  const p=i ? .1 : .01,n=i?500:100,x=i?1411:518,y=673,c=i?C:G,start=i?3032:3017
  q(i?'p=@tfrac1{10},@ n=500':'p=@tfrac1{100},@ n=100',x,119,59,start,c)
  axis(x-376,y,x+388,i?3032:3013)
  if(!i){
   arr(7).forEach(j=>stem(x-281+94*j,y,binomPMF(n,p,j)*968,c,3022+j*.29))
   word('Poisson',x,797,58,3025,c)
  }else{
   arr(51).forEach(j=>stem(x-350+14*j,y,binomPMF(n,p,j+25)*5950,c,3038+j*.048,1,4))
   tick(x,y,'50',3042,K)
   bell(x,y,14*Math.sqrt(45),354,W,3047)
   word('Normal',x,809,56,3048,c)
  }
 })
  return
 }
 if(id==='a6_17_thumb'){
 ;[0,1].forEach(i=>{
  const c=i?G:C,y=i?514:247,s=i?3059:0
  q(i?'np':'np>10@ @text{or}@ 20',545,y,72,s,c)
  if(i)word('small',742,y,57,s,c)
  line(939,y,1169,y,c,i?3062:3056,5,1,1,true)
  word(i?'Poisson':'Normal',1444,y,70,i?3063:3057,c)
 })
 word('Inference',960,775,65,3078,K)

  return
 }
}
