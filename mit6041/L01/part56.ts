import {Stage, Clock, PALETTE as P, onAt, mix, clamp, type Point} from '../../studio/core';
const {white:W, gold:D, green:G, cyan:C, coral:F, gloss:L, purple:V, magenta:M}=P;
const r=String.raw;
const color=(s:string,c:string)=>r`\textcolor{${c}}{${s}}`;
const x=color('x',C), y=color('y',G), A=color('A',C), B=color('B',D), N=color('N',F), n=color('n',C);
const half=r`\frac{1}{2}`, sum=x+'+'+y, om=r`\Omega`;
const prob=(s:string)=>r`\mathrm P\bigl(${s}\bigr)`;
const of=(i:number)=>color('A_'+i,C);
const OmegaSeq=r`A_1,A_2,A_3,\ldots`;

class Board {
 constructor(readonly g:Stage, readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(s:number,e:number,d=.64)=>this.at(s,d)*(1-this.at(e,d));
 tex=(s:string,u:number,v:number,size=60,write=1,a=1,c:string=W,align:'left'|'center'|'right'='center')=>
  this.g.tex(s,u,v,size,'formula',{a:a*clamp(write*6),color:c,write,align});
 txt=(s:string,u:number,v:number,size=50,a=1,c:string=W)=>this.g.text(s,u,v,size,'anchor',{a,color:c});
 pen=(u:number,v:number,U:number,V:number,c:string=W,t=1,a=1,st=4,arrow=false)=>
  this.g.line([u,v,mix(u,U,t),mix(v,V,t)],c,st,clamp(t*5)*a,arrow);
 mark=(s:number,e:number,u:number,U:number,v:number,c:string=D)=>
  this.pen(u,v,U,v,c,this.at(s,.58),1-this.at(e,.45),4);
 rectFill=(u:number,v:number,w:number,h:number,c:string,a:number)=>
  this.g.poly([[u,v],[u+w,v],[u+w,v+h],[u,v+h]],{a,fill:c,main:false});
 // A single stroke; vertices are sampled at fixed angles so completed outlines do not move.
 oval=(u:number,v:number,w:number,h:number,c:string,t=1,a=1,rot=0,fill=.14)=>{
  if(t<=0||a<=0)return;
  const p:Point[]=[];
  for(let i=0;i<=Math.ceil(96*t);i++){
   const q=Math.PI*(2*Math.min(i/96,t)-.5),dx=w*Math.cos(q),dy=h*Math.sin(q);
   p.push([u+dx*Math.cos(rot)-dy*Math.sin(rot),v+dx*Math.sin(rot)+dy*Math.cos(rot)]);
  }
  this.g.path(p,c,4,a*clamp(t*4));
  this.g.poly(p,{fill:c,a:fill*a*clamp((t-.72)/.28),main:false});
 }
}
const pairs=r`\{(1,1),(1,2)\}`;
const events=[prob(pairs),prob(x+'=1'),prob(sum+r`\ \mathrm{odd}`),prob(r`\min(${x},${y})=2`)];
const dice=(q:Board,summary=false)=>{
 const {g,at,tex,txt,pen,mark,rectFill}=q;
 const h=137,u=219,v=693;
 const a=summary?at(2751.63,1):1;
 const start=.55+.45*at(2254.7,1.45), recap=at(2514,.8), general=at(2539.62,1.2);
 const law=1-at(2538.66,.77), contrast=at(2468,1.3), faded=1-.64*contrast;
 const spot=(i:number,j:number,k:number,c:string,dim=1)=>{
  if(k>0)rectFill(u+(i-1)*h+2,v-j*h+2,h-4,(h-4)*k,c,dim*a*clamp(k*4));
 };
 // One column, then blue odd cells; yellow over blue leaves the two common cells green.
 const restore=at(2522.3,1.25);
 const prior=(1-at(2408.2,1.1)*.83)*(1-contrast*.67)*(1-recap);
 [2325.46,2328.34,2383.44,2384.31].forEach((t,j)=>spot(1,j+1,at(t,j===0?1.16:.93),V,.84*prior));
 const odd=[[2,1,2415.66],[1,2,2417.55],[4,1,2419.35],[3,2,2420.71],[2,3,2421.85],[1,4,2423.15],[3,4,2424.26],[4,3,2425.31]];
 for(const [i,j,t] of odd)spot(i,j,at(t,.8),C,.89*faded*(1-recap));
 for(const [i,j,t] of [[2,2,2470.18],[2,4,2473.81],[2,3,2475.26],[3,2,2477.78],[4,2,2479.16]]){
  const k=at(t,1.12),m=(i+j)%2;
  const dim=1-recap*(1-restore);
  spot(i,j,k,m?G:D,.9*dim);
 }
 for(let i=0;i<5;i++){
  const k=.65+.35*at(2254.64+i*.13,1.45),z=i*h;
  pen(u+z,v,u+z,v-4*h,L,1,a*k*.88,3);
  pen(u,v-z,u+4*h,v-z,L,1,a*k*.88,3);
  if(i){
   tex(String(i),u+z-h/2,v+39,43,1,a*start,C);
   tex(String(i),u-41,v-z+h/2,43,1,a*start,G);
  }
 }
 tex(om,u+2*h+71,83,58,1,a);
 tex(x,u+4*h+42,v+37,53,1,a*start);
 tex(y,u-40,v-4*h-32,53,1,a*start);
 if(summary){
  tex(prob(r`\min(${x},${y})=2`)+r`=${color(r`\frac{5}{16}`,D)}`,464,803,51,1,a);
  return;
 }
 txt('First roll',484,802,44,start,C);
 txt('Second roll',314,83,39,start,G);
 const atom=prob(r`\{(${x},${y})\}`);
 tex(atom,1246,119,63,at(2268.62,1.43),law);
 tex(r`=\frac{1}{16}`,1486,119,61,at(2272.6,1.52),law,D);
 mark(2302.9,2305.9,1415,1572,207);
 const reveal=[2319.97,2349.77,2401,2442.58],values=[2,4,8,5];
 const ar=[2345.06,2393.36,2438.05,2497.12];
 const tint=[V,V,C,D];
 events.forEach((s,i)=>{
  const Y=287+153*i;
  const light=(1-.35*at([2349,2400,2442,2514][i]))*(1-recap);
  tex(s,1482,Y,56,at(reveal[i],2.22),light,W,'right');
  tex('=',1543,Y,56,at(reveal[i]+2.27,.58),light);
  const k=at(ar[i],i===3?2.33:1.78),l=at(2503.4,2.5);
  const val=r`\frac{${values[i]}}{16}`;
  tex(val,1650,Y,55,k,light*(i===3?.58+.42*l:1),tint[i]);
  if(i===3)pen(1608,Y+66,1692,Y+66,D,l,light,4);
 });
 mark(2334.5,2340.5,974,1482,346,V);
 mark(2358.39,2372.75,1263,1452,498,V);
 tex(r`\{(${x},${y})\in\Omega:${x}=1\}`,1365,643,59,at(2366.56,2.47),1-at(2386.18),V);
 mark(2457.7,2461.5,1040,1460,801,D);
 const overview=recap*law;
 tex(prob(r`\min(${x},${y})=2`),1300,360,61,at(2519.53,2.26),overview);
 tex(r`=5\cdot \frac{1}{16}`,1338,550,60,at(2528.7,2.38),overview);
 txt('Discrete uniform law',1340,107,61,general,D);
 tex(r`|\Omega|=${N}`,1122,370,61,at(2557.57,1.56));
 txt('outcomes',1122,454,44,at(2559.15,2.12),L);
 tex(r`|${A}|=${n}`,1580,370,61,at(2564.66,1.68));
 txt('elements',1580,454,44,at(2566.55,2.76),L);
 tex(prob(r`\{\omega\}`),1210,575,57,at(2570.05,1.05));
 tex(r`=\frac{1}{${N}}`,1460,575,56,at(2571.17,2.57));
 tex(prob(A),1087,750,59,at(2581.43,1));
 tex(r`=\frac{1}{${N}}\cdot ${n}`,1338,750,58,at(2582.82,1.46));
 tex(r`=\frac{${n}}{${N}}`,1592,750,58,at(2584.32,1.4));
 mark(2595.55,2597.58,1000,1244,513,F);
 mark(2598,2601.5,1457,1703,513,C);

};

// The target and the dice keep exactly the same unit square on the two pages.
const darts=(q:Board)=>{
 const {g,at,tex,txt,oval,pen,mark}=q;
 const s=548,u=219,v=693;
 const move=at(2749.95,1.85);
 const U=u+move*934;
 const a=1-at(2749,.82);
 const z=1-at(2673,.87),z1=1-at(2692,.85);
 const A1=at(2638.49,.75),B1=at(2640.02,.74);
 const xy=r`(${x},${y})`;
 const start=1;
 const twice=q.span(2665.34,2668.39,1.07);
 const factor=Math.sqrt(1+twice);
 const area=(s:string)=>r`\operatorname{area}(${s})`;
 tex(om,U+274,85,60);
 pen(U,v,U+s+70,v,C,start,1,3.5,true);
 pen(U,v,U,v-s-53,G,start,1,3.5,true);
 pen(U,v-s,U+s,v-s,L,start,1,3);
 pen(U+s,v-s,U+s,v,L,start,1,3);
 tex(x,U+s+95,v+6,53,1,start);
 tex(y,U-13,v-s-80,48,1,start);
 tex('1',U+s,v+42,45,1,start*a,C);
 tex('1',U-42,v-s,45,1,start,G);
 tex('0',U-32,v+36,45,1,start,L);
 txt('Continuous uniform law',1373,100,60,a*(1-at(2645.8,1.24)),D);
 tex(r`${prob(A)}=${area(A)}`,1373,233,61,at(2633.52,2.21),a);
 oval(U+151,297,80,54,C,A1,z,-.95,.28);
 oval(U+399,502,80*factor,54*factor,D,B1,z,-.6,.28);
 tex(A,U+151,297,48,1,z*at(2639.21,.6));
 tex(B,U+399,502,48,1,z*at(2640.71,.6));
 tex(area(B),1263,443,57,at(2641.15,1.38),z,W,'right');
 tex('=',1326,443,57,at(2642.57,.5),z);
 tex(area(A),1477+twice*41,443,57,at(2643.1,1.43),z);
 tex('2',1380,443,57,1,clamp(2*twice-1)*z,D);
 tex(prob(B),1263,608,57,at(2645.05,1.3),z,W,'right');
 tex('=',1326,608,57,at(2646.85,.6),z);
 tex(prob(A),1490+twice*20,608,57,at(2648.04,1.46),z);
 tex('2',1380,608,57,1,clamp(2*twice-1)*z,D);
 mark(2647.26,2648.03,U+116,U+186,379,C);
 mark(2649.1,2650.31,U+364,U+434,582,D);
 const single=prob(xy+'=(0.5,0.3)');
 tex(single,1430,495,57,at(2677.47,2.08),z1);
 g.dot(U+s*.5,v-s*.3,9,D,at(2679.21,.53)*z1);
 tex('=0',1430,634,67,at(2682.72,1.34),z1,D);
 mark(2689.2,2691.1,1375,1485,699,D);
 const target=prob(r`${sum}\le ${half}`);
 tex(target,1362,419,59,at(2696.95,2.54),a);
 pen(U-92,v-s/2-92,U+s/2+95-77*move,v+95-77*move,M,at(2708.9,1.82),1,5);
 const k=at(2711.58,1.68),l=s*k/2;
 g.poly([[U,v-s/2],[U+l,v-s/2+l],[U,v-s/2+l]],{fill:M,a:.64*k,main:false});
 tex(r`${sum}=${half}`,U+413,430,49,at(2716.45,2.49),a);
 // The two intercepts are written in this order on the transparency.
 tex(half,U-84,v-s/2,45,at(2720.14,1.12),a,G);
 tex(half,U+s/2,v+63,45,at(2722.04,1.17),a,C);
 mark(2732.38,2735.92,1241,1589,297,D);
 const h=55;
 tex('=',1125,655,h,at(2741.18,.71),a);
 tex(half,1224,655,h,at(2742.05,.97),a);
 tex(r`\cdot ${half}`,1336,655,h,at(2743.26,1.04),a,G);
 tex(r`\cdot ${half}`,1466,655,h,at(2744.55,1.1),a,C);
 tex(r`=\frac{1}{8}`,1646,655,h,at(2746.04,1.76),a,D);
 tex(target+r`=${color(r`\frac{1}{8}`,D)}`,U+275,803,49,1,at(2752.7,1));
 if(move>0)dice(q,true);
};

const union=(seq:boolean)=>prob(seq?r`${of(1)}\cup ${of(2)}\cup\cdots`:r`${of(1)}\cup\cdots\cup ${color('A_n',C)}`);
const terms=(seq:boolean)=>seq?r`${prob(of(1))}+${prob(of(2))}+\cdots`:r`${prob(of(1))}+\cdots+${prob(color('A_n',C))}`;
const finite=union(false)+'='+terms(false);
const nat=r`\Omega=\{1,2,3,\ldots\}`;
const coin=(q:Board)=>{
 const {at,span,g,tex,txt,mark,oval,pen}=q;
 const change=at(2823.01,.88);
 tex(r`A_1,\dots,A_n\quad\text{disjoint}`,960,345,59,1,1-change,C);
 tex(finite,960,534,58,1,1-change);
 const begin=at(2826.59,1.15);
 txt('Flipping a coin',960,687-266*at(2823.86,.76),60,span(2823,2826.82,1));
 const law=at(2851.56,1.24),graph=at(2868.58,1.02);
 const head=1-at(2850.96,.56);
 txt('First heads',960,121,64,begin*head,D);
 // The three possible waiting times in the lecture, not three simulated runs.
 [1,10,1000000].forEach((v,j)=>{
  const V=282+j*130, t=[2831.4,2833.37,2836.24][j];
  const str=v===1?'':v===10?r`T\,T\,T\,T\,T\,T\,T\,T\,T\,`:r`T\,T\,\cdots\,T\,`;
  tex(str+color('H',D),1114,V,57,at(t,j===1?1.26:.9),head,W,'right');
  tex(v===1000000?r`1\,000\,000`:String(v),1291,V,54,at(t+.65,.76),head,C,'left');
 });
 const finiteTop=at(2939.7,1.22);
 tex(nat,960-law*407,736-638*law,61,at(2847.06,2.27),1-finiteTop);
 tex(prob(n),1238,98,61,at(2857.34,1.49),1-finiteTop);
 tex(r`=2^{-${n}}`,1471,98,62,at(2859.54,1.36),1-finiteTop);
 const p=1-finiteTop;
 const U=386,V=402,h=352,d=149;
 pen(U,V,U+8*d,V,L,graph,p,3,true);
 pen(U,V,U,V-h*.56,L,graph,p,3,true);
 tex(n,U+d*8+44,V,47,1,p*graph);
 tex(r`\mathrm P`,U-44,V-h*.54,43,1,p*graph,L);
 for(let i=1;i<=6;i++){
  const u=U+i*d,z=V-h/(1<<i);
  const f=at(2868.8+.31*i,.65), even=i%2===0;
  const off=even?0:.65*at(2883.05,.93);
  pen(u,V,u,z,C,f,p*(1-off),5);
  g.dot(u,z,8,C,p*f*(1-off));
  tex(String(i),u,V+44,42,1,p*f*(1-off));
  if(i<5)tex(r`\tfrac{1}{${1<<i}}`,u,z-56,42,1,p*f*(1-off),C);
 }
 tex(r`\ldots`,U+7*d,V-15,55,1,p*at(2870.56,.72));
 // Wavy boundary of the even subset, followed by its lower edge.
 const sweep=(z:number)=>[U+d*z,V+46-34*Math.cos(Math.PI*z)] as Point;
 const curve:Point[]=[],w=at(2882.56,4.57);
 for(let i=0;i<=Math.ceil(180*w);i++)curve.push(sweep(1.47+5.95*Math.min(i/180,w)));
 g.path(curve,D,4,p*clamp(w*6));
 pen(U+d*1.47,V+94,U+d*7.42,V+94,D,at(2887.56,2.17),p);
 pen(U+d*1.47,V+43,U+d*1.47,V+94,D,at(2887.36,.36),p);
 pen(U+d*7.42,V+38,U+d*7.42,V+94,D,at(2889.66,.27),p);
 tex(r`\mathrm P(\text{even})`,960,661,60,at(2874.59,.99),1-at(2898.14,.88),D);
 const eq=806;
 tex(prob(r`\{2,4,6,\ldots\}`),eq-75,586,60,at(2899.59,2.35),1,D,'right');
 tex('=',eq,586,60,at(2903.25,.67));
 tex(prob('2'),950,586,59,at(2904.58,.93));
 tex('+'+prob('4'),1170,586,59,at(2905.29,1.91));
 tex(r`+${prob('6')}+\cdots`,1484,586,59,at(2907.02,2.57));
 const calc=1-at(2968.12,1.17);
 tex('=',eq,756,56,at(2911.24,.56),calc);
 tex(r`\frac{1}{2^2}+\frac{1}{2^4}+\frac{1}{2^6}+\cdots`,1166,756,56,at(2912.14,2.44),calc);
 tex(r`=\frac{1}{3}`,1590,756,58,at(2919.1,1.16),calc,D);
 oval(eq,586,51,51,F,at(2933.08,.91),1,0,0);

 tex(r`A_1,\ldots,A_n\quad\text{disjoint}`,960,253,57,at(2941.14,2.17),1,C);
 tex(finite,960,391,58,at(2944.15,2.45));
 mark(2946.8,2952.25,367,849,461,C);
 mark(2958.7,2961.59,264,698,650,D);
 mark(2962.02,2965.63,882,1641,650,D);
};
const sequence=(q:Board)=>{
 const {at,tex,txt,pen,oval,mark}=q;
 const old=1-at(2984.55,.95);
 tex(r`A_1,\ldots,A_n\quad\text{disjoint}`,960,253,57,1,old,C);
 tex(finite,960,391,58,1,old);
 txt('Countable additivity',960,680-581*at(2985.52,1.26),67,at(2977.45,.9),D);
 const el=at(2986.69,1.77);
 tex(OmegaSeq,803,229,60,el,1,C);
 txt('disjoint',1198,229,53,at(2989.31));
 tex(union(true),887,405,61,at(2991.18,2.25),1,W,'right');
 tex('=',955,405,61,at(2993.88,.66));
 tex(terms(true),1026,405,61,at(2995.08,2.24),1,W,'left');
 // Projector still in shot at the beginning of the sketch. By 3002.0 four loops are closed.
 pen(480,530,281,530,L,at(2998.54,.42));
 pen(281,530,281,813,L,at(2998.9,.49));
 pen(281,813,582,813,L,at(2999.28,.48));
 const coords=[399,597,797,995,1191,1345,1443,1518,1572,1616,1650];
 const widths=[64,64,64,64,64,36,24,16,11,8,5];
 const starts=[2999.7,3000.15,3000.62,3001.06,3001.64,3008.47,3009.08,3009.54,3009.94,3010.28,3010.56];
 const focus=[3018,3019,3019.8];
 coords.forEach((u,i)=>{
  const w=widths[i];
  const k=at(starts[i],i<5?.56:i<8?.47:.31);
  const p=i<3?q.span(focus[i],focus[i]+.65,.49)+q.span([3039.48,3040.64,3041.92][i],[3040.31,3041.53,3043.2][i],.42):0;
  oval(u,696,w,1.19*w,C,k,1,-.27,.18+.47*p);
  if(i<3)tex(of(i+1),u,587,43,at(3003.02+i*.9,.85));
 });
 pen(480,530,1711,530,L,at(3006.08,.89));
 pen(1711,530,1711,813,L,at(3006.9,.46));
 pen(1711,813,582,813,L,at(3007.22,.84));
 tex(om,206,647,62,1,at(2999.31,.48));
 pen(609,285,999,285,M,at(3032.61,.78));
 pen(611,285,475,236,M,at(3033.25,.71));
 tex(r`\text{sequence}`,334,219,49,at(3034,2.69),1,M);
 mark(3050.65,3053.39,1022,1674,468,D);
 mark(3053.78,3056.28,323,879,468,D);
};
export function paint(g:Stage,b:Clock,id:string):void {
 const q=new Board(g,b);
 if(id.startsWith('a5_')) {
  if(Number(id.split('_')[1])<7)dice(q);
  else darts(q);
 }else if(Number(id.split('_')[1])<=4)coin(q);
 else sequence(q);
}
