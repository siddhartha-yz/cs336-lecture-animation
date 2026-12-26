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
 const S=[-2.2017556569454286, -1.8000523585606996, -1.7941173564497386, -1.7247427871029142, -1.6103630786301102, -1.514241086325691, -1.4781832800189878, -1.4523879502012567, -1.3433126652980096, -1.168466867644572, -1.1161877667664775, -1.1039423134862745, -1.0712881755076427, -0.8521432493668046, -0.78725207778204, -0.7477434396876972, -0.7154620721127513, -0.6222319589442461, -0.6164016846844563, -0.6059327013115428, -0.59855955627944, -0.5707134913322577, -0.5513351363376604, -0.5420020143655441, -0.4764756445668829, -0.39183403629774965, -0.3810423424932923, -0.3729435940677626, -0.33195907135216707, -0.33134655345053793, -0.3143730794485038, -0.30807074169949394, -0.2920287749034362, -0.28843065099660625, -0.23717489020960847, -0.22508522250408722, -0.22477306536192937, -0.1606254802149247, -0.15683440112631708, -0.09682732723928625, -0.09120170757202795, -0.08481424785626099, -0.06695047171039446, -0.06572937427555645, -0.03078946128742317, -0.02271031601578157, 0.01093022095353857, 0.018725717791352268, 0.024300106505175337, 0.03529665521130172, 0.05493744814196105, 0.07451859334402267, 0.11982739481922104, 0.1377856292914198, 0.14415778873622834, 0.15350268267260686, 0.17246149325899976, 0.1837101151307134, 0.2298463673962218, 0.24262144792233445, 0.25368892974687934, 0.34386326420224894, 0.34571595709474034, 0.3659445438589853, 0.3888046230984455, 0.41526698156331243, 0.4212152958773002, 0.4463541432865003, 0.45425718535639403, 0.45971819485626, 0.5244489978960003, 0.6026903828118378, 0.6036410609627364, 0.6222767136413894, 0.6889774013999268, 0.7062511401591773, 0.7149013908802746, 0.7464595629599111, 0.754288408171851, 0.759917409521404, 0.7727592007218382, 0.7898153085004626, 0.8374384055972472, 0.8975637230926101, 0.9391111964392306, 0.9567004121388802, 0.9856079255328373, 1.056465075752234, 1.0671042110325089, 1.0738184124746226, 1.1711999873279364, 1.1825865941021976, 1.199825996130215, 1.2037622284483178, 1.272625898259356, 1.3053017342276996, 1.3565967347998316, 1.71527034634882, 1.723901551799289, 2.014837815292361]
 const mx=(x:number)=>960+191*x,by=698
 function samples(a=1,s=0,y=by){
   for(const [i,z] of S.entries()){
    const x=mx(z),p=a*at(s===0?0:s+i*.045,.44)
    line(x-5,y-7,x+5,y+7,K,0,3,p)
    line(x-5,y+7,x+5,y-7,K,0,3,p)
   }
 }
 function sim(a=1){
   word("Simulation",340,96,45,0,K,a);q('n=100',698,96,50,0,W,a)
 }
 function hist(step:number,start=0,a=1,guide=0,expect=0,theory=false){
  for(let i=0;i<8/step;i++){
   const z=-4+i*step,x=mx(z),w=191*step,r=at(start===0?0:start+i*.88,1.48)
   const y=by-S.filter(p=>p>=z&&p<z+step).length*9.55/step*r
   const Y=by-(cum(z+step)-cum(z))*955/step
   box(x+2,y,x+w-2,by,C,.77*a)
   if(guide)line(x,by,x,by-451,L,guide+i*.26,2,.62*a)
   if(theory)line(x+1,Y,x+w-1,Y,G,expect?expect+.8*i:0,8,a)
  }
 }
 function axes(){
  axis(187,by,1748)
  for(const i of [-3,-2,-1,0,1,2,3])tick(mx(i),by,''+i,0,W,42)
 }
 const x0=782,y0=726,h=516,dx=156
 function cdf(draw=0,s=0){
  axis(x0-3.58*dx,y0,x0+3.56*dx)
  line(x0-3.58*dx,y0,x0-3.58*dx,y0-h-38,L,0,3,1,1,true)
  for(const i of [-2,-1,0,1,2])tick(x0+i*dx,y0,''+i,0,W,42)
  q('1',164,y0-h,45)
  ogive(x0,y0,dx,h,G,draw)
  const o=at(s,2.1)
  if(o>0){
   const last=7.1*o-3.55,points:Point[]=[[x0-3.55*dx,y0]]
   let i=0
   while(i<100&&S[i]<=last){
    const x=x0+dx*S[i]
    points.push([x,y0-h*i/100],[x,y0-h*(i+1)/100]);i++
   }
   points.push([x0+last*dx,y0-h*i/100])
   g.path(points,C,5,clamp(o*6),true)
  }
 }
 function reading(z:number,start:number,end:number){
  const i=S.filter(x=>x<=z).length
  const x=x0+dx*z,y=y0-h*i/100,a=span(start,end)
  line(x,y0,x,y,K,start,4,a)
  line(x,y,x0-3.56*dx,y,L,start+1,3,a)
  disk(x,y,9,K,a)
  row(443,[['@hat F_X('+z+')',start,C],['='+i+'@%',start+1.27,K]],51,1594,a)
 }
 function legend(){
   q('F_X(x)',1510,205,61,0,G)
   q('@hat F_X(x)',1520,330,61,2449,C)
 }
 function maxgap(start=0){
   const j=25,x=x0+dx*S[j],y=y0-h*cum(S[j]),u=y0-h*j/100
   line(x,y,x,u,K,start,8)
   disk(x,y,7,K,at(start));disk(x,u,7,K,at(start+.46))
 }
 const D='D_n=@max_x|F_X(x)-@hat F_X(x)|'
 function branches(){
  q(h0,380,431,72,0,C);q('0.95',873,245,58,2963,C)
  q('0.05',873,617,58,2969,K)
  line(477,422,1040,248,C,2963,8,1,1.3,true)
  line(477,437,1040,615,K,2969.5,8,1,1.3,true)
 }
 function chart(x:number,y:number,mood:number,s:number){
   // Chalk sketch responding to "go home and cry" / "excited".
   const a=at(s,.67)
   arc(x,y,110,W,s,5,a)
   for(const d of [-1,1]){
     const u=x+45*d
     if(mood>0)disk(u,y-23,10,C,a)
     else line(u-18,y-25+7*d,u+18,y-25-7*d,C,s,6,a)
   }
   g.path(trace(u=>[x+90*(u-.5),y+33+mood*25*Math.sin(pi*u)]),W,6,a,true)
   if(mood<0){
     const v=y-8+70*at(s+.68,1.2)
     g.poly([[x+59,v-22],[x+48,v],[x+70,v]],{fill:C,a:at(s+.52)})
     disk(x+59,v,11,C,at(s+.52))
   }
 }
 if(id==='a5_01_normal'){
 word("PDF?",960,127,69,0,C)
 axis(203,by,1722)
 bell(960,by,191,386,G,2210)
 q('X@sim '+sd,1392,328,63,2213,G)
  return
 }
 if(id==='a5_02_data'){
 axes()
 bell(960,by,191,381,G,0,1-at(2243))
 samples(1,2234)
 sim(at(2233))
 hist(1,2238,span(2240,2253),0)
  return
 }
 if(id==='a5_03_histogram'){
 axes();sim()
 samples(1,2259)
 hist(1,2274.9,1,2269)
  return
 }
 if(id==='a5_04_normalFit'){
 axes();sim();samples()
 hist(1,0,1,0,2320,true)
 bell(960,by,191,381,G,2305)
 for(const j of [1,2,3]){
   const z=j-4
   area(960,by,191,381,z,z+1,K,2309+(j-1)*4,.62*span(2309+(j-1)*4,2312+(j-1)*4),1)
 }
 q('@sum_i@frac{(N_i-np_i)^2}{np_i}',1420,134,56,2334,W,1,2.49)
  return
 }
 if(id==='a5_05_width'){
 axes();sim();samples()
 const slim=at(2358.8,1.41),wide=at(2368.7,1.48)
 hist(1,0,1-slim)
 hist(.125,0,slim*(1-wide))
 hist(2,0,wide)
  return
 }
 if(id==='a5_06_cdf'){
 axes();sim()
 hist(.5,0,1-at(2405))
 bell(960,by,191,381,G,2396)
 word("Kolmogorov–Smirnov",1432,96,54,2388)
  return
 }
 if(id==='a5_07_cdfPlot'){
 cdf(2420,2449)
 sim(at(2448))
 q('H_0:',1506,240,60,2427,C)
 q('X@sim '+sd,1535,367,59,2432,G,1,2.4)
 q('F_X(x)',1568,531,64,2440,G)
 q('@hat F_X(x)',1568,683,64,2449,C)
  return
 }
 if(id==='a5_08_read'){
 cdf();sim()
 q('@hat F_X(x)',1584,230,63,0,C)
 reading(0,2458.8,2463)
 reading(1,2464.4,2467.4)
 reading(2,2468.5,2474)
 q('@frac1n@sum_{i=1}^{n}@mathbf1_{X_i@le x}',1581,562,52,2475,W,1,2.56)
  return
 }
 if(id==='a5_09_expectation'){
 cdf();sim()
 reading(0,2492,2517)
 reading(2,2523,2536)
 q('F_X(0)=@tfrac12',1597,236,53,2502,G,1-at(2517))
 q('E[@hat F_X(0)]=@tfrac12',1597,655,54,2507,W,1-at(2517))
 q('E[@hat F_X(2)]=F_X(2)',1572,655,49,2530,W)
  return
 }
 if(id==='a5_10_max'){
 cdf();sim();legend()
 const x=-2.4+4.8*at(2558,8.0),y=cum(x)
 const r=S.filter(v=>v<=x).length
 const a=span(2558,2566)
 line(x0+dx*x,y0-h*y,x0+dx*x,y0-h*r/100,K,0,6,a)
 maxgap(2569)
 q(D,1380,108,53,2568.7,W,1,2.44)
 row(510,[['D_n',2574,K],['@ @text{small}',2577],['@Rightarrow H_0',2579,C]],47,1560)
 row(615,[['D_n',2580,K],['@ @text{large}',2581],['@Rightarrow H_1',2582,G]],47,1560)
  return
 }
 if(id==='a5_11_threshold'){
 q(D,960,164,73)
 row(377,[['P(@sqrt n D_n@ge 1.36)',2618.6,C,2.43],['@approx 0.05',2621,K]],70)
 row(598,[[T,2624],['=',2625],['@frac{1.36}{@sqrt n}',2626,K,1.93]],73)
  return
 }
 if(id==='a5_12_models'){
 cdf();sim();legend();maxgap()
 q(D,1435,649,52,2669,W,1,2.43)
  return
 }
 if(id==='a6_01_more'){
 q(D,960,335,72)
 q('T=@sum_i@frac{(N_i-np_i)^2}{np_i}',960,597,66,2695,K)
  return
 }
 if(id==='a6_02_smooth'){
 axes();sim()
 hist(.5,2743.9)
 samples()
 const d=at(2750,2.38)
 // Smoothed histogram: average Gaussians at the bin centres.
 const p=arr(16).map(i=>S.filter(v=>v>=i*.5-4&&v<i*.5-3.5).length)
 if(d>0)g.path(trace(k=>{
   const z=7.5*k*d-3.75,y=p.reduce((sum,r,i)=>sum+r*norm((z-i*.5+3.75)/.38),0)
   return [mx(z),by-9.55*y/(.38*Math.sqrt(2*pi))]
 }),G,7,clamp(d*8),true)
 word("PDF?",1498,96,56,2727,G)
  return
 }
 if(id==='a6_03_signal'){
 q('X_1,X_2,@ldots',590,369,73)
 q('@longrightarrow',961,369,72,2786)
 q('@hat@Theta',1335,369,86,2788,K)
 for(const i of arr(5))disk(469+219*i,608,13,C,at(2785.55+i*.95))
  return
 }
 if(id==='a6_04_regression'){
 word("Linear regression",956,164,60)
 q('X',495,400,87,2803,C)
 line(613,400,1272,400,W,2807,5,1,1.4,true)
 q('Y',1385,400,87,2807,G)
 q('X^2',495,660,87,2828,K)
 line(613,653,1272,445,K,2830,5,1,1.4,true)
  return
 }
 if(id==='a6_05_dimension'){
 q('X',497,448,82,0,C)
 const w=at(2836,2.33),v=at(2845,2.6)
 for(let i=0;i<14;i++)for(let j=0;j<24;j++){
  const u=clamp(1+w*23-j)*clamp(1+v*13-i)
  box(676+j*37,194+i*37,704+j*37,222+i*37,i===0?G:C,.83*u)
 }
 word("Parameters",1108,112,51,2853,G)
 word("Data",1108,797,51,2845,C)
  return
 }
 if(id==='a6_06_inference'){
 word('Probability',508,227,65,0,C)
 word('Statistics',1429,227,65,2881,G)
 q('P(T>@xi;H_0)',508,453,66,2885)
 q('T=@sum_i@frac{(N_i-np_i)^2}{np_i}',1410,454,57,2892)
 word('Hypotheses?',1427,703,52,2904,K)
  return
 }
 if(id==='a6_07_article'){
 word('Research',960,172,55,0,G,1-at(2927.23))
 word("Why Most Published",960,335,84,2926.6)
 word("Research Findings Are False",960,453,84,2928.6)
 line(762,547,1158,547,G,2930,5)
 word("Psychology",660,704,57,2935,C)
 word("Medical science",1233,704,57,2937,C)
  return
 }
 if(id==='a6_08_bias'){
 branches()
 word('The drug does not work',427,151,53,2959,C)
 chart(1394,227,-1,2967.5)
 chart(1394,615,1,2979)
 word('Publish',1670,614,58,2979.8,K)
  return
 }
 if(id==='a6_09_multiple'){
 q('P(@text{reject }H_0;H_0)=0.05',960,125,64)
 q(h0,431,442,86)
 q(h1,1460,442,86,3001,G)
 line(563,442,1316,442,W,2997,4,1,1,true)
  return
 }
 if(id==='a6_10_tests'){
 q('H_0',416,421,77,0,C)
 for(const i of arr(7)){
  const a=3014.5+i*1.25,y=151+92*i
  line(535,422,1136,y,W,a,3,1,.9,true)
  q(i===6?'@vdots':'H_1',1222,y,51,a,G,1,.78)
 }
 word('1000 tests',1520,98,51,3011)
 word('Publish',1507,332,54,3027,K)
 line(1306,335,1382,335,K,3026,5,1,.85,true)
 q('5@%',408,610,57,3035,K)
  return
 }
 if(id==='a6_11_order'){
 word('Hypothesis',531,288,67,0,C)
 line(770,288,1130,288,W,3054,5,1,1.1,true)
 word('Data',1325,288,67,3056,G)
 word('Data',531,577,67,3061,G)
 line(770,577,1130,577,W,3064,5,1,1.1,true)
 word('Hypothesis',1372,577,67,3066,C)
 word('Abnormality',535,745,54,3074,K)
 hilite(1372,647,238,3084,3091,H)
  return
 }
 if(id==='a6_12_final'){
 word('Probability',560,386,75,0,C)
 word('Axioms',560,544,53,3100)
 word('Statistics',1360,386,75,3108,G)
 line(1186,484,1534,484,G,3109,5)
  return
 }
 if(id==='a6_13_thanks'){
 word('MIT 6.041',960,376,73,0,C)
 word('Good luck in the final',960,527,66,3120.2)

  return
 }
}
