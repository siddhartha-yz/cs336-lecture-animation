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
 function arc(x:number,y:number,rx:number,ry:number,c:string,s=0,a=1,d=1.3,w=5,angle=0){
  const p=at(s,d),u=Math.cos(angle),v=Math.sin(angle)
  if(a*p>0)g.path(Array.from({length:85},(_,i)=>{const z=pi*(2*p*i/84-.5),h=rx*Math.cos(z),k=ry*Math.sin(z);return [x+h*u-k*v,y+k*u+h*v]}),c,w,a,true)
 }
 function node(x:number,y:number,v:string,c:string=C,s=0,r=64,f=0,a=1){
  const o=a*at(s,.74)
  g.dot(x,y,r,c,o,true);q(v,x,y,Math.round(r*(v.length>2?.64:1.03)),0,B,o)
  if(f)arc(x,y,r+12,r+12,K,0,f*o,1,5)
 }
 // Parallel reverse transitions take distinct lanes. The tip stops on the rim.
 function edge(x:number,y:number,u:number,v:number,c:string=W,s=0,r=64,lane=0,a=1,d=1.45,w=5){
  const h=Math.hypot(u-x,v-y),dx=(u-x)/h,dy=(v-y)/h,k=Math.sqrt(r*r-lane*lane)+7
  line(x+dx*k+dy*lane,y+dy*k-dx*lane,u-dx*k+dy*lane,v-dy*k-dx*lane,c,s,w,a,d,true)
 }
 function loop(x:number,y:number,c:string,s=0,r=64,dir=-pi/2,a=1,d=1.44,w=5){
  const p=at(s,d),u=Math.cos(dir),v=Math.sin(dir),f=(t:number):Point=>{
   const z=pi*(1.33+1.34*t),h=r*(1.19+.79*Math.cos(z)),k=r*.82*Math.sin(z)
   return [x+h*u-k*v,y+k*u+h*v]}
  if(p*a>0){const pts=Array.from({length:55},(_,i)=>f(p*i/54));g.path(pts,c,w,a,true)
    const [xx,yy]=f(p*.91),[uu,vv]=f(p);g.line([xx,yy,uu,vv],c,w,a,true,true)}
 }
 function bar(x:number,y:number,dx:number,s:number,e=5000,c:string=K,d=1.6){
  line(x-dx,y,x+dx,y,c,s,5,1-at(e,.7),d)
 }
 function rectangle(x:number,y:number,w:number,h:number,c:string,a=1){
   g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{fill:c,a})
 }
 function cart(x:number,y:number,j:number,o=1,s=1){
   if(!o)return
   const col=[C,G,V,K,H][j%5],pt=(u:number,v:number):Point=>[x+u*s,y+v*s]
   const poly=(p:Point[],c:string)=>g.poly(p.map(([u,v])=>pt(u,v)),{fill:c,a:o})
   function path(p:Point[],c:string,w:number){g.path(p.map(([u,v])=>pt(u,v)),c,w*s,o,true)}
   if(j%2===0){poly([[-44,-34],[-37,-104],[3,-100],[5,-34]],K)
   path([[-30,-87],[-4,-84]],B,5)}
   if(j%3!==2){g.dot(...pt(25,-58),27*s,H,o);poly([[25,-83],[32,-104],[53,-108],[42,-88]],G)}
   if(j%3===2||j%2===1){poly([[-53,-45],[-5,-89],[9,-74],[-23,-41]],P.orange);path([[-6,-78],[1,-107]],G,8)}
   path([[-51,28],[73,28],[103,-86],[140,-86]],W,8)
   poly([[-88,-50],[92,-50],[76,10],[-70,10]],col)
   for(let i=-2;i<3;i++)path([[31*i,-38],[29*i,-2]],B,5)
   for(const i of [-45,59]){g.dot(...pt(i,54),17*s,W,o);g.dot(...pt(i,54),8*s,B,o)}
 }
 function coin(x:number,y:number,s:number,c:string,v:string,o=1){
   const k=Math.max(.04,Math.abs(Math.cos(at(s,1.2)*pi)))
   const ring=(r:number,col:string)=>g.poly(Array.from({length:70},(_,i)=>[x+k*r*Math.cos(i*pi/35),y+r*Math.sin(i*pi/35)]),{fill:col,a:o})
   ring(96,c);ring(86,B);ring(82,c)
   q(v,x,y,92,0,B,at(s+.65,.55)*o)
 }
 function till(x:number,y:number,a=1){
  rectangle(x-140,y-27,280,122,C,a);rectangle(x-118,y-9,236,74,B,a);rectangle(x-48,y+6,96,10,C,a)
  g.poly([[x-132,y-42],[x-61,y-139],[x+83,y-139],[x+133,y-42]],{fill:W,a})
  for(let i=-2;i<3;i++)for(let j=0;j<3;j++)rectangle(x+i*(27+5*j)-9,y-121+24*j,22,15,i===2?H:B,a)
  rectangle(x-60,y-215,153,71,G,a);rectangle(x-60,y-156,22,30,G,a)
  for(let i=0;i<3;i++)arc(x+54-i*36,y-179,10,20,B,0,a,1,4)
 }
 function queue(y:number,n:number,o=1){till(343,y,o);for(let i=0;i<n;i++)cart(706+303*i,y,i,o)}
 if(t<58||t>=115&&t<162){
   const first=t<58
   if(first)word('Markov processes',960,216,78,0,C)
   else row(195,[['@text{new state}',0,G],['= f(@text{old state},',0],['@text{noise}',0,K],[')',0]],66)
   for(let i=0;i<4;i++){
    const x=390+380*i
    node(x,480,String(i+1),[C,K,G,V][i],first?0:0,70,first?span(50+i,53+i):span(149+i,153+i))
    if(i<3)edge(x,480,x+380,480,W,first?44.3+i*3:0,70)
   }
   if(!first){cart(631,726,0,span(134,144));till(320,788,span(134,144))
    row(729,[['X_0',147,C],['@longrightarrow',149],['X_n',151,G]],70)}
   else{word('Bernoulli',661,723,52,45.9,W,1-at(52));word('Poisson',1224,723,52,47,W,1-at(52))}
 }else if(t<115){
   // The moving closing parenthesis leaves space for the noise term.
   g.dot(406,536,44,C,1,true)
   q('@text{new state}',396,153,72,62,G)
   q('= f(',678,153,72,68)
   q('@text{old state}',927,153,72,70,C)
   q(')',1122+275*at(93),153,72,72.8)
   q(',@;@text{noise}',1242,153,72,94,K)
   line(468,528,795,470,K,82,6,1,1.8,true)
   word('velocity',641,410,51,83,K);word('position',407,650,51,84,C)
   line(822,465,1492,345,L,87,3,1,2.3)
   g.dot(1493,345,44,G,at(88.6),true)
   for(let i of [-1,1]){line(822,465,1492,345+98*i,K,99+(i+1)*4,4,1,2.2);arc(1492,345+98*i,44,44,G,101+(i+1)*4)}
 }else if(t<198){
   const o=1-at(187)
   till(343,497,o)
   for(let i=0;i<4;i++)cart(706+303*i+145*(1-at(171+i*1.42,1.6))-303*at(179,1.8),497,i,o*at(170+i*1.42)* (i?1:1-at(179,.85)))
   word('Queue',1160,248,55,173,G,o)
   word('Server',344,730,58,187,C);word('Jobs',1160,248,55,188,G)
   const f=at(187),h=at(193,1.7)+at(195.4,1.7)
   for(let i=-1;i<=1;i++){rectangle(192,444+i*104,304,91,C,f);rectangle(226,480+i*104,154,14,B,f);g.dot(438,488+i*104,11,B,f)}
   for(let i=0;i<4;i++){const u=at(188+i),a=u*(1-at(193+i*2.4,1.35))
    rectangle(588+303*(i-h)+148*(1-u),403,212,170,[K,H,G,V][i],a)}
 }else if(t<261){
   row(167,[['@mathrm{Bernoulli}(p)',208,C]],73)
   queue(463,2,1-at(207))
   const a=span(207,233)
   line(266,447,1654,447,W,207,4,a,2,true)
   for(let i=0;i<9;i++){const x=371+i*140;line(x,447,x,428,W,208+i*.45,4,a,.45)}
   cart(512,354,0,a,.72);cart(1352,354,1,span(211,233),.72)
   line(512,502,1352,502,K,214,4,a,2);for(let x of [512,1352])line(x,483,x,521,K,214,4,a)
   q('@mathrm{Geometric}(p)',960,674,67,219,K)
   coin(621,406,237,C,'H',at(233));line(760,406,1074,406,W,239,5,1,1.5,true)
   cart(1390-130*at(240,1.8),406,0,at(240),1.3);bar(960,740,270,251)
 }else if(t<327){
   till(343,502)
   cart(1278-553*at(276,3),502,0,at(275),1.3)
   q('@mathrm{Geometric}(q)',962,173,70,288,K)
   bar(962,248,260,323.6,5000,K,2.65)
   line(620,676,1238,676,G,281,5,1,2.5,true)
   word('Service time',937,749,51,283,G)
   for(let i=0;i<3;i++){
    const x=1312+33*i,y=481-41*i,o=at(305+i*.66)
    rectangle(x,y,277,121,W,o);rectangle(x+16,y+15,245,91,B,o);rectangle(x+32,y+30,115,61,[K,G,H][i],o)
    for(let j=0;j<6;j++)rectangle(x+165+j*12,y+30,5,61,W,o)
   }
   word('Coupons',1482,678,52,306)
 }else if(t<378){
   q('@mathrm{Geometric}(q)',1290,161,66,0,K)
   coin(1290,411,336,K,'q')
   word('Service',1290,645,59,0,K)
   row(775,[['q',340,K],['@quad 1-q',344,W]],60,1290)
   coin(625,411,352,C,'p',at(349));word('Arrivals',625,645,59,349,C)
   q('@mathrm{Bernoulli}(p)',625,161,66,350,C)
   q('@perp@!@!@!@perp',960,411,72,362)
   bar(625,698,116,355,360,C);bar(1290,698,116,357,361,K)
 }else if(t<440){
   word('7:00 PM',t<417?960:605,155,72,0,K)
   if(t<417){
    queue(493,3,1-at(393));queue(493,0,at(393)*(1-at(400)));queue(493,3,at(400))
    const old=1-at(399)
    row(759,[['P(@text{departure})=',386],['0',396,H]],66,960,old)
    row(759,[['P(@text{departure})=',0],['q',402,G]],66,960,at(400))
   }else{
    word('7:10 PM',1423,155,72,418,K)
    queue(527,4);line(837,155,1184,155,W,419,5,1,1.5,true)
    q('?',1423,295,94,419,G);bar(1157,692,596,424)
   }
 }else if(t<479){
   queue(493,4);word('State',960,154,72,440,C)
   bar(1157,637,596,457)
   q('X_n',914,763,68,466,G);q('=4',1066,763,68,473,K)
 }else if(t<519){
   for(let i=0;i<=10;i++){
    const x=160+160*i;node(x,545,String(i),i===10?K:C,492+i*.9,57)
    if(i>0)cart(x,283,i,1,.59)
   }
   line(1854,128,1854,701,K,484,5,1,2.1)
   q('10',960,118,68,484,K,1-at(491))
   bar(960,692,855,510.8,5000,G,2.65)
 }else if(t<617){
   const y=457
   for(let i=-1;i<=1;i++)node(960+580*i,y,t<553?['i-1','i','i+1'][i+1]:String(i+2),[K,C,G][i+1],0,88)
   edge(960,y,380,y,K,536,88);edge(960,y,1540,y,G,530,88)
   loop(960,y,C,540,88)
   if(t<553){
    cart(1364-210*at(531,2),681,1,span(530,535));cart(763-270*at(536,2),681,0,span(536,540))
    cart(1364-210*at(545,2),681,1,at(545));cart(763-270*at(545,2),681,0,at(545))
   }else{
    row(594,[['q@cdot',562,K],['(1-p)',565]],62,665)
    row(594,[['p@cdot',576,G],['(1-q)',581]],62,1255)
    row(134,[['pq+',596,G],['(1-p)',602],['(1-q)',605,K,2.4]],65)
    bar(665,658,154,567,572);bar(1255,658,154,583,588)
   }
 }else{
   const X=[186,476,765,1054,1443,1733],y=509
   X.forEach((x,k)=>{
    node(x,y,['0','1','2','3','9','10'][k],k===0||k===5?K:C,0,59)
    loop(x,y,C,k===0?638:k===5?651:0,59)
    if(k!==3&&k<5){edge(x,y,X[k+1],y,G,k===0?630:0,59,22)
     edge(X[k+1],y,x,y,K,k===4?648:0,59,22)}
   })
   q('@cdots',1250,y,70)
   q('1-p',186,291,58,638,K);q('p',331,415,58,631,G)
   q('1-q',1733,291,58,651,K);q('q',1588,600,58,648,K)
   q('pq+(1-p)(1-q)',765,115,60,0,C);line(765,193,765,343,C)
   q('q(1-p)',620,665,55,0,K);q('p(1-q)',927,298,55,0,G)
   line(620,560,620,608,K);line(925,348,925,463,G)
   bar(960,776,820,659,668,C,2.25)
 }

}
