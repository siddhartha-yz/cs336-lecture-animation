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
 const lin=hat+'_L',many='E[@Theta@mid X_1,@ldots,X_n]',model='a_1X_1+@cdots+a_nX_n+b',square='E[('+model+'-@Theta)^2]'
 const weighted='@frac{@mu/@sigma_0^2+@displaystyle@sum_{i=1}^n X_i/@sigma_i^2}{@displaystyle@sum_{i=0}^n 1/@sigma_i^2}'
 if(id.startsWith('a5')){
  if(j===1){
   row(151,[['X',0,C],['@longrightarrow',0],[hat,0,G]],89)
   q('(X_1,X_2,@ldots,X_n)',960,422,80,2385,C)
   for(let k=0;k<3;k++){
    const x=[631,819,1286][k]
    line(x,513,960+(k-1)*73,685,K,2412,4,1,1.9,true)
   }
   q(hat,960,775,83,2416,G)
   return
  }
  if(j===2){
   row(154,[['X=',0,W],['(X_1,@ldots,X_n)',0,C]],73)
   row(371,[[hat+'=',2424,G],['E[@Theta@mid',2427],['X_1,@ldots,',2433,C,2.5],['X_n]',2437,C,2.2]],78)
   row(600,[[lin+'=',2445,G],['a_1X_1+',2448,C],['@cdots+a_nX_n+',2450,C],['b',2451.6,K]],76)
   under(1085,688,764,2460,2472,K,2)
   return
  }
  if(j<=4){
   q(lin+'='+model,960,133,74,0,G)
   q(square,960,309,68,2476,W,1,2.5)
   q('h(a_1,@ldots,a_n,b)',960,474,65,2493,K)
   word('quadratic',1458,474,48,2499,K)
   q('@partial_{a_i}h=0,@qquad @partial_b h=0',960,634,66,2503,C)
   word('Linear system',960,790,54,2512,C)
   under(960,840,347,2539,2553,C,1.7)
   return
  }
  if(j<=6){
   q(square,960,108,67)
   row(265,[['(a_1 X_1)',2565,C],['(a_2 X_2)',2568,G],['@longmapsto',2571],['a_1a_2',2573,K],['E[X_1X_2]',2575,W]],65)
   row(452,[['a_1^2',2576,C,2],['E[X_1^2]+',2578,W,2.38],['2',2597,K,1.25],['a_1a_2',2589,G,2.4],['E[X_1X_2]+',2592,W,2.4],['@cdots',2595,W]],71)
   under(831,522,52,2598,2603,K)
   under(616,523,277,2610,2616,C)
   under(1245,523,285,2616,2622,G)
   q('E[X_1^2]='+variance+'(X_1)+E[X_1]^2',960,622,59,2623,C,1,2.3)
   q('E[X_1X_2]='+cov+'(X_1,X_2)+E[X_1]E[X_2]',960,772,57,2632,G,1,2.5)
   return
  }
  if(j===7){
   q(lin+'='+model,960,131,72,0,G)
   row(359,[['E[X_i]',2648,C],[',@quad'+variance+'(X_i)',2650,W],[',@quad'+cov+'(X_i,X_j)',2652,K]],67)
   row(642,[[lin+'=E[@Theta]+',2662,G],['@frac{'+cov+'(X,@Theta)}{'+variance+'(X)}@cdot',2666,K,2.4],['(X-E[X])',2670,C]],68)
   return
  }
  if(j<=9){
   const o=1-at(2714)
   word('Linear system',960,662,64,0,G,o)
   q('@partial_{a_i}h=@partial_b h=0',960,510,77,0,W,o)
   row(150,[['X_i=',2714,C],['@Theta+',2716,G],['W_i',2719,H]],83)
   const A=1-at(2743)
   q('@Theta',960,348,82,2712,G,A)
   for(let k=0;k<3;k++){
    const v=470+490*k,num=['1','2','n'][k],s=2726+3*k
    line(960+(k-1)*82,398,v,599,W,s,4,A,1.8,true)
    q('W_'+num,v+43+(k===0?-80:88),495,56,s+1,H,A)
    q('X_'+num,v,682,77,s+2,C,A)
    line(v,746,960+132*(k-1),783,K,2737,4,A,1.6)
   }
   q(hat,960,832,59,2740,K,A)
   if(j===9){
    row(349,[['@Theta,',2746,G],['W_1,@ldots,W_n',2744,H]],68,763)
    word('independent',1290,351,56,2748)
    q('E[W_i]=0,@qquad '+variance+'(W_i)=@sigma_i^2',960,548,63,2753,H,1,2.4)
    q('E[@Theta]=@mu,@qquad '+variance+'(@Theta)=@sigma_0^2',960,731,63,2761,G,1,2.4)
   }
   return
  }
  if(j<=11){
   row(102,[['X_i=@Theta+W_i',0,C],['@qquad E[@Theta]=@mu',0,G]],61)
   row(397,[[lin+'=',2767,G],[weighted,2768,W,2.5]],76)
   under(1246,326,191,2779,2785,C)
   under(853,325,155,2782,2787,G)
   under(1080,641,421,2791,2803,K,2)
   word('Weighted average',960,719,62,2786,K,1-at(2804))
   row(731,[['X_i',2808,C],['@longleftrightarrow',2808],['@tfrac{1}{@sigma_i^2}',2806,K]],72,960,1-at(2817))
   row(736,[['@mu=X_1=@cdots=X_n=1',2819,G],['@Longrightarrow',2822],[lin+'=1',2823,K]],63)
   return
  }
  q(lin+'='+weighted,960,218,59)
  // Bar lengths for variance and weight share a reciprocal relation.
  if(j===12){
   q('@sigma_i^2',428,477,70,0,H); q('1/@sigma_i^2',428,655,68,2831,K)
   const f=1+1.4*at(2840,4.7)-1.4*at(2864,3.5)
   bar(634,439,634+452*f,514,H)
   bar(634,617,634+452/f,692,K,at(2833))
   q('@sigma_i^2=@sigma_j^2@quad@Longrightarrow@quad @tfrac{1}{@sigma_i^2}=@tfrac{1}{@sigma_j^2}',960,807,59,2866,C,1,2.4)
  }else{
   for(let k=0;k<4;k++){
    const x=400+k*375,s=[2876,2873,2873,2873][k]
    q(['@mu','X_1','@ldots','X_n'][k],x,467,74,s,k===0?G:C)
    if(k!==2)line(x,536,x,620,L,s+1,4,1,1,true)
    q(['1/@sigma_0^2','1/@sigma_1^2','@ldots','1/@sigma_n^2'][k],x,703,61,s+2,K)
   }
   under(400,777,231,2900,2906,G)
  }
  return
 }
 if(j===1){
  q(lin+'='+weighted,960,218,59)
  word('Normal',960,445,63,2908,K)
  row(651,[[lin+'=',2912,G],[many,2914,C]],82)
  under(960,750,787,2924,2938,K)
  return
 }
 if(j<=4){
  const x1=524,x2=1396
  function axes(x:number,p:number,s:number,o=1){
   line(x-279,526,x+279,526,L,s,3,o,1,true)
   line(x,642,x,217,L,s,3,o,1,true)
   curve(u=>[x+231*(2*u-1),442-178*(2*u-1)**p],s+1,2.5,p===1?C:K,7,o)
  }
  q('X',x1,126,87,0,C);q('X^3',x2,126,87,2955,K)
  q('@longleftrightarrow',960,126,84,2967,W)
  under(960,205,270,2972,2976)
  if(j<=3){
   line(x1,215,906,452,C,2949,5,1,1.8,true)
   line(x2,215,1014,452,K,2960,5,1,1.8,true)
   q(hat,960,474,92,2948,G)
   row(694,[[mean,2977,C],['=',2980],['E[@Theta@mid X^3]',2982,K]],71)
   under(960,773,877,2986,2996,W)
  }else{
   axes(x1,1,3001);axes(x2,3,3006)
   q('aX+b',x1,741,76,3002,C)
   q('aX^3+b',x2,741,76,3007,K)
   q('X',x1+314,526,45,3002,C)
   q('X',x2+314,526,45,3007,C)
   under(x2,810,320,3012,3026,K)
  }
  return
 }
 if(j===5){
  for(let i=0;i<3;i++){
   const x=354+606*i,s=[0,3035,3042][i],c=[C,G,K][i]
   q(['X','@log X','X^3'][i],x,162,74,s,c)
   line(x-220,704,x+217,704,L,s,4,1,1,true)
   line(x-220,704,x-220,279,L,s,4,1,1,true)
   line(x-215,659,x+194,332,c,s+2,7,1,1.7)
  }
  return
 }
 if(j===6){
  q('(X_1,X_2,X_3)',960,131,77,0,C)
  row(338,[['X,',3060,C,1],['X^2,',3061.6,G,1],['X^3',3063,K,1]],89)
  row(556,[[lin+'=',3068],['a_1X+',3070,C],['a_2X^2+',3072,G],['a_3X^3+',3074,K],['b',3075.6]],75)
  q('a_1,@ a_2,@ a_3,@ b',960,754,67,3087,W)
  return
 }
 row(135,[['@Theta',0,G],['@longrightarrow',0],['X',0,C],['@longrightarrow',0],[hat,0,K]],86)
 for(const [i,s] of [3103,3105.6,3108].entries()){
  const x=[424,960,1496][i]
  word(['MAP','MSE','Linear MSE'][i],x,389,63,s,[G,K,C][i])
 }
 row(666,[['f_{@Theta}',3121,G],['@cdot f_{X@mid@Theta}',3125,C],['@quad@longrightarrow@quad',3128],['f_{@Theta@mid X}',3129,K]],76)
}
