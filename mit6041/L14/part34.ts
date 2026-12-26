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
 function grid(y:number,s:number,n:number,a=1){
  for(let j=0;j<=n;j++){
   const x=mix(175,1695,j/n)
   line(x,y+18,x,y-18,C,s+j*2/n,3,a,.38)
  }
 }
 if(t<1296){
  const early=1-at(1183,1.76)
  q('P(k@ @text{successes})='+bin,960,145,67,0,C,early)
  q(prob,960,734,72,1145,K,early)
  arrivals(450,early,1156)
  const y=323
  axis(y,175,1745,at(1183))
  bracket(175,1695,y-132,1188,G)
  q(tau,935,118,60,1188.6,G)
  grid(y,1191,16)
  bracket(365,460,382,1194,C)
  q(d,413,451,60,1194.5,C)
  row(544,[['n=',1200],['@frac{@tau}{@delta}',1203,G,2.38]],65,528)
  row(544,[['p=',1241],['@lambda@delta',1243,K,2.32]],65,1375)
  hits.forEach((x,j)=>pin(175+1520*x,y,K,at(1222+j*.42)))
  word('Bernoulli process',960,752,60,1233,C)
  return
 }
 if(t<1612){
  const old=1-at(1554.55,1.3),last=at(1554.7,1.25)
  grid(172,0,16,old)
  axis(172,175,1745,old)
  hits.forEach(x=>pin(175+1520*x,172,K,old))
  row(288,[['n=@frac{@tau}{@delta}',0,G],['@qquad p=@lambda@delta',0,K],['=@frac{@lambda@tau}{n}',1320,K,2.28]],58,960,old)
  row(481,[['P(k@ @text{arrivals})',1299.9,W,2.47],['=',1303.12,W,1.7],['@binom nk@cdot',1305,C,2.37],['@left(@frac{@lambda@tau}{n}@right)^k@cdot',1333.06,K,2.47],['@left(1-@frac{@lambda@tau}{n}@right)^{n-k}',1343.9,G,2.48]],64,960,old)
  q('@delta@to0,@quad n@to@infty',480,667,58,1360,C,old,2.39)
  row(673,[['@lambda@tau',1373,K],['=np',1413,G,2.46]],65,1353,old)
  line(1237,735,1504,735,K,1415.57,4,span(1415,1448))
  q('p^k',1082,822,58,1479,K,1-at(1492),2.45)
  row(814,[['(1-c/n)^n',1512],['@longrightarrow e^{-c}',1521,G,2.45]],58,960,old)
  q(pmf,960,161,79,1555.82,K,1,2.48)
  arrivals(581,last,1559)
  ;[12,24,48,96].forEach((n,j)=>grid(580,1576+j*4,n,1-at(1580+j*4)))
  q('n@to@infty',546,739,65,1584,C)
  q('p@to0',1366,739,65,1590,G)
  return
 }
 if(t<1747){
  q(pmf,960,155,74,0,K)
  q('@tau@ @text{fixed}',440,379,54,1618,C,1-at(1643))
  q('@sum_{k=0}^@infty P(k,@tau)=1',1182,379,58,1627,G,1-at(1643),2.4)
  row(380,[['@mathrm E_{@rm bin}[N]=',1649],['np',1657,C],['=@lambda@tau',1666,K]],61,960,at(1644))
  row(531,[['@mathrm E[N_t]=@lambda t',1676,K],['@quad@longrightarrow@quad 2@lambda t',1683,G]],57,960,1-at(1692))
  row(567,[['@mathrm{var}_{@rm bin}(N)=',1694],['np@cdot',1696,C],['(1-p)',1698,K,2.36],['@longrightarrow np',1719],['=@lambda t',1723,G]],58)
  row(752,[['@delta@to0,@quad',1709,C,2.4],['p@to0',1711.42,K]],54,960,1-at(1734))
  q('@mathrm{var}(N_t)=@mathrm E[N_t]',960,752,60,1736,G)
  return
 }
 function envelope(x:number,y:number,h:number,c:string,a=1){
  const w=h*1.55
  box(x-w,y-h,x+w,y+h,c,a)
  g.poly([[x-w,y-h],[x+w,y-h],[x,y+h*.26]],{fill:W,a:a*.85})
  line(x-w,y-h,x,y+h*.26,c,0,4,a)
  line(x+w,y-h,x,y+h*.26,c,0,4,a)
 }
 if(t<1870){
  const mail=1-at(1803)
  const y=527
  axis(y)
  word('Poisson process',960,166,68,0,K)
  const intro=at(1768,1.7)*(1-at(1778,1.84))
  ;[.09,.301,.412,.697,.833].forEach((p,i)=>{
    const x=175+p*1520
    envelope(x,395,48,[C,G,K,C,V][i],mail*at(1759+i*.64))
    line(x,y,x,y-67,[C,G,K,C,V][i],1759+i*.64,5,mail)
    // A stack grows behind the same five messages only at the lecturer's aside.
    for(let j=1;j<=3;j++)envelope(x+j*14*intro,395-j*25*intro,48,[C,G,K,C,V][i],intro)
  })
  word('5 messages per hour',960,711,60,1764,K,mail)
  word('1:00',176,612,47,1784,C,mail)
  word('2:00',1692,612,47,1785,C,mail)
  word('Car accidents',960,702,63,1807,C,1-at(1814))
  word('Photons',960,702,63,1816,G,1-at(1829))
  word('Radioactive decay',960,702,63,1832,K)
  const f=at(1830,2),a=at(1805)
  hits.forEach((p,j)=>{
   const x=175+p*1520
   pin(x,527,G,a)
   g.dot(x,366,16,K,f,true)
   arc(x,366,31,31,K,f)
  })
  return
 }
 row(116,[['@lambda=5',0,C],['@qquad t=@tfrac12',1876,K],['@qquad@lambda t=5@cdot@tfrac12',1888],['=2.5',1893,G]],61)
 q('P(k,t)=@frac{(@lambda t)^k}{k!}e^{-@lambda t}',960,291,64,1912,C)
 for(const i of [0,1]){
  const y=520+i*226,s=i?1944:1908.6,c=i?K:G,opr=i?'2.5@,':''
  row(y,[[('P('+i+',@tfrac12)='),s,c,2.3],['@frac{(@lambda t)^'+i+'}{'+i+'!}@cdot',i?1949:1916,W,2.37],['e^{-@lambda t}',i?1953:1923],['='+opr+'e^{-2.5}',i?1958:1932],['@approx'+(i?'0.20':'0.08'),i?1963:1935,c]],60)
 }

}
