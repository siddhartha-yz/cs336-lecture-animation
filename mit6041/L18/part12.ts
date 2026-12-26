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
 function dot(x:number,y:number,c:string,s:number,r=40,a=1){g.dot(x,y,r,c,a*at(s,.6),true)}
 function oval(x:number,y:number,w:number,h:number,c:string,s:number,u=5000,d=1.7){arc(x,y,w,h,c,s,1-at(u),d,4)}
 function classes(origin=0){
  const s=(v:number)=>origin?0:v
  for(const [x,y,p] of [[785,150,0],[1195,150,60],[989,303,62]])dot(x,y,C,s(p))
  loop(785,150,C,s(59),40,-2.36);loop(1195,150,C,s(61),40,-.8)
  for(const [x,y,u,v,p,l] of [[785,150,989,303,62,0],[989,303,1195,150,64,0],[785,150,1195,150,62,13],[1195,150,785,150,64,13]])edge(x,y,u,v,C,s(p),40,l)
  dot(780,625,G,s(67));dot(1010,520,G,s(69));dot(1190,625,G,s(70))
  edge(785,150,780,625,G,s(66),40);edge(1195,150,1190,625,G,s(68),40)
  edge(780,625,1010,520,G,s(69),40);edge(1010,520,1190,625,G,s(71),40);edge(1190,625,780,625,G,s(72),40)
  loop(1190,625,G,s(73),40,.45)
  oval(990,601,340,178,G,s(74))
  if(!origin){
    edge(780,625,1010,520,K,76,40,0,1-at(84));edge(1010,520,1190,625,K,78,40,0,1-at(84))
    edge(1190,625,780,625,K,82,40,0,1-at(86));edge(785,150,989,303,K,87,40,0,1-at(91))
    edge(1195,150,1190,625,K,91,40,0,1-at(96));oval(1190,625,54,54,K,93,96)
    line(1330,600,1435,536,W,100,4,1-at(340),2.5)
    word("Not",1592,524,57,102,W,1-at(340));word("periodic",1592,604,57,105,W,1-at(340))
  }
  edge(785,150,430,505,H,s(344),40,0,1,2.6)
  dot(430,505,H,s(347));dot(221,505,H,s(348))
  edge(430,505,221,505,H,s(349),40,16);edge(221,505,430,505,H,s(350),40,16)
  loop(221,505,H,s(351),40,1.8);oval(328,530,212,153,H,s(351.5))
  if(!origin){
   oval(328,530,224,165,K,356,358,.75);oval(990,601,351,189,K,358,361)
   oval(785,150,56,56,K,363,371)
   edge(785,150,780,625,K,367,40,0,1-at(374));edge(785,150,430,505,K,371,40,0,1-at(375))
   oval(990,601,351,189,K,376,401);oval(328,530,224,165,K,401,425)
   const a=1-at(433)
   row(385,[['@pi_j',383,G],['=@sum_k@pi_k p_{kj}',390]],48,1580,a)
   q('@sum_j @pi_j=1',1580,523,49,394,G,a)
   row(179,[['@pi_j',412,H],['=@sum_k@pi_k p_{kj}',416]],48,306,a)
   q('@sum_j @pi_j=1',306,295,49,420,H,a)
   oval(221,505,54,54,K,425,432)
   oval(785,150,0,55,K,434,456)
   edge(785,150,780,625,K,437,40,0,1-at(441));edge(785,150,430,505,K,441,40,0,1-at(446))
   q('?',330,765,60,445,H);q('?',1510,587,60,449,G)
  }
 }
 if(t<52){
  dot(670,320,C,0,71);dot(1220,320,G,0,71)
  edge(670,320,1220,320,W,24,71,30);edge(1220,320,670,320,W,26,71,30)
  loop(670,320,C,29,71,pi);loop(1220,320,G,30,71,0)
  word('Markov chains',953,134,61,29)
  for(let k=0;k<5;k++)line(400,575+k*40,775,575+k*40,C,35+k*.33,8)
  word('Phone lines',586,501,52,36,C);word('Where?',1190,625,63,41,G);word('How long?',1530,625,63,45,K)
  return
 }
 if(t<111 || (t>=338&&t<460)){classes();return}
 const lim='@lim_{n@to@infty}'
 if(t<242){
  row(134,[[lim,0],['r_{ij}(n)',116,C],['=',125],['@pi_j',127,G]],83)
  bar(715,242,104,133,138);bar(924,227,62,139,145);bar(1245,228,69,147,151)
  const x=970
  row(364,[[lim,152],['@mathrm{P}(X_n=j',155,C],['@mid X_0=i)',157,K],['=',159],['@pi_j',161,G]],68,x)
  row(560,[[lim,171],['@mathrm{P}(X_n=j)',174,C],['=',178],['@pi_j',181,G]],68,x)
  bar(1132,424,137,186,194);bar(941,616,160,190,194)
  q('X_n',422,760,74,200,C)
  q('X_i',604,760,74,203,K,1-at(234,.58));q('X_0',604,760,74,235,K)
  line(551,807,662,720,H,233,4,1-at(234),.55)
  word('approximately independent',1104,760,51,205)
  q('n@to@infty',1620,760,60,209)
  bar(917,425,144,218,224);bar(1127,425,95,225,231)
  return
 }
 if(t<338){
  row(148,[[lim,0],['@mathrm{P}(X_n=j)',0,C],['=',0],['@pi_j',0,G]],64)
  bar(1226,208,56,252,257)
  row(351,[['@pi_j',256,G],['=',262],['@sum_k',263],['@pi_k',264,C],['p_{kj}',266,K]],76,670)
  q('@sum_j@pi_j=1',1420,351,72,271,G)
  bar(1420,474,156,275,280)
  node(1215,658,'j',G,282,67,span(289,294))
  for(const [j,y] of [512,658,804].entries()){
   const s=[285,284,286][j],u=j===1?K:C
   dot(653,y,C,s,50);edge(653,y,1215,658,u,s+.65,66,0,1,1.6)
   edge(653,y,1215,658,W,323+j*1.48,66,0,1-at(329))
  }
  q('k',653,658,60,306,B);edge(1215,658,1608,658,G,287,67)
  dot(1608,658,G,287,50)
  bar(837,425,106,312,321)
  row(600,[['@pi_k',312,C],['p_{kj}',315,K]],51,897,1-at(323))
  bar(688,459,72,322,330)
  bar(684,460,285,331)
  return
 }
 const initial='X_0=1'
 function chain(){
  const left=663,right=1257,y=211
  node(left,y,'1',C,0,64,span(487,496)+span(825,832)+span(845,855))
  node(right,y,'2',G,0,64)
  edge(left,y,right,y,C,0,64,28);edge(right,y,left,y,G,0,64,28)
  loop(left,y,C,0,64,pi);loop(right,y,G,0,64,0)
  function update(x:number,y:number,s:string,u:string,e:number,c:string){
   q(s,x,y,53,0,c,1-at(e+.68,.4));line(x-48,y+23,x+48,y-23,H,e,5,1-at(e+.71,.45),.51)
   q(u,x,y,54,e+1,c)
  }
  update(391,211,'0.5','0.999',801,C);update(1529,211,'0.8','0.998',805,G)
  update(960,118,'0.5','0.001',812,C);update(960,309,'0.2','0.002',808,G)
  if(t<727){
   q('@pi_1=@dfrac{2}{7}',292,352,48,478,C);q('@pi_2=@dfrac{5}{7}',1628,352,48,481,G)
  }
 }
 chain()
 if(t<484){
  row(579,[['@pi_1',463,C],['+',466],['@pi_2',467,G],['=1',475]],73)
  row(749,[['0.5@,@pi_1',475,C],['=',476],['0.2@,@pi_2',477,G]],67)
  return
 }
 if(t<610){
  row(458,[['@mathrm{P}(X_1=1,',489,C],['X_{100}=1',491,C],['@mid X_0=1',496,K,2.54],[')',493]],61)
  row(595,[['=',502],['@mathrm{P}(X_1=1',505,C,2.45],['@mid X_0=1)@, @cdot',509,K,2.45],['@mathrm{P}(X_{100}=1',516,C,2.52],['@mid X_1=1',520,C,2.56],[', X_0=1',525,K,2.5],[')',528]],52)
  line(1360,628,1564,555,H,559,6,1,1.1)
  q('=p_{11}@,@cdot',632,755,66,535,C)
  q('r_{11}(99)',873,755,66,563,W,1,2.54)
  bar(617,820,81,581,585);bar(870,820,145,587,600)
  row(755,[['@approx',598],['p_{11}',600,C],['@pi_1',603,K]],68,1305)
  return
 }
 if(t<678){
  row(464,[['@mathrm{P}(X_{100}=1,',0,C],['X_{101}=2',611,G],['@mid X_0=1)',616,K]],64)
  q('=',590,615,70,624)
  q('p_{11}',744,615,68,625,C,1-at(630,.5))
  line(653,661,835,575,H,629,5,1-at(630),.65)
  q('r_{11}',744,615,68,631,C,1,2.5);q('(100)',900,615,68,633.5)
  q('@cdot@,p_{12}',1103,615,68,647,G)
  row(770,[['@approx',651],['@pi_1',655,C],['p_{12}',657,G,2.48]],70)
  return
 }
 if(t<727){
  row(461,[['@mathrm{P}(X_{100}=1,',680,C,2.4],['X_{200}=1',686,C,2.42],['@mid X_0=1)',689,K]],63)
  row(617,[['=',692],['r_{11}(100)',694,C,2.5],['@cdot',698],['r_{11}(100)',702,C,2.37]],70)
  row(772,[['@approx',707],['@pi_1',709,C],['@cdot',710],['@pi_1',711,C,2.38]],72)
  return
 }
 if(t<821){
  row(493,[['r_{11}(n)',0,C],['@approx',0],['@pi_1',0,K]],75,960,1-at(797))
  q('n=99,@,100',960,651,64,728,W,1-at(760))
  word('Mixing',960,787,55,755,K,1-at(760))
  row(641,[['2@to1',762,G],[':@quad 5',765]],60,646,1-at(797))
  row(641,[['1@to2',768,C],[':@quad 2',771]],60,1274,1-at(797))
  line(532,760,1388,760,W,775,3,1-at(796),4.2)
  for(let k=0;k<=10;k++)line(532+85.6*k,742,532+85.6*k,777,k===10?K:W,776+k*.51,3,1-at(796),.4)
  q("100",1388,819,51,783,K,1-at(796))
  bar(948,557,225,790,795)
  return
 }
 row(474,[[initial,821,C],['@qquad p_{12}=',825],['@dfrac{1}{1000}',828,K]],61)
 row(640,[['1@to 2',831,C],[':@qquad 1000',834,K]],62)
 q('n=100',960,785,58,849,W,1-at(867))
 q('r_{11}(99)@approx @pi_1',960,785,60,868,W,1-at(876))
 line(993,824,1079,738,H,871,6,1-at(876))
 q('n@sim 10{,}000',960,785,62,879,K)
 bar(960,846,184,894)

}
