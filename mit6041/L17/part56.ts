import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,type Point} from '../../studio/core'
const {white:W,cyan:C,green:G,gold:K,coral:F,pink:H,gloss:L,bg:B}=P, R=String.raw
const ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`
const pi=R`\pi`, rho=R`\rho`, ij=ink('i',C), jj=ink('j',G)
const rec=R`r_{ij}(n)=\sum_k r_{ik}(n-1)\,p_{kj}`,bal=R`\pi_j=\sum_k\pi_k\,p_{kj}`
type Piece=[string,number?,string?,number?]
export function paint(g:Stage,b:Clock,id:string){
 const t=b.frame/60,at=(s:number,d=.88)=>onAt(b,Math.round(60*s),Math.round(60*d))
 const span=(s:number,e:number,d=.68)=>at(s,d)-at(e,d)
 function M(f:string,x:number,y:number,n=68,s=0,c:string=W,d=1.25,a=1){
  const q=at(s,d)
  g.tex(f,x,y,n,'formula',{color:c,a:a*clamp(q*6),write:q})
 }
 function row(x:number,y:number,n:number,parts:Piece[],a=1){
  if(!parts.some(([,s=0])=>s<=t))return
  let u=x
  for(const [f,s=0,c=W,d=1.24] of parts){
   const w=measureTex(f,n).width
   M(f,u+w/2,y,n,s,c,d,a); u+=w+17
  }
 }
 function T(v:string,x:number,y:number,s=0,c:string=W,n=51,a=1){
  g.text(v,x,y,n,'anchor',{color:c,a:at(s,.7)*a,align:'center'})
 }
 function line(x:number,y:number,u:number,v:number,s=0,c:string=L,w=5,d=.95,a=1,arrow=false,dash=false){
  const h=at(s,d)
  g.line([x,y,mix(x,u,h),mix(y,v,h)],c,w,a*clamp(h*5),arrow,true,dash)
 }
 function under(x:number,y:number,w:number,s:number,e:number,c:string=K){
  line(x-w/2,y,x+w/2,y,s,c,6,.74,1-at(e))
 }
 function oval(x:number,y:number,w:number,h:number,s:number,c:string=K,d=1.25,a=1){
  const q=at(s,d)
  if(q<=0)return
  g.path(Array.from({length:85},(_,i)=>[x+w*Math.sin(i*q*Math.PI/42),y-h*Math.cos(i*q*Math.PI/42)]),c,5,a,true)
 }
 function node(p:Point,label:string,s=0,c:string=C,r=54,a=1){
  const q=at(s,.62)*a
  g.dot(...p,r,c,q,true)
  if(label) M(label,...p,r*(label.length>1?.61:1.03),0,B,1,q)
 }
 function arc(p:Point,z:Point,s=0,c:string=W,h=0,r=54,d=.8,a=1,w=5){
  const [x,y]=p,[u,v]=z,l=Math.hypot(v-y,u-x),m=(u-x)/l,n=(v-y)/l
  const pt=(j:number,k:number):Point=>[x+m*j-n*k,y+n*j+m*k]
  const k=Math.atan2(3*h,l)
  const i=(r+7)*Math.cos(k),j=(r+7)*Math.sin(k)
  const q=at(s,d)
  if(q>0)g.bezier(pt(i,j),pt(l/3,h),pt(2*l/3,h),pt(l-i,j),c,{st:w,t:q,a:a*clamp(q*6),arrow:true,main:true})
 }
 function loop(p:Point,s=0,c:string=W,angle=-Math.PI/2,r=54,a=1,d=1.1,w=5){
  const u=Math.cos(angle),v=Math.sin(angle)
  const pt=(x:number,y:number):Point=>[p[0]+r*(x*u-y*v),p[1]+r*(x*v+y*u)]
  const q=at(s,d)
  if(q>0)g.bezier(pt(.91,-.68),pt(3.8,-2.2),pt(3.8,2.2),pt(.91,.68),c,{st:w,t:q,a:a*clamp(q*5),arrow:true,main:true})
 }
 function bar(x:number,y:number,w:number,h:number,c:string,a=1){
  g.poly([[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],{fill:c,a})
 }
 function two(s=0,a=1){
  const U:Point=[650,208],V:Point=[1270,208]
  node(U,'1',s,C,66,a);node(V,'2',s,G,66,a)
  arc(U,V,s,W,-101,66,.83,a);arc(V,U,s,W,-101,66,.83,a)
  loop(U,s,W,Math.PI,66,a);loop(V,s,W,0,66,a)
  for(const [v,x,y] of [[5,357,208],[5,960,67],[2,960,350],[8,1563,208]])M('0.'+v,x,y,53,0,W,1,a*at(s,.82))
 }
 // 5 2016 size
 // 5 2041 hundred
 if(t<2079){
  two(0,1-at(2040))
  M(R`0.5\pi_1=0.2\pi_2`,652,529,65)
  M(R`\pi_1+\pi_2=1`,652,679,65)
  M(R`2\times2`,1286,604,71,2035,G)
  M(R`100\times100`,1286,226,71,2043,K)
  M(bal,652,226,71,2043,C,1.9)
  under(1286,303,370,2050,2059)
  T('Birth-death processes',960,806,2075,K,56)
  return
 }
 const pair=(rise:number,fall:number,stay=0)=>{
  const x=959
  if(rise>0)line(x+90,700,1367,700,rise,G,9,.95,1,true)
  if(fall>0)line(x-90,700,551,700,fall,C,9,.95,1,true)
  if(stay>0)loop([959,700],stay,K,-Math.PI/2,55)
 }
 function chain(){
  const q:Point[]=[[189,303],[469,303],[749,303],[1029,303],[1437,303],[1717,303]]
  const names=['0','1','2','3','m-1','m']
  q.forEach((p,i)=>{
   node(p,names[i],0,i===1?G:C,i===4?65:54)
   loop(p,2083,L,-Math.PI/2,54)
   if(i===3||i===5)return
   arc(p,q[i+1],2084,W,-47,62)
   arc(q[i+1],p,2085,W,-47,62)
  })
  M(R`\cdots`,1231,303,65)
  for(const [k,v,s] of [[2,'+1',2099],[0,'-1',2103],[1,'0',2105]] as const){
   M(v,q[k][0],442,59,s,K,1,1-at(2111))
  }
  for(const [s,h] of [[2099,1],[2103,-1],[2105,0],[2111,1],[2113,-1],[2114.2,0],[2141,1],[2146,-1],[2152,0]]){
   if(h===0)loop(q[1],s,K,-Math.PI/2,54,1-at(s+2.36),.9,9)
   else arc(q[1],q[1+h],s,K,-47,62,.9,1-at(s+2.67),9)
  }
  if(t>=2123){
   for(const j of [0,1,2,4]){
    const x=q[j][0]+140
    M(j===4?'p_{m-1}':'p_'+j,x,195,48,2130+j*.21,G,.73)
    M(j===4?'q_m':'q_'+(j+1),x,410,48,2132+j*.23,C,.73)
   }
   M('1-p_0',188,71,46,2124,L)
   M('1-p_1-q_1',469,71,46,2126,L)
   M('1-q_m',1717,71,46,2128,L)
  }
 }
 // 5 2079 birth_death
 // 5 2107 population
 // 5 2130 supermarket
 // 5 2156 general
 if(t<2178){
  chain()
  T('Population',960,666,2107,G,59,1-at(2115))
  M(R`+2`,960,666,80,2116,F,.66,1-at(2119))
  line(877,728,1043,603,2116.62,F,6,.5,1-at(2119))
  T('Supermarket',960,546,2135,G,56,1-at(2155))
  const arrivals=at(2141.5,1.44),service=at(2148,1.64),a=span(2138,2155)
  const waits=[0,1,2,3]
  for(const j of waits){
   const x=1198-152*j-(j===3?180*(1-arrivals):0)+152*service
   const opacity=a*(j===3?arrivals:j===0?1-service:1)
   const c=j===3?K:G
   bar(x,776,114,86,c,opacity)
   line(x-36,692,x-17,657,0,c,8,1,opacity)
   line(x+36,692,x+17,657,0,c,8,1,opacity)
   line(x-17,657,x+17,657,0,c,8,1,opacity)
  }
  M(R`p_0=p_1=p_2=\cdots`,960,646,67,2157,G,2.18,1-at(2168))
  under(609,243,88,2171,2177,G);under(891,243,88,2173,2177,G)
  return
 }
 // 5 2178 neighbours
 // 5 2204 jobs
 // 5 2233 calls
 // 5 2259 flu
 // 5 2290 incidence
 // 5 2322 shortcut
 // 5 2354 cut
 // 5 2372 alternate
 // 5 2393 counting
 // 5 2424 bounds
 // 5 2439 frequencies
 // 5 2458 upward
 // 5 2482 downward
 // 5 2498 solve
 // 5 2530 normalization
 const left:Point=[694,287],right:Point=[1226,287],before:Point=[254,287],after:Point=[1666,287]
 function neighbours(plain=false){
  node(left,'i',0,C,74)
  node(right,'i+1',0,G,86)
  node(before,'i-1',0,C,78)
  node(after,'i+2',0,G,78)
  for(const [a,b] of [[before,left],[left,right],[right,after]]){
   arc(a,b,0,W,-89,87);arc(b,a,0,W,-89,87)
  }
  M(plain?'p':'p_i',960,121,65,2182,G)
  M(plain?'q':'q_i',474,443,65,2186,C)
  M(plain?'q':'q_{i+1}',960,443,65,2195,C)
  if(!plain){
   line(960,183,960,378,2198,K,6,1.2,1-at(2204),false,true)
   line(960,183,960,378,2354,K,6,1.25,1-at(2567),false,true)
  }
 }
 const local=R`\pi_ip_i=\pi_{i+1}q_{i+1}`, ratio=R`\pi_{i+1}=\pi_i\frac{p_i}{q_{i+1}}`
 if(t<2569){
  neighbours()
  arc(left,right,2183,G,-89,87,.89,1-at(2186),8)
  arc(left,before,2187,C,-89,87,.89,1-at(2191),8)
  arc(right,left,2195,C,-89,87,.89,1-at(2204),8)
  const cases:[string,number,number,number,number][]=[
   ['Supermarket',2205,2208,2210,2213],
   ['Buffer',2214,2219,2223,2232],
   ['Active calls',2234,2241,2247,2253],
   ['Flu',2263,2266,2271,2277]
  ]
  for(const [v,s,up,dn,e] of cases){
   const a=span(s,e)
   T(v,420,675,0,W,53,a)
   for(let i=0;i<8;i++){
    const h=at(up,.96),d=at(dn,.96)
    const q=(i===5?h*(1-d):i<5?1:0)*a
    const x=850+i*115
    if(v==='Flu'){
     g.dot(x,675,39,L,a,true);g.dot(x,675,39,F,q,true)
    }else if(v==='Active calls'){
     for(let j=0;j<3;j++)bar(x+22*j,729,13,40+j*27,C,q)
    }else bar(x,732,98,114,i<5?C:K,q)
   }
   arc(left,right,up,G,-89,87,1,1-at(dn),9)
   arc(left,before,dn,C,-89,87,.83,1-at(e),9)
  }
  const high=span(2282,2290),low=span(2291,2300)
  for(let j=0;j<12;j++){
   g.dot(382+105*j,682,38,L,high+low,true)
   if(j<10)g.dot(382+105*j,682,38,F,high,true)
  }
  under(960,176,113,2279,2299,G)
  M('p_i',960,696,80,2302,G,1.39,1-at(2321))
  under(980,775,41,2315,2321,K)
  M(bal,960,683,70,2325,W,2.16,1-at(2344))
  T('Transition frequencies',960,685,2346,K,57,1-at(2355))
  for(const [f,u,s] of [[left,before,2374],[before,left,2375.5],[right,after,2383],[after,right,2385],[left,before,2390]] as [Point,Point,number][])
   arc(f,u,s,K,-89,87,.79,1-at(s+1.39),9)
  const flow=(up:boolean,s:number,e:number)=>arc(up?left:right,up?right:left,s,up?G:C,-89,87,.86,1-at(e,.47),10)
  for(const [j,s] of [2377,2387,2398,2401,2406,2408,2410.55,2412.57,2415,2419,2439,2451,2459,2482].entries()){
   flow(j%2===0,s,s+1.8)
  }
  for(let j=0;j<4;j++){
   const x=327+j*347+(j%2?212:0),s=[2406,2408,2410.55,2412.57][j],v=j%2?-1:1
   line(x,672,x+214*v,672,s,j%2?C:G,8,.8,1-at(2423),true)
  }
  M(R`i\to i+1`,596,564,56,2424,G,1.3,1-at(2439))
  M(R`i+1\to i`,1331,564,56,2425,C,1.3,1-at(2439))
  M('100',596,739,67,2425,G,1,1-at(2439))
  M('50',1331,739,67,2427,F,.82,1-at(2430))
  line(1257,791,1384,683,2427.8,F,6,.67,1-at(2430))
  row(1077,739,64,[['99,',2432,C],['100,',2433.8,C],['101',2435.7,C]],1-at(2439))
  const z=at(2500,1.4)
  M(R`\pi_i`,mix(701,375,z),634,65,2465,C,1.54)
  M('p_i',mix(822,496,z),634,65,2471,G)
  M('=',mix(956,630,z),634,65,2490)
  M(R`\pi_{i+1}`,mix(1110,784,z),634,65,2482,G,1.6)
  M('q_{i+1}',mix(1318,992,z),634,65,2484,C,1.63)
  under(760,720,244,2476,2482,G)
  under(1205,720,395,2485,2489,C)
  M(ratio,1487,638,56,2503,K,2.35)
  M(R`\pi_0\to\pi_1\to\pi_2\to\pi_3\to\cdots`,701,792,51,2518,W,2.24,1-at(2533))
  M(R`\sum_i\pi_i=1`,638,781,57,2535,K,2.24)
  under(637,863,291,2545,2552,K)
  return
 }
 // 6 2569 homogeneous
 // 6 2597 load
 // 6 2612 balanced
 // 6 2629 drift
 // 6 2661 drain
 if(t<2671){
  neighbours()
  M('p_i=p',477,583,66,2577,G,1.73)
  M('q_i=q',1443,583,66,2581,C,1.73)
  M(R`\rho=\frac{p}{q}`,960,598,69,2597,K,2.11)
  T('Load factor',960,802,2607,K,54,1-at(2612))
  M('p=q',960,802,67,2614,W,1.45,1-at(2628))
  const m=span(2619,2628)
  arc(left,right,2619,G,-89,87,1.38,m,9)
  arc(left,before,2619,C,-89,87,1.38,m,9)
  arc(left,right,2589,G,-89,87,1.2,1-at(2593),9)
  arc(left,before,2593,C,-89,87,1.2,1-at(2597),9)
  M(R`\rho>1,\quad p>q`,960,802,64,2630,G,1.97,1-at(2660))
  line(1184,108,1649,108,2637,G,11,2,1-at(2661),true)
  arc(left,right,2643,G,-89,87,1.34,1-at(2661),10)
  M(R`\rho<1`,960,802,64,2662,C,1.56)
  line(734,108,267,108,2664,C,11,1.89,1,true)
  arc(left,before,2665,C,-89,87,1.33,1,10)
  return
 }
 // 6 2671 recurrence
 // 6 2694 powers
 // 6 2719 general
 // 6 2731 series
 // 6 2750 reciprocal
 if(t<2775){
  M(ratio,536,153,70)
  row(914,153,72,[[R`=\pi_i\frac{p}{q}`,2681,W,1.97],[R`=\pi_i\rho`,2687,K,2.05]])
  M(R`\pi_1=\pi_0\rho`,534,341,72,2695,C,2.24)
  under(534,398,358,2704,2708,C)
  row(327,494,72,[[R`\pi_2=`,2708,C,1.51],[R`\pi_1\rho`,2710,W,1.68],[R`=\pi_0\cdot`,2712.5,W,1.67],[R`\rho^2`,2715.25,K,2.28]])
  M(R`\pi_i=\pi_0\rho^i`,1421,411,75,2723,K,2.34)
  under(1548,485,122,2728,2733,K)
  line(174,582,1714,582,2736,L,3,1.72)
  row(268,733,63,[[R`\sum_{i=0}^m`,2740,G,2.29],[R`\pi_0\cdot`,2743.8,W,1.4],[R`\rho^i`,2746,K,1.28],['=1',2748,W,1.6]])
  line(839,733,1029,733,2751,W,5,1.19,1,true)
  row(1118,733,59,[[R`\pi_0=`,2752,G],[R`\frac{1}{\sum_{i=0}^m\rho^i}`,2756.1,K,2.34]])
  under(1420,857,340,2760.4,2766,K)
  under(1421,484,443,2768,2773,K)
  return
 }
 const normalized=R`\pi_0=\frac1{\sum_{i=0}^m\rho^i}`
 // 6 2775 symmetric
 // 6 2803 walker
 // 6 2826 ends
 // 6 2846 uniform
 // 6 2867 probability
 if(t<2881){
  const marks=[260,540,820,1100,1380,1660]
  M(R`\pi_i=\pi_0\rho^i`,510,130,66)
  M(R`\rho=1`,971,130,66,2779,K)
  M(R`\pi_i=\pi_0`,1425,130,66,2785,G,1.92)
  marks.forEach((x,j)=>{
   if(j!==3)node([x,512],['0','1','2','','m-1','m'][j],2791+j*.24,C,58)
   else M(R`\cdots`,x,512,60,2792)
   if(j!==3&&j!==2&&j!==5){
    arc([x,512],[x+280,512],2803,W,-41,58)
    arc([x+280,512],[x,512],2803,W,-41,58)
   }
   if(j!==3)bar(x,383,72,113*at(2796+.45*j),G)
  })
  T('Symmetric random walk',960,747,2805,W,56,1-at(2866))
  // Two chalk footprints: the lecturer's own aside, no added character.
  const tipsy=span(2809.35,2815.6)+span(2840.7,2845.9)
  function sole(x:number,y:number,theta:number){
   const p=(u:number,v:number):Point=>[x+u*Math.cos(theta)-v*Math.sin(theta),y+u*Math.sin(theta)+v*Math.cos(theta)]
   const part=(h:number,l:number,w:number)=>g.poly(Array.from({length:28},(_,j)=>p(w*Math.cos(j*Math.PI/14),h+l*Math.sin(j*Math.PI/14))),{fill:K,a:tipsy})
   part(-15,29,19);part(36,12,16)
  }
  sole(506,684,-.43);sole(575,656,.29)
  loop([540,512],2816,K,Math.PI/2,48,1-at(2824),1.25,7)
  arc([540,512],[260,512],2819,K,-41,58,1.1,1-at(2826),8)
  arc([540,512],[820,512],2820,K,-41,58,1.1,1-at(2826),8)
  under(260,610,156,2829,2836,K)
  under(1660,610,156,2831,2836,K)
  under(1425,192,300,2846,2852,G)
  under(960,414,1513,2860,2865,G)
  row(521,739,70,[[R`\rho=1`,2868,K],[R`\Longrightarrow`,2870],[R`\pi_i=`,2871.4,G],[R`\frac1{m+1}`,2873.5,G,2.38]])
  return
 }
 // 6 2881 stable
 // 6 2915 geometric_sum
 // 6 2936 reciprocal_limit
 // 6 2952 distribution
 if(t<2961){
  M(normalized,578,143,66)
  M(R`\pi_i=\pi_0\rho^i`,1353,143,66)
  M(R`m\to\infty`,578,367,62,2885,C,2.05)
  M('p<q',1353,367,62,2903,G)
  line(1400,526,520,526,2910,C,7,1.63,1-at(2915),true)
  M(R`\rho<1`,966,367,62,2915,K)
  row(302,560,62,[[R`\sum_{i=0}^\infty\rho^i`,2921,W,2.35],[R`=\frac{1}{1-\rho}`,2933,K,2.16]])
  row(1102,560,65,[[R`\pi_0=`,2937,G],[R`1-\rho`,2940,K,1.86]])
  under(579,276,432,2942,2948,C)
  M(R`\pi_i=(1-\rho)\rho^i`,960,782,70,2955,G,2.36)
  return
 }
 // 6 2961 pmf
 // 6 2990 shifted
 // 6 3001 queue
 // 6 3032 mean
 // 6 3058 heavy
 M(R`\pi_i=(1-\rho)\rho^i`,555,124,67,0,G)
 const r=.69
 line(213,753,975,753,2966,W,4,1.42,1,true)
 line(213,753,213,242,2968,W,4,1.48,1,true)
 M('i',1020,753,53,2971)
 M(R`\pi_i`,118,249,51,2971,G)
 const ss=[2975,2981,2986.5,2987.1,2987.8,2988.35,2989.15,2989.72]
 ss.forEach((s,i)=>{
  const x=213+i*88,h=394*r**i,u=at(s,i<2?1.53:.72)
  line(x,753,x,753-h,s,G,7,i<2?1.53:.72,1,true)
  g.dot(x,753-h,9,G,u,true)
  if(i<2)M(String(i),x,815,48,s+.3)
 })
 M(R`1-\rho`,317,305,52,2978,G)
 M(R`\rho(1-\rho)`,479,439,50,2983.9,G)
 under(213,852,68,2994,3000,K)
 T('Queueing theory',1433,245,3002,K,58,1-at(3031))
 row(1221,442,56,[[R`p`,3012,G]],1-at(3031))
 T('Arrivals',1519,442,3014,G,54,1-at(3031))
 M('q',1242,596,56,3016,C,1,1-at(3031))
 T('Departures',1519,596,3017,C,54,1-at(3031))
 M(R`\mathbf E[X_n]=\frac{\rho}{1-\rho}`,1452,132,65,3043,K,2.32)
 line(1167,751,1805,751,3036,W,4,1.34,1,true)
 line(1167,751,1167,272,3037.4,W,4,1.35,1,true)
 M(R`\rho`,1830,810,55,3060)
 M('1',1730,811,52,3056)
 M(R`\mathbf E[X_n]`,1252,267,46,3062)
 line(1730,751,1730,247,3056,L,4,1.5,1,false,true)
 const y=(v:number)=>751-4.55*v/(1-v)
 const a=at(3052,6.3)
 if(a>0)g.path(Array.from({length:151},(_,i)=>{
  const v=1-.01**(a*i/150)
  return [1167+563*v,y(v)]
 }),K,7,clamp(5*a),true)
 M(R`\rho=0.99`,1470,420,53,3070,K,1.91)
 line(1611,420,1705,306,3072,K,5,1.48,1,true)

}
