import {Stage,Clock,PALETTE as P,mix,clamp,type Point} from '../../studio/core';
import {kit} from './part12';
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:F,pink:H}=P
const R=String.raw,ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`
const X=ink('X',C),Y=ink('Y',G),E=R`\mathrm{E}`,m=E+'['+X+']'
const a1=ink('A_1',C),a2=ink('A_2',K),a3=ink('A_3',G)
const prob=R`P(B)=\sum_i P(A_i)\,P(B\mid A_i)`
const total=R`${m}=\sum_i P(A_i)\,${E}[X\mid A_i]`
const tail=R`${E}[${X}\mid X>1]`
const joint=R`p_{X,Y}(x,y)`, cond=R`p_{X\mid Y}(x\mid y)`
export function paint(g:Stage,b:Clock,id:string){
 const {at,span,M,T,line,bar,ellipse,under,flip}=kit(g,b)
 const j=Number(id.slice(3,5))
 if(id.startsWith('a5')){
  if(j<=4){
   const opening=1-at(2081)
   M(R`p_{X-2\mid X>2}(k)=p_X(k)`,960,294,69,0,1,C,opening)
   M(m,960,519,75,2071,1.12,K,opening)
   const a=at(2081.33)
   // Three disjoint pieces of the plane; the same ellipse B crosses each.
   const border:Point[]=[[98,204],[722,204],[722,636],[98,636],[98,204]]
   g.path(border,W,4,a,true)
   const left:Point[]=[[98,204],[457,204],[497,423],[98,503]]
   g.poly(left,{fill:C,a:.56*at(2084.7,.95)})
   g.poly([[497,423],[497,636],[98,636],[98,503]],{fill:K,a:.51*at(2085.58,.96)})
   g.poly([[457,204],[722,204],[722,636],[497,636],[497,423]],{fill:G,a:.56*at(2086.66,.94)})
   line(98,503,497,423,2085,W,3);line(457,204,497,423,2085.6,W,3);line(497,423,497,636,2086.2,W,3)
   M('A_1',167,272,56,2085,.82);M('A_2',167,566,56,2086,.82);M('A_3',658,558,56,2087,.82)
   ellipse(438,386,212,146,W,at(2090,1.34))
   ellipse(438,386,211,145,W,.13*at(2090,1.34),true)
   M('B',575,343,58,2091,.7,W,1-at(2129))
   M('X=x',562,344,48,2130,1.4)
   M(prob,1318,169,57,2098,2.51)
   under(1276,251,181,2106,2111)
   M(R`p_X(x)=\sum_i P(A_i)\,p_{X\mid A_i}(x)`,1318,364,57,2124,2.4)
   M(R`\sum_x x\,p_X(x)`,971,557,54,2168.3,2.44)
   M(R`=\sum_i P(A_i)\sum_x x\,p_{X\mid A_i}(x)`,1465,557,49,2171,2.43)
   under(1505,633,526,2188,2199)
   M(total,1318,754,59,2200.42,2.51,K)
   under(1280,844,168,2225.3,2228.6)
   return
  }
  if(j<=6){
   M(total,958,104,63)
   flip(267,369,66,2247.45,'H',G)
   flip(267,606,66,2251.51,'T',K)
   M(R`${a1}=\{X=1\}`,589,368,64,2248.3,1.53)
   M(R`${a2}=\{X>1\}`,589,606,64,2252,1.79)
   M(R`${m}=P(X=1)\,${E}[X\mid X=1]`,1311,368,61,2256,2.45)
   M(R`+P(X>1)\,${tail}`,1414,606,61,2257.92,2.47)
   under(1578,429,303,2266.77,2276.6)
   M(R`p\cdot1`,1473,480,65,2286.85,2.46,C)
   M('1-p',1192,746,67,2295.37,2.4,K)
   under(1587,669,284,2304,2311,H)
   return
  }
  if(j<=9){
   M('X>1',308,166,55,0,1,K)
   flip(310,315,62,0,'T',K)
   const old=1-at(2314.1)
   M(tail,1124,394,81,0,1,H,old)
   // Preserve the lecturer's actual correction: he erases the condition on the left.
   M(R`${E}[${X}\mid X`,574,220,66,2315.12,1.85)
   M(R`>1]`,796,220,66,2317.42,1.25,W,1-at(2323.2))
   M(R`=${E}[X-1\mid X`,1187,220,70,2319.2,2.51)
   M(R`-1>0]`,833,220,62,2324.16,2.38,W,1-at(2338.6,1.3))
   M(R`-1>0]`,833,220,62,2346.22,2.48)
   M(R`-1>0]`,1548,220,70,2349.46,2.5)
   M('+1',1758,220,70,2353.71,1.75,K)
   const c=at(2363.73,2.52)
   g.bezier([1018,304],[1050,399],[1322,320],[1346,391],C,{st:4,a:c,t:c,main:true})
   g.bezier([1346,391],[1394,318],[1621,399],[1653,304],C,{st:4,a:at(2366.25),t:at(2366.25,2.2),main:true})
   M(m,1318,471,78,2395.25,2.26,C)
   M('+1',1512,471,77,2400.27,1.53,K)
   M(R`${tail}=${m}+1`,960,745,70,2416.1,2.5)
   return
  }
  M(R`${m}=p\cdot1+(1-p)\,${tail}`,960,145,73)
  under(1375,225,365,2432,2444,H)
  M(R`=p+(1-p)`,913,323,69,2439,2.31,H)
  M(R`\big(${m}+1\big)`,1334,323,69,2442.55,2.47,H)
  M(R`=1+(1-p)${m}`,988,476,70,2458.76,2.29)
  M(R`p\,${m}=1`,883,614,67,2465.3,1.68)
  M(R`${m}=\frac1p`,960,767,71,2468.03,2.26,K)
  const done=at(2507,1.58)
  flip(291,443,70,2515.55,'T',K)
  line(382,557,382,342,2521,G,4,1.6)
  M('1',292,617,72,2525.6,.7,K)
  M(m,536,447,62,2528.37,1.15,C)
  return
 }
 if(j<=2){
  const start=1-at(2561.2)
  M(R`${m}=\frac1p`,960,412,89,0,1,K,start)
  // One measurement tape and one dial: two coordinates of the same observation.
  line(421,249,421,589,2561,C,7,1.46)
  for(let i=0;i<=10;i++)line(421,249+i*34,421+(i%5?33:73),249+i*34,2561.34+i*.1,C,4,.34)
  T('Height',461,155,2561.45,58,C)
  T('Weight',1458,155,2563.42,58,G)
  ellipse(1458,411,157,157,G,at(2563.6))
  for(let i=-4;i<=4;i++)line(1458+122*Math.sin(i*.42),411-122*Math.cos(i*.42),1458+152*Math.sin(i*.42),411-152*Math.cos(i*.42),2564.1,G,4,.42)
  line(1458,411,1510,310,2564.6,K,5,.72,1,true)
  g.dot(1458,411,12,K,at(2564.61),true)
  M(R`p_{${X}}(x)`,461,706,70,2566,1.28)
  M(R`p_{${Y}}(y)`,1458,706,70,2572,1.42)
  line(608,407,1270,407,2580.4,L,4,1.5,1-at(2600))
  M('?',936,329,74,2581,1,K,1-at(2599))
  M(R`(${X},${Y})`,949,326,79,2606,1.66)
  M('P('+X+'=x,'+Y+'=y)',949,458,62,2627,2.38)
  M('='+joint,949,607,69,2634.27,1.85,K)
  return
 }
 // Transcription of the projected joint table: y runs upwards, x runs right.
 const grid=[[0,1,0,0],[0,1,3,1],[2,4,1,2],[1,2,2,0]]
 const u=175,y=145,n=148
 const a=span(2670,2688),column=span(2726,2796),row=at(2826,2)
 const drop=1-at(2796)
 for(let i=0;i<4;i++)for(let k=0;k<4;k++){
  const cx=u+n*(i+.5),cy=y+n*(3.5-k),h=grid[k][i]
  bar(cx,cy+n/2,n,n,C,.29)
  if(h)bar(cx,cy+n/2,n,n,C,h*.13)
  if(i===1&&k===2)bar(cx,cy+n/2,n,n,K,.59*a)
  if(i===2)bar(cx,cy+n/2,n,n,C,.44*column)
  if(k===1)bar(cx,cy+n/2,n,n,F,.55*row)
  if(h)M(R`\tfrac{${h}}{20}`,cx,cy,55,0,1,W)
 }
 for(let i=0;i<=4;i++){
  line(u+i*n,y,u+i*n,y+4*n,0,P.lightCyan,3)
  line(u,y+i*n,u+4*n,y+i*n,0,P.lightCyan,3)
  if(i<4){
   M(''+(i+1),u+(i+.5)*n,786,52,0,1,C)
   M(''+(i+1),126,y+(3.5-i)*n,52,0,1,G)
  }
 }
 M('x',837,736,63,0,1,C)
 M('y',174,77,63,0,1,G)
 M(joint+'=P('+X+'=x,'+Y+'=y)',1318,134,61)
 M('p_{X,Y}(2,3)',1233,289,63,2669,2.5,K,1-at(2785))
 M(R`=\tfrac4{20}`,1478,289,63,2680.92,2.39,K,1-at(2785))
 M(R`\sum_x\sum_y p_{X,Y}(x,y)=1`,1318,466,62,2695,2.4,W,drop)
 M(R`p_X(3)`,1088,641,57,2726,1.69,C,drop)
 M(R`=\tfrac{2+1+3}{20}`,1349,641,57,2733.44,2.49,C,drop)
 M(R`=\tfrac6{20}`,1550,641,57,2748.22,2.33,C,drop)
 M(R`p_X(x)=\sum_y p_{X,Y}(x,y)`,1318,791,55,2758,2.38,W,drop)
 T('Marginal PMF',1318,302,2786.15,51,C,1-at(2794))
 const cond1=R`${cond}=P(X=x\mid Y=y)`
 M(cond1,1318,293,61,2804,2.46)
 M('y=2',1318,423,64,2843.56,1.53,F)
 g.bezier([1232,345],[1165,411],[1101,455],[1026,606],F,{st:4,t:at(2912,2.53),a:1-at(2920),arrow:true,main:true})
 under(1103,361,328,2858.24,2869.5)
 under(1557,361,243,2871.24,2878)
 const scale=at(2931,4.5),compare=at(2947),later=1-at(2985)
 for(let i=0;i<4;i++){
  const cx=1030+194*i,n=grid[1][i]
  const h=59*n,amount=mix(h/4,h,scale)
  bar(cx,697,90,amount,F,later*at(2920,1.81))
  bar(cx,697,90,h/4,K,compare*later)
  M(i===0?'0':R`\tfrac{${n}}5`,cx,781,57,2933.44+i*1.91,1.01,W,later)
 }
 M(R`${cond}=\frac{${joint}}{p_Y(y)}`,1318,593,63,2990,2.49)
 under(1587,701,212,2999.35,3010)
 M(R`\sum_x ${cond}=1`,1318,795,59,3038,2.45,K)
}
