import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';

const {white:W,gloss:L,cyan:X,green:Y,gold:G,coral:C,purple:V,bg:K}=P;
const R=String.raw;
const ink=(s:string,c:string)=>R`\textcolor{`+c+'}{'+s+'}';
const A=ink('A',C),B=ink('B',X),H=ink('H',X),T=ink('T',Y);
const cond='P('+A+R`\mid `+B+')', bin=R`\binom{10}{3}`,nk=R`\binom{n}{k}`;
class Board{
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(s:number,d=1)=>onAt(this.b,Math.round(s*60),Math.round(d*60));
 span=(s:number,e:number,d=.65)=>this.at(s,d)*(1-this.at(e,d));
 eq=(s:string,x:number,y:number,n=66,t=1,a=1,c:string=W)=>
    this.g.tex(s,x,y,n,'formula',{a:a*clamp(t*6),write:t,color:c});
 word=(s:string,x:number,y:number,h:number,a=1,c:string=W)=>this.g.text(s,x,y,h,'anchor',{a,color:c});
 seg=(x:number,y:number,u:number,v:number,c:string,t=1,a=1,w=4)=>
    this.g.line([x,y,mix(x,u,t),mix(y,v,t)],c,w,a*clamp(6*t),false,true);
 mark=(x:number,y:number,h:number,s:number,e:number,c:string=G)=>
    this.seg(x-h,y,x+h,y,c,this.at(s,.5),1-this.at(e,.47),5);
 trace=(f:(u:number)=>Point,c:string,t:number,a=1,w=5)=>{
   if(t*a<=0)return;
   this.g.path(Array.from({length:81},(_,i)=>f(i*t/80)),c,w,a*clamp(6*t),true);
 };
 oval=(x:number,y:number,w:number,h:number,c:string,t:number,a=1)=>
   this.trace(u=>[x-w*Math.sin(2*Math.PI*u),y-h*Math.cos(2*Math.PI*u)],c,t,a);
}

function toss(d:Board){
 const {eq,at,seg,word,mark,span}=d;
 const old=1-at(2203.88,1.23);
 eq(R`P(k\ \text{heads})`,479,170,70,1,old);
 eq('=',791,170,69,1,old);
 eq(nk,960,170,76,1,old,G);
 eq('p^k',1138,170,74,1,old,X);
 eq('(1-p)^{n-k}',1424,170,70,1,old,Y);
 const move=at(2229.36,1.3),small=at(2279.9,1.75),x=960-478*small;
 const q=1-at(2286.56,1.12),y=425-113*move;
 for(let i=0;i<10;i++){
   const u=x+(i-4.5)*(135-55*small);
   seg(u-49+18*small,y+42,u+49-18*small,y+42,L,at(2188.95+i*.16,.57),q);
   if(i<2)eq('H',u,y-12,72,at(2219.35+i*.45,.91),q,X);
 }
 word('independent',960,610,60,span(2193.2,2203.32,1.51),G);
 eq(B+R`:\ 3\ \text{heads}`,x,155,67,at(2205.38,1.85),q);
 const first=x-4*(135-55*small);
 seg(first-117+49*small,y+67,first+117-49*small,y+67,C,at(2219.67,1.39),q);
 eq(A,first,y+141,68,at(2221.33,.88),q);
 eq(cond,1370,183,73,at(2299.63,2.37),1-at(2390.95,.83));
 word('uniform?',960,712,64,span(2233.85,2248.9),G);
 const fair=1-at(2252.72,.71),bias=at(2254.1,.7),more=at(2260.64,1.07);
 eq('p='+R`\tfrac{1}{2}`,450,630,74,at(2249.53,1.23),fair,G);
 eq('P('+H+H+')',987,630,68,at(2256.45,1.15),1-at(2279.81,.79));
 eq('P('+T+T+')',1490,630,68,at(2258.66,1.01),1-at(2279.81,.79));
 eq(R`p\ne\tfrac{1}{2}`,450,630,74,bias,1-more,G);
 eq(R`p>\tfrac{1}{2}`,450,630,74,at(2261.67,1.05),1-at(2279.81,.8),G);
 eq(R`\ne`,1241,630,68,at(2258.02,.78),1-at(2263.27,.51));
 eq('>',1241,630,68,at(2263.88,.71),1-at(2279.81,.79),G);
 mark(987,704,132,2264.8,2268.31);
 eq(R`\Omega`,960,788,73,at(2270.8,.94),1-at(2279.81,.79));
}

function universe(d:Board){
 const {eq,at,span,seg,trace,mark,g}=d;
 // Keep the original hand-drawn subregion, including its later extension outside B.
 const split=(t:number):Point=>[703-301*t-291*t*t,183+551*t];
 const base:Point[]=[[111,183],...Array.from({length:61},(_,i)=>split(i/60))];
 const body=at(2295.42,.77);
 g.poly(base,{fill:X,a:.115*body+.14*span(2309.56,2312.12)+.13*span(2337.27,2344.42)+.12*span(2355.68,2360.5)+.105*at(2367.6,2.36)});
 seg(111,780,111,183,L,at(2286.45,.7));
 seg(111,183,929,183,L,at(2287.12,.67));
 seg(929,183,929,780,L,at(2287.75,.64));
 seg(929,780,111,780,L,at(2288.39,.71));
 eq(R`\Omega`,853,698,73,at(2289.14,.9));
 trace(split,X,at(2294.15,1.24));
 eq(B,512,260,65,at(2295.63,1.05));
 const pencil=at(2300.37,1.22),expand=at(2523.16,2.56);
 const a=(t:number):Point=>{
    const k=Math.PI*2*t;
    return [333+(137+190*expand)*Math.cos(k)+190*expand,411+84*Math.sin(k)-26*Math.cos(k)+57*expand*(1+Math.cos(k))];
 };
 const aPoints=Array.from({length:181},(_,i)=>a(i/180));
 const clip=(p:Point)=>p[0]<=split((p[1]-183)/551)[0];
 g.poly(aPoints,{fill:C,a:.14*at(2301.4,.69)+.17*span(2426.3,2431.82)+.25*span(2502.8,2505.18)});
 const shaded=at(2547.02,2.49);
 if(shaded>0){
   const clipped=aPoints.filter(clip),u=clipped[0][1],v=clipped[clipped.length-1][1];
   for(let j=0;j<=28;j++)clipped.push(split((mix(v,u,j/28)-183)/551));
   g.poly(clipped,{fill:C,a:.38*shaded});
 }
 trace(a,C,pencil);
 eq(A,333,411+27*expand,67,at(2301.95,1.07));
 seg(111,183,703,183,X,at(2365.47,1.44),1,7);
 trace(split,X,at(2366.95,2.31),1,7);
 seg(111,734,111,183,X,at(2369.32,1.7),1,7);
 mark(512,310,40,2384.78,2386.72,X);
 mark(333,463,39,2387.47,2389.15,C);
 mark(333,490,39,2536.11,2538.27,C);
 mark(747,580,72,2539.05,2541.39,C);
 mark(512,310,40,2552.61,2555.36,X);
}

function conditional(d:Board){
 const {eq,at,span,word,seg,mark,g}=d;
 const q=1-at(2383.53,.95),u=1370;
 eq(B+R`:\ 3\ \text{heads in }10`,u,358,60,at(2318.34,2.57),q);
 eq('p^3',u-173,513,78,at(2324.14,1.12),q,X);
 eq('(1-p)^7',u+67,513,74,at(2325.31,1.22),q,Y);
 mark(u,594,233,2328.32,2332.23);
 word('uniform',u,705,59,span(2356.12,2383.45),G);
 eq('|'+B+'|',1215,341,74,at(2391.7,.98));
 eq('=',1378,341,66,at(2402.65,.61));
 eq(bin,1539,341,76,at(2403.12,2.54),1,X);
 mark(1539,449,78,2408.39,2412.59,X);
 const grid=1-at(2485.09,.85);
 eq(A+':',1069,182,67,at(2414.83,.66),grid);
 for(let j=0;j<10;j++){
    const x=1157+67*j;
    seg(x-23,221,x+23,221,L,at(2417.72+j*.13,.61),grid);
    if(j<2)eq('H',x,174,58,at(2419.95+.51*j,.8),grid,X);
 }
 mark(1190,243,67,2454.4,2459.3,C);
 mark(1190,243,67,2465.33,2468.97,C);
 mark(1526,243,260,2462.76,2465.32);
 mark(1526,243,260,2471.9,2474.14);
 // Each row represents exactly one possible location of the third head.
 for(let i=0;i<8;i++){
   const y=511+41*i;
   for(let j=0;j<10;j++){
      const head=j<2||j===i+2;
      g.dot(1157+67*j,y,head?13:5,j<2?X:head?G:L,grid*at(2474.46+i*.2,.51),true);
   }
 }
 mark(1157,243,24,2476.68,2480.53,X);
 mark(1224,243,24,2478.11,2480.53,X);
 mark(1526,243,260,2480.67,2485.55);
 eq('8',1539,551,79,at(2486.17,1.04),1,G);
}

function fraction(d:Board){
 const {eq,at,seg,mark}=d;

 // The numerator is written before the horizontal bar; the count of 8 moves up intact.

 eq(cond,1200,409,63,at(2492.07,1.81));
 eq('=',1385,409,63,at(2494.36,.57));
 eq('|'+A,1490,328,68,at(2495.25,1.11));
 eq(R`\cap`,1579,328,63,at(2496.43,.97));
 eq(B+'|',1670,328,68,at(2497.43,1.17));
 seg(1424,409,1733,409,W,at(2505.47,.66));
 eq('|'+B+'|',1578,485,68,at(2506.42,1.66));
 const clear=1-at(2562.51,.51);
 eq(R`\stackrel{?}{=}`,1385,695,58,at(2509.51,1.06),clear);
 eq(bin,1578,609,56,at(2513.03,1.81),clear,X);
 seg(1495,695,1661,695,W,at(2514.95,.62),clear);
 eq('8',1578,753,62,at(2515.58,.57),clear,G);
 seg(1493,793,1663,541,C,at(2561.78,.68),1-at(2562.61,.46),7);
 eq('=',1385,670,61,at(2563.1,.62));
 eq('8',1578,601,67,at(2563.65,.71),1,G);
 seg(1495,670,1661,670,W,at(2564.47,.66));
 eq(bin,1578,758,59,at(2565.17,1.99),1,X);
 mark(1578,516,62,2552.65,2555.11,X);
}

function coin(d:Board){
 const {eq,at,seg}=d;
 if(d.b.frame<2392*60)toss(d);
 universe(d);
 // Make room for the count ratio without changing the count colors.
 if(d.b.frame<2491.67*60)conditional(d);
 else {
   const s=at(2491.85,1.84);
   eq('|'+B+'|',mix(1215,1056,s),mix(341,151,s),74-10*s);
   eq('=',mix(1378,1172,s),mix(341,151,s),66-9*s);
   eq(bin,mix(1539,1298,s),mix(341,151,s),76-12*s,1,1,X);
   eq('8',mix(1539,1794,at(2491.79,1.25)),mix(551,151,s),79-12*s,1,1,G);
   eq('|'+A+R`\cap`+B+'|=',1583,151,58,at(2498.72,1.33));
   fraction(d);
 }
}
export function paint(g:Stage,b:Clock,id:string):void{
 const d=new Board(g,b);
 if(id.startsWith("a5_")||id==="a6_01_close")coin(d);
 else if(b.frame<Math.round(2661.91*60))parts(d);
 else if(b.frame<Math.round(2841.51*60))deal(d);
 else if(b.frame<Math.round(2883.46*60))general(d);
 else aces(d);
}

const seats=[X,Y,G,V],where=(i:number)=>330+420*i;
function parts(d:Board){
 const {at,eq,oval,trace,mark}=d;
 const move=at(2590.8,1.72);
 eq(nk,960-467*move,432+233*move,89,1,1,G);
 oval(493,310,343,203,W,at(2591.64,2.51));
 eq('n',221,111,66,at(2594.6,.81));
 trace(t=>[493-59*Math.sin(t*Math.PI)+17*Math.sin(t*3*Math.PI),107+406*t],L,at(2597.08,1.35));
 eq('k',295,312,73,at(2598.59,.82),1,X);
 eq('n-k',615,312,70,at(2601.68,1.72),1,Y);
 mark(295,373,48,2604.91,2606.5,X);
 mark(615,373,94,2608.56,2610.1,Y);
 oval(1416,310,343,203,W,at(2618.14,2.72));
 eq('n',1690,111,66,at(2621.04,.93));
 for(let j=0;j<4;j++){
    eq('n_'+(j+1),1200+143*j,616,62,at(2623.44+j*1.34,1.17),1,seats[j]);
 }
 eq(R`\sum`,1301,755,61,at(2630.13,1.02));
 eq('n_i',1410,755,62,at(2631.27,.97));
 eq('=n',1540,755,61,at(2632.31,1.09));
 mark(1416,673,258,2638.6,2641.08);
 // Three strokes cut the right-hand oval, as on the board.
 trace(t=>[1400-327*t*t,107+203*t],L,at(2642.16,.93));
 eq('n_1',1212,197,58,at(2643.12,1.05),1,X);
 trace(t=>[1073+633*t,310-109*t*t],L,at(2644.13,.75));
 eq('n_2',1514,193,59,at(2644.95,1.36),1,Y);
 trace(t=>[1416+25*Math.sin(Math.PI*t),279+234*t],L,at(2646.44,.69));
 eq('n_3',1280,398,60,at(2647.21,1.15),1,G);
 eq('n_4',1586,370,60,at(2648.51,1.27),1,V);
 mark(493,797,91,2655.29,2659.14);
}

// A card back is a single rounded patch, not a label; one hand always has 13 distinct edges.
function back(g:Stage,x:number,y:number,w:number,h:number,col:string,a:number){
 if(a<=0)return;
 const p:Point[]=[],r=w*.092;
 for(let j=0;j<4;j++){
   const u=x+([1,-1,-1,1][j])*(w/2-r),v=y+([1,1,-1,-1][j])*(h/2-r);
   for(let k=0;k<5;k++){
     const t=Math.PI*(j/2+k/8);
     p.push([u+Math.cos(t)*r,v+Math.sin(t)*r]);
   }
 }
 g.poly(p,{fill:col,line:K,st:3,a});
}
const total=R`\frac{52!}{13!\,13!\,13!\,13!}`,rem=R`\frac{48!}{12!\,12!\,12!\,12!}`;
function deal(d:Board){
 const {at,span,mark,eq,seg,g}=d;
 const divide=at(2667.59,4.73),shuffle=span(2676.9,2678.55,1.22);
 const lift=at(2732.34,1.74),old=1-at(2804.66,1.51);
 const stack=at(2741.23,3.68);
 const push=[2754.28,2778.26,2787.21,2794.94],write=[2764.22,2776.31,2785.44,2793.25];
 const space=R`|\Omega|`;
 eq('52',960,207,80,1,1-at(2667.41,1.14));
 eq(space,960,675,77,at(2732.35,1.71),1-at(2750.22,.78));
 const yy=428-212*lift;
 for(let j=0;j<4;j++){
   const hand=where(j),sh=span(2718.9,2721.65,1.24);
   const chosen=at(push[j],1.66);
   for(let k=0;k<13;k++){
     const index=j*13+k,distribute=at(2667.42+index*.062,1.71);
     const xo=960+(index-25.5)*23;
     const x1=mix(xo,hand+(k-6)*21,distribute);
     const x2=hand+(k-6)*21;
     const offset=(index%2?1:-1)*28*shuffle;
     const repack=push.slice(0,j).reduce((m,t)=>m+at(t,1.68),0);
     const packed=mix(xo,hand+(k-6)*21,repack/3);
     const x=mix(x1,packed,stack*(1-chosen))+offset;
     const cardY=yy+(.93*Math.pow(k-6,2)-15)*distribute*(1-stack+chosen)
        +offset+(k%3===0&&j===1?-68:0)*sh;
     const a=old*(1-.55*span(2717.17,2725.93)*(j===1?0:1));
     back(g,x,cardY,94,148,L,a);
     back(g,x,cardY,81,134,seats[j],a*clamp(distribute+chosen)*(1-stack+chosen));
   }
   const read=span(2695.97+.42*j,2698.44,.33);
   eq('13',hand,yy+180,66,at(2670.26+.47*j,.69),old*(1-stack+chosen),seats[j]);
   seg(hand-48,yy+228,hand+48,yy+228,seats[j],1,read,5);
 }
 // The four factors remain in the same columns when expanded.
 const raise=at(2805.71,1.76),h=612-443*raise;
 const base=1-at(2828.3,1.27);
 for(let j=0;j<4;j++){
    const x=where(j),p=write[j],n=52-j*13;
    eq(R`\Bigl(`,x-74,h,76,at(p,.68),base);
    eq(String(n),x,h-42,64,at(p+.79,.87),base,seats[j]);
    eq('13',x,h+42,64,at(p+1.71,.84),base);
    eq(R`\Bigr)`,x+74,h,76,at(p+2.44,.64),base);
    if(j)eq(R`\cdot`,x-210,h,62,at(p-.19,.57),base);
 }
 eq('=1',1590,785,53,at(2798.56,.92),1-at(2801.45,1.06),V);
 mark(330,282,93,2807.72,2809.87,X);
 const times=[2810.43,2817.48,2819.63], ex=1-at(2840.19,1.22);
 for(let j=0;j<3;j++){
   const x=where(j),t=times[j];
   eq((52-j*13)+'!',x,380,64,at(t,j===0?1.84:1.16),ex,j?seats[j]:W);
   seg(x-134,439,x+134,439,W,at(j?t+1:2812.33,.68),ex);
   eq('13!',x-67,502,59,at(j?t+1.51:2813.32,j?1.04:1.51),ex);
   eq((39-j*13)+'!',x+65,502,59,at(j?t+1.81:2815.17,j?1.04:1.87),ex,seats[j+1]);
   if(j)eq(R`\cdot`,x-210,439,62,at(t-.29,.56),ex);
   if(j===2)continue;
   const cancel=j?2825.57:2822.16;
   seg(x+11,539,x+122,465,C,at(cancel,.68),ex,6);
   seg(x+360,421,x+480,346,C,at(cancel+(j?.57:1.53),.76),ex,6);
 }
 eq(R`|\Omega|=`,638,713,70,at(2828.77,1.31));
 eq(total,1050,713,67,at(2829.81,2.43),1,G);
}

function general(d:Board){
 const {at,eq,mark,seg}=d;
 const l=at(2842.12,1.49);
 eq(R`|\Omega|=`,638,713,70);
 eq(total,1050,713,67,1,1,G);
 eq(R`n_1+n_2+n_3+n_4=n`,960,130,64,1,l);
 mark(960,201,356,2845.33,2848.45);
 eq('n!',960,306,76,at(2849.44,1.37));
 seg(581,376,1339,376,W,at(2851.54,1.03));
 const write=[2854.28,2856.31,2864.61,2861.73];
 for(let i=0;i<4;i++){
   eq('n_'+(i+1)+'!',697+i*176,453,71,at(write[i],i===3?1.98:1.78),1,seats[i]);
 }
 eq(R`\cdots`,1049,453,55,at(2858.6,.89),1-at(2864.05,.46));
 mark(960,529,333,2874.86,2878.05);
}

// The four actual suits. Heart/spade use the same inverted contour; only the spade has a stem.
function pip(g:Stage,k:number,x:number,y:number,r:number,a:number){
 const c=k===1||k===2?C:K,p:Point[]=[];
 if(k===1||k===0){
   for(let j=0;j<72;j++){
     const t=Math.PI*j/36;
     p.push([x+r*Math.sin(t)**3,y+(k===0?1:-1)*r*.055*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+(k===0?3:0))]);
   }
   g.poly(p,{a,fill:c});
 }else if(k===2){
   g.poly([[x,y-r],[x+.8*r,y],[x,y+r],[x-.8*r,y]],{fill:c,a});
 }else{
   g.dot(x,y-.52*r,r*.5,c,a);
   g.dot(x-.45*r,y+.09*r,r*.51,c,a);
   g.dot(x+.45*r,y+.09*r,r*.51,c,a);
 }
 if(k===0||k===3)g.poly([[x,y-.06*r],[x+.35*r,y+.89*r],[x-.35*r,y+.89*r]],{fill:c,a});
}
function ace(d:Board,x:number,y:number,k:number,a:number){
 if(a<=0)return;
 back(d.g,x,y,144,190,W,a);
 d.word('A',x-44,y-60,41,a,k===1||k===2?C:K);
 pip(d.g,k,x,y+10,46,a);
}
function aces(d:Board){
 const {at,span,seg,eq,g,mark}=d;
 // The projected result is identified as |Omega| in the short writing pause at 2888.
 const transfer=at(2884.64,1.89),ty=713-554*transfer,prior=1-span(2924.87,3006.5,1.4);
 eq(total,1050,ty,67,1,prior,G);
 eq(R`|\Omega|=`,638,ty,70,1,1-at(2884.07,.83));
 eq(R`|\Omega|=`,638,ty,70,at(2887.4,2.07),prior);
 const prep=1-at(2926.04,.81);
 eq(A+':',158,532,69,at(2896.86,1.28),prep);
 for(let i=0;i<4;i++){
    const x=mix(480+322*i,where(i),at(2924.92,1.66));
    const a=at(2893.46+.4*i,.71)*prep;
    back(g,x,525,144,190,W,a);
    d.word('A',x,525,81,a,K);
    const widen=at(2929.05+i*.4,.88);
    seg(x-69-28*widen,660-24*widen,x+69+28*widen,660-24*widen,seats[i],at(2893.82+.39*i,.68),1-at(2982.26,1.26),7);
    mark(x,728,59,2913.79+i*.61,2916.78,seats[i]);
 }
 const sel=[2940.74,2956.75,2968.49,2971.82],close=[2943.07,2959.3,2970.71,2973.29];
 const guide=[2938.22,2954.55,2963.42];
 const out=1-at(2982.26,1.26);
 for(let i=0;i<4;i++){
   const x=where(i);

   for(let j=0;j<3;j++){
     if(i<j)continue;
     const t=at(guide[j],1.17);
     const a=out*(1-at(sel[j],.64));
     g.bezier([where(j),310],[where(j),363],[x,362],[x,421],L,{a,st:4,t,arrow:true,main:true});
   }
   const t=at(sel[i],close[i]-sel[i]);
   ace(d,x,201+310*t,i,out*at(2926.91+i*.34,.67));
 }
 const choice=[2943.66,2959.79,2965.07];
 const collapse=at(2982.31,1.68),cy=761-351*collapse;
 for(let j=0;j<3;j++){
   const x=800+j*155;
   eq(String(4-j),x,cy,74,at(choice[j],.97),1-at(3004.08,.79),seats[j]);
   if(j)eq(R`\cdot`,x-77,cy,66,at(choice[j],.46),1-at(3004.08,.79));
   mark(x,811,38,[2947.07,2960.87,2971.26][j],[2949.6,2962.42,2975.71][j],seats[j]);
 }
 // Singletons are the same partition formula with four factorials of one.
 const off=1-at(3004.08,.79);
 eq('4!',951,572,64,at(2985.72,1.28),off);
 seg(676,626,1226,626,W,at(2989.22,.83),off);
 for(let j=0;j<4;j++)eq('1!',741+140*j,706,64,at([2992.56,2994.07,2995.56,2997.14][j],.94),off,seats[j]);
 eq('=',1241,cy,69,at(3000.29,.79),off);
 const left=at(3004.55,1.81),layout=at(3033.55,1.79);
 eq('4!',mix(1377,606,left),cy-4*layout,74,at(3001.87,1.43),1,Y);
 const stage=1-at(3028.37,.98);
 for(let j=0;j<4;j++){
    const x=where(j),a=stage*at(3015.68+.27*j,.93);
    for(let i=0;i<12;i++)back(g,x+(i-5.5)*21,681,82,131,seats[j],a);
    eq('12',x,806,51,at(3019.83+.35*j,.82),stage,seats[j]);
 }
 eq('48',1195,408,70,at(3012.07,.85),1-at(3028.24,.74));
 mark(1050,272,293,3023.41,3026.44);
 eq(rem,1195,408,65,at(3030.29,2.36),1,X);
 // His red bracket links the two factors of |A|, then he points to each in turn.
 seg(1610,293,1647,293,C,at(3038.96,.54));
 seg(1647,293,1647,524,C,at(3039.42,1.11));
 seg(1647,524,1610,524,C,at(3040.56,.53));
 eq(A,1731,408,66,at(3041.21,1.19));
 eq(R`\cdot`,768,408,68,at(3045.86,.73));
 // Lower ratio uses the counts above; no unspoken decimal shortcut on the exit.
 eq('P('+A+')',504,683,64,at(3045.93,1.49));
 eq('=',678,683,61,at(3047.47,.57));
 eq('4!',841,601,66,at(3048.18,1.37),1,Y);
 mark(606,473,59,3049.63,3051.68,Y);
 eq(R`\cdot`,945,601,64,at(3052.08,.67));
 eq(R`48!/(12!)^4`,1198,601,62,at(3052.69,1.73),1,X);
 mark(1195,523,266,3052.27,3057.86,X);
 seg(773,683,1420,683,W,at(3059.35,1.04));
 eq(R`52!/(13!)^4`,1096,770,63,at(3060.91,2.22),1,G);
 mark(1050,272,281,3063.24,3065.2,G);
}
