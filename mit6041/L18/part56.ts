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
 function outline(points:Point[],s:number,d:number,a=1,c:string=W){
  const p=at(s,d)
  if(p*a<=0)return
  const z=p*(points.length-1),k=Math.min(points.length-2,Math.floor(z)),v=z-k
  g.path([...points.slice(0,k+1),[mix(points[k][0],points[k+1][0],v),mix(points[k][1],points[k+1][1],v)]],c,5,a,true)
 }
 function later(x:number,y:number,u:number,v:number,s:number,c:string,a=1){
  const p=at(s,2.34)
  if(a*p<=0)return
  const h=Math.hypot(u-x,v-y),dx=(u-x)/h,dy=(v-y)/h
  const points:Point[]=Array.from({length:151},(_,i)=>{
   const k=i/150,dist=68+(h-136)*k,z=12*Math.sin(12*pi*k)
   return [x+dist*dx-z*dy,y+dist*dy+z*dx]
  })
  outline(points,s,2.34,a,c)
 }
 function graph(){
  const single=t>=2532,r=57
  const x1=277,y1=686,x2=680,y2=686,x3=277,y3=300,x4=948,y4=348,x5=655,y5=132
  const focus=span(2087,2097)+span(2152,2161)+span(2545,2556)+span(2729,2742)
  node(x1,y1,'1',C,0,r,span(2349,2352))
  node(x2,y2,'2',C,0,r,span(2103,2109)+span(2349,2353))
  node(x3,y3,'3',C,0,r,span(2110,2117)+span(2351,2354))
  node(x4,y4,'4',G,0,r,focus)
  edge(x1,y1,x2,y2,C,0,r,20);q('0.6',479,609,51,0,C)
  edge(x2,y2,x1,y1,C,0,r,20);q('0.8',479,756,51,0,C)
  edge(x1,y1,x3,y3,C,0,r,20);q('0.4',186,496,51,0,C)
  edge(x3,y3,x1,y1,C,0,r,20);q('0.5',370,496,51,0,C)
  edge(x3,y3,x2,y2,C,0,r);q(single?'0.5':'0.3',540,472,51,0,C)
  edge(x2,y2,x4,y4,G,0,r);q('0.2',868,559,51,0,G)
  loop(x4,y4,G,0,r,-pi/2);q('1',950,155,55,0,G)
  if(!single){
   node(x5,y5,'5',H,0,r,span(2162,2171));edge(x3,y3,x5,y5,H,0,r);q('0.2',417,154,51,0,H)
   loop(x5,y5,H,0,r,0);q('1',823,132,53,0,H)
  }
  outline([[153,214],[277,195],[342,198],[810,662],[781,769],[743,812],[220,812],[100,750],[100,289],[153,214]],2062,5.9,.93,L)
  q('T',158,183,58,2066,W)
  edge(x2,y2,x4,y4,K,2104,r,0,1-at(2109))
  edge(x3,y3,x5,y5,K,2110,r,0,1-at(2118))
 }
 if(t<2058){
  classes(1)
  oval(785,150,57,57,K,2047)
  q('?',328,780,70,2052,H);q('?',1521,589,70,2055,G)
  return
 }
 const center=1460
 if(t<2172){
  graph()
  word('Absorption',center,159,61,2129)
  q('a_i',center,296,79,2134,K)
  q('@mathrm{P}(@lim_n X_n=4@mid X_0=i)',center,434,52,2140,G)
  row(600,[['a_4',2153,G],['=1',2159]],69,center)
  row(758,[['a_5',2164,H],['=0',2169]],69,center)
  return
 }
 if(t<2308){
  node(406,361,'2',C,0,73)
  oval(406,361,88,88,K,2176,2186,2.75)
  node(970,165,'4',G,2187);edge(406,361,970,165,G,2185,72,0,1,2.3)
  q('0.2',657,203,63,2192,G)
  node(970,505,'1',C,2198);edge(406,361,970,505,C,2196,72,0,1,2.3)
  q('0.8',659,509,63,2203.5,C,1,2.51)
  oval(970,165,80,80,K,2207,2211)
  oval(970,505,80,80,K,2212,2218)
  later(970,505,1517,300,2219,G);node(1517,300,'4',G,2221)
  later(970,505,1517,646,2224,H);node(1517,646,'5',H,2226)
  q('a_1',1221,307,74,2236,G,1,2.53)
  oval(1517,300,80,80,K,2230,2240)
  oval(970,165,84,84,K,2254,2266)
  edge(406,361,970,505,K,2258,72,0,1-at(2266))
  later(970,505,1517,300,2261,K,1-at(2266))
  // End of the original four-term row. Keep its centering and split
  // the last handwritten mark into the multiplication dot and a_1.
  const gap=17, tail=texBounds(tx('@,@cdot a_1'),0,0,73,'left')[2]
  const left=960+(4*gap+['a_2','=','0.2+','0.8'].reduce((w,r)=>w+texBounds(r,0,0,73,'left')[2],0)-tail)/2
  row(773,[['a_2',2279,K,2.44],['=',2282],['0.2+',2284,G,2.48],['0.8',2290,C,2.55]],73,960-(tail+gap)/2)
  q('@cdot',left+.167*73,773-.1045*73,73,2293.42,G,1,.28,'left')
  q('a_1',left+.445*73,773,73,2294.44,G,1,1.55,'left')
  return
 }
 if(t<2392){
  graph()
  row(174,[['a_2',0,K],['=',0],['0.2+',0,G],['0.8',0,C],['@,@cdot a_1',0,G]],63,center)
  row(376,[['a_i',2314,K],['=',2318],['@sum_j',2320],['p_{ij}',2323,C],['a_j',2324.08,G]],72,center)
  bar(1457,473,212,2334,2343)
  q('i@in T',center,535,56,2344,W)
  q('a_1,@ a_2,@ a_3',center,642,63,2349,C)
  word('Unique solution',center,747,59,2369,G)
  return
 }
 if(t<2493){
  const f=at(2402,2.2),h=at(2448,2.32),j=at(2463,2.52)
  dot(785,150,C,0)
  dot(1195,150,C,0);dot(989,303,C,0)
  loop(785,150,C,0,40,-2.36);loop(1195,150,C,0,40,-.8)
  for(const [x,y,u,v,l] of [[785,150,989,303,0],[989,303,1195,150,0],[785,150,1195,150,13],[1195,150,785,150,13]])edge(x,y,u,v,C,0,40,l)
  const lx=336,ly=526
  node(lx,ly,'5',H,0,66,0,1-f)
  node(990,601,'4',G,0,66,0,1-f)
  edge(785,150,lx,ly,H,0,65,0,1-f)
  edge(1195,150,990,601,G,0,65,0,1-f)
  dot(430,505,H,0,40,f*(1-h));dot(221,505,H,0,40,f*(1-h))
  edge(430,505,221,505,H,0,40,16,f*(1-h));edge(221,505,430,505,H,0,40,16,f*(1-h))
  dot(780,625,G,0,40,f*(1-j));dot(1010,520,G,0,40,f*(1-j));dot(1190,625,G,0,40,f*(1-j))
  edge(780,625,1010,520,G,0,40,0,f*(1-j));edge(1010,520,1190,625,G,0,40,0,f*(1-j));edge(1190,625,780,625,G,0,40,0,f*(1-j))
  loop(1190,625,G,0,40,.45,f*(1-j))
  edge(1195,150,1190,625,G,0,40,0,f*(1-j))
  oval(990,601,340,178,G,2407,2464,3)
  oval(328,530,212,153,H,2411,2449,3)
  edge(785,150,221,505,H,2424,40,0,1-h,2)
  edge(785,150,430,505,H,2426,40,0,1-h,2)
  q('0.1',426,263,60,2428,H,1-h)
  q('0.2',634,395,60,2430.5,H,1-h,2.43)
  row(785,[['0.1+',2436,H],['0.2',2437,H],['=0.3',2440,K]],60,361,1-at(2458))
  dot(328,530,H,0,83,h);edge(785,150,328,530,H,2450,81)
  q('0.3',462,290,66,2452,K)
  dot(990,601,G,0,83,j);edge(1195,150,990,601,G,2465,81)
  q('a_i=@sum_j p_{ij}a_j',1537,490,61,2482,W)
  return
 }
 if(t<2585){
  graph()
  if(t<2532){
   q('a_i',center,201,76,0,G)
   q('1-a_i',center,352,76,2503,H)
   word('How long?',center,576,70,2508,K)
   word('Absorption',center,729,55,2519,W)
  }else{
   word('Absorption',center,203,66,0,G)
   word('How long?',center,376,61,2557,W)
   q('@mu',center,560,79,2564,K,1-at(2573,.44))
   q('@mu_i',center,560,79,2574,K)
  }
  return
 }
 if(t<2721){
  node(424,370,'1',C,0)
  q('@mu_1',233,370,76,2603,K)
  oval(424,370,79,79,K,2595,2601,2.21)
  edge(424,370,996,174,C,2611,64,0,1,2.44)
  node(996,174,'2',C,2614);q('0.6',668,199,60,2618,C)
  edge(424,370,996,550,C,2615,64,0,1,2.4)
  node(996,550,'3',C,2617);q('0.4',691,537,60,2622,C,1,2.44)
  later(996,174,1573,174,2627,G);node(1573,174,'4',G,2630)
  q('@mu_2',1279,89,65,2641,G,1,2.5)
  later(996,550,1573,550,2650,G);node(1573,550,'4',G,2653)
  q('@mu_3',1279,463,65,2656,G,1,2.5)
  row(760,[['0.6',2672,C],['@mu_2',2678,G],['+',2681],['0.4',2682,C],['@mu_3',2686,G],['+1',2712,K],['=@mu_1',2716,K,2.44]],75)
  bar(751,842,284,2689,2695)
  edge(424,370,996,174,K,2695,64,0,1-at(2707))
  edge(424,370,996,550,K,2696,64,0,1-at(2707))
  bar(751,842,284,2708,2712)
  return
 }
 if(t<2777){
  graph()
  row(181,[['@mu_1=',0,K],['1+',0],['0.6@mu_2+',0,C],['0.4@mu_3',0,C]],57,center)
  row(371,[['@mu_4',2731,G],['=0',2738]],66,center)
  row(571,[['@mu_i=',2744,K],['1+',2745],['@sum_j p_{ij}@mu_j',2746,C]],62,center)
  q('i@ne 4',center,694,48,2749,W)
  word('Unique solution',center,811,54,2765,G)
  return
 }
 const x=432,z=918,top=189,bottom=564,m=(top+bottom)/2,R=56
 if(t<3020){
  dot(x,m,C,0,R)
  dot(z,top,G,2779,R);dot(z,bottom,C,2781,R)
  loop(x,m,C,2777,R,pi)
  edge(x,m,z,top,G,2779,R,19)
  edge(z,top,x,m,C,2781,R,19,1-at(2949,.86))
  edge(z,top,z,bottom,C,2781,R,0,1-at(2950,.86))
  edge(z,bottom,x,m,C,2782,R)
  if(t<2881){
   const a=1-at(2844,2.94),u=1502
   dot(u,top,H,2785,R,a);dot(u,bottom,H,2790,R,a)
   edge(z,top,u,top,H,2784,R,0,a,2.18)
   edge(z,bottom,u,bottom,H,2788,R,0,a,2.4)
   loop(u,top,H,2787,R,0,a);loop(u,bottom,H,2791,R,0,a)
   edge(z,top,u,bottom,H,2792,R,0,a,2)
   oval(u,m,213,334,K,2811,2844,2.25)
   edge(z,top,u,top,K,2832,R,0,a);edge(z,top,u,bottom,K,2836,R,0,a)
   oval(u,m,146,312,H,2845,5000,3.42)
   line(982,top,1371,top,H,2848,5,1,2,true)
   line(982,bottom,1371,bottom,H,2849,5,1,2,true)
   q('i',z,top,61,2832,B,1-at(2880,.68));q('j',u,top,61,2833,B,a);q('k',u,bottom,61,2835,B,a)
   q('p_{ij}+p_{ik}',1176,97,53,2851,K)
   word('Absorption',u,790,55,2805,H)
  }else{
   q('i',x,m,67,2906,B);q('s',z,top,70,2910,B)
   oval(z,top,73,73,K,2926,2942)
   loop(z,top,G,2951,R,0,1,2.4)
   row(772,[['t_i',2936,C],['=@mathrm{E}[',2938],['@min@{n@geq0:X_n=s@}',2940,G],['@mid X_0=i]',2942,C]],57)
   q('t_s=0',1446,303,71,2993,G)
   q('i@ne s',1450,638,49,3000,W)
   row(512,[['t_i=',2998,C],['1+',3001],['@sum_j p_{ij}',3004],['t_j',3005.19,G]],63,1446)
  }
  return
 }
 row(144,[['t_i',0,C],['=@mathrm{E}[',0],['@min@{n@geq0:X_n=s@}',0,G],['@mid X_0=i]',0,C]],61)
 q('t_s=0',495,324,69,0,G)
 q('t_i=1+@sum_j p_{ij}t_j,@quad i@ne s',1190,324,60,0,C)
 row(546,[['t_s^*',3023,K],['=@mathrm{E}[',3026],['@min@{n@geq1:X_n=s@}',3032,K,2.56],['@mid X_0=s]',3035,G]],61)
 bar(896,618,96,3038,3046)
 bar(896,216,96,3042,3046,G)
 q('t_s^*@ne0',500,746,67,3049,K)
 row(746,[['t_s^*=',3058,K],['1+',3062],['@sum_j p_{sj}',3066],['t_j',3067.19,C]],63,1204)
 bar(997,427,125,3078,3086,G)
 bar(1112,849,125,3081,3086,K)
 bar(1212,427,178,3094,3104,G)
 bar(1250,849,175,3096,3104,K)

}
