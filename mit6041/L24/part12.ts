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
 const ml='@max_{@theta}p_X(x;@theta)',map='@max_{@theta}p_{@Theta@mid X}(@theta@mid x)'
 const av='@widehat{@Theta}_n=@frac{X_1+@cdots+X_n}{n}',ci='P(@widehat{@Theta}_n^-@le@theta@le@widehat{@Theta}_n^+)@ge1-@alpha'
 function both(){
  q(ml,959,154,72,108,C)
  q(map,959,350,72,155,G)
 }
 function dist(i:number,x:number,st:number,col:string){
  axis(248,385+i*318,1197,st)
  bell(x,385+i*318,122,192,col,st+.55,1,3.06)
  q('@theta_'+(i+1),1490,313+318*i,70,st,col)
 }
 function interval(s:number,x:number,y:number,a=1){
  const p=at(s,1.5)
  line(x,y,x-294,y,K,s,10,a,1.5);line(x,y,x+294,y,K,s,10,a,1.5)
  for(const d of [-1,1])line(x+d*294,y-26,x+d*294,y+26,K,s+1.35,6,a,.32)
 }
 function noise(){
  q('Y_i=@theta_0+@theta_1 x_i+W_i',610,110,67,820,G)
  q(iid,1434,110,64,832,K)
 }
 const lik='c@exp@left@{-@frac{1}{2@sigma^2}@sum_{i=1}^n(y_i-@theta_0-@theta_1 x_i)^2@right@}'
 if(id==='a1_01_recall'){
 word('Classical statistics',960,194,62,0,W)
 row(385,[['X_1,@ldots,X_n',26,C],['@longrightarrow',28],['@widehat{@Theta}_n',29,G]],65)
 word('Linear regression',549,775,53,39.5,C)
 word('Hypothesis testing',1399,775,53,45.5,K)
 line(282,686,772,500,C,40,7)
 sat.forEach(([x,y],i)=>crosses(279+503*x,703-228*y,40+i*.3))
 axis(1133,694,1688,45)
 bell(1311,694,60,186,C,45.5);bell(1494,694,60,186,K,46.8)
 line(1403,488,1403,694,W,51,3)
  return
 }
 if(id==='a1_02_family'){
 row(145,[['X',0,C],['@sim',66],['p_X(x;@theta)',68,G]],80)
 axis(240,558,1662,71)
 for(let i=0;i<3;i++){
  const c=[G,C,K][i],u=581+i*360
  bell(u,558,120,235,c,75+2.5*i,1,2.8)
  q('@theta_'+(i+1),u,650,62,82+i,c)
 }
 word('constant',960,779,52,91,W)
 hilite(959,696,98,96,102,C)
  return
 }
 if(id==='a1_03_likelihood'){
 q(ml,959,110,78,108,C)
 word('Maximum likelihood',960,334,62,0,W,1-at(123))
 dist(0,661,122,C);dist(1,927,130,G)
 for(let i=0;i<2;i++){
  const u=953,y=385+i*318
  const h=192*norm((u-(i?927:661))/122)
  line(u,y,u,y-h,K,134+i*4,8)
  dot(u,y-h,134+i*4,K,1,11)
  q('x',u,y+52,52,133.5+i*4,K)
 }
 hilite(1490,695,102,142,147)
  return
 }
 if(id==='a1_04_bayes'){
 both()
 q('@frac{p_{X@mid@Theta}(x@mid@theta)@,p_{@Theta}(@theta)}{p_X(x)}',959,580,68,179,W,1,2.46)
 hilite(960,709,190,186,189)
 hilite(1186,585,163,191,196,K)
 word('Flat prior',960,790,50,192,K)
 hilite(960,230,520,199,224,C)
 hilite(960,427,566,199,218,G)
 hilite(960,427,566,220,224,G)
 hilite(960,230,520,225,232,C)
  return
 }
 if(id==='a1_05_mean'){
 row(139,[['@theta',0,K],['=',253],['@mathbb{E}[X]',255,C]],71)
 row(352,[['X_1',262,C],['@quad X_2',264,C],['@quad@cdots',265,C],['@quad X_n',267,C]],72)
 q(av,960,575,72,277,G,1,2.55)
 row(791,[['@widehat{@Theta}_n',293,G],['@xrightarrow{P}',295],['@theta',298,K]],61)
  return
 }
 if(id==='a1_06_bounds'){
 q(av,960,148,68,0,G)
 axis(221,499,1690,306)
 q('@theta',960,418,65,311,C)
 line(960,464,960,540,C,311,6)
 word('Confidence interval',960,291,53,317)
 bar(586,499,1481,321)
 q('@widehat{@Theta}_n^-',586,594,61,324,K)
 q('@widehat{@Theta}_n^+',1481,594,61,326,K)
 q(ci,911,761,64,336,W,1,2.36)
 q('95@%',1575,761,60,345,K)
  return
 }
 if(id==='a1_07_random'){
 q(ci,960,101,64,0)
 line(960,240,960,805,C,0,6)
 q('@theta',960,192,58,0,C)
 bar(586,358,1481,0)
 word('95%',1515,204,58,356,K)
 hilite(960,229,81,371,379,C)
 bar(426,467,1321,388)
 bar(886,576,1781,396)
 bar(553,685,1448,401)
 bar(96,794,921,409,H)
 hilite(959,849,79,423,429,C)
  return
 }
 if(id==='a1_08_normal'){
 word('Central limit theorem',960,111,56,440,C)
 axis(186,571,1737)
 bell(960,571,189,320,C,440)
 q('@widehat{@Theta}_n',960,639,54,445,G)
 dot(960,571,448,G)
 area(960,571,189,320,-1.96,1.96,C,452,.48,2.6)
 for(let i of [-1,1])line(960+i*370.44,571,960+i*370.44,523,K,454+i,6)
 q('1-@alpha=95@%',960,444,58,463,W)
 area(960,571,189,320,-3.6,-1.96,K,468,.79)
 q('@Phi(z)=1-@alpha/2',860,774,60,469,W)
 q('=97.5@%',1325,774,55,473,K)
  return
 }
 if(id==='a1_09_symmetric'){
 q('@Phi(z)=1-@alpha/2',960,107,57,0)
 q('@widehat{@Theta}_n',960,236,64,0,G)
 axis(205,334,1703)
 interval(482,960,334)
 q('@widehat{@Theta}_n-@frac{z@sigma}{@sqrt n}',666,468,62,483,K)
 q('@widehat{@Theta}_n+@frac{z@sigma}{@sqrt n}',1254,468,62,485,K)
 word('Normal approximation',960,670,55,498,C)
 hilite(960,295,108,502,510,G)
 row(787,[['@sigma',518,K],['@quad@widehat{@sigma}',525,G]],63)
  return
 }
 if(id==='a2_01_students'){
 axis(179,708,1162)
 line(199,747,199,119,L,0,3,1,1,true)
 q('x',1144,761,53,551,C);q('y',126,135,53,558,G)
 word('SAT',635,797,56,552,C)
 word('MIT GPA',365,101,55,558,G)
 sat.forEach(([x,y],i)=>{
  const s=i?577+.78*i:572
  const u=sx(x),v=sy(y)
  if(i===0){
   line(u,708,u,v,C,572,4,1-at(585))
   line(199,v,u,v,G,574,4,1-at(585))
  }
  crosses(u,v,s)
 })
 row(377,[['(x_i,',570,C],['y_i)',575,G]],67,1480)
 line(sx(0),sy(yhat(0)),sx(.97),sy(yhat(.97)),C,591,5,1-at(597),3.8)
 word('?',1500,587,83,597,K,1-at(612))
  return
 }
 if(id==='a2_02_line'){
 const m=.22*at(635,3)-.47*at(639,3)+.25*at(659,4)
 satplot(0,m,at(617,1.97),0,0)
 word('SAT',635,797,56,0,C)
 word('MIT GPA',365,101,55,0,G)
 row(378,[['y@approx',618,G],['@theta_0+',627,W],['@theta_1x',630,C]],59,1490)
 row(538,[['@theta_0',634,W],['@quad@theta_1',638,C]],64,1490)
 hilite(1491,589,230,646,657)
  return
 }
 if(id==='a2_03_residual'){
 satplot(0,0,1,0,0)
 const u=sx(sat[1][0]),v=sy(sat[1][1]),h=sy(yhat(sat[1][0]))
 q(mdl,1490,183,61,0,C)
 line(u,708,u,h,C,679,4)
 q('x_i',u,771,56,681,C)
 dot(u,h,684,C)
 q('@theta_0+@theta_1 x_i',1490,368,59,684,C)
 q('y_i',1490,298,60,688,G)
 line(u,h,u,v,K,689,7,1,2.2)
 word('Residual',1490,571,55,692,K)
 q('y_i-@theta_0-@theta_1x_i',1490,683,57,694,K)
  return
 }
 if(id==='a2_04_squares'){
 satplot(0,0,1,711,1)
 line(sx(sat[1][0]),sy(yhat(sat[1][0])),sx(sat[1][0]),sy(sat[1][1]),K,0,7)
 word('Residual',1490,250,50,0,K)
 q('(y_i-@theta_0-@theta_1x_i)^2',1490,361,54,716,K)
 sat.forEach(([x,y],i)=>{
  const side=Math.abs(sy(y)-sy(yhat(x)))*.35
  const s=720+1.46*i,p=at(s,.72)
  box(1212+i*101,796-side*p,1212+i*101+side*p,796,K,.84)
 })
 q('@sum_{i=1}^n(y_i-@theta_0-@theta_1x_i)^2',1490,563,53,724,W,1,2.24)
 hilite(1492,652,510,733,740)
  return
 }
 if(id==='a2_05_objective'){
 q('(x_1,y_1),@ldots,(x_n,y_n)',960,165,62,0,G)
 q(mdl,960,332,68,746,C)
 q(min,960,572,72,750,K,1,2.43)
 hilite(960,698,888,764,771,K)
 word('Probability',960,783,55,772,W)
  return
 }
 if(id==='a2_06_fixed'){
 q('x_i',960,105,62,0,C)
 axis(230,358,578,790);axis(1205,358,1695,807)
 tick(317,358,'600',802,C);tick(435,358,'610',805,C)
 q('@cdots',913,359,70,807,C)
 tick(1382,358,'1400',808,C);tick(1570,358,'1600',811,C)
 q('?',1570,268,56,813,K)
 row(604,[['Y_i=',821,G],['@theta_0+@theta_1x_i+',825,C,2.3],['W_i',830,K]],72)
 q(iid,960,779,59,833,K)
  return
 }
 if(id==='a2_07_noise'){
 noise()
 axis(215,671,1185,850)
 bell(704,671,120,327,K,861)
 q('w',1176,737,51,865,K)
 q('c@,e^{-w^2/(2@sigma^2)}',1506,419,64,865,W,1,2.56)
 q('w_i=y_i-@theta_0-@theta_1x_i',1390,784,56,880,G)
  return
 }
 if(id==='a2_08_product'){
 noise()
 q('w_i=y_i-@theta_0-@theta_1x_i',960,302,62,0,G)
 q('@prod_{i=1}^n f_{Y_i}(y_i)',960,502,68,902,W,1,2.24)
 row(735,[['=',920],[lik,925,C,2.6]],60)
 hilite(960,366,563,928,937,G)
  return
 }
 if(id==='a2_09_logs'){
 noise()
 row(317,[['@max_{@theta_0,@theta_1}',951.1,K,2.54],[lik,0,C]],62)
 row(547,[['@max_{@theta_0,@theta_1}',956,K],['-@frac{1}{2@sigma^2}@sum_{i=1}^n(y_i-@theta_0-@theta_1 x_i)^2',959,W,2.46]],60)
 q(min,960,762,63,966,K,1,2.53)
 hilite(960,857,849,973,981)
  return
 }
 if(id==='a2_10_assumption'){
 q(min,960,606,65,0,K)
 q('Y_i=@theta_0+@theta_1 x_i+W_i',960,152,68,1001,G)
 row(349,[[iid,1006,C],['@quad@text{i.i.d.}',1011,K]],63)
 line(960,416,960,483,W,1018,5,1,1.24,true)
 word('Maximum likelihood',960,801,51,1024,C)
 hilite(960,706,811,1035,1042)

  return
 }
}
