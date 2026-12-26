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
 // 两组离散律按课堂图的点位读图，约束一、二阶矩相同。只呈现图形及原课刻度。
 const a=[.15,0,0,.7,0,0,.15],b2=[.1,.1125,0,.575,0,.1125,.1]
 function sum(p:number[],n:number){
  const cache=(paint as any).cache??=new Map<string,number[]>()
  const key=p.join(',')+':'+n
  if(cache.has(key))return cache.get(key) as number[]
  let z=[1]
  for(let i=0;i<n;i++){
   const next=arr(z.length+p.length-1).map(()=>0)
   z.forEach((v,j)=>p.forEach((w,k)=>next[j+k]+=v*w));z=next
  }
  cache.set(key,z);return z
 }
 function steps(p:number[],n:number,c:string,start:number,x:number,y:number,w:number,h:number,show=1){
  const vals=sum(p,n),sigma=Math.sqrt(2.7*n),d=at(start,2.45)
  const pts:Point[]=[[x-3.6*w,y]]
  let last=0
  for(let j=0;j<vals.length;j++){
   const z=(j-3*n)/sigma,v=vals[j]
   if(z<-3.6){last+=v;continue}if(z>3.6)break
   if(!v)continue
   pts.push([x+z*w,y-last*h]);last+=v
   pts.push([x+z*w,y-last*h])
  }
  pts.push([x+3.6*w,y-h])
  g.path(pts,c,5,d*show,true)
 }
 function mass(p:number[],n:number,x:number,y:number,s:number,h:number,c:string,start:number,cross=false,a=1){
  const vals=sum(p,n)
  for(let j=0;j<vals.length;j++){
   const z=(j-3*n)/Math.sqrt(2.7*n),v=vals[j]
   if(!v||Math.abs(z)>3.55)continue
   const X=x+s*z,Y=y-h*v,d=at(start+.5*z,.9)
   if(cross){
    for(const sign of [-1,1])line(X-8,Y-sign*8,X+8,Y+sign*8,c,0,4,d*a)
   }else g.dot(X,Y,9,c,d*a,true)
  }
 }
 function chain(x:number,y:number,w:number,h:number,n:number,p:number[],start:number,c:string){
  const vals=sum(p,n),peak=Math.max(...vals)
  const mu=p.reduce((v,u,j)=>v+j*u,0),sig=Math.sqrt(n*p.reduce((v,u,j)=>v+(j-mu)**2*u,0))
  const left=Math.max(0,mu*n-3.65*sig),right=Math.min(vals.length-1,mu*n+3.9*sig)
  axis(x-24,y,x+w+33,start)
  q('n='+n,x+w*.5,y-h-69,51,start,c)
  vals.forEach((v,j)=>{
   if(j<left||j>right)return
   const u=(j-left)/(right-left),X=x+u*w,Y=y-v/peak*h,d=at(start+u*1.6,.8)
   if(n<=2)stem(X,y,y-Y,c,start+u*1.6,1,7)
   else g.dot(X,Y,n===4?7.7:5.7,c,d,true)
  })
 }
 const uniform=arr(8).map(()=>1/8),geom=arr(6).map(i=>2**(5-i)/63)
 if(id==='a1_01_limit'){
 axis(180,700,1750)
 const d=at(26.8,4.1)
 arr(29).forEach(i=>{
  const z=(i-14)/4.25
  stem(960+z*194,700,353*norm(z),C,18+i*.08,1-.74*d,7)
 })
 word('Central limit theorem',960,148,81,26.6,K)
 bell(960,700,194,353,G,28)
 word('Binomial',1522,409,53,42,C)
 line(1510,464,1350,610,C,42.7,4,1,1,true)
  return
 }
 if(id==='a1_02_sum'){
 row(134,[['X_1,',0,C],['X_2,',47,C],['@ldots,',48,C],['X_n',49,C]],77)
 word('independent',720,266,50,50,W);word('identically distributed',1184,266,50,52,W)
 row(414,[['S_n',55,G],['=X_1+X_2+@cdots+X_n',56,C,2.3]],74)
 axis(128,761,1800,59)
 const r=at(72.8,5.3)
 bell(960,761,mix(90,219,r),mix(250,103,r),G,63)
 q('n@to@infty',365,600,61,73,K)
  return
 }
 if(id==='a1_03_standardize'){
 row(111,[['S_n',0,G],['=X_1+@cdots+X_n',0,C]],69)
 row(314,[['Z_n',84,K],['=',86],['@frac{S_n-@mathbb E[S_n]}{@sqrt{@mathrm{var}(S_n)}}',88,W,2.5],['=',96], [zn,97,K,2.5]],68)
 q('@mathbb E[S_n]=n@mu',547,539,62,98,C)
 q('@mathrm{var}(S_n)=n@sigma^2',1307,539,62,106,C)
 hilite(1340,408,100,105,112)
 q('@mathbb E[Z_n]=0',547,727,67,114,K)
 q('@mathrm{var}(Z_n)=1',1307,727,67,119,K)
 hilite(1307,796,455,123,127)
  return
 }
 if(id==='a1_04_shape'){
 row(136,[['Z_n=',0,K],[zn,0],['@quad@mathbb E[Z_n]=0,',134,G],['@mathrm{var}(Z_n)=1',138,G]],61)
 axis(150,716,1766);tick(960,716,'0',131)
 // 与本讲后面的二项例相同，取 p=1/2，标准化后画出对称离散质量
 ;[4,8,16,32].forEach((n,i)=>{
  const d=span(i===0?0:[130,133,142,145][i],[133,142,145,151][i],1.15)
  const p=sum([.5,.5],n)
  p.forEach((v,j)=>stem(960+190*(2*j-n)/Math.sqrt(n),716,381*v/Math.max(...p),C,0,d,9))
 })
 bell(960,716,190,381,K,146)
 q(std,1510,323,63,151,K)
  return
 }
 if(id==='a1_05_distribution'){
 word('CDF',212,121,60,0,G)
 axis(180,743,1740);line(202,743,202,260,L,0,3,1,1,true)
 steps(a,8,C,163,960,743,199,438)
 ogive(960,743,199,438,G,168)
 tick(1159,743,'c',172,K)
 line(1159,743,1159,743-438*cum(1),K,174,5)
 line(1159,743-438*cum(1),202,743-438*cum(1),K,176,4)
 row(121,[['@lim_{n@to@infty}',175],[fn,176,C],['=',180],[fz,181,G],['=@Phi(c)',187,K]],65,1070)
 hilite(1470,195,305,187,191)
 hilite(853,195,304,192,197,C)
  return
 }
 if(id==='a1_06_universal'){
 row(117,[['@lim_{n@to@infty}',0],[fn,0,C],['=',0],[fz,0,G]],67)
 ;[uniform,a,geom].forEach((p,i)=>{
  let x=200+559*i;axis(x-30,425,x+393,206+i*1.5)
  p.forEach((v,j)=>{if(v)stem(x+j*360/(p.length-1),425,174*v/Math.max(...p),[C,G,V][i],206+i*1.5+.13*j)})
 })
 q('@mu=@mathbb E[X_i]',544,535,66,215,C)
 q('@sigma^2=@mathrm{var}(X_i)',1360,535,66,216,G)
 row(723,[['Z_n=',229,K],[zn,230]],66)
 hilite(1062,817,136,234,242)
  return
 }
 if(id==='a1_07_shortcut'){
 q('S_n=X_1+@cdots+X_n',960,114,67,0,C)
 row(285,[['p_{S_n}',251,G],['=p_X@ast p_X@ast@cdots@ast p_X',254,W,2.36]],70)
 chain(152,710,510,198,1,uniform,253,C)
 line(720,620,875,620,W,257,4,1,1,true)
 chain(942,710,496,198,8,uniform,258,G)
 line(1480,620,1592,620,K,266,4,1,1,true)
 q('@Phi',1710,620,99,268,K)
 hilite(1710,699,120,273,280)
  return
 }
 if(id==='a1_08_noise'){
 word('Noise',469,138,63,0,C)
 const path=(k:number,u:number)=>Math.sin(19*u+k)*.4+Math.sin(53*u+3*k)*.28+Math.cos(82*u+k*k)*.33
 arr(5).forEach(i=>{
  g.path(trace(u=>[151+611*u,284+113*i+path(i,u)*40],180),i%2===0?C:G,5,at(290+i*.73),true)
 })
 line(809,501,1012,501,L,298,5,1,1,true)
 bell(1410,668,101,349,K,303)
 axis(1023,668,1802,302)
  return
 }
 if(id==='a1_09_dust'){
 const d=at(325,10.5)
 const pts:Point[]=[[378,490],[433,453],[395,401],[452,387],[494,311],[536,344],[551,407],[517,451],[586,470],[612,432],[674,497],[627,539],[712,558],[773,514]]
 function walk(u:number):Point{
  const j=Math.min(pts.length-2,Math.floor(u*(pts.length-1))),k=u*(pts.length-1)-j
  return [mix(pts[j][0],pts[j+1][0],k),mix(pts[j][1],pts[j+1][1],k)]
 }
 const [x,y]=walk(d)
 g.path([[117,143],[117,706],[996,706],[996,143]],L,4,1,true)
 line(117,204,996,204,C,316,4)
 arr(9).forEach(i=>{
  const u=(i+.76)/13,[u0,v0]=walk(u),[u1,v1]=walk(u+.04)
  const r=1+Math.abs(u-d)*17
  g.dot(u0+(u0-u1)*r,v0+(v0-v1)*r,11,G,at(324)*clamp(1-Math.abs(u-d)*7),true)
 })
 g.path(trace(u=>walk(u*d),110),G,5,at(325),true)
 g.dot(x,y,25,K,at(319),true)
 line(378,490,378,627,C,339,3);line(773,514,773,627,C,340,3)
 line(378,624,773,624,K,342,5,1,1.3,true)
 q('@Delta x',574,674,44,343,K)
 q('t=1@,@mathrm{s}',557,106,55,339)
 axis(1082,616,1814,346)
 bell(1447,616,95,288,K,347)
 word('Brownian motion',1441,735,60,370,G)
  return
 }
 if(id==='a1_10_prices'){
 word('Brownian motion',531,149,52,0,G)
 axis(115,705,931)
 const path=trace(u=>[144+727*u,530-150*u+60*Math.sin(18*u)+35*Math.cos(37*u)+12*Math.sin(151*u)+14*Math.sin(111*u)],220)
 g.path(path,G,6,at(378,2),true)
 ;[37,110,169].forEach((j,i)=>{
  const [x,y]=path[j];line(x-52,y-106,x,y-11,K,384+i*1.25,4,span(384,393),1,true)
 })
 axis(1016,705,1822,392)
 bell(1415,705,109,377,C,393)
 g.path(trace(u=>{let z=(2*u-1)*3.6;return [1415+109*z,705-377*(norm(z/.7)+.15*norm(z/2))]}),H,7,span(406,424),true)
 ;[-1,1].forEach(s=>line(1415+335*s,536,1415+285*s,657,H,411,5,span(411,423),1,true))
  return
 }
 if(id==='a2_01_cdf'){
 row(126,[['@lim_{n@to@infty}',0],[fn,0,C],['=',0],[fz,0,G]],68)
 axis(147,678,1275);steps(a,8,C,441,704,678,150,363);ogive(704,678,150,363,G,446)
 word('CDF',1543,334,72,441,G)
 word('PMF',1543,512,58,453,W);word('PDF',1543,675,58,456,W)
 ;[512,675].forEach((y,i)=>line(1430,y+34,1656,y-30,H,453+3*i,5,1-at(462),.8))
  return
 }
 if(id==='a2_02_lattice'){
 word('PMF',960,766,56,0,C,1-at(485))
 axis(142,377,1770);axis(142,695,1770,482)
 ;[a,b2].forEach((p,i)=>{
  let y=377+318*i,c=i?G:C,s=i?493:487
  p.forEach((h,j)=>{if(h){stem(289+222*j,y,h*326,c,s+.45*j);tick(289+222*j,y,''+(j+1),s+.45*j,c)}})
 })
 line(289,94,955,94,K,499,4,1,1,true);line(955,94,1621,94,K,500,4,1,1,true)
 q('3',616,52,43,499,K);q('3',1282,52,43,500,K)
 q('@mu_1=@mu_2,@qquad@sigma_1^2=@sigma_2^2',960,816,51,510,K)
  return
 }
 if(id==='a2_03_pmf'){
 row(98,[['S_8=',0],['X_1+@cdots+X_8',516,C]],63)
 ;[a,b2].forEach((p,i)=>{
  axis(110,393+290*i,496)
  p.forEach((h,j)=>{if(h)stem(140+53*j,393+290*i,h*244,i?G:C,0)})
  line(520,373+i*273,662,373+i*273,i?G:C,i?539:521,5,1,1,true)
 })
 axis(695,730,1808,520)
 mass(a,8,1250,730,146,1870,C,528)
 mass(b2,8,1250,730,146,1870,G,546,true)
 word('PMF',1618,247,54,522)
 tick(1250,730,'32',528)
  return
 }
 if(id==='a2_04_stairs'){
 word('PMF',489,127,56)
 axis(89,712,890);mass(a,8,490,712,107,1444,C,0);mass(b2,8,490,712,107,1444,G,0,true)
 word('CDF',1417,127,56,558)
 axis(1014,712,1813,558);steps(a,8,C,560,1418,712,107,396)
 steps(b2,8,G,563,1418,712,107,396)
 ogive(1418,712,107,396,K,566)
 q('n=8',960,817,52)
  return
 }
 if(id==='a2_05_sixteen'){
 ;[8,16].forEach((n,i)=>{
  let x=500+916*i
  q('n='+n,x,128,62,i?589:0,K)
  axis(x-393,688,x+394,i?589:0)
  steps(a,n,C,i?590:0,x,688,105,406)
  steps(b2,n,G,i?602:0,x,688,105,406)
  ogive(x,688,105,406,K,i?593:0)
 })
 row(808,[['@lim_{n@to@infty}',613],[fn,614,C],['=',616],[fz,616,G]],48)
  return
 }
 if(id==='a2_06_linear'){
 row(145,[['Z_n=',0,K],[zn,0],['@approx Z',629,K]],70)
 row(371,[['S_n=',638,G],['n@mu+@sigma@sqrt n@,Z_n',639,W,2]],70)
 row(589,[['Z_n',645,K],['@approx',646],[std,646,K]],64)
 row(748,[['S_n',648,G],['@approx',649],['@mathcal N(n@mu,n@sigma^2)',649,G]],64)
 hilite(960,650,449,664,669);hilite(960,811,646,670,674,G)
  return
 }
 if(id==='a2_07_size'){
 q('n@to@infty',960,98,74,0,K)
 ;[15,20].forEach((n,i)=>{
  let x=500+i*915,start=i?703:684
  q('n='+n,x,764,67,start,C)
  axis(x-401,635,x+401,start)
  const p=sum(uniform,n)
  const s=Math.sqrt(5.25*n)
  p.forEach((v,j)=>{let z=(j-3.5*n)/s;if(Math.abs(z)<3.6)g.dot(x+z*103,635-v*s*831,7,C,at(start+1.7),true)})
  bell(x,635,103,331,K,i?706:695)
 })
  return
 }
 if(id==='a2_08_asymmetry'){
 ;[uniform,geom].forEach((p,i)=>{
  const s=i?737:0,y=362+i*393
  chain(177,y,545,197,1,p,s,i?G:C)
  line(771,y-77,1017,y-77,L,s+2,4,1,1,true)
  chain(1133,y,551,197,8,p,s+4,i?G:C)
 })
  return
 }
 if(id==='a2_09_uniforms'){
 chain(191,358,617,178,1,uniform,0,C)
 tick(191,358,'1',754);tick(808,358,'8',756)
 chain(1096,358,617,178,2,uniform,767,G)
 chain(191,785,617,178,4,uniform,787,G)
 chain(1096,785,617,178,32,uniform,799,K)
 hilite(493,835,554,784,788,C)
  return
 }
 if(id==='a2_10_geometric'){
 chain(191,358,617,178,1,uniform,0,C)
 chain(1096,358,617,178,1,geom,826,G)
 chain(191,785,617,178,8,geom,838,G)
 line(125,621,254,659,K,855,5,1,1,true)
 line(819,608,678,729,K,859,5,1,1,true)
  return
 }
 if(id==='a2_11_tails'){
 ;[1,8,16,32].forEach((n,i)=>{
  const s=[0,0,872,880][i],x=191+(i%2)*905,y=358+427*Math.floor(i/2)
  chain(x,y,617,178,n,geom,s,i===3?K:G)
 })
 hilite(1404,823,535,900,907)

  return
 }
}
