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
 const frac=(n:number,d=7)=>'@frac{'+n+'}{'+d+'}'
 function two(y:number){
   const x=573,u=1347,r=64
   node(x,y,'1',C,0,r,span(1856,1866)+span(1889,1902)+span(2022,2031)+span(2393,2398))
   node(u,y,'2',G,0,r,span(1871,1881)+span(2056,2064)+span(2381,2393)+span(2404,2413))
   loop(x,y,C,0,r);loop(u,y,G,0,r)
   edge(x,y,u,y,G,0,r,21);edge(u,y,x,y,C,0,r,21)
   q('0.5',403,y-87,58,0,C);q('0.8',1517,y-87,58,0,G)
   q('0.5',960,y-89,58,0,G);q('0.2',960,y+91,58,0,C)
   loop(x,y,K,1895,r,-pi/2,span(1895,1903),1.45,7)
   for(let s of [2030,2034,2394])loop(x,y,K,s,r,-pi/2,span(s,s+3.2),2.2,7)
   for(let s of [2382,2387])loop(u,y,K,s,r,-pi/2,span(s,s+4.2),2.2,7)
   for(let s of [1877,1948,2063,2077,2400])edge(u,y,x,y,K,s,r,21,span(s,s+4),1.95,7)
   for(let s of [1954,2052,2396])edge(x,y,u,y,K,s,r,21,span(s,s+4),1.95,7)
 }
 function table(){
   const cols=[399,586,797,1136,1514],labels=['0','1','2','100','101'],Y=[323,453,583,713]
   Y.forEach((y,k)=>q('r_{'+['11','12','21','22'][k]+'}(n)',177,y,53,1964+k*.72,k%2?G:C))
   cols.forEach((x,j)=>q('n='+labels[j],x,194,49,1964+j*.75))
   line(97,246,1724,246,L,0,2);line(284,157,284,775,L,0,2)
   line(97,518,1724,518,P.axis,1966,2)
   for(let j=0;j<2;j++)for(let k=0;k<4;k++){
    const s=[[1970,1973,1977,1981],[1988,1994,1999,2005]][j][k]
    q([['1','0','0','1'],['0.5','0.5','0.2','0.8']][j][k],cols[j],Y[k],56,s,k%2?G:C)
   }
   q('0.35',797,323,55,2090,K);q('0.65',797,453,55,2096,K,1,2.42)
   line(907,323,975,323,L,2111,3,1,1.25,true)
   for(let j=0;j<2;j++)Y.forEach((y,k)=>{
     const s=[[2119,2182,2219,2225],[2139,2187,2221,2226]][j][k]
     q('@approx'+frac(k%2?5:2),cols[3+j],y,48,s,k%2?G:C)
   })
   for(const [j,k,s,e] of [[1,0,2038,2046],[1,1,2058,2070],[2,0,2103,2107],[2,1,2106,2111],[3,0,2125,2138],[4,0,2194,2203],[3,2,2228,2233],[4,2,2237,2244],[0,0,2256,2264],[0,2,2266,2275],[3,1,2294,2302],[4,1,2294,2302]]){
    bar(cols[j],Y[k]+58,j>2?90:48,s,e)
   }
   if(t<2142){
     row(88,[['0.5@cdot',2038,C],['0.5+',2043,C],['0.5@cdot',2067,G],['0.2',2069,C],['=0.35',2090,K]],52,960,span(2038,2100))
   }
 }
 function steady(y:number){
   const x=364,width=1192,v=width*2/7
   rectangle(x,y,width,39,G);rectangle(x,y,v,39,C)
   q(frac(2),x+v/2,y+131,64,0,C)
   q(frac(5),x+(width+v)/2,y+131,64,0,G)
 }
 function want(y:number){
   row(y,[['r_{ij}(n)',0,C],['@xrightarrow[n@to@infty]{}',2474],['@pi_j',2482,K],['@;?',2485]],78)
 }
 if(t<1964){
   two(266)
   row(543,[['r_{11}',1856,C,2.25],['(n)=',1859,C,2.28],['r_{12}(n-1)@cdot',1871,G],['0.2+',1885,C],['r_{11}(n-1)@cdot',1890,C],['0.5',1900,K,2.3]],63)
   row(749,[['r_{12}(n)',1911,G],['=',1921],['1-',1927],['r_{11}(n)',1930.4,C,2.35]],65)
   bar(743,611,165,1879,1885)
   bar(482,609,108,1905,1910,C)
   bar(960,830,290,1942,1948,G)
 }else if(t<2310&&!(t>=2142&&t<2190)){
   table()
   if(t<2021)bar(588,773,70,2014,2020)
   if(t<2101&&t>=2021){
    bar(797,233,72,2022,2089,K,2)
    node(1174,628,'1',C,0,52)
    node(1500,628,'2',G,0,52)
    loop(1174,628,C,0,52,pi/2)
    for(let s of [2030,2034.6])loop(1174,628,K,s,52,pi/2,span(s,s+3.13),2.5,6)
    edge(1174,628,1500,628,G,2052,52,18)
    edge(1500,628,1174,628,C,2063,52,18)
   }
   if(t>=2101&&t<2142){
    bar(1514,233,89,2129,2139,K,2.6)
   }
 }else if(t<2190){
   two(251)
   row(495,[['r_{11}(n)=',0,C],['r_{11}(n-1)@cdot',0,C],['0.5+',0],['r_{12}(n-1)@cdot',0,G],['0.2',0]],56)
   row(696,[[frac(2)+'@cdot',2142,C],[frac(1,2)+'+',2145], [frac(5)+'@cdot',2150,G],[frac(1,5),2159.5,W,2.45],['=',2163], [frac(2),2164,K,2.25]],68)
   bar(960,835,431,2171,2180)
   q('r_{12}(n)@approx'+frac(5),1615,695,53,2182,G)
 }else if(t<2447){
   two(275)
   steady(590)
   row(470,[['X_n',2327,K]],55,960,span(2327,2344))
   bar(534,813,88,2353,2360,C);bar(1131,813,88,2411,2418,G)
   bar(534,813,88,2415,2421,C)
   edge(573,275,1347,275,K,2324,64,21,span(2324,2329),2,7)
   edge(1347,275,573,275,K,2330,64,21,span(2330,2336),2,7)
 }else if(t<2524){
   want(261);steady(556)
   bar(738,375,110,2460,2471,C);bar(1159,375,64,2488,2500,K)
 }else if(t<2645){
   const y=415
   want(120)
   const steps=[2569,2573,2577,2587.9,2589,2590,2591,2607,2614,2617]
   for(let j=0;j<3;j++){
     const x=333+627*j
     const f=steps.reduce((a,s,k)=>a+(k%2!==j%2?span(s,steps[k+1]??2637,.45):0),0)
     node(x,y,String(j+1),j===1?C:G,0,74,f)
     if(j!==1){
       edge(960,y,x,y,G,0,74,j===0?-23:23)
       edge(x,y,960,y,C,0,74,j===0?-23:23)
       q('0.5',(960+x)/2,y-108,63,0,G)
       q('1',(960+x)/2,y+102,63,0,C)
     }
   }
   row(714,[['r_{22}(2n+1)=',2608],['0',2619,G]],64,544)
   row(714,[['r_{22}(2n)=',2595],['1',2604,C]],64,1386)
   bar(544,793,220,2620,2626,G);bar(1386,793,201,2627,2635,C)
 }else if(t<2825){
   const y=302,x=[304,726,1148,1570]
   x.forEach((u,i)=>{
    node(u,y,String(i+1),[C,K,G,G][i],0,67,[span(2671,2680),span(2760,2788),span(2686,2691),span(2692,2697)][i])
    loop(u,y,[C,K,G,G][i],0,67,[-pi,-pi/2,-pi/2,0][i])
   })
   edge(726,y,304,y,C,0,67);edge(726,y,1148,y,G,0,67)
   edge(1148,y,1570,y,G,0,67,22);edge(1570,y,1148,y,G,0,67,22)
   q('0.3',514,219,56,0,C);q('0.3',936,219,56,0,G);q('0.4',878,152,56,0,K)
   row(523,[['r_{11}(n)=',2676,C],['1',2680], [',@quad @forall n',2683]],57,960)
   row(640,[['r_{31}(n)=',2698,G,2.25],['0',2701,W,2.26], [',@quad @forall n',2704,W,2.37]],57,960)
   row(780,[['r_{21}(n)',2762,K],['@xrightarrow[n@to@infty]{}',2797], [frac(1,2),2803,W,2.32]],55,960)
   bar(960,577,221,2717,2724,C);bar(960,692,221,2727,2734,G)
   for(let z of [0,2])edge(726,y,x[z],y,W,2787+2*z,67,0,span(2787+2*z,2799),1.8,6)
 }else if(t<2850){
   want(183)
   row(466,[['r_{11}(n)=',0,C],['1',0], [',@quad @forall n',0]],60,960)
   row(636,[['r_{31}(n)=',0,G],['0',0], [',@quad @forall n',0]],60,960)
   bar(960,319,349,2828,2837);bar(960,718,259,2839,2848)
 }else{
   const pos:Point[]=[[539,537],[922,537],[539,223],[922,223],[179,370],[1293,370],[1649,370],[1649,653]],r=52
   ;[1,2,3,4,5,6,7,8].forEach(j=>{
    const [x,y]=pos[j-1],s=[2974,2978,2980.8,2970,2917,2911,2912,2905][j-1]
    const k=j<5?V:C
    const f=[span(2955,2959),span(2972,2975),0,span(2963,2972),span(2959,2963),span(2896,2904),span(2889,2895),span(2873,2889)+span(2905,2910)][j-1]
    node(x,y,String(j),k,0,r,f)
    q(j<5?'T':'R',x+(j>4?(j===5?-87:j===6?0:91):0),y+(j<5?(j===1||j===2?110:-112):j===6?106:0),56,s,j<5?H:G)
   })
   function link(j:number,k:number,a=1,s=0,c:string=W,st=4){
    edge(...pos[j-1],...pos[k-1],c,s,r,([15,26,34].includes(j*10+k)?0:17),a,1.5,st)
   }
   for(let [j,k] of [[1,2],[1,3],[2,4],[6,7],[7,8]]){link(j,k);link(k,j)}
   link(3,4);link(1,5);link(2,6)
   for(let j of [5,6,7,8])loop(...pos[j-1],C,0,r,j===8?pi:-pi/2)
   for(let [j,k,s] of [[8,7,2884],[7,6,2886],[6,7,2892],[7,8,2898],[1,5,2958],[4,2,2971],[2,6,2973],[1,3,2994],[3,4,2996],[4,2,2998],[2,6,3000],[1,5,3000],[2,6,3041],[1,5,3041]])link(j,k,span(s,s+4),s,K,7)
   loop(...pos[4],K,2917,r,-pi/2,span(2917,2923),2,7)
   word('Recurrent',956,794,59,2854,G,1-at(2925))
   word('Transient',956,794,59,2926,H,1-at(3006))
   row(796,[['P(X_n=i)',3013,V],['@longrightarrow 0',3016]],55,960,span(3013,3074))
   arc(179,323,129,220,G,3076,1,2.38)
   arc(1502,452,335,355,G,3084,1,3.2)
 }

}
