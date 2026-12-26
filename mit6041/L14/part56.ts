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
 function arc(x:number,y:number,r:number,h:number,c:string,a=1,fill=false){
  const z:Point[]=Array.from({length:73},(_,j)=>[x+r*Math.cos(j*pi/36),y+h*Math.sin(j*pi/36)])
  if(fill)g.poly(z,{fill:c,a});else g.path(z,c,4,a,true)
 }
 function bracket(x:number,u:number,y:number,start:number,c:string=K,a=1,d=1){
  const z=mix(x,u,at(start,d))
  line(x,y,z,y,c,0,4,a*at(start,.3));for(const p of [x,z])line(p,y-11,p,y+11,c,0,4,a*at(start,.3))
 }
 function axis(y:number,x=179,u=1741,a=1,start=0){line(x,y,u,y,L,start,4,a,1.23,true)}
 function pin(x:number,y:number,c:string=K,a=1,h=62){
  line(x,y,x,y-h,c,0,6,a);g.dot(x,y-h,13,c,a,true)
 }
 const hits=[.098,.184,.312,.447,.604,.71,.757,.941]
 function arrivals(y:number,a=1,start=0,n=8,c:string=K){
  axis(y,175,1745,a)
  hits.slice(0,n).forEach((x,j)=>pin(175+1520*x,y,c,at(start+j*.24,.63)*a))
 }
 const pmf='P(k,@tau)=@frac{(@lambda@tau)^k}{k!}@,e^{-@lambda@tau}'
 const bin='@binom nk p^k(1-p)^{n-k}'
 const prob='P(k,@tau)'
 const l='@lambda',d='@delta',tau='@tau'
 const wait='f_{Y_k}(t)',erl='@frac{(@lambda t)^{k-1}}{(k-1)!}@,e^{-@lambda t}@,@lambda',ex='@lambda e^{-@lambda t}'
 const x0=237,x1=1290,x2=1520,den='@mathrm P(t@le Y_k<t+@delta)'
 if(t<2190){
  const y=220
  axis(y)
  const s=at(2026,1.96)
  box(x1,97,x2,218,K,.23*s)
  bracket(x1,x2,260,2027,K)
  line(x1,200,x1,245,C,2023.4,4,1,1.98)
  q('0',x0,298,51)
  q('t',x1,325,53,2024,C)
  q('t+@delta',x2,325,53,2029.5,K,1,2.32)
  q('Y_k',960,463,76,1979,G,1-at(2036))
  q('k-1',775,79,59,2075,C,1-span(2084,2100))
  bracket(x0,x1,131,2075,C)
  q('1',1404,53,60,2072,K,1-span(2084,2100))
  q('2',1404,53,60,2085,H,1-at(2099))
  pin(1404,y,K,at(2072))
  pin(1335,y,H,span(2085,2099))
  line(746,504,791,437,H,2186.75,5)
  line(1165,835,1209,767,H,2187.7,5)
  row(473,[[wait+'@,',2038,G],['@delta',2042,K],['@approx@mathrm P(t@le Y_k',2045,W,2.39],['< t+@delta)',2049.64,W,2.36]],64)
  row(632,[['@approx P(k-1,',2123,C,2.45],['t)@cdot',2131,C,2.39],['@lambda@delta',2139,K,2.36]],59)
  row(800,[['=@frac{(@lambda t)^{k-1}}{(k-1)!}@cdot',2152,W,2.46],['e^{-@lambda t}@cdot',2162,G,2.34],['@lambda@delta',2167,K,2.35]],55)
  return
 }
 const E='f_{Y_1}(t)='+ex
 if(t<2326){
  const s=at(2255,1.82)
  q(wait+'='+erl,960,120,61,0,W,1-at(2286))
  const lower=at(2287,2),narrow=at(2229,5)*(1-at(2254,3))
  const y=670,h=384,left=220,w=1450
  axis(y,196,1705)
  line(left,y,left,235)
  q('t',1721,715,47)
  const end=mix(7,134,narrow)
  for(let k of [1,2,3,100]){
   const first=k===100?2230:2200+([0,3,10,17][k])
   const u=at(first,2.4),a=(1-s)*(k===100?at(2232):1)
   if(u<=0||a<=0)continue
   let fac=0;for(let j=2;j<k;j++)fac+=Math.log(j)
   const pts:Point[]=Array.from({length:241},(_,j)=>{
    const z=u*j/240*end
    return [left+w*z/end,y-h*Math.exp(-z+(k-1)*Math.log(Math.max(1e-20,z))-fac)]
   })
   const c=k===100?H:[W,C,G,K][k]
   g.path(pts,c,5,a,true)
   q('k='+k,400+[1,2,3,100].indexOf(k)*368,791,50,first,c,a)
  }
  q(E,960,807,59,2266,C,1-at(2284))
  q(E,960,122,59,2288,C)
  const curve:Point[]=Array.from({length:141},(_,j)=>[left+w*j/140,y-h*Math.exp(-7*j/140)])
  g.path(curve,C,6,s,true)
  const bar=(n:number,a:number)=>{
   for(let j=0;j<n;j++){
    const x=left+w*j/n
    line(x,y,x,y-h*Math.exp(-7*j/n),K,0,5,a)
   }
  }
  ;[16,32,64,128,256].forEach((n,j)=>bar(n,span(j?2317+j*1.22:2293,j===4?2324:2317+(j+1)*1.22,.75)))
  word('Geometric',610,795,53,2293,K)
  word('Exponential',1294,795,53,2297,C)
  return
 }
 if(t<2521){
  const y=371
  axis(y)
  const r=at(2352,4.1),p=at(2393,2),v=at(2467,2)
  const start=at(2494,2)
  const points=[.16,.415,.517,.651,.82]
  const x=(j:number)=>175+1520*points[j]
  points.forEach((u,j)=>{
   const keep=at(2498+j*7.8,1.24)
   const a=mix(1,keep,v)
   pin(x(j),y,j===0?K:G,a)
  })
  box(175,177,x(0),370,C,.21*r*(1-v))
  line(x(0),163,x(0),430,C,2354,4,r*(1-v))
  word('Memorylessness',960,96,59,0,C,1-v)
  word('Past',297,229,48,2359,W,1-p)
  word('Future',1136,229,48,2363,G,1-p)
  q('P(1,@delta)@approx@lambda@delta',960,625,60,2368,K,1-at(2385))
  bracket(175,x(0),446,2388,K,1-v)
  bracket(x(0),x(1),446,2398,G,1-v)
  q('T_1',294,515,57,2389,K,1-v)
  q('T_2',610,515,57,2400,G,1-v)
  row(637,[['Y_2=',2393],['T_1+',2395,K],['T_2',2400,G]],62,960,1-v)
  row(786,[['T_1,T_2',2429],['@ @text{independent}',2431,G],['@quad@mathrm{Exp}(@lambda)',2435,K]],51,960,1-v)
  q('Y_k=T_1+@cdots+T_k',960,215,65,2443,C,1-v)
  const slots=span(2472,2494)
  for(let j=0;j<=147;j++){
   const u=175+1520*j/147
   line(u,y-22,u,y+26,C,2473+.049*j,3,slots)
  }
  q('P(1,@delta)@approx@lambda@delta',960,641,60,2481,C,slots)
  q('T_i@sim@mathrm{Exp}(@lambda)',960,177,67,2498,K)
  ;[0,1,2].forEach(j=>{
   const a=j===0?2501:(j===1?2510:2518),l=j?x(j-1):175
   bracket(l,x(j),448,a,j===0?K:G)
   q('T_'+(j+1),(l+x(j))/2,537,59,a+.72,j===0?K:G)
  })
  row(704,[['Y_2=',2515],['T_1+',2516,K],['T_2',2517,G]],61)
  return
 }
 if(t<2592){
  word('Bernoulli',763,109,60,0,C);word('Poisson',1435,109,60,0,G)
  line(156,182,1759,182,L,2522,3)
  ;[['Time','Discrete','Continuous',2536],['Rate','p','@lambda',2541],['Count','Binomial','Poisson',2549],['First','Geometric','Exponential',2571],['Arrival','Pascal','Erlang',2575]].forEach(([a,c,h,r],j)=>{
   const y=265+j*127
   if(j===4)q('Y_k',310,y,58,+r,K);else word(String(a),310,y,51,+r)
   if(j===1){q(String(c),763,y,57,+r,C);q(String(h),1435,y,57,+r+2,G)}
   else {word(String(c),763,y,54,+r,C);word(String(h),1435,y,54,+r+(j===4?5:1.26),G)}
   line(970,y,1195,y,K,+r+1,4,1,1.2,true)
  })
  return
 }
 if(t<2767){
  const y=266
  const x=181,u=793,z=1711
  q('@lambda=1',960,90,65,2630,K)
  axis(y,181,1764)
  const n=(a:string,b:string)=>'N_{['+a+','+b+']}'
  word('Poisson',960,125,65,0,C,1-at(2627))
  q('0',x,332,55,2634)
  q('2',u,332,55,2635)
  q('5',z,332,55,2637)
  bracket(x,u,208,2633,C)
  bracket(u,z,208,2636,G)
  row(494,[[n('0','2'),2642,C],['@sim @mathrm{Pois}(',2649.22,W,2.48],['2)',2654.96,C,2.35]],59,499)
  row(494,[[n('2','5'),2660,G],['@sim @mathrm{Pois}(3)',2670]],59,1277)
  word('Independent',960,607,53,2676,K)
  row(749,[[n('0','2')+'+',2685,C],[n('2','5'),2686,G],['='+n('0','5'),2690],['@sim @mathrm{Pois}(',2704,W,2.46],['5)',2708.37,K,1.94]],62)
  return
 }
 const red='@lambda_1@delta',green='@lambda_2@delta',rate='@lambda_1+@lambda_2'
 function bulbs(){
  const colors=[H,G]
  for(let j=0;j<2;j++){
   const x=271,y=241+j*387,c=colors[j],a=at(j?2774:0)
   arc(x,y,97,97,c,a,true);arc(x-27,y-43,39,22,W,.5*a,true)
   box(x-43,y+85,x+43,y+127,L,a)
   for(let k=0;k<3;k++)line(x-53,y+102+13*k,x+52,y+102+13*k,W,0,5,a)
   line(x+147,y,924,434,c,0,6,a)
   q('@lambda_'+(j+1),606,y+96*(j?-1:1)-141*(j?-1:1),61,j?2778:2770,c)
  }
  arc(960,434,39,39,W,at(2782),true)
  axis(434,962,1764,at(2782))
  hits.forEach((x,j)=>pin(970+x*742,434,W,at(2782+j*.49)))
 }
 const cases=()=>{
  const c=[H,G],p=at(2946),u=at(2966),v=at(2972)
  const x=[923,1491],y=[339,552],r='(1-'+red+')',h='(1-'+green+')'
  for(let i=0;i<2;i++){
   q(i?'@text{No red}':'@text{Red}',391,y[i],56,i?2821.45:2816.32,H,1,2.48)
   q(i?'@text{No green}':'@text{Green}',x[i],156,56,i?2840.7:2834.75,G,1,2.48)
  }
  for(let j=0;j<3;j++)line(178,229+215*j,1775,229+215*j,L,2805+j,3)
  for(let j=0;j<3;j++)line(648+j*565,95,648+j*565,665,L,2824+j,3)
  q(red+'@cdot'+green,x[0],y[0],54,2861,W,clamp(1-2*p),2.45)
  q('0',x[0],y[0],61,0,L,clamp(2*p-1))
  q(red+h,x[1],y[0],54,2880,H,clamp(1-2*u),2.45)
  q(red,x[1],y[0],62,0,H,clamp(2*u-1))
  q(r+green,x[0],y[1],54,2890,G,clamp(1-2*v),2.43)
  q(green,x[0],y[1],62,0,G,clamp(2*v-1))
  q(r+h,x[1],y[1],49,2909.67,W,1-at(2976),2.44)
  q('1-('+rate+')@delta',x[1],y[1],48,2977)
  q('@delta@to0',402,119,53,2918,K)
  q('O(@delta^2)',960,786,58,2931,K,1-at(2956))
  for(let j=0;j<2;j++){
    box(x[j]-248,y[1-j]-84,x[j]+248,y[1-j]+84,c[1-j],.2*at(2986+j*1.2))
  }
 }
 if(t<2807){bulbs();return}
 if(t<2997){
  cases()
  row(785,[[red+'+',2990,H],[green,2994,G]],59)
  return
 }
 if(t<3085){
  bulbs()
  row(651,[['P(1,@delta)',3004.76,K,2.45],['@approx('+rate+')@delta',3011,K,2.4]],54,1376)
  q('@lambda='+rate,1368,794,62,3019,C)
  word('Independent',1390,160,56,3040,C)
  word('Poisson',960,97,61,3065,K)
  return
 }
 cases()
 row(785,[['P(@text{red}@mid@text{arrival})=',3097,H,2.4],['@frac{'+red+'}{'+red+'+'+green+'}',3122,W,2.37],['=@frac{@lambda_1}{'+rate+'}',3130,K,2.42]],58)

}
