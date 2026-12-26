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
 // The posterior is drawn by hand on the overhead. Use the same three peaks
 // for the readout of possible parameter values and the maximum.
 function posterior(x:number,y:number,s:number,a=1){
  const hump=(u:number)=>Math.exp(-u*u)
  const h=(u:number)=>56+99*hump((u-.21)/.082)+134*hump((u-.52)/.080)+199*hump((u-.82)/.078)
  line(x,y,x+860,y,L,s,4,a,1.4,true)
  q('@theta',x+905,y,54,s,G,a)
  q('f_{@Theta@mid X}(@theta@mid x)',x+210,y-320,64,s,G,a)
  curve(u=>[x+790*u,y-h(u)],s+3.2,4.6,G,6,a,y)
  const r=.21+.31*at(136.6,.84)+.30*at(137.9,.84)
  const v=span(135,142)+at(207)
  line(x+790*r,y,x+790*r,y-h(r),K,0,6,v*a)
  g.dot(x+790*r,y-h(r),13,K,v*a,true)
 }
 if(a==='a1_01'){
  word('Bayesian inference',960,228,84,0,G)
  row(510,[['@Theta',25,K],['@longrightarrow',30],['X',31,C],['@longrightarrow',36],['@hat{@Theta}',37,G]],106)
  return
 }
 if(id.startsWith('a1')&&j<=4){
  const x=340
  q(th,x,234,100,0,G)
  q('f_{@Theta}(@theta)',x,397,69,51,G)
  line(450,234,810,234,W,59,5,1,1.5,true)
  q('X',925,234,100,60,C)
  q('f_{X@mid@Theta}(x@mid@theta)',925,397,66,69,C)
  under(340,465,220,84,90,G);under(925,465,385,86,90,C)
  row(651,[['f_{X,@Theta}(x,@theta)=',90,W],['f_{@Theta}(@theta)@cdot',91,G],['f_{X@mid@Theta}(x@mid@theta)',92,C]],68,960,1-at(97,.75))
  if(j===2)return
  line(1012,234,1486,234,W,148,5,1,2,true)
  q('g',1250,164,74,152,K)
  word('Estimator',1250,91,45,160,K)
  q('@hat{@Theta}=g(X)',1665,234,64,164,G)
  const o=1-at(172,1.2)
  posterior(540,812,110.7,o)
  q('X=x',1527,405,69,97,C,o)
  under(748,569,430,124,133,G)
  q('(@Theta_1,@Theta_2,@Theta_3)',400,658,68,182,G)
  q('(X_1,X_2,@ldots,X_n)',1220,658,68,189,C)
  return
 }
 if(a==='a1_05'){
  posterior(180,607,0)
  q('@hat{@theta}',1490,296,95,0,K)
  word('Maximum a posteriori',1486,444,55,212)
  q('@hat{@theta}_{@rm MAP}',1486,600,78,216,K)
  return
 }
 if(id.startsWith('a1')){
  row(122,[['@hat{@Theta}',0,G],['=g(X)',230,C]],79)
  row(295,[['E@big[',240,W],['(@Theta-',236,K],['g(X)',237,C],[')^2@big]',241,W]],80)
  under(960,370,557,245,254)
  q('@hat{@Theta}=E[@Theta@mid X]',960,462,73,257,G)
  under(960,529,704,263,275,G)
  if(j===7){
   row(624,[['X=x',296,C],['@quad E[(@Theta-@hat{@theta})^2@mid X=x]',305,W]],64)
   q('@hat{@theta}=E[@Theta@mid X=x]',960,772,70,312,K)
   under(960,835,744,320,333,K)
   under(960,529,704,334,344,G)
   line(1420,772,1570,772,K,345,4,1,1.2)
   line(1570,772,1570,462,K,346.1,4,1,2)
   line(1570,462,1380,462,K,348,4,1,1.6,true)
  }
  return
 }
 if(j===1){
  function density(x:number,c:string,s:number,l:string,h:string,v:string,f:string){
   line(x-337,525,x+337,525,L,s,4,1,1.5,true)
   q(f,x,130,72,s,c)
   const w=416*at(s+2,2)
   bar(x-208,298,x-208+w,525,c,.82)
   q(l,x-208,580,58,s+2,c);q(h,x+208,580,58,s+3,c)
   q(v,x,229,52,s+4,W)
  }
  density(496,G,0,'4','10','@tfrac16','f_{@Theta}(@theta)')
  density(1396,C,375,'@theta-1','@theta+1','@tfrac12','f_{X@mid@Theta}(x@mid@theta)')
  row(752,[['X=',398,C],['@Theta+',400,G],['U',402,K],['@qquad U@sim @mathrm{Unif}',405,W],['[-1,1]',408.2,K,2.5]],66)
  return
 }
 if(j===2){
  strip(461,at(458,1))
  const x=1514
  q('f_{X,@Theta}(x,@theta)',x,145,70)
  row(291,[['=',435],['f_{@Theta}',438,G],['f_{X@mid@Theta}',439,C]],67,x)
  row(466,[['=',449],['@tfrac16@cdot',450,G,1],['@tfrac12',451,C,1]],78,x)
  q('=@tfrac{1}{12}',x,663,83,452,K)
  line(X(4),Y(4),X(10),Y(10),G,476,5,span(475,488),3)
  const h=6+3*at(483,3)
  line(X(h-1),Y(h),X(h+1),Y(h),K,481,8,span(480,490),2.1)
  q('0',381,316,64,501,L);q('0',939,552,64,504,L)
  return
 }
 if(j<=5){
  strip()
  const x=1518
  q('x@longmapsto@hat{@theta}',x,159,70,514,C)
  under(1518,231,366,521,529,C)
  q('E[@Theta@mid X=x]',x,338,61,532,G)
  const fade=1-at(651,1.5)
  section(7,545,fade)
  q('x',X(7),814,53,547,H,fade)
  const left=at(620.2,1.8)
  section(4,620.2,fade);q('x',X(4),814,53,622,H,fade)
  const o=span(571,647)
  const u=150-75*left
  line(x-270,708,x+270,708,L,572,4,o)
  bar(x-u,708-104*(1+left)*at(581,3),x+u,708,G,o*.83)
  q('@theta',x+300,708,50,575,G,o)
  q('f_{@Theta@mid X}',x-186,477,49,575,G,o)
  line(x,732,x,478,K,601,6,o,2)
  g.dot(X(7),Y(7),14,K,at(608)*fade,true)
  g.dot(X(4),Y(4.5),14,K,at(640)*fade,true)
  graph()
  q('g(x)',x,553,80,670,K);q('=E[@Theta@mid X=x]',x,709,60,675,K,1,2.5)
  for(const r of [5,9])g.dot(X(r),Y(mid(r)),14,K,span(685,696),true)
  return
 }
 if(j===6){
  strip()
  graph(1-at(732))
  section(7,732)
  const x=1515
  q('g(x)=E[@Theta@mid X=x]',x,112,52,0,K)
  q('X=x',x,241,60,724,C)
  q('E[(@Theta-g(x))^2@mid X=x]',x,388,50,740,W,1,2.5)
  q('=E[(@Theta-E[@Theta@mid X=x])^2@mid X=x]',x,539,41,757,K)
  q('=@operatorname{var}(@Theta@mid X=x)',x,689,53,772,G)
  under(x,750,503,790,801,G)
  return
 }
 // Same vertical chord, projected first to length, then to variance.
 strip()
 const r=7-3*at(856,2.5)+.86*at(888,3.4)-1.86*at(904,3)+.52*at(924,3)+1.48*at(938,5.6)+6*at(947,2.2)-2*at(965,5.4)-6*at(978,3)+3*at(989,3)
 const z=hi(r)-lo(r),x=1524
 section(r,810,(1-span(946,949.5))*(1-span(977,981)))
 const w=(r:number)=>1263+63*(r-3),h=(r:number)=>733-330*((hi(r)-lo(r))/2)**2
 q('V=@operatorname{var}(@Theta@mid X=x)',x,100,55,0,G)
 row(257,[['V=',831],['@tfrac{2^2}{12}',836,C,2.4],['=@tfrac13',840,K]],67,x,1-at(855))
 q('2',X(7)+53,Y(7),56,818,K,1-at(855))
 if(j===7)return
 line(1232,733,1810,733,L,0,4,1,1,true)
 line(1232,733,1232,334,L,0,4,1,1,true)
 q('x',1838,733,49,0,C)
 q('V',1232,289,54,0,G)
 for(const k of [3,5,9,11])q(String(k),w(k),790,44,0,C)
 q('@tfrac13',1170,403,50,873,K)
 line(w(5),403,w(9),403,K,873,7,1,5)
 const leftSpan=.52*at(924,3)+1.48*at(938,5.6); curve(p=>[w(3+leftSpan*p),h(3+leftSpan*p)],924,1.2,K,7)
 curve(p=>[w(11-2*p),h(11-2*p)],965,5.4,K,7)
 const v=at(917)*(1-span(946,949.5))*(1-span(977,981))
 g.dot(w(r),h(r),11,H,v,true)
 line(w(r),733,w(r),h(r),H,0,4,v)
 q('V=@tfrac{(x-3)^2}{12}',x,241,63,895,K,1-at(945),2.4)
 q('V=@tfrac{(11-x)^2}{12}',x,241,61,965,K,1-at(973),2.4)
 q('x=3,@ V=0',x,241,61,980,K,1-at(988))
 q('x=6,@ V=@tfrac13',x,241,61,994,K)
}
