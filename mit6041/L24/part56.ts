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
 function dot(x:number,y:number,s:number,c:string=G,a=1,r=10){g.dot(x,y,r,c,a*at(s,.52),true)}
 function bar(x:number,y:number,u:number,s:number,c:string=K,a=1){
  line(x,y,u,y,c,s,10,a,1.36)
  line(x,y-20,x,y+20,c,s,6,a,.43);line(u,y-20,u,y+20,c,s+.96,6,a,.43)
 }
 const min='@min_{@theta_0,@theta_1}@sum_{i=1}^n(y_i-@theta_0-@theta_1x_i)^2'
 const mdl='y@approx@theta_0+@theta_1x', exact='Y=@theta_0+@theta_1 X+W', iid='W_i@sim N(0,@sigma^2)'
 // Direct redrawing of slide at 620 s: six crosses, not scores or simulated data.
 const sat:Point[]=[[.082,.088],[.211,.81],[.365,.234],[.541,.184],[.773,.815],[.893,.947]]
 const sx=(u:number)=>199+907*u, sy=(v:number)=>708-512*v
 const yhat=(x:number,m=0)=>.16+.664*x+m*(x-.38)
 function crosses(x:number,y:number,s:number,c:string=G,a=1){
  line(x-10,y-10,x+10,y+10,c,s,6,a,.36);line(x-10,y+10,x+10,y-10,c,s+.12,6,a,.36)
 }
 function satplot(start=0,m=0,alpha=1,rs=0,draw=1){
  axis(179,708,1162)
  line(199,747,199,119,L,4,3,1,1,true)
  q('x',1144,761,53,1,C);q('y',126,135,53,1,G)
  for(let i=0;i<6;i++){
   const [x,y]=sat[i],u=sx(x),v=sy(y),h=sy(yhat(x,m))
   if(draw)line(u,h,u,v,K,rs+(i===1?0:3+i*.68),5,draw)
   crosses(u,v,start+i*.58)
  }
  line(sx(0),sy(yhat(0,m)),sx(.97),sy(yhat(.97,m)),C,0,6,alpha)
 }
 const vr='@operatorname{var}(Y)',vx='@operatorname{var}(Y@mid X)'
 function ratio(){
  q(vr,916,488,77,2111,G,1,2.44)
  line(588,392,1244,392,W,2108.6,5,1,1.76)
  q('@operatorname{var}(',757,277,75,2108,C,1,2.5)
  q('Y@mid X)',1010,277,75,2121,C,1,2.52)
 }
 function parts(){
  box(270,414,1650,602,G,.9)
  box(270,414,270+552*at(2213,1.65),602,C)
  q('40@%',546,500,68,2213,W)
  q('60@%',1244,500,68,2218,W)
 }
 function hetero(){
  axis(122,699,1287)
  line(161,759,161,80,L,0,4,1,1,true)
  q('x',1279,753,55,0,C);q('y',104,94,55,0,G)
  line(161,584,1199,254,C,2278,6)
  const p=[[316,540],[362,515],[411,513],[452,497],[489,485],[611,397],[808,193],[1031,158],[800,551],[1082,566]]
  p.forEach(([x,y],i)=>crosses(x,y,2279+i*.71))
 }
 function sat2(){
  row(245,[['Y_{@rm GPA}=',2376,G],['@theta_0+',2380],['@theta_1@,@mathrm{SAT}_1+',2385,C,2.5],['@theta_2@,@mathrm{SAT}_2',2393,K,2.5]],64)
 }
 // The two curves on the blackboard overlap; shade the correct tails only.
 const left=718,right=1194

 function pair(z:number,draw=0,st=0,label="@xi"){

  axis(103,648,1802,0)
  bell(left,648,162,422,C,st?2571:0)
  bell(right,648,162,422,G,st?2577:0)
  q('H_0',577,176,64,st?2574:0,C)
  q('H_1',1339,176,64,st?2579:0,G)
  q('x',1794,717,58,0)
  line(z,134,z,664,K,draw,5,1,1.44)
  q(label,z,723,64,draw,K)
 }
 function decisions(z:number,s=0){
  q('H_0',517,782,59,s?2624:0,C)
  q('H_1',1376,782,59,s?2618:0,G)
  line(z-37,779,599,779,C,s?2625:0,5,1,1.46,true)
  line(z+37,779,1294,779,G,s?2620:0,5,1,1.46,true)
 }
 function tails(z:number,a:number,b:number){
  area(left,648,162,422,(z-left)/162,3.6,C,a,.87)
  area(right,648,162,422,-3.6,(z-right)/162,G,b,.85)
  line(z+49,636,1438,506,C,a?a+2:0,3)
  q('@alpha',1513,497,76,a?a+3:0,C)
  line(z-61,641,462,510,G,b?b+2:0,3)
  q('@beta',398,492,76,b?b+3:0,G)
 }
 const post='P(H_1@mid X=x)>P(H_0@mid X=x)'
 const lratio='@frac{P(X=x@mid H_1)}{P(X=x@mid H_0)}'
 const bayes='@frac{P(H_0)}{P(H_1)}'
 const discrete='@frac{P(X=x;H_1)}{P(X=x;H_0)}'
 const density='@frac{f_X(x;H_1)}{f_X(x;H_0)}'
 const pp=(k:number)=>'@frac{P(X=x@mid H_'+k+')P(H_'+k+')}{P(X=x)}'
 if(id==='a5_01_confidence'){
 q(mdl,960,122,65,0,C)
 row(348,[['@widehat{@theta}_0',1994,G],['@qquad@widehat{@theta}_1',1996,C]],74)
 bar(421,529,1036,2002,G);bar(990,649,1472,2005,C)
 word('Confidence intervals',960,784,50,2007)
 hilite(960,438,405,2011,2017)
  return
 }
 if(id==='a5_02_noise'){
 row(163,[['Y=',0,G],['@theta_0+',2035,W],['@theta_1X+',2036.6,C],['W',2038,K]],69)
 line(1242,224,1242,305,K,2039,4,1,1,true)
 q('@sigma^2',1242,381,68,2040,K)
 word('Standard error',593,352,56,2046,C)
 q('@widehat{@sigma}',593,448,57,2048,K)
 axis(299,725,1684,2053)
 const s=66+114*at(2066,3)
 bell(971,725,s,180*66/s,K,2055,1)
 dot(971,725,2060,G)
 q('@theta_0+@theta_1X',971,810,56,2057,C)
  return
 }
 if(id==='a5_03_r2'){
 q('R^2',960,302,110,0,C)
 word('Explanatory power',960,502,59,2085,G)
 hilite(960,585,512,2088,2095)
 q('Y=@theta_0+@theta_1 X+W',960,698,64,2099)
  return
 }
 if(id==='a5_04_variance'){
 q('Y',1374,253,71,0,G,1-at(2108))
 ratio()
 hilite(917,551,282,2117,2121,G)
 hilite(926,342,410,2128,2139,C)
 q('<1',1385,394,74,2151,K)
 line(941,595,941,677,K,2161,5,1,1.4,true)
 row(772,[['X',2164,C],['@quad@longrightarrow@quad',2166],['Y',2168,G]],65)
  return
 }
 if(id==='a5_05_income'){
 word('Family income',537,122,58,2189,C)
 word('GPA',1374,122,60,0,G)
 line(803,122,1218,122,W,2192,5,1,1.7,true)
 q('60@%',1374,255,67,2188,G,1-at(2202))
 bar(270,336,1650,2203,G)
 q(vr,960,241,64,2203,G)
 parts()
 q(vx,547,719,62,2213,C)
  return
 }
 if(id==='a5_06_sources'){
 q(vr,960,241,64,0,G)
 bar(270,336,1650,0,G)
 parts()
 q('W',544,706,67,2228,C)
 q('X',1244,706,67,2227,G)
 hilite(1244,772,96,2237,2243)
 hilite(544,772,96,2244,2250)
 row(96,[['Y=',2223,G],['@theta_0+@theta_1 X+',2226],['W',2229,C]],62)
  return
 }
 if(id==='a5_07_spread'){
 hetero()
 word('Heteroskedasticity',1548,250,51,2272,K)
 q('@operatorname{var}(W)',1547,431,59,2300,K)
 hilite(392,562,237,2294,2303,G)
 line(803,195,803,380,K,2305,5)
 line(803,545,803,380,K,2306,5)
 q('X',1547,639,60,2316,C)
 line(1547,580,1547,504,K,2317,5,1,1,true)
  return
 }
 if(id==='a5_08_errors'){
 hetero()
 word('Squared errors',1557,208,53,2329,K)
 q('@sum_i w_i^2',1557,415,62,2332,K)
 for(const [i,u] of [[808,193],[1031,158],[800,551],[1082,566]]){
  line(i,u,i,584-(i-161)*330/1038,H,2333,6)
 }
 const a=at(2338,2.6)
 if(a>0)g.path(trace(u=>[914+321*Math.cos(2*pi*a*u),359+287*Math.sin(2*pi*a*u)]),K,5,clamp(a*6),true)
 hilite(393,562,237,2350,2356,G)
 q('@operatorname{var}(W@mid X)',1557,691,58,2361,C)
  return
 }
 if(id==='a5_09_sat'){
 word('Multicollinearity',960,101,55,0,C)
 sat2()
 q('@mathrm{SAT}_1@approx@mathrm{SAT}_2',960,489,67,2406,K)
 hilite(961,563,479,2409,2413)
 q('Y_{@rm GPA}@approx@theta_0+@theta_1@,@mathrm{SAT}_1',960,719,64,2415,C)
  return
 }
 if(id==='a5_10_sensitivity'){
 sat2()
 q('Y_{@rm GPA}@approx@theta_0+@theta_1@,@mathrm{SAT}_1',960,430,64,0,C)
 q('Y_{@rm GPA}@approx@theta_0+@theta_2@,@mathrm{SAT}_2',960,592,64,2422,K)
 q('@mathrm{SAT}_1@approx@mathrm{SAT}_2',960,770,56,2428)
 hilite(960,493,780,2438,2445,C)
 hilite(960,653,780,2446,2454,K)
 hilite(962,825,498,2463,2472,W)
  return
 }
 if(id==='a5_11_causes'){
 q(mdl,960,134,65,0)
 function chain(x:number,s:number,reverse=false){
  q('X',x-142,528,73,s,C)
  q('Y',x+142,528,73,s,G)
  line(x+(reverse?81:-81),528,x+(reverse?-81:81),528,W,s+.4,5,1,1.34,true)
  q('?',x,428,64,s+1,K)
 }
 chain(399,2487)
 chain(966,2500,true)
 q('?',1517,345,74,2506,K)
 q('X',1370,528,73,2506,C);q('Y',1663,528,73,2506,G)
 line(1473,386,1382,471,W,2508,5,1,1.5,true)
 line(1559,386,1645,471,W,2508,5,1,1.5,true)
 word('Association',960,773,56,2522,G)
  return
 }
 if(id==='a6_01_distributions'){
 axis(103,648,1802,2568)
 q('X',960,341,90,0,C,1-at(2566))
 q('x',1794,717,58,0)
 word('Hypothesis testing',960,160,61,2547,W,1-at(2566))
 bell(left,648,162,422,C,2571)
 bell(right,648,162,422,G,2577)
 q('H_0',577,176,64,2574,C)
 q('H_1',1339,176,64,2579,G)
 word('Null hypothesis',540,782,53,2592,C)
 word('Alternative',1373,782,53,2597,G)
  return
 }
 if(id==='a6_02_threshold'){
 pair(956,2611)
 decisions(956,1)
  return
 }
 if(id==='a6_03_region'){
 const f=(u:number):Point=>[942+97*Math.sin(pi*3*u),223+482*u]
 const ellipse=(u:number):Point=>[942+688*Math.cos(2*pi*u),464+248*Math.sin(2*pi*u)]
 const p=at(2635,2.7),v=at(2639,2.6)
 word('x',960,129,61,0)
 if(p>0)g.path(trace(u=>ellipse(u*p)),W,5,clamp(p*6),true)
 if(v>0)g.path(trace(u=>f(u*v)),K,5,clamp(v*6),true)
 if(at(2643)>0)g.poly([...trace(u=>ellipse(-.25+.5*u)),...trace(u=>f(1-u))],{fill:G,a:.27*at(2643,2)})
 q('R',1286,363,64,2644,G)
 q('H_1',1286,518,65,2648,G)
 q('H_0',602,518,65,2658.36,C,1,2.5)
 hilite(1286,574,116,2677,2680,G)
 hilite(602,574,116,2681,2683,C)
  return
 }
 if(id==='a6_04_false'){
 pair(956)
 decisions(956)
 hilite(584,225,113,2698,2705,C)
 dot(1082,648,2701,K,1-at(2716),13)
 line(1082,685,1277,759,K,2707,4,1-at(2715),1.4,true)
 area(left,648,162,422,(956-left)/162,3.6,C,2719,.87)
 line(1005,636,1438,506,C,2721,3)
 q('@alpha',1513,497,76,2722,C)
  return
 }
 if(id==='a6_05_second'){
 pair(956)
 decisions(956)
 tails(956,0,2742)
 hilite(1340,225,113,2728,2734,G)
 dot(842,648,2732,K,1-at(2742),13)
 line(842,686,619,759,K,2737,4,1-at(2743),1.45,true)
 hilite(398,554,92,2750,2755,G)
  return
 }
 if(id==='a6_06_trade'){
 const z=956+160*at(2773.52,3.6)
 pair(z)
 decisions(z)
 tails(z,0,0)
 hilite(1513,553,91,2758,2761,C)
 hilite(398,554,92,2761,2763,G)
 hilite(1513,553,91,2788,2791,C)
 hilite(398,554,92,2791,2794,G)
  return
 }
 if(id==='a6_07_shape'){
 pair(1116)
 decisions(1116)
 tails(1116,0,0)
 line(1119,648,1754,648,G,2802,8)
 word('Rejection region',1498,95,49,2811,G)
 hilite(1116,832,121,2830,2836)
  return
 }
 if(id==='a6_08_posterior'){
 q('H_1',960,113,71,0,G)
 q(post,960,290,64,2852,W,1,2.3)
 row(523,[[pp(1),2857,G,2.56],['>',2859], [pp(0),2860,C,2.37]],57)
 line(472,606,795,526,K,2864,5)
 line(1137,606,1480,526,K,2864,5)
 q(lratio+'>',877,747,61,2870,W,1,2.3)
  return
 }
 if(id==='a6_09_correction'){
 row(200,[[pp(1),0,G],['> ',0],[pp(0),0,C]],60)
 line(445,278,785,208,K,0,5)
 line(1135,278,1495,208,K,0,5)
 q(lratio+'>',877,544,69,0,W)
 q(bayes,1342,544,68,2874.4,K,1,2.38)
 hilite(1342,678,272,2879,2888)
 q('L(x)=',384,544,66,2893,C)
  return
 }
 if(id==='a6_10_prior'){
 row(272,[['L(x)=',0,C],[lratio+'>',0,W],[bayes,0,K]],65)
 hilite(1385,422,226,2903,2910,K)
 row(647,[['L(x)',2915,C],['>',2917],['@xi',2920,K]],74)
  return
 }
 if(id==='a6_11_test'){
 row(127,[['L(x)',0,C],['>',0],['@xi',0,K]],74)
 word('Discrete',429,378,54,2927,C)
 q(discrete+'>@xi',1195,378,68,2929,W,1,2.38)
 word('Continuous',429,676,54,2934,G)
 q(density+'>@xi',1195,676,68,2935,G,1,2.35)
  return
 }
 if(id==='a6_12_interpret'){
 q(discrete+'>@xi',960,167,65,0,W)
 row(421,[['H_1@qquad',2945,G],['H_0',2950,C]],73)
 q('L(x)',960,620,72,2954,K)
 hilite(835,493,114,2959,2962,G)
 hilite(1082,493,114,2963,2973,C)
 hilite(835,493,114,2974,2987,G)
 row(787,[['L(x)>@xi',2990,K],['@quad@Longrightarrow@quad',2992],['H_1',2993,G]],59)
  return
 }
 if(id==='a6_13_monotone'){
 pair(956,0,0,'x_*')
 decisions(956)
 row(90,[['L(x)>@xi',2997,W],['@quad@Longleftrightarrow@quad',3006],['x>x_*',3008,K]],57)
  return
 }
 if(id==='a6_14_choose'){
 pair(956,0,0,'x_*')
 decisions(956)
 area(left,648,162,422,(956-left)/162,3.6,C,3021,.87)
 line(1005,636,1438,506,C,3023,3)
 q('@alpha',1513,497,76,3024,C)
 area(right,648,162,422,-3.6,(956-right)/162,G,3039,.85)
 line(895,641,462,510,G,3040,3)
 q('@beta',398,492,76,3041,G)
 hilite(1513,553,95,3046,3051,C)
 hilite(398,553,95,3058,3062,G)

  return
 }
}
