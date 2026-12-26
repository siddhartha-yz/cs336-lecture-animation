import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,phaseSwap,type Point} from '../../studio/core';

const {white:W,gloss:L,cyan:C,green:V,gold:K}=P;
const R=String.raw, col=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const X=col('X',C),x=col('x',V),Y=col('Y',V),y=col('y',V);
const E=(s:string)=>R`\mathrm E[${s}]`,Vof=(s:string)=>R`\operatorname{var}(${s})`;
const EX=E(X),A=col(R`\alpha`,K),D=col(R`\beta`,K),H=col('H',C);
const GX=`g(${X})`,gx=`g(${x})`,PX=R`p_{${X}}(${x})`,PY=R`p_{${Y}}(${y})`;
const SX=R`\sum_{${x}}`,SY=R`\sum_{${y}}`;
const rule=`${E(GX)}=${SX}${gx}${PX}`;
const variance=Vof(X),dev=`(${X}-${EX})^2`,devx=`(${x}-${EX})^2`;
type Piece=[string,number,number?,number?];
class Board {
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(s:number,e:number,d=.56)=>this.at(s,d)*(1-this.at(e,d));
 tex=(s:string,u:number,v:number,h=64,t=1,a=1,c:string=W,align:'left'|'right'|'center'='center')=>{
  if(t*a>0)this.g.tex(s,u,v,h,'formula',{a:a*clamp(t*6),write:t,color:c,align});
 };
 text=(s:string,u:number,v:number,h=50,a=1,c:string=K)=>this.g.text(s,u,v,h,'anchor',{a,color:c});
 line=(u:number,v:number,U:number,F:number,t=1,a=1,c:string=L,w=4,arrow=false,dash=false)=>{
  this.g.line([u,v,mix(u,U,t),mix(v,F,t)],c,w,a*clamp(t*6),arrow,true,dash);
 };
 under=(u:number,v:number,width:number,s:number,e:number,c:string=K)=>{
  this.line(u-width/2,v,u+width/2,v,this.at(s,.55),1-this.at(e,.55),c,5);
 };
 // Chunks keep their final position, even when the professor writes the last factor first.
 row=(u:number,v:number,h:number,chunks:Piece[],a=1,anchor:'center'|'left'='center',gap=13)=>{
  const sizes=chunks.map(([s])=>measureTex(s,h).width);
  let z=anchor==='left'?u:u-(sizes.reduce((l,r)=>l+r,0)+(sizes.length-1)*gap)/2;
  chunks.forEach(([s,t,dy=0,alpha=1],i)=>{
   this.tex(s,z,v+dy,h,t,a*alpha,W,'left');z+=sizes[i]+gap;
  });
 };
}

function omega(p:Board,u:number,v:number,r:number,t:number,a=1){
 const path:Point[]=[];
 for(let i=0;i<=96;i++){
  const q=2*Math.PI*(.25+i*t/96);
  path.push([u+r*Math.cos(q),v-99*Math.sin(q)]);
 }
 p.g.path(path,L,4,a*clamp(5*t),true);
}

// The six chalk strokes end at four distinct x-values. Two pairs then coalesce.
function mappings(p:Board){
 const {at,span,g,tex,line,under}=p,move=at(1859.84,2.2);
 const transfer=at(1946.14,1.6),contract=at(2111.3,1.9);
 const a=1-contract;
 tex(`${EX}=${SX}${x}${PX}`,mix(960,1426,move),mix(425,345,move)-162*transfer,82-20*move,1,a);
 under(960,566,651,1826.91,1830.87);
 const o=1-at(1859.93,1.04);
 tex(GX,960,665,82,at(1853.46,1.28),o);
 omega(p,536,176,412,at(1861.8,2.62),a);
 tex(R`\Omega`,197,153,56,at(1864.69,1),a);
 const axis=(v:number,t:number)=>line(152,v,944,v,t,a,L,4,true);
 axis(425,at(1868.1,1.49));tex(x,978,425,58,at(1870.11,.82),a);
 tex(X,115,337,72,at(1891.46,1.18),a);
 axis(724,at(1898.52,2.1));tex(y,978,724,58,at(1911.67,.84),a);
 tex(Y,88,592,58,at(1902.17,1),a);
 tex(`=${GX}`,212,592,56,at(1903.68,2.8),a);
 under(208,648,151,1916.4,1919);
 const xx=[301,485,673,855],yy=[384,713];
 const left=span(1974.68,1981.1)+span(2065.49,2069.32);
 const right=span(1983.24,1987.48);
 const picks=[span(2028.87,2036)+span(2072.87,2074.89),span(2036.27,2044.34)+span(2074.9,2077.84),
              span(1885.26,1889.53)+span(1931.45,1940.93)+span(2044.86,2051.56),span(2051.64,2054)];
 const both=[left,left,right,right];
 const subset=[span(2032.96,2036)+span(2073.8,2074.89),span(2040.56,2044.34)+span(2075.84,2077.84),
               span(1937.41,1940.9)+span(2049.6,2051.6),span(2051.93,2054)];
 const origins=[243,341,485,610,730,855];
 origins.forEach((u,j)=>{
  const k=[0,0,1,2,2,3][j],v=[193,161,193,139,197,161][j];
  const t=at([1874.17,1875.62,1876.44,1877.24,1878.29,1879.25][j],.78);
  const hi=clamp(both[k]+picks[k]);
  line(u,v,xx[k],425,t,a,C,5);
  line(u,v,xx[k],425,t,a*hi,K,7);
  g.dot(u,v,11,W,a*clamp(t*6));g.dot(u,v,13,K,a*hi);
 });
 xx.forEach((u,k)=>{
  const v=yy[k>>1],t=at([1919.92,1921.2,1923.01,1925.03][k],1);
  const hi=clamp(both[k]+subset[k]);
  line(u,425,v,724,t,a,V,5);
  line(u,425,v,724,t,a*hi,K,7);
  g.dot(u,425,13,V,a*at([1874.7,1876.93,1877.88,1879.89][k],.4));
  g.dot(u,425,16,K,a*clamp(both[k]+picks[k]+span(2006.81+k*.6,2007.48+k*.6)));
 });
 yy.forEach((u,k)=>{
  g.dot(u,724,14,V,a*at(k===0?1920.7:1923.81,.4));
  g.dot(u,724,17,K,a*clamp(span(k===0?1973:1981.07,k===0?1981:1987.22)+subset[2*k]+subset[2*k+1]));
 });
 line(267,724,876,724,at(1990.26,1.99),a*(1-at(2003.8)),K,5);
 line(267,425,876,425,at(2004.68,1.23),a*(1-at(2010.12)),K,5);
 line(267,425,876,425,at(2092.18,2.28),a*(1-at(2096.52)),K,5);
 const u=mix(1426,960,contract);
 p.row(u,420-contract*146,64,[[E(Y),at(1953.83,1.26)],['=',at(1962.42,.53)],[SY,at(1963.72,.84),17],[`${y}${PY}`,at(1964.71,1.54)]]);
 under(1570,484,155,1979.18,1980.9);
 under(1452,484,42,1985.67,1987.23);
 p.row(u,680-contract*142,64,[[E(Y),at(2007.7,1.31)],['=',at(2010.4,.63)],[SX,at(2014.45,1.22),17],[gx,at(2024.44,1.8)],[PX,at(2018.68,1.31)]]);
 line(1441,722,1534,722,at(2017.62,.7),1-at(2024.54,.61),L,4);
 under(1426,775,496,2096.65,2099.41);
 under(1615,747,150,2102.02,2103.78);
 under(1460,747,134,2104.83,2108.2);
 tex(`${Y}=${GX}`,960,96,58,1,contract);
 p.text('Law of the unconscious statistician',960,766,50,at(2132.01,1.48));
 under(960,639,550,2117.13,2120.67);
 under(1116,338,162,2148.39,2151.44);
 under(1143,607,160,2152.62,2154.41);
}
function order(p:Board){
 const {tex,at,under}=p;
 tex(rule,960,214,74);
 p.text('In general',960,438,52,at(2169.34));
 p.row(960,602,82,[[E(GX),at(2166.74,2.3)],[col(R`\ne`,K),at(2170.65,.8)],[`g(${EX})`,at(2171.65,2.04)]]);
 under(775,682,260,2178.17,2180.87);
 under(1140,682,265,2180.92,2183.31);
 under(960,687,86,2184.2,2189.75);
 under(1140,682,265,2218.96,2221.1);
 under(775,682,260,2221.21,2222.78);
}

function constant(p:Board){
 const {g,at,tex,under}=p;
 tex(`${EX}=${SX}${x}${PX}`,960,149,67);
 tex(R`${A}\in\mathbb R`,442,366,68,at(2230,1.63));
 tex(E(A),340,582,74,at(2234.9,1.76));
 tex(`=${A}`,554,582,74,at(2333.27,1.69));
 tex(E(col('2',V)),1196,368,79,at(2237.76,2.25));
 under(1194,446,66,2254.97,2257.8);
 const leave=1-at(2318.12,1.18);
 omega(p,1325,568,365,at(2275.89,1.8),leave);
 tex(R`\Omega`,1027,560,52,at(2277.61,.88),leave);
 p.line(986,783,1709,783,at(2278.67,1.08),leave,L,4,true);
 const xs=[1115,1207,1341,1459,1600];
 xs.forEach((u,i)=>{
  const t=at(2279.42+i*.38,1.4),v=565+22*Math.sin(i*4);
  g.dot(u,v,12,W,leave*clamp(5*t));p.line(u,v,1325,783,t,leave,C,4);
  p.line(u,v,1325,783,1,leave*p.span(2306.93+i*.45,2307.75+i*.45),K,6);
 });
 g.dot(1325,783,14,V,leave*at(2280.61,.41));
 tex('2',1325,834,51,at(2280.63,.66),leave,V);
 tex(`${X}(${col(R`\omega`,W)})=${col('2',V)}`,438,765,60,at(2272.87,1.41));
 under(957,250,528,2318.63,2322.13);
 tex(R`P(${X}=${col('2',V)})=1`,1361,580,65,at(2323.01,1.96));
 tex(R`${col('2',V)}\cdot1`,1361,766,70,at(2326.21,1.67));
 tex(`=${col('2',V)}`,1397,368,79,at(2329.66,1.29));
}
const scale=`${E(A+X)}=${A}${EX}`;
function height(p:Board){
 const {at,tex,under,text,row}=p;
 tex(`${E(A)}=${A}`,960,126,66);
 text('inches',490,314,49,at(2345.96,.91)*(1-at(2424.26,.74)),L);
 tex(H,490,433,75,at(2344.2,.83),1-at(2424.26,.74));
 text('centimeters',1360,314,49,at(2352.84,.8),L);
 const factor=col('2.5',K);
 row(1360,434,72,[[E(factor+H),at(2347.87,2.8)],['=',at(2353.68,1.13)],[factor,at(2385.17,1.03)],[E(H),at(2358.73,2.39)]]);
 p.line(1401,481,1478,481,at(2355.01,.84),1-at(2385.18,.57),L,4);
 under(1164,504,227,2391.72,2395.45);
 under(1569,504,193,2396.52,2399.73);
 row(960,697,76,[[E(A+X),at(2403.68,1)],['=',at(2404.77,.5)],[A,at(2405.35,.7)],[EX,at(2406.12,2.21)]]);
 under(836,775,63,2408.41,2409.82);
 under(1030,775,60,2410.07,2411.24);
 under(960,775,612,2417.51,2420.36);
 tex(R`${E('2'+X)}=2${EX}`,477,433,61,at(2425.55,2.22));
}

function proof(p:Board){
 const {at,tex,under,row}=p;
 tex(scale,467,181,63);
 tex(rule,467,424,55,at(2440.77,2.38));
 under(472,515,596,2489.93,2491.22);
 tex(E(A+X),1175,160,64,at(2445.02,2.32),1,W,'right');
 p.line(1050,217,1144,217,at(2451.65,1.47),1,K,4);
 tex(GX,1098,275,51,at(2453.59,1.57),1,K);
 [160,377,585,774].forEach((v,i)=>tex('=',1232,v,62,at([2455.93,2465.38,2474.81,2482.54][i],.52)));
 row(1290,160,62,[[SX,at(2456.65,1.64),16],[gx,at(2458.69,2.42)],[PX,at(2461.74,2.62)]],1,'left');
 row(1290,377,62,[[SX,at(2466.11,1.7),16],[A+x,at(2468.2,1.63)],[PX,at(2470.12,1.83)]],1,'left');
 under(1411,433,48,2472.73,2474.42);
 row(1290,585,62,[[A,at(2475.49,.71)],[SX,at(2476.21,1.46),16],[x,at(2478.13,.63)],[PX,at(2478.85,1.96)]],1,'left');
 row(1290,774,62,[[A,at(2483.28,.73)],[EX,at(2484.18,2.06)]],1,'left');
 under(467,251,523,2486.98,2489.2);
}

function bonus(p:Board){
 const {tex,at,row,text,under}=p;
 tex(scale,960,117,68);
 const affine=`${A}${X}+${D}`;
 tex(E(affine),830,333,72,at(2494.1,2.25),1,W,'right');
 under(649,399,116,2506.75,2509.19);
 row(899,333,72,[['=',at(2523.27,.6)],[E(A+X),at(2524.19,2.71)],[`+${D}`,at(2527.38,2.22)]],1,'left');
 row(899,512,72,[['=',at(2535.79,.5)],[A,at(2536.44,.86)],[EX,at(2537.58,2.28)],[`+${D}`,at(2540.49,1.55)]],1,'left');
 tex(R`${D}=10\ \mathrm{cm}`,1206,342,65,at(2512.05,1.72),1-at(2522.92,.78));
 under(1125,584,470,2545.67,2549.24);
 tex(`${GX}=${affine}`,960,658,59,at(2550.21,2.27));
 row(792,794,64,[[E(GX),at(2554.33,1.9)],['=',at(2556.72,.65)],[`g(${EX})`,at(2557.48,2.33)]]);
 text('if',1256,794,44,at(2565.51,.65),W);
 tex('g',1310,794,54,at(2566.58,.72),1,K);
 text('is linear',1437,794,46,at(2568.67,2.73));
}

function square(p:Board){
 const {at,tex,row,under}=p;
 tex(`${E(GX)}=g(${EX})`,792,794,64,1,1-at(2581.32,1.26));
 p.text('if',1256,794,44,1-at(2581.32,1.26),W);
 tex('g',1310,794,54,1,1-at(2581.32,1.26),K);
 p.text('is linear',1437,794,46,1-at(2581.32,1.26));
 tex(`${GX}=${A}${X}+${D}`,960,658,59,1,1-at(2580,1.29));
 tex(rule,960,211,73);
 row(960,493,78,[[E(`${X}^2`),at(2594.1,1.62)],['=',at(2619.39,.49)],[SX,at(2619.91,1.16),22],[`${x}^2`,at(2629.52,1.03)],[PX,at(2623.44,1.83)]]);
 p.line(1021,546,1094,546,at(2621.47,.72),1-at(2629.63,.65),L,4);
 under(698,567,188,2608.37,2611.46);
 under(960,328,709,2613.19,2619.02);
}

function center(p:Board){
 const {at,tex,row,under}=p;
 tex(`${E(X+'^2')}=${SX}${x}^2${PX}`,960,195,68);
 under(1008,279,78,2638.51,2639.63);
 row(960,462,80,[[R`\mathrm E[`,at(2639.86,.56)],[`(${X}-${EX})`,at(2640.52,2.59)],[R`{}^2`,at(2643.65,.72),-19],[']',at(2644.33,.48)]],1,'center',6);
 under(987,536,442,2651.6,2660.65);
 under(858,536,67,2662.24,2664.34);
 under(1061,536,184,2665.4,2667.62);
 under(979,536,335,2668.55,2672.41);
 under(987,536,442,2673.82,2679.54);
 row(960,719,64,[[X,at(2662.39,.64)],[R`\longmapsto`,at(2668.15,.64)],[`${X}-${EX}`,at(2668.92,1.72)],[R`\longmapsto`,at(2672.78,.71)],[dev,at(2673.62,1.99)]]);
}

// Relative positions and heights follow the five chalk stems at 2718 s.
// Set the fulcrum from these masses, not from the midpoint of the drawn axis.
const positions=[0,159,398,677,997],masses=[85,188,62,112,226];
const mean=positions.reduce((total,v,i)=>total+v*masses[i],0)/masses.reduce((a,b)=>a+b,0);
function chart(p:Board,transform=false){
 const {g,at,span,tex,line}=p;
 const shift=transform?at(2955.24,2.09)*220:0;
 const m=900+shift;
 const stretch=transform?1:1+.33*at(2821.9,2.14)-.97*at(2828.22,2.6)+.97*at(2839.79,2.46);
 const z=(k:number)=>m+stretch*(positions[k]-mean);
 const axis=587;
 line(114,axis,1745,axis,at(2685.02,.93),1,L,4,true);
 tex(x,1789,axis,57,at(2686.06,.73));
 const q=at(2696.76,.72);
 line(m,axis-28,m,axis+27,q,1,K,6);
 const lab=transform?at(2969.4,1.3):0;
 tex(EX,m-53*lab,689,57,at(2697.53,2.36));
 if(transform)tex(`+${D}`,m+81,689,54,at(2970.21,1.33));
 const chosen=at(2705.95,.7);
 const distance=at(2711.47,2.39);
 const U=z(4),hide=transform?0:at(2827.68,1.16);
 const dy=axis-3;
 line(U,dy,m,dy,distance,1-hide,K,10);
 const [gone,added]=phaseSwap(at(2965.99,1.51));
 tex(x,U,679,55,at(2708.01,.7),transform?gone:1-hide);
 if(transform)tex(`${x}+${D}`,U,679,55,1,added);
 for(let j=0;j<5;j++){
  const t=at([2687.65,2688.5,2689.44,2690.31,2691.22][j],.76),u=z(j),h=masses[j];
  const hilite=transform?0:clamp((j===4?span(2706,2709.3)+span(2786.51,2794.65):0)+
    (j===4||j===0?span(2726.3,2729.31)+span(2812.11,2815.72):0)+span(2730.22+.64*j,2731+.64*j)+span(2751.31+.62*j,2752+.62*j));
  const foot=(c:string,a:number)=>{
   line(u,axis,u,axis-h,t,a,c,12);
   line(u-25,axis-h,u+25,axis-h,at([2688.12,2688.94,2689.81,2690.73,2691.55][j],.39),a,c,7);
  };
  foot(C,1);foot(K,hilite);
  g.dot(u,axis,10,V,t);
 }
 g.dot(U,axis,13,K,chosen*(1-hide));
 if(transform){
  const ghost=span(2955.22,2978.84,1.48);
  for(let j=0;j<5;j++){
   const u=900+positions[j]-mean;
   line(u,axis+14,u,axis+38,1,ghost,L,4);
  }
  line(900,782,m,782,at(2955.23,2.2),ghost,K,5,true);
  tex(D,1010,831,52,at(2957.22,.66),ghost);
 }
}
function distance(p:Board){
 const {tex,at,under,row}=p;
 const contract=at(2738.27,2.2);
 tex(E(dev),960,140,77-9*contract);
 chart(p);
 tex(devx,960,796,63,at(2715.81,1.58),1-at(2734.96,1.23));
 under(966,852,321,2722.07,2725.82);
 row(960,801,60,[['=',at(2743.97,.51)],[SX,at(2744.56,.88),15],[devx,at(2745.49,1.4)],[PX,at(2746.93,.84)]]);
 under(944,856,312,2755.04,2759.98);
 under(1210,856,165,2760.39,2765.99);
 under(960,211,440,2777.5,2785.93);
 under(1210,856,165,2786.55,2789.33);
 under(944,856,312,2791.68,2795.61);
}

function spread(p:Board){
 const {at,tex,under}=p;
 const d=at(2798.31,1.34);
 tex(E(dev),960+170*d,140,68);
 tex(`${variance}=`,710,140,68,at(2799.58,1.48));
 under(1163,210,348,2809.77,2811.72);
 under(1163,210,348,2834.01,2836.21);
 chart(p);
}

function formula(p:Board){
 const {at,tex,row,under}=p;

 tex(variance,674,145,66,1,1,W,'right');
 tex('=',742,145,66);
 tex(E(dev),811,145,66,1,1,W,'left');
 row(718,352,65,[['=',1],[SX,1,17],[devx,1],[PX,1]],1,'left');
 row(718,554,65,[['=',at(2848.44,.51)],[E(X+'^2'),at(2849.12,1.39)],['-',at(2850.63,.52)],[`(${EX})^2`,at(2851.32,1.81)]],1,'left');

 under(1164,626,205,2861.33,2863.37);
 under(899,626,181,2864.37,2866.52);
 tex(R`\Delta`,742,93,36,at(2873.93,1.16),1,K);
 under(1050,216,449,2877.43,2880.77);
 under(1084,452,665,2881.59,2884.06);
 const show=1-at(2889.73,.69);
 tex(rule,960,758,58,at(2884.39,2.06),show);
 tex(R`(*)`,1448,758,45,at(2886.76,1.16),show,K);
 tex(R`(*)`,609,352,47,at(2883.1,1.37),1,K);
 row(960,752,68,[[gx,at(2891.32,2.65)],['=',at(2894.22,.7)],[`(${x}-`,at(2895.28,1.69)],[EX,at(2897.02,1.51)],[`)^2`,at(2898.68,1.38)]],1,'center',8);
 under(1050,216,449,2906.64,2907.43);
 under(1071,454,627,2907.66,2909.41);
}

function positivity(p:Board){
 const {at,tex,under}=p;
 tex(`${variance}=${E(dev)}`,960,150,70);
 tex(`=${SX}${devx}${PX}`,1100,398,66);
 tex(`${variance}`,878,714,74);
 tex(R`\ge0`,1118,714,74,at(2917.42,1.27),1,K);
 under(1074,467,334,2923.64,2927.7);
 under(1365,467,170,2927.86,2930.12);
}
function translation(p:Board){
 const {at,tex,row,under}=p;
 chart(p,true);
 tex(`${variance}=${E(dev)}`,960,114,65);
 const [out,inside]=phaseSwap(at(2942.22,2));
 tex(Vof(A+X+'+'+D),960,263,66,at(2935.16,2.06),out);
 row(960,263,60,[[Vof(X+'+'+D),1],['=',at(2987.2,.52)],[variance,at(2987.84,1.51)]],inside);
 row(960,812,61,[[`(${x}+${D})`,at(2979.63,1.42)],['-',at(2981.51,.42)],[`(${EX}+${D})`,at(2982.21,1.64)],[`=${x}-${EX}`,at(2984.46,1.47)]]);
 under(982,180,390,2973.37,2978.55);
}
function rescale(p:Board){
 const {at,tex,row,under}=p;
 tex(`${variance}=${E(dev)}`,960,114,65);
 tex(`${Vof(X+'+'+D)}=${variance}`,960,263,60);
 tex(Vof(A+X),835,450,69,at(2992.27,2),1,W,'right');
 under(1296,179,50,3000.14,3002.5);
 row(960,647,66,[[`(${A}${x}`,at(3006.55,1.37)],[`-${A}${EX}`,at(3008.61,1.81)],[')^2',at(3010.87,.68)],['=',at(3011.75,.45)],[A+'^2',at(3012.32,.89)],[devx,at(3013.29,1.67)]],1,'center',8);
 row(886,450,69,[['=',at(3015.93,.53)],[A+'^2',at(3017.04,.85)],[variance,at(3018.02,1.11)]],1,'left');
 row(960,805,68,[[Vof(A+X+'+'+D),at(3020.55,1.62)],['=',at(3022.23,.43)],[A+'^2'+variance,at(3022.73,1.49)]]);
 under(1076,857,84,3027.22,3029.61);
}
const acts:Record<string,((p:Board)=>void)[]>={
 a5:[mappings,mappings,mappings,mappings,mappings,mappings,order,constant,constant,height,height,proof,bonus,bonus],
 a6:[square,center,distance,distance,spread,formula,formula,positivity,translation,rescale]
};
export function paint(g:Stage,b:Clock,id:string):void{
 const [act,n]=id.split('_');
 acts[act][Number(n)-1](new Board(g,b));
}
