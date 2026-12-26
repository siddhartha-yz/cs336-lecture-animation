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
 const wins=[0,1,0,0,1,1,0,1,0,0,0,1],xx=(j:number)=>245+j*126
 function toss(j:number,y:number,c:string,start=0,a=1){
  const x=xx(j),p=at(start,.83),r=47,h=r*Math.max(.08,Math.abs(Math.cos(2*pi*p)))
  const v=y-44*Math.sin(pi*p)
  arc(x,v,h,r,c,a*p,true)
  arc(x,v,.83*h,.83*r,W,a*p*.86)
  if(c===C){arc(x,v,12,19,W,a*clamp(5*p-4));return}
  box(x-3,v-18,x+3,v+18,W,a*clamp(5*p-4))
  line(x-12,v-8,x+1,v-18,W,0,5,a*clamp(5*p-4))
 }
 function cells(y:number,start:number,a=1){
  axis(y)
  wins.forEach((v,j)=>{
   const x=xx(j)
   line(x-63,y-6,x-63,y+16,L,0,3,a)
   if(v)pin(x,y,G,at(start+.28*j,.5)*a)
   else g.dot(x,y,9,L,at(start+.28*j,.5)*a,true)
  })
 }
 if(t<130){
  const y=mix(462,347,at(57,2.3)),v=1-at(65.8,2)
  axis(y+103)
  wins.forEach((w,j)=>toss(j,y,w?K:C,26.82+1.03*j,v))
  word('Random process',960,173,68,23,C,1-at(40))
  bracket(179,1700,661,34,K,1-at(55),2.2)
  word('One experiment',946,735,55,35,W,1-at(55))
  word('Bernoulli process',960,149,68,46.4,G,span(46.4,64))
  word('Poisson process',960,149,68,66,C,span(66,87))
  hits.forEach((x,j)=>pin(175+1520*x,y+103,K,span(66+j*.22,87)))
  bracket(179,900,554,75,C,span(75,87))
  q('N',530,628,61,77,C,span(77,87))
  bracket(1093,1254,554,80,G,span(80,87))
  q('T',1171,628,61,82,G,span(82,87))
  const f=at(88.15)
  for(const j of [0,1]){
   const x=590+740*j,c=j?C:K
   arc(x,282,104,104,c,f,true);arc(x,282,91,91,W,f)
   q(j?'T':'H',x,282,91,92.3,W,f)
   word(j?'Tails':'Heads',x,526,59,97,c)
   word(j?'Failure':'Success',x,640,59,103,c)
   word(j?'No arrival':'Arrival',x,755,59,112+j*5,c)
  }
  return
 }
 if(t<189){
  cells(305,138)
  word('Bernoulli process',960,117,62,0,C)
  bracket(xx(0)-63,xx(11)+63,373,135,K)
  q('n',940,450,57,159,K)
  q('P(@text{success})=p',960,595,64,142,G,1-at(163))
  q('P(k@ @text{successes})',960,595,59,164)
  q('='+bin,960,751,61,166.8,C,1,2.48)
  return
 }
 if(t<294){
  cells(207,0)
  const ends=[182,371,749,875,1620]
  ;[0,1,2,3].forEach((j)=>{
   const s=[194,203,207,210][j],u=ends[j],v=ends[j+1],c=[K,C,G,K][j]
   bracket(u,v,264,s,c)
   q(['T_1','T_2','T_3','@ldots@quad T_k'][j],(u+v)/2,340,50,s+.72,c)
  })
  row(460,[['Y_k=',195],['T_1+',198,K],['T_2+',204,C],['@cdots+',207],['T_k',210,K]],62)
  word('Independent',706,570,55,236,G)
  q('@mathrm{Geom}(p)',1212,570,57,230,C)
  row(709,[['P(Y_k=t)=',266],['@binom{t-1}{k-1}@cdot',271,C,2.37],['p^k(1-p)^{t-k}',276,K,2.37]],56)
  q('t=k,k+1,@ldots',692,823,51,282)
  word('Pascal PMF',1330,822,50,289,G)
  return
 }
 if(t<527){
  const strip=at(311,2)
  word('Memorylessness',960,111,64,0,K,1-at(487))
  const y=365
  const move=at(417,2)*(1-at(449,2))
  const cut=xx(6)-63-378*move
  box(163,y-97,1717,y+97,C,strip*.17)
  for(let i=0;i<39;i++){
   const x=181+40*i
   for(const v of [-80,67])box(x,y+v,x+20,y+v+12,C,.77*strip)
  }
  const appear=span(391,449),c=at(490)
  wins.forEach((w,j)=>{
   const x=xx(j),a=(j>=3&&j<6)?appear:0
   const value=j===4||j===5?0:w
   q(value?'1':'0',x,y,64,0,value?G:L,at(311+j*.41,.55)*clamp(1-2*a)*clamp(1-2*c))
   q('H',x,y,64,0,K,clamp(2*a-1))
   q(w?'1':'0',x,y,64,0,w?G:L,clamp(2*c-1))
  })
  const cue=at(335)*(1-at(449))*1
  line(cut,210,cut,486,K,335,6,(1-at(469)))
  q('t',cut,169,52,337,K,cue)
  q('B_t',960,579,66,324,C,1-at(341))
  q('B_{t+1}',1280,593,62,355,G,1-at(416))
  q('B_{t+2}',1571,593,62,360,G,1-at(416))
  bracket(xx(3)-53,xx(5)+53,525,392,K,1-at(450))
  q('X_1=X_2=X_3=H',960,675,62,440,K,span(440,449))
  bracket(181,xx(5)+61,524,453,C,span(453,488))
  word('Past',547,608,55,453,C,1-at(488))
  bracket(xx(6)-60,1689,524,458,G,span(458,488))
  word('Future',1315,608,55,458,G,1-at(488))
  bracket(182,371,543,493,K)
  q('T_1',276,621,60,493,K)
  line(371,213,371,495,K,501)
  bracket(371,749,543,507,C)
  q('T_2',560,621,60,507,C)
  q('T_1,T_2@sim@mathrm{Geom}(p)',1158,738,61,517,G)
  return
 }
 if(t<558){
  const p=at(538,2)
  for(const i of [-1,1]){
   const x=mix(213,1707,p),u=mix(1707,213,p)
   const c=i===1?C:G
   line(x,426+i*209,960,426,c,0,6)
   line(960,426,u,426,K,0,7)
   for(let j=0;j<4;j++){
    const r=(j+1)/5
    pin(mix(x,960,r),426+i*209*(1-r),c,1,37)
   }
  }
  for(let j=0;j<8;j++)pin(mix(960,mix(1707,213,p),(j+1)/9),426,K,1,37)
  word('Bernoulli',960,116,63,0,K)
  return
 }
 if(t<648){
  const a=1-at(614,1.5)
  // Each cross becomes an event at the corresponding customer’s time.
  const v=at(591,3.46)
  box(181,238,1692,613,P.paper,a)
  for(let j=0;j<=12;j++){
   const x=181+j*126
   line(x,310,x,574,C,572,3,a)
   if(j<12)for(let k=1;k<5;k++)line(x+25.2*k,310,x+25.2*k,574,C,0,2,a*v*.65)
  }
  for(const y of [310,574])line(181,y,1692,y,C,0,4,a)
  word('Bank',959,120,65,568,C,a)
  q('1@ @mathrm{s}',432,704,64,573,K,a*clamp(1-2*v))
  q('1@ @mathrm{ms}',432,704,64,593,K,a*clamp(2*v-1))
  axis(441,175,1745,at(614))
  hits.forEach((z,j)=>{
   const u=175+1520*z,x=mix(xx(Math.floor(z*12)),u,v)
   const p=at(578+j*.43)
   line(x-17,416,x+17,466,H,0,8,a*p)
   line(x-17,466,x+17,416,H,0,8,a*p)
   pin(u,441,K,(1-a)*p)
  })
  ;[0,4,6,10].forEach(j=>arc(xx(j),441,16,22,C,a*at(583)*(1-v)))
  word('Time',1640,509,48,621)
  word('Poisson process',960,195,65,635,G)
  return
 }
 if(t<865){
  arrivals(243)
  const q1=at(734,2),q2=at(742,2)
  for(const [l,r,c,a] of [[237,669,C,q1],[1054,1486,G,q2]] as [number,number,string,number][]){
   bracket(l,r,302,0,c,a);q(tau,(l+r)/2,367,50,0,c,a)
   box(l,145,r,241,c,.19*a)
  }
  q(prob,960,484,72,680,K)
  q('@tau@ @text{fixed}',960,602,56,685,C,1-at(702))
  q('P(0,@tau),@quad P(1,@tau),@quad P(2,@tau),@ldots',960,768,57,694,W,1-at(714),2.4)
  q('@sum_{k=0}^{@infty}P(k,@tau)=1',960,609,56,703,W,1-at(713),2.4)
  word('Time homogeneity',960,659,60,715,G,1-at(798))
  const h=at(813)
  for(let j=0;j<3;j++){
   const x=[451,862,1270][j]
   if(j===1)bracket(716,1008,301,819,V)
   q('N_'+(j+1),x,663,65,823+j*3,[C,V,G][j])
  }
  word('Independent',960,799,54,835,K)
  return
 }
 if(t<1013){
  const s=at(890,2.6),u=at(953,2.3),v=at(980,1.2)*(1-at(986))
  arrivals(190)
  bracket(mix(550,821,s),mix(1154,886,s),250,881,C)
  q(d,854,316,61,888,C)
  ;[['1','@lambda@delta',900],['0','1-@lambda@delta',928],['@ge2','0',932]].forEach(([k,x,h],i)=>{
   const y=460+143*i,p=+h
   q('P(' +k+',@delta)',543,y,61,p)
   q('@approx',819,y,62,p,C,clamp(1-2*(u-v)))
   q('=',819,y,62,0,C,clamp(2*(u-v)-1))
   q(String(x),1116,y,64,p+(i?1.04:4),K)
   q('+@,O(@delta^2)',1519,y,55,953+i*.22,G,1-v)
  })
  return
 }
 arrivals(705,1-at(1019))
 q('@lim_{@delta@to0}@frac{P(1,@delta)}{@delta}=@lambda',960,151,72,1015,C,1,2.5)
 word('Arrival rate',960,341,58,1040,K)
 row(503,[['@mathrm E[N_{[0,@delta]}]',1061,W,2.4],['@approx@lambda@delta@cdot1+',1075,K,2.4],['(1-@lambda@delta)@cdot0',1080],['=@lambda@delta',1084,G]],56)
 row(713,[['@lambda=',1101,C],['@frac{@mathrm E[N_{[0,@delta]}]}{@delta}',1105,W,2.37]],61,601)
 word('per unit time',1350,710,56,1114,K)

}
