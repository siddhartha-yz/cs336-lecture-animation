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
 const h0='H_0',h1='H_1',A='@alpha',B='@beta',T='@xi',J="@xi'",ratio='L(x)',sd='@mathcal{N}(0,1)'
 function disk(x:number,y:number,r:number,c:string,a=1){g.dot(x,y,r,c,a,true)}
 function coin(x:number,y:number,r:number,s=0){
  const a=at(s,1)
  disk(x,y,r,K,a);arc(x,y,r*.9,P.bg,s,Math.max(2,r*.029),a)
  for(let i=0;i<48;i++){let theta=pi*i/24,dx=Math.cos(theta)*r,dy=Math.sin(theta)*r
    line(x+.925*dx,y+.925*dy,x+.976*dx,y+.976*dy,P.bg,0,r*.017,a)}
  q('H',x,y,r*.98,s,P.bg,a)
 }
 function die(x:number,y:number,r:number,i:number,s=0,a=1){
  const c=C,r0=r*.74,R=r*.24,k=.5*r,d=at(s,.88)*a
  box(x-r0,y-r,x+r0,y+r,c,d);box(x-r,y-r0,x+r,y+r0,c,d)
  for(const u of [-1,1])for(const v of [-1,1])disk(x+u*r0,y+v*r0,R+.02*r,c,d)
  if(i%2)disk(x,y,.14*r,W,d)
  for(const u of [-1,1]){
   if(i>1)disk(x+k*u,y-k*u,.14*r,W,d)
   if(i>3)disk(x+k*u,y+k*u,.14*r,W,d)
   if(i===6)disk(x+k*u,y,.14*r,W,d)
  }
 }
 const lt='@sum_i X_i',sq='@sum_i X_i^2',gt='@,>@,',prob='@mathbb P'
 function ca(x:number,y:number,end:number,ht:number,start=0,cut=0,mark=0,show=true){
   axis(x,y,end);const w=end-x-20
   const k=id.startsWith("a4")?1.5:2, u=(k===2?12.59159:11.07050)/(.59*2*k)
   const f=(v:number)=>ht*Math.pow(u*v,k)*Math.exp(k*(1-u*v))
   const d=at(start,2.35)
   if(d>0)g.path(trace(u=>[x+w*u*d,y-f(u*d)]),C,7,clamp(d*6),true)
   if(show){
    const b=.59+.41*at(mark,1.75)
    if(b>.59)g.poly([[x+.59*w,y],...trace(u=>{const v=mix(.59,b,u);return [x+w*v,y-f(v)]}),[x+b*w,y]],{fill:K,a:.88})
    line(x+.59*w,y+8,x+.59*w,y-.54*ht,K,cut,5)
   }
 }
 const obs='X=(X_1,@ldots,X_n)'
 function space(x:number,y:number,w:number,h:number,s=0,divide=0,straight=false,words=true){
  const r=straight?at(200,1.7):0,k=.12*(1-r),shift=-.26*at(204)+.62*at(206)-.3*at(208)
  const curve=(u:number):Point=>{const v=mix(-1,1,u);const a=shift*r,z=v*Math.sqrt(1-a*a);return [x+w*(a+k*Math.sin(1.85*pi*z)*Math.sqrt(Math.max(0,1-z*z))),y+h*z]}
  const ring=(u:number):Point=>[x+w*Math.cos(2*pi*u),y+h*Math.sin(2*pi*u)]
  const d=at(s,2.4),p=at(divide,1.75)
  for(const j of [-1,1]){
   const th=Math.acos(shift*r)/(2*pi),poly=trace(curve,54).concat(trace(a=>ring(j>0?th*(1-2*a):th+a*(1-2*th)),54))
   g.poly(poly,{fill:j<0?C:G,a:p*.48})
  }
  g.path(trace(u=>ring(d*u)),W,4,d,true)
  g.path(trace(u=>curve(p*u)),W,5,p,true)
  if(words){
   word("Accept",x-.49*w,y-24,52,163,W)
   word("Reject",x+.49*w,y-24,52,161,W)
   q(h0,x-.49*w,y+64,63,166,C);q(h0,x+.49*w,y+64,63,169,G)
  }
 }
 function density(y:number,start=0,move=0,compact=false){
  const x=compact?125:362,w=compact?105:164,h=compact?194:256
  const t0=3.22,t1=5.46,shift=1.19*at(491.8,2.1)-1.19*at(497,1.6)
  const z=4.865+.70*shift+(compact?(-4.78*at(505,2.5)+8.56*at(521,2.6)-3.78*at(536,2.6)):0),bar=x+w*z
  axis(x,y,x+w*8.95)
  q(ratio,x+8.8*w,y+65,53,0,K)
  bell(x+t0*w,y,w,h,C,start,1,3.1)
  bell(x+t1*w,y,w,h,G,start===0?0:start+4,1,3.1)
  q(h0,x+t0*w,y-h-51,57,start,C)
  q(h1,x+t1*w,y-h-51,57,start===0?0:start+4,G)
  const s=move===0?0:382
  area(x+t0*w,y,w,h,Math.max(-3.1,z-t0),3.1,C,s,.86)
  area(x+t1*w,y,w,h,-3.1,Math.min(3.1,z-t1),G,move===0?0:468,.82)
  line(bar,y+13,bar,y-h-15,K,0,5)
  q(T,bar,y+61,59,0,K,compact?1-span(522,537,1):1)
 }
 function normals(variance=false){
  const a=variance?838.7:624.9,d=variance?2:1,l=variance?0:1,x=variance?940:835,w=variance?130:187
  axis(151,708,1775)
  bell(x,708,w,328,C,a,1,3.55)
  bell(x+w*l,708,w*d,328/d,G,variance?846:632,1,variance?3:3.55)
  q('H_0:@quad X_i@sim '+sd,532,197,65,a,C)
  q('H_1:@quad X_i@sim @mathcal{N}('+(variance?'0,4':'1,1')+')',1380,197,65,variance?846:632,G)
  tick(x,708,'0',a,C)
  if(!variance)tick(x+w,708,'1',632,G)
  if(variance){
    const pa=span(853.8,859.5,1.36)
    area(x,708,2*w,164,-3,-1.2,G,853,pa);area(x,708,2*w,164,1.2,3,G,853,pa)
    area(x,708,w,328,-.68,.68,C,860,.68)
  }
 }
 const m0='@left(@frac1{@sqrt{2@pi}}@right)^n'
 const g0=m0+'e^{-@frac12@sum_i X_i^2}'
 const g1=m0+'e^{-@frac12@sum_i(X_i-1)^2}'
 const g2='@left(@frac1{2@sqrt{2@pi}}@right)^n e^{-@frac18@sum_i X_i^2}'
 if(id==='a1_01_outline'){
 word("Course evaluations",960,265,67,0,W,1-at(33.66,1))
 const a=at(33,1)
 q(h0,640,421,98,33,C,a);q(h1,1280,421,98,38,G)
 word("vs.",960,421,59,40)
 line(680,511,1236,511,W,47,3)
  return
 }
 if(id==='a1_02_fairness'){
 q(h0,640,214,85,0,C);q(h1,1280,214,85,0,G)
 word("vs.",960,214,55)
 coin(483,518,116,60)
 q('p=@tfrac12',852,517,69,61,C)
 q('p@ne@tfrac12',1280,517,69,65,G)
 die(482,758,64,4,72)
 q('p_i=@tfrac16',852,754,62,73,C)
 q('p_i@ne@tfrac16',1280,754,62,75,G)
  return
 }
 if(id==='a1_03_default'){
 q(h0,587,357,106,0,C);q(h1,1332,357,106,0,G)
 word("vs.",960,357,58)
 word("Null hypothesis",587,512,58,104,C)
 word("Alternative",1332,512,58,119,G)
 hilite(587,596,140,109.7,116)
  return
 }
 if(id==='a1_04_regions'){
 q('X',960,121,74,0)
 space(960,494,595,282,138,156.6)
 q('x',853,295,50,141,K,1-at(154))
 disk(818,324,10,K,span(141,154))
 hilite(669,622,70,167,169);hilite(1251,622,70,170,172.8)
  return
 }
 if(id==='a1_05_cuts'){
 q('X',960,121,74)
 const r=at(200,1.5)
 if(r<=0)space(960,494,595,282,0,0,false,false)
 else space(960,494,595,282,0,0,true,false)
  return
 }
 if(id==='a1_06_ratio'){
 q('L(x)=',516,279,75,232,K)
 q('@frac{p_X(x;H_1)}{p_X(x;H_0)}',964,279,82,0)
 word("PMF",1461,275,52,0,C)
 hilite(967,244,218,243.7,250,G);hilite(964,420,221,253,257,C)
 row(568,[['L(x)',257,K],['@ @text{large}',263],['@quad@Longrightarrow',265],['@quad H_1',267,G]],67)
  return
 }
 if(id==='a1_07_densities'){
 q('L(x)=',516,279,75,0,K)
 q('@frac{p_X(x;H_1)}{p_X(x;H_0)}',964,279,82)
 word("PMF",1461,275,52,0,C)
 q('L(x)=',516,606,75,276,K)
 q('@frac{f_X(x;H_1)}{f_X(x;H_0)}',964,606,82,274,G)
 word("PDF",1461,603,52,275,G)
  return
 }
 if(id==='a1_08_threshold'){
 q(obs,960,177,76)
 q('@downarrow',960,316,68,304)
 q('L(X)',960,439,76,306,K)
 axis(366,649,1547,310)
 tick(947,649,T,314,K,65)
 q(h0,640,569,61,322,C);q(h1,1302,569,61,319,G)
 line(370,649,947,649,C,322,8);line(947,649,1518,649,G,319,8)
 word("Critical value",954,798,50,351,K)
  return
 }
 if(id==='a1_09_falseReject'){
 density(543,367.6,382)
 row(746,[[A,402,C],['=P(L(X)>@xi;H_0)',403],['=0.05',408,K]],61)
 hilite(1217,815,163,412.5,419)
  return
 }
 if(id==='a1_10_other'){
 density(460,0,468)
 row(632,[[A,0,C],['=P(L(X)>@xi;H_0)',0]],60)
 row(779,[[B,483,G],['=P(L(X)@le@xi;H_1)',484]],60)
  return
 }
 if(id==='a1_11_trade'){
 density(519,0,0,true)
 const x=1240,y=676,w=490,h=460,fade=at(530,2.5)
 line(x,y,x+w+60,y,L,499.3,4,1,1,true);line(x,y,x,y-h-64,L,501,4,1,1,true)
 q(A,x+w+62,y+53,59,502,C);q(B,x-69,y-h-48,59,502,G)
 for(const [u,v,s] of [[1,0,515],[0,1,523]]){
   disk(x+w*u,y-h*v,11,K,at(s));tick(x+w*u,y,'1',s,C,47,u)
   q('1',x-46,y-h,49,s,G,v)
 }
 if(fade>0)g.path(trace(u=>[x+w*cum(9*u*fade-3.4),y-h*cum(3.4-9*u*fade-2.24)]),K,7,clamp(fade*6),true)
 const p=.05,r=cum(1.645-2.24)
 line(x+p*w,y,x+p*w,y-r*h,C,538,4)
 line(x+p*w,y-r*h,x,y-r*h,G,542,4)
 disk(x+p*w,y-r*h,10,W,at(542))
 q('0.05',x+p*w,y+57,48,539,C)
 const chosen=at(601.7,2.4)
 disk(x+mix(.49,p,chosen)*w,y-.68*h,13,H,at(576))
 line(x+p*w,y-.68*h+19,x+p*w,y-r*h-18,K,605.4,4,1,1.9,true)
 hilite(1509,142,218,611,618)
 word("Likelihood ratio",1509,86,54,555,K)
  return
 }
 if(id==='a2_01_means'){
 q('n@quad@text{i.i.d.}',960,74,51)
 normals()
  return
 }
 if(id==='a2_02_likelihood'){
 q('L(X)',296,367,69)
 q('=',449,367,69,659)

 q(g0,1090,539,70,650,C,1,2.48)

 q(g1,1090,180,70,657,G,1,2.48)
 line(562,365,1573,365,W,660)
 q('>@xi',1705,363,72,683,K)
  return
 }
 if(id==='a2_03_logmean'){
 q('L(X)>@xi',960,100,65,0,K)
 row(284,[['@log L(X)=',695],['-@tfrac12@sum_i(X_i-1)^2+',698,G,2.15],['@tfrac12@sum_i X_i^2',700.3,C]],57)
 row(486,[['@log L(X)=',704],['@sum_i X_i-',705.6,G],['@tfrac n2',707.4]],65)
 row(694,[[lt,710.4,G],[gt,712],[J,713.5,K]],73)
  return
 }
 if(id==='a2_04_statistic'){
 q(lt+'>'+J,960,332,96)
 line(829,466,994,466,G,740,5,1,2.45)
 word("Statistic",907,554,66,743.8,G)
 row(753,[['@Longrightarrow',768],['H_1',770,G]],62)
  return
 }
 if(id==='a2_05_table'){
 row(152,[["P(@sum_i X_i>@xi'",0],[';H_0)',0,C],['=',783],[A,790.4,K],['=0.05',792,K]],63)
 axis(303,674,1622,797)
 bell(884,674,170,302,C,813.2)
 q(lt,884,302,58,808.6,C)
 line(1164,674,1164,543,K,819,5)
 area(884,674,170,302,1.645,3.58,K,821,.81,2.4)
 tick(1164,674,J,824,K)
 q(A,1278,568,57,825,K)
  return
 }
 if(id==='a2_06_variance'){
 q('n@quad@text{i.i.d.}',960,74,51)
 normals(true)
  return
 }
 if(id==='a2_07_varianceRatio'){
 q('L(X)',296,367,69)
 q('=',449,367,69,893)
 q(g0,1090,539,70,873,C,1,2.48)
 q(g2,1090,180,70,891,G,1,2.48)
 line(562,365,1573,365,W,894)
 q('>@xi',1705,363,72,904,K)
  return
 }
 if(id==='a2_08_simplify'){
 q('L(X)>@xi',960,103,65,0,K)
 row(279,[['L(X)=',910],['2^{-n}@cdot',912],['e^{@left(@frac12-@frac18@right)@sum_i X_i^2}',913.65,G,2.52]],67)
 row(484,[['@log L(X)=',919],['-n@log 2+',920.6],['@tfrac38@sum_i X_i^2',922.4,G]],63)
 row(698,[[sq,929,G],[gt,931],[J,932,K]],73)
  return
 }
 if(id==='a2_09_region'){
 q(sq+'>'+J,960,267,84,0,G)
 row(537,[['P('+sq+'>'+J+';H_0)',957,C,2.55],['=',960],[A,961,K],['=0.05',963,K]],63)
  return
 }
 if(id==='a2_10_tail'){
 q(sq,961,121,73)

 ca(278,679,1639,382,1001.05,1004.8,1008)
 tick(278,679,'0',999.3)
 tick(1068,679,J,1012,K)
 q(A,1228,597,58,1009.5,K)
  return
 }
 if(id==='a2_11_derive'){
 q(sq,960,118,72)
 row(293,[['X_i',1038,C],['@sim',1039],[sd,1040]],63)
 row(495,[['X_i^2',1045,C],['@longrightarrow',1052],['X_1^2+@cdots+X_n^2',1055,G]],64)
 word("Convolution",960,713,60,1064,K)
  return
 }
 if(id==='a2_12_lookup'){
 q(sq,961,126,70)
 ca(278,679,1639,382)
 tick(278,679,'0')
 tick(1068,679,J,1078,K)
 q('@alpha=0.05',1324,567,56,1081,K)
 q('@chi^2',602,198,77,1095,G)
 row(786,[['P('+sq+'>'+J+';H_0)',1136,C],['=@alpha',1139,K]],55,681)

  return
 }
}
