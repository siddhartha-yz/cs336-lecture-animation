import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';

const {white:c,coral:r,cyan:x,gold:w,green:y,gloss:l}=P;
const R=String.raw;
const col=(s:string,h:string)=>R`\textcolor{${h}}{${s}}`;
const X=col("X",x),Y=col("Y",y),N=col("N",r),n=col("n",w);
const xi=(k:string)=>R`${X}_{${k}}`;
const E=(s:string)=>R`\mathrm{E}\!\left[${s}\right]`;
const V=(s:string)=>R`\operatorname{var}\!\left(${s}\right)`;
const sub=R`${N}=${n}`;
const cond=(s:string,k=N)=>R`${s}\mid ${k}`;
const sum=(k=N)=>R`${xi('1')}+${xi('2')}+\cdots+${xi(k)}`;
const ce=E(cond(Y)), cv=V(cond(Y)),ex=E(X),vx=V(X);
const cost=R`${E(N)}\,${vx}`,count=R`(${ex})^2\,${V(N)}`;
const T=(b:Clock)=>(s:number,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60));
type At=ReturnType<typeof T>;
const eq=(g:Stage,s:string,u:number,v:number,sz=60,t=1,a=1,align:'center'|'left'|'right'='center',color:string=c)=>
 g.tex(s,u,v,sz,'formula',{write:t,a:a*clamp(t*6),color,align});
const text=(g:Stage,s:string,u:number,v:number,a=1,sz=48,color:string=w)=>
 g.text(s,u,v,sz,'anchor',{a,color});
function focus(g:Stage,at:At,t:number,end:number,u:number,right:number,v:number,h:string=w){
 const q=at(t,.57),a=q*(1-at(end,.52));
 if(a>0)g.line([u,v,mix(u,right,q),v],h,4.6,a);
}

// Project the store front, canopy, book sign and window displays on a common plane.
// Door swings on a vertical hinge; no simulated counts or spending data.
function shop(g:Stage,u:number,v:number,scale:number,a:number,which=0,open=0,depth=.43){
 if(a<=0)return;
 const tone=[P.blue,P.green,P.coral,P.purple,P.orange][which%5];
 const p=(i:number,j:number,z=0):Point=>[u+scale*(i+depth*z),v+scale*(j-.23*z)];
 const poly=(pts:Point[],fill:string,k=1)=>g.poly(pts,{fill,a:k*a,main:false});
 const face=(i:number,j:number,I:number,J:number,fill:string,k=1)=>
   poly([p(i,j),p(I,j),p(I,J),p(i,J)],fill,k);
 const seg=(i:number,j:number,I:number,J:number,h:string,st=3,k=1)=>
   g.line([u+scale*i,v+scale*j,u+scale*I,v+scale*J],h,st*scale,a*k);
 // Structure and roof.
 poly([p(113,80),p(113,80,60),p(113,-62,60),p(113,-62)],tone,.52);
 poly([p(-113,-62),p(-113,-62,60),p(113,-62,60),p(113,-62)],tone,.81);
 face(-113,-63,113,80,tone,.96);
 face(-104,-26,104,71,P.bg);
 face(-124,80,122,86,l);
 face(-111,-56,111,-31,P.bg,.8);
 face(-4,-25,4,72,tone);face(51,-25,59,72,tone);
 // two ranks of book spines and a brass shelf
 const hues=[P.lightCyan,w,P.green,P.coral,P.purple,P.paper];
 for(const [i,I] of [[-99,-9],[65,100]]) {
   for(let j=0;j<2;++j){
     const base=61-j*34;
     for(let k=0;k<Math.floor((I-i)/9);k++){
       const height=17+(k*5+j*7+which*3)%13;
       face(i+9*k,base-height,i+9*k+7,base,hues[(k*5+j*2+which)%6]);
     }
     seg(i-3,base+1,I+1,base+1,P.paper,2.7);
   }
 }
 // Door in a local coordinate system.
 const dx=-44*Math.cos(1.36*open),dz=-44*Math.sin(1.36*open);
 const d=(q:number,j:number):Point=>p(50+q*dx,j,q*dz);
 poly([d(0,-20),d(1,-20),d(1,71),d(0,71)],P.lightCyan,.67);
 g.path([d(0,70),d(1,70),d(1,-20),d(0,-20),d(0,70)],P.paper,3*scale,a);
 const [hx,hy]=d(.8,39);
 g.dot(hx,hy,3*scale,w,a);
 // Projecting canvas awning with individually scalloped stripes.
 for(let k=0;k<9;k++){
   const i=-117+26*k,h=k%2?P.paper:tone;
   poly([p(i,-43),p(i+26,-43),p(i+26,-17,-21),p(i,-17,-21)],h);
   const edge:Point[]=[];
   for(let j=0;j<=8;j++)edge.push(p(i+13+13*Math.cos(Math.PI*j/8),-16+11*Math.sin(Math.PI*j/8),-21));
   poly([p(i,-18,-21),p(i+26,-18,-21),...edge],h,.94);
 }
 // Open book on the sign.
 for(const side of [-1,1]){
   const pts:Point[]=[];
   for(let j=0;j<=12;j++)pts.push(p(side*(2+j*3.6),-86-j*1.8+j*j*.091));
   pts.push(p(side*45,-59),p(side*19,-55),p(side*2,-48));
   poly(pts,P.paper);
   g.path([p(0,-45),p(side*17,-52),p(side*48,-56),p(side*48,-85)],w,3*scale,a);
 }
}

function row(g:Stage,at:At,a=1){
 const place=at(2174.68,2.48);
 const door=(s:number)=>at(s,1.25)*(1-at(s+3.1,1.22));
 shop(g,mix(960,474,place),mix(385,325,place),mix(2.35,1.27,place),a*at(2169.55,1.23),0,door(2199.64),mix(.55,.35,place));
 shop(g,942,325,1.27,a*at(2176.34,1.22),1,door(2205.94));
 eq(g,R`\cdots`,1225,325,72,1,a*at(2176.82,1.27));
 shop(g,1512,325,1.27,a*at(2177.2,1.29),2,door(2217.64));
}
function bracket(g:Stage,u:number,v:number,right:number,a:number,h:string=r){
 if(a<=0)return;
 const m=(u+right)/2;
 g.path([[u,v+20],[u,v],[m-12,v],[m,v-11],[m+12,v],[right,v],[right,v+20]],h,4,a);
}
function stores(g:Stage,at:At){
 const a=1-at(2167.06,1.18);
 const A=E(cond(X,Y)),B=V(cond(X,Y));
 eq(g,`${E(X)}=${E(A)}`,960,310,82,1,a);
 eq(g,`${V(X)}=${E(B)}+${V(A)}`,960,562,75,1,a);
 text(g,'Probability',960,mix(430,112,at(2168.51,1.13)),at(2166.78,1.12)*(1-at(2174.9,1.1)),64);
 row(g,at);
 const z=at(2177.94,1.45);
 bracket(g,311,151,1690,z);
 text(g,'number of stores',960,86,z*(1-at(2184.83,.94)),53,r);
 text(g,'money spent in each store',960,610,at(2181.7,1.85)*(1-at(2185,1.2)),54,x);
 eq(g,N,960,83,75,at(2186.9,.92));
 eq(g,R`${N}\in\{0,1,2,\ldots\}`,960,646,78,at(2192.8,1.86));
 focus(g,at,2214.6,2217.2,718,1200,714,r);
}
function iid(g:Stage,at:At){
 row(g,at);
 bracket(g,311,151,1690,1);
 eq(g,N,960,83,75);
 eq(g,R`${N}\in\{0,1,2,\ldots\}`,960,646,78,1,1-at(2226.65,1.12));
 const exits=1-at(2258.16,1.45);
 eq(g,xi('i'),1512,525,74,at(2234.48,1.48),exits);
 text(g,'money spent in store',907,684,at(2234.71,1.45)*(1-at(2238.67,1.15)),50);
 eq(g,'i',1167,686,50,at(2234.71,1.45),1-at(2238.67,1.15),'center',w);
 eq(g,xi('1'),474,525,74,at(2240.23,1.18),exits);
 eq(g,xi('2'),942,525,74,at(2240.57,1.18),exits);
 text(g,'identically distributed',620,682,at(2240.77,1.52)*exits,49,x);
 text(g,'independent',1314,682,at(2244.4,1.32)*exits,49,x);
 eq(g,R`(${xi('1')},${xi('2')},\ldots)\perp ${N}`,960,798,60,at(2247.95,2.12),exits);
 focus(g,at,2251.1,2254,1454,1570,588,x);
 focus(g,at,2255,2257.25,923,997,125,r);
}
function randomSum(g:Stage,at:At){
 const leave=at(2291.9,1.57);
 const hide=at(2303.96,1.27);
 const show=1-at(2291.07,.83);
 row(g,at,show);bracket(g,311,151,1690,show);eq(g,N,960,83,75,1,show);
 const t=at(2265.7,1.5);
 const v=mix(593,223,leave),u=(i:number,j:number)=>mix(i,j,leave);
 eq(g,Y,u(134,605),v,84,at(2260.87,1.21));
 eq(g,'=',u(280,718),v,76,t);
 eq(g,xi('1'),u(474,826),v,82,t);
 eq(g,'+',u(715,946),v,76,at(2266.57,1));
 eq(g,xi('2'),u(942,1062),v,82,at(2267.03,1.01));
 eq(g,R`+\cdots+`,u(1225,1253),v,72,at(2267.5,1.17));
 eq(g,xi(N),u(1512,1455),v,82,at(2269.55,1.48));
 focus(g,at,2278.75,2286.7,1500,1592,656,r);
 text(g,'Sum of a random number of independent r.v.’s',960,782,at(2287.68,1.64)*(1-leave),54);
 eq(g,E(Y),608,531,96,at(2296.89,1.46),1-hide);
 eq(g,V(Y),1306,531,96,at(2299.56,1.41),1-hide);
}

const L=(g:Stage,s:string,u:number,v:number,sz=65,t=1,a=1)=>eq(g,s,u,v,sz,t,a,'left');
const M=(g:Stage,s:string,u:number,v:number,sz=65,t=1,a=1)=>eq(g,s,u,v,sz,t,a,'right');
function linearity(g:Stage,at:At){
 randomSum(g,at);
 const erase=at(2337.56,1.37);
 text(g,'Linearity of expectations',960,395,at(2305.56,1.06)*(1-erase),52);
 const k=1-erase;
 const Z=col('Z',w);
 eq(g,R`${E(R`${X}+${Y}+${Z}`)}`,620,561,68,at(2320.08,1.9),k);
 L(g,`=${ex}`,875,561,68,at(2322.27,1.18),k);
 L(g,`+${E(Y)}`,1106,561,68,at(2323.67,1.1),k);
 L(g,`+${E(Z)}`,1332,561,68,at(2325.01,1.1),k);
 text(g,'fixed number',960,733,at(2317.35,1.21)*k,48);
 focus(g,at,2329.87,2334.19,1447,1530,282,r);
 eq(g,sub,960,533,94,at(2343.83,2.24));
}
const ten=col('10',w);
function strip(g:Stage,at:At,a:number){
 for(let i=0;i<10;i++)shop(g,220+164*i,455,.46,a*at(2379.4+.12*i,1.19),i,0,.28);
}
const cNum=E(cond(Y,sub)),vNum=V(cond(Y,sub));
function fixed(g:Stage,at:At){
 const z=at(2352.01,1.41);
 randomSum(g,at);
 for(const m of g.items){
   if(m.kind!=='tex')continue;
   m.a*=1-at(2406.97,.79);
   m.x-=294*z;m.y-=107*z;
 }
 eq(g,sub,mix(960,1513,z),mix(533,116,at(2352.69,1.23)),mix(94,72,z),1,1-at(2406.97,.79));
 eq(g,`${n}=${ten}`,960,337,69,at(2379.43,1.19),1-at(2390.51,1.07));
 strip(g,at,1-at(2390.51,1.07));
 eq(g,R`${Y}=${sum(ten)}`,960,643,69,at(2382.65,2.53),1-at(2390.51,1.07));
 focus(g,at,2387.88,2390,836,1084,388);
 M(g,cNum,681,mix(320,275,at(2390.64,1.2)),65,at(2360.39,2.12));
 text(g,'Law of iterated expectations',960,602,at(2365.29,1.72)*(1-at(2372.06,.96)),50);
 L(g,`=${E(cond(sum(n),sub))}`,710,275,65,at(2392.15,2.72));
 focus(g,at,2395.2,2398.1,1330,1413,332);
 focus(g,at,2399.65,2402.43,1439,1641,332);
}
function condition(g:Stage,at:At){
 fixed(g,at);
 eq(g,R`(${xi('1')},${xi('2')},\ldots)\perp ${N}`,960,115,64,at(2407.7,2.11),1-at(2446.8,.93));
 focus(g,at,2413.86,2418,1439,1641,327,r);
 focus(g,at,2418.4,2422.34,841,1404,327,x);
 focus(g,at,2423.72,2429.7,1439,1641,327,r);
 L(g,`=${E(sum(n))}`,710,414,65,at(2429.57,2.48));
 focus(g,at,2433.6,2435.73,281,681,327);
 focus(g,at,2436.61,2440.86,826,1396,466);
 L(g,`=${E(xi('1'))}+${E(xi('2'))}+\\cdots+${E(xi(n))}`,710,551,65,at(2442.14,2.55));
 text(g,'identically distributed',960,114,at(2448.24,1.49)*(1-at(2459.49,1)),51,x);
 L(g,`=${n}${ex}`,710,688,65,at(2451.27,2.22));
 M(g,`${E(cond(Y,N+'='+ten))}`,681,814,60,at(2463.48,2.09));
 L(g,`=${ten}${ex}`,710,814,60,at(2466.1,2.56));
}
function variable(g:Stage,at:At){
 const clear=at(2472.83,1.21),j=at(2474.46,1.96);
 if(clear<1){
   condition(g,at);
   for(const m of g.items)m.a*=(m.kind==='tex' && (m.latex===cNum||m.latex===`=${n}${ex}`))?0:1-clear;
 }

 const leave=at(2547.88,1.73);
 const values=1-at(2546.83,.95);
 text(g,'numbers',960,104,at(2479.94,1.19)*values,52);
 M(g,cNum,mix(681,896,j),mix(275,230,j),mix(65,73,j),1,values);
 L(g,`=${n}${ex}`,mix(710,924,j),mix(688,230,j),mix(65,73,j),1,values);
 eq(g,`${E(cond(Y,N+'='+ten))}=${ten}${ex}`,960,400,62,at(2482.47,2.72),1-at(2488.46,.95));
 const entry=at(2489.05,1.09);
 text(g,'random variables',960,551,entry*values,52);
 const v=mix(712,132,leave);
 M(g,ce,896,v,73,at(2494.91,2.49));
 L(g,`=${N}${ex}`,924,v,73,at(2502.88,2.69));
 focus(g,at,2490.26,2492.41,480,890,291);
 focus(g,at,2497.7,2499.83,810,896,770,r);
 focus(g,at,2506.61,2508.75,1050,1215,770,x);
 function map(u:number,t:number,h:string){
   const a=at(t,1.2)*(1-at(2536.16,.81));
   g.bezier([u,636],[u+(u<960?-164:177),589],[u+(u<960?-152:158),402],[u,313],h,{a,t:at(t,1.45),st:4.7,arrow:true});
 }
 focus(g,at,2509.67,2513.32,1001,1218,770);
 map(1150,2513.19,x);focus(g,at,2514.84,2519.23,1003,1200,289);
 eq(g,sub,960,409,65,at(2516,1.76),1-at(2536.31,.92));
 focus(g,at,2520.42,2523.8,624,894,770);
 map(685,2523.82,y);focus(g,at,2524.93,2529.24,493,896,289);
 focus(g,at,2530.58,2536.19,839,1081,465,r);
 focus(g,at,2537.27,2539.14,482,1197,289);
 focus(g,at,2540.12,2542.05,624,894,770);
 focus(g,at,2542.13,2543.12,1003,1218,770);
 focus(g,at,2544.29,2546.64,624,1218,770,y);
}
function mean(g:Stage,at:At){
 const move=at(2587.01,1.75);
 const keep=1-at(2586.02,.88);
 M(g,ce,896,132,73,1,keep);
 L(g,`=${N}${ex}`,924,132,73,1,keep);
 text(g,'Law of iterated expectations',960,301,at(2550.73,1.32)*keep,49);
 const v=mix(457,156,move);
 M(g,E(Y),804,v,78,at(2555.66,1.44));
 L(g,`=${E(ce)}`,831,457,78,at(2557.75,2.38),keep);
 L(g,`=${E(N+ex)}`,831,620,78,at(2563.83,2.29),keep);
 focus(g,at,2567.5,2573.56,1062,1261,681,x);
 const end=mix(781,156,move);
 L(g,`=${E(N)}`,831,end,78,at(2575.15,2.19));
 eq(g,R`\cdot`,1103,end,66,at(2577.1,.41));
 L(g,ex,1127,end,78,at(2578.34,1.43));
 focus(g,at,2583.16,2585.63,1117,1295,844,x);
 focus(g,at,2588.18,2591.29,613,810,221,y);
 focus(g,at,2592.83,2595.88,922,1108,221,r);
 focus(g,at,2596.29,2599.94,1122,1298,221,x);
 const a=at(2589.22,1.23);
 shop(g,957,508,1.79,a,0);
}
function dollars(g:Stage,at:At){
 mean(g,at);
 eq(g,`${E(N)}=${col('10',r)}`,444,503,68,at(2607.73,1.16));
 eq(g,R`${ex}=${col(R`\$100`,x)}`,1463,503,68,at(2610.69,1.09));
 eq(g,R`${E(Y)}=${col('10',r)}\times ${col(R`\$100`,x)}`,809,789,72,at(2613.04,1.36));
 L(g,R`=${col(R`\$1000`,y)}`,1112,789,72,at(2614.48,1.2));
}


function law(g:Stage,at:At){
 const v=mix(mix(156,365,at(2639.49,1.29)),127,at(2651.85,1.54));
 eq(g,V(Y),mix(mix(730,960,at(2639.49,1.29)),370,at(2641.67,1.17)),v,70,at(2637.02,1.31));
 L(g,`=${E(cv)}`,524,v,70,at(2642.91,1.77));
 L(g,`+${V(ce)}`,1075,v,70,at(2644.7,1.85));
}
function split(g:Stage,at:At){
 const hold=1-at(2637.55,1.75);
 if(hold>0){
   dollars(g,at);
   for(const mark of g.items)mark.a*=mark.kind==='tex' ? 1-at(2635.37,1.24):hold;
 }
 law(g,at);
 const prior=at(2653.49,1.39);
 focus(g,at,2654.73,2657.21,603,878,397);
 focus(g,at,2657.95,2662.43,1154,1558,189,r);
 M(g,ce,879,343,74,1,prior);
 L(g,`=${N}${ex}`,911,343,74,at(2663.83,1.82));
 focus(g,at,2668.68,2671.12,539,881,397);
 M(g,V(ce),879,518,68,at(2671.16,1.95));
}
function countPart(g:Stage,at:At){
 const clear=at(2711.14,1.45);
 const leave=at(2743.09,1.47);
 const settled=at(2713.38,1.72);
 law(g,at);
 focus(g,at,2657.95,2662.43,1154,1558,189,r);
 M(g,ce,879,343,74,1,1-clear);
 L(g,`=${N}${ex}`,911,343,74,1,1-clear);
 M(g,V(ce),879,mix(518,358,settled),68,1,1-leave);
 L(g,`=${V(N+ex)}`,911,518,68,at(2674.29,2.53),1-clear);
 focus(g,at,2679.64,2683.76,1058,1210,403,x);
 focus(g,at,2686.65,2691.61,1150,1306,576,x);
 // As on the slide: the squared mean is outside var(N).
 const z=mix(716,358,settled);
 L(g,'=',911,z,68,at(2694.12,.82),1-leave);
 L(g,R`(${ex})^2`,998,z,68,at(2694.96,1.48),1-leave);
 L(g,V(N),1256,z,68,at(2692.55,1.31),1-leave);
 focus(g,at,2698.44,2700.51,1258,1468,778,r);
 focus(g,at,2700.95,2703.7,998,1223,778,x);
 focus(g,at,2705.48,2709.74,478,881,578);
 const a=at(2717.29,1.16)*(1-at(2742.55,.89));
 const stripY=655;
 shop(g,583,stripY,.98,a,0);shop(g,902,stripY,.98,a,1);
 eq(g,R`\cdots`,1117,stripY,60,1,a);
 shop(g,1337,stripY,.98,a,2);
 bracket(g,441,519,1491,a);
 focus(g,at,2728.97,2732.85,1154,1558,189,r);
 focus(g,at,2733.65,2738.14,602,1016,189,x);
}
function spending(g:Stage,at:At){
 countPart(g,at);
 focus(g,at,2740.48,2744.89,602,1016,189,x);
 const hide=at(2778.21,1.43);
 eq(g,sub,505,278,60,at(2749.07,1.61),1-hide);
 eq(g,`${Y}=${sum(n)}`,1159,278,60,at(2751.86,2.61),1-hide);
 focus(g,at,2756.17,2759.23,944,1467,328,x);
 const z=at(2780,1.62);
 M(g,vNum,mix(702,866,z),mix(425,324,z),62,at(2759.78,1.29));
 L(g,`=${V(sum(n))}`,731,425,62,at(2761.08,1.94),1-hide);
 L(g,`=${V(xi('1'))}+${V(xi('2'))}+\\cdots+${V(xi(n))}`,731,582,61,at(2763.32,2.51),1-hide);
 focus(g,at,2766.7,2769.54,805,1041,638,x);
 L(g,`=${n}${vx}`,mix(731,896,z),mix(744,324,z),62,at(2769.93,2.17));
 focus(g,at,2772.94,2777.18,254,701,480);
}
function both(g:Stage,at:At){
 spending(g,at);
 const v=716;
 M(g,cv,866,v,62,at(2781.87,2.2));
 L(g,`=${N}${vx}`,896,v,62,at(2784.11,1.99));
 const j=at(2790.29,1.02);
 eq(g,sub,960,508,55,j,1-at(2805.62,1.13));
 function arrow(u:number,s:number,h:string){
   const a=at(s,.97)*(1-at(2800.21,.85));
   g.line([u,633,u,mix(633,403,at(s,1.32))],h,4,a,true);
 }
 focus(g,at,2786.7,2788.52,572,866,777);
 arrow(639,2788.54,y);
 focus(g,at,2789.47,2792.93,455,866,380);
 focus(g,at,2793.67,2795.46,956,1249,777);
 arrow(1110,2795.4,x);
 focus(g,at,2796.1,2798.87,956,1249,380);
 focus(g,at,2799.31,2801.64,455,1198,380);
 focus(g,at,2802.12,2806.71,575,1212,777);
}
function outside(g:Stage,at:At){
 const q=at(2809.34,.74),z=at(2810.13,1.38);
 law(g,at);
 M(g,vNum,866,324,62,1,1-q);
 L(g,`=${n}${vx}`,896,324,62,1,1-q);
 M(g,cv,866,mix(716,324,z),62);
 L(g,`=${N}${vx}`,896,mix(716,324,z),62);
 M(g,E(cv),866,519,65,at(2811.88,1.81));
 L(g,`=${E(N+vx)}`,896,519,65,at(2814.12,1.53));
 focus(g,at,2817.21,2821.16,480,865,579);
 focus(g,at,2821.83,2828.37,1053,1286,579,x);
 focus(g,at,2828.58,2831.18,974,1364,579);
 L(g,`=${cost}`,896,720,65,at(2832.46,2.44));
}
function together(g:Stage,at:At){
 law(g,at);
 const q=at(2839.66,1.07),z=at(2840.89,1.38);
 M(g,cv,866,324,62,1,1-q);
 L(g,`=${N}${vx}`,896,324,62,1,1-q);
 M(g,E(cv),866,519,65,1,1-q);
 L(g,`=${E(N+vx)}`,896,519,65,1,1-q);
 L(g,`=${cost}`,mix(896,524,z),mix(720,326,z),mix(65,70,z));
 L(g,`+${count}`,1075,326,70,at(2842.39,2.05));
 focus(g,at,2845.09,2848.15,240,493,192,y);
 const a=at(2853.7,1.8),b=at(2860.72,1.68);
 shop(g,775,630,1.48,a,0);
 shop(g,1138,637,.73,b,0);shop(g,1364,637,.73,b,1);
 eq(g,R`\cdots`,1525,637,49,1,b);
 shop(g,1683,637,.73,b,2);
 bracket(g,1034,511,1796,b);
 focus(g,at,2853.98,2859.68,606,985,387,x);
 focus(g,at,2860.75,2865.46,1158,1605,387,r);
}
const painters: Record<string,(g:Stage,at:At)=>void>={
 a5_01_bookstores:stores,a5_02_iid:iid,a5_03_randomSum:randomSum,a5_04_linearity:linearity,
 a5_05_ten:fixed,a5_06_condition:condition,a5_07_variable:variable,a5_08_mean:mean,a5_09_dollars:dollars,
 a6_01_split:split,a6_02_count:countPart,a6_03_spending:spending,a6_04_both:both,a6_05_outside:outside,a6_06_together:together
};
export function paint(g:Stage,b:Clock,id:string):void{
 painters[id](g,T(b));
}
