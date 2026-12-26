import {Stage,Clock,PALETTE as P,PAPER_INK as Ink,onAt,mix,clamp,phaseSwap,type Point} from '../../studio/core';

const {cyan:X,gold:Y,green:Z,gloss:L,white:W,purple:V,coral:R}=P;
const S=String.raw, color=(s:string,c:string)=>S`\textcolor{${c}}{${s}}`;
const A=color('A',X),B=color('B',Y),C=color('C',V),ac=color('A^c',X),bc=color('B^c',Y),cc=color('C^c',V);
const ai=(i:string|number)=>color('A_'+i,X),ab=(i:string|number='')=>color(S`A${i?'_'+i:''}\cap B`,Z);
const prob=(a:string)=>'P('+a+')',given=(a:string,b:string)=>prob(S`${a}\mid ${b}`);
const ABC=S`${ab()}\cap ${C}`,pA=prob(A),pB=prob(B),pAB=prob(ab()),pBA=given(B,A),pCAB=given(C,ab());
class Board{
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(s:number,e:number,d=.58)=>this.at(s,d)*(1-this.at(e,d));
 tex=(v:string,x:number,y:number,n=64,p=1,a=1,c:string=W)=>this.g.tex(v,x,y,n,'formula',{a:a*clamp(6*p),write:p,color:c});
 txt=(v:string,x:number,y:number,n=54,a=1,c:string=W)=>this.g.text(v,x,y,n,'anchor',{a,color:c});
 seg=(x:number,y:number,u:number,v:number,c:string,p=1,a=1,w=4,arrow=false)=>
   this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,a*clamp(6*p),arrow,true);
 mark=(x:number,y:number,r:number,c:string,s:number,e:number)=>this.seg(x-r,y,x+r,y,c,this.at(s,.56),1-this.at(e,.43),5);
 oval=(x:number,y:number,w:number,h:number,c:string,t:number,a=1)=>{
    const pts:Point[]=[];
    for(let j=0;j<=80;j++){const k=-Math.PI*(.5+2*j*t/80);pts.push([x+w*Math.cos(k),y+h*Math.sin(k)]);}
    this.g.path(pts,c,4,clamp(t*6)*a);
 };
 branch=(x:number,y:number,u:number,v:number,c:string,p:number,a=1,h=0)=>{
   this.seg(x,y,u,v,c,p,a,5);
   this.seg(x,y,u,v,W,h,a*p,7);
   this.g.dot(u,v,9,c,a*clamp(5*p-4));
 };
}

// Return to the actual numerical tree for each of the three questions.
function radar(d:Board,pass:number){
 const {at,span,tex,mark,branch,oval,txt}=d;
 for(let i=0;i<2;i++){
   const h=i?587:284;
   branch(103,437,358,h,X,1,1,span(2038.2,2041.8));
   tex(i?ac:A,358,h+(i?69:-72),63);
   tex(i?'0.95':'0.05',175,i?579:292,46);
   for(let j=0;j<2;j++){
     const v=h+(j?86:-86),sig=i?2279.02:2276.39,light=span(i?2288.76:2286.1,i?2291:2288.68);
     branch(358,h,610,v,j?L:Y,1,j?.62:1,j?0:light);
     tex(j?bc:B,685,v,56,1,j?.76:1);
     tex([['0.99','0.01'],['0.10','0.90']][i][j],834,v,49,1,j?.68:1);
     if(!j&&pass>0)oval(685,v,49,49,Z,at(sig,1.38));
   }
 }
 tex(S`${pAB}=${pA}\,${pBA}`,1375,181,59);
 tex('=0.0495',1375,277,55,1,1,Z);
 tex(S`${pB}=${pAB}+P(${ac}\cap ${B})`,1375,407,56);
 tex('=0.1445',1375,511,55,1,1,Y);
 tex(S`${given(A,B)}=\frac{${pAB}}{${pB}}\approx 0.34`,1375,708,64);
 if(pass===0){
   mark(1148,235,129,Z,2035.05,2042.16);mark(1542,235,174,X,2038.45,2042.24);
 }else if(pass===1){
   mark(1114,463,72,Y,2270,2291.75);
 }else{
   mark(1093,777,146,X,2695.73,2718.78);
   mark(1711,777,85,Y,2709.69,2718.79);
 }
}
function paths(d:Board,other:boolean){
 const {at,span,tex,txt,mark,branch,oval,seg}=d;
 if(!other)txt('Multiplication rule',415,86,56,1-at(2051.7));
 const levels=[[461,[310,625]],[914,[216,429,553,685]],[1377,[159,267,371,479,527,581,653,717]]] as const;
 const focus=[2119.3,2122.5,2126.7], trace=[2105.58,2107.3,2109.18];
 const row=[pA,pBA,pCAB];
 for(let i=0;i<3;i++){
   const [x,ys]=levels[i];
   ys.forEach((y,j)=>{
     const u=i===0?122:levels[i-1][0],v=i===0?508:levels[i-1][1][Math.floor(j/2)];
     const hit=j===[0,1,3][i],front=j===0,show=front||hit||j===1||i===2&&j===2;
     const p=at([2046.59,2047.98,2049.23][i]+.23*(j%2),1.34);
     const point=front?span(trace[i],2112.26)+span(focus[i],2131.59)+span([2078,2081.9,2091.86][i],[2081.46,2086.7,2096.55][i]):0;
     branch(u,v,x,y,[X,Y,V][i],p,(show?1:.46)*(.98-(other&&!hit?.36*at(2231):0)),clamp(point+(hit?at(2232.91+i*2.46):0)));
   });
   const y=ys[0],p=at(2070.4+i*1.27,1.25);
   tex(row[i],[245,648,1125][i],[290,170,108][i],47,p);
 }
 tex(A,455,239,52,at(2051.4));tex(ac,442,704,52,at(2053.2));
 tex(ab(),882,151,48,at(2057.65));tex(S`${A}\cap ${bc}`,899,494,47,at(2059.5));
 for(let j=0;j<4;j++){
   tex(S`${j<2?ab():S`${A}\cap ${bc}`}\cap ${j%2?cc:C}`,1608,levels[2][1][j],49,at(2062.9+.97*j,1.28));
 }
 oval(1608,159,199,52,Z,at(2100.06,1.59));
 if(!other){
   const begin=at(2097.93,1.87);
   tex(prob(ABC),539,811,52,begin);
   tex('=',754,811,56,at(2105.47,.6));
   row.forEach((f,i)=>{
     const x=[884,1098,1418][i];
     tex(f,x,811,55,at(trace[i]+.49,1.47));
     mark(x,852,[75,112,160][i],[X,Y,V][i],focus[i],2135.83);
   });
 }else{
   oval(1608,479,202,50,Z,at(2229.77,2));
   seg(1674,703,1434,510,Y,at(2241.66,1.36),1,4,true);
   tex(S`P(${cc}\mid`,1431,776,57,at(2243.57,2.37));
   tex(S`${A}\cap ${bc})`,1660,776,57,at(2245.95,2.45));
   mark(1554,833,233,Y,2250.31,2255.64);
 }
}
function proof(d:Board){
 const {at,tex,txt,mark,seg}=d;
 tex(prob(ABC),960,432,75,1,1-at(2139.48,.8));
 tex(S`${pAB}=${pA}\,${pBA}`,960,214,60,at(2158.11,2.45));
 mark(725,266,142,Z,2160.23,2163.96);
 const l=at(2169.8,.62),r=at(2170.65,.55);
 tex('P(',220,394,70,at(2139.95,1.24));
 tex('(',281,394,70,l);
 tex(ab(),401,394,70,at(2141.21,1.83));
 tex(')',520,394,70,r);
 tex(S`\cap ${C})`,624,394,70,at(2143.11,1.44));
 seg(279,455,521,455,Z,at(2173.53,1.03),1);
 seg(607,455,669,455,V,at(2175.38,.68),1);
 tex('=',838,394,69,at(2182.76,.6));
 tex('P(',976,394,69,at(2183.52,1.12));
 tex(S`${ab()})`,1136,394,69,at(2184.64,2.23));
 tex(S`P(${C}\mid`,1405,394,69,at(2187.07,2.59));
 tex(S`${ab()})`,1613,394,69,at(2189.73,2.53));
 mark(1092,455,170,Z,2201.98,2211.78);
 tex('=',838,619,69,at(2208.59,.63));
 tex('P',967,619,66,at(2209.34,.83));
 tex('('+A+')',1058,619,66,at(2211.93,1.19));
 tex(pBA,1253,619,66,at(2213.37,2.54));
 tex(S`P(${C}\mid`,1492,619,66,at(2216.44,2.03));
 tex(S`${ab()})`,1698,619,66,at(2218.51,2.28));
 mark(1362,696,475,Y,2221.35,2224.36);
}

// The projector drawing: two curved cuts meeting at the upper edge of B.
function partition(d:Board,start:boolean){
 const {g,at,tex,txt,span,seg,mark}=d;
 const show=start?at(2298.78,.85):1,t=start?at(2316.15,1.58):1;
 const edge:Point[]=[[145,223],[870,223],[870,719],[145,719],[145,223]];
 g.path(edge,L,4,show);
 tex(S`\Omega`,811,277,52,1,show);
 const p=start?at(2305.04,1.62):1;
 g.bezier([145,557],[382,561],[540,466],[565,223],X,{st:5,t:p,a:show});
 g.bezier([565,223],[658,367],[670,547],[670,719],X,{st:5,t,a:show});
 const pts:Point[]=[];
 for(let j=0;j<=120;j++){
   const u=Math.PI*2*j/120;
   pts.push([532+264*Math.cos(u),468+171*Math.sin(u)]);
 }
 const b=start?at(2345.16,1.57):1;
 g.poly(pts,{line:Y,st:5,fill:Y,fillAlpha:.19,a:b});
 tex(B,697,465,64,b);
 for(let i=0;i<3;i++){
   const x=[259,310,778][i],y=[302,642,642][i];
   tex(ai(i+1),x,y,62,start?at(2325.7+i*1.01,.86):1);
   mark(x,y+56,54,X,2332.4+2*i,2334.22+2*i);
 }
 if(start){
   txt('Total probability theorem',960,100,58,1-at(2306.11));
   const old=span(2307.66,2314.28);
   tex(S`${A},\quad${ac}`,1342,448,76,1,old);
   txt('Scenarios',1338,222,55,at(2319.52));
   ['Nothing in the air','Airplane','Flock of geese'].forEach((s,i)=>{
     const y=350+i*131;
     tex(ai(i+1),1059,y,59,at(2325.7+i*1.01,.86));
     txt(s,1456,y,51,at([2332.51,2334.18,2336.16][i],1.32),L);
   });
   const m=at(2352.76);
   tex(prob(ai('i')),1192,766,56,at(2355.67,1.94),m);
   tex(given(B,ai('i')),1558,766,56,at(2364.28,2.27));
   mark(1558,821,132,Y,2368.62,2373.09);
   mark(1334,266,129,X,2373.75,2376.06);
   mark(707,513,33,Y,2380.18,2385.25);
 }
}
function totalTree(d:Board){
 const {at,tex,txt,seg,mark,span,branch,oval}=d;
 for(let i=0;i<3;i++){
   const y=282+i*222,x=470,first=2393.72+i*1.97;
   const linger=span(2466.24+i*2.13,2468.16+i*2.13);
   branch(146,501,399,y,X,at(first,.79),1,span(2426.43,2429)+linger);
   tex(ai(i+1),x,y,57,at(first+.82,1.05));
   for(let j=0;j<2;j++){
     const t=[[2400.46,2402.38],[2408.24,2408.91],[2409.72,2410.45]][i][j];
     const v=y+(j?55:-55);
     branch(533,y,805,v,j?L:Y,at(t,.7),j?.64:1,j?0:span(2429,2430.7)+linger);
     if(i===0)tex(j?bc:B,699,v+(j?35:-35),46,at(t+.44,.89));
   }
   const k=y-55;
   tex(ab(i+1),993,k,53,at([2405.06,2412.76,2416.02][i],2.44));
   oval(993,k,139,54,Z,at([2438.42,2440.04,2441.8][i],1.24));
   tex(S`\ast`,1163,k,45,at(2454.7+i*1.13,.64),1,Y);
   const y2=y+15;
   tex(i===0?S`${pB}=`:'+',1362-(i?0:55),y2,52,at(2450.36+i*1.9,.97));
   const [joint,prod]=phaseSwap(at([2487.4,2495.68,2502.23][i],1.37));
   tex(prob(ab(i+1)),1590,y2,61,at(2454.53+i*1.13,1.03),joint);
   tex(prob(ai(i+1)),1485,y2,52,1,prod);
   tex(given(B,ai(i+1)),1705,y2,52,at([2489.33,2498.45,2503][i],1.21),prod);
   mark(1590,y2+53,129,Z,2466.25+2.18*i,2468.39+2.18*i);
 }
 seg(1193,178,1193,722,Y,at(2443.75,1.83),1,4);
 seg(1193,178,1147,178,Y,at(2445.58,.43));
 seg(1193,722,1147,722,Y,at(2445.97,.43));
 tex(B,1193,794,63,at(2446.48,1.12));
}
function weights(d:Board){
 const {at,tex,txt,mark,seg,span}=d;
 partition(d,false);
 txt('Total probability theorem',960,99,56,1-at(2508.22));
 mark(960,160,324,Y,2505.16,2507.94);
 for(let i=0;i<3;i++){
   const x=[259,310,778][i],y=[302,642,642][i];
   mark(x,y+56,52,X,2508.23+.68*i,2511.01);
   mark(x,y+56,52,X,2548.32+.81*i,2553.15);
   mark(x,y+56,52,X,2577.81+.91*i,2582.46);
 }
 mark(699,522,35,Y,2585.34,2588.43);
 tex(S`${pB}=`,1117,302,58);
 for(let i=0;i<3;i++){
   const y=302+i*125;
   if(i)tex('+',1189,y,57);
   tex(prob(ai(i+1)),1341,y,61);
   tex(given(B,ai(i+1)),1641,y,61);
   const k=[2589,2590.55,2591.55][i];
   mark(1341,y+52,94,X,k,2593.42);
   mark(1641,y+52,137,Y,2594.42+2.16*i,2604.09);
   mark(1641,y+52,137,Y,2609.27+i*1.56,2616);
   mark(1641,y+52,137,Y,2616.4+i*2.38,2618.62+i*2.38);
   mark(1341,y+52,94,X,2623.47+i*1.04,2628.77);
   mark(1341,y+52,94,X,2643.63+i*1.03,2644.84+i*1.03);
 }
 mark(1117,356,95,Y,2518.27,2522.18);
 for(let i=0;i<3;i++)mark(1490,354+125*i,229,Z,2523.16+i*1.95,2525.09+i*1.95);
 mark(1117,356,95,Y,2604.14,2608.75);
 const before=1-at(2657.93,.88);
 seg(1226,237,1226,620,X,at(2634.02,1),before);
 seg(1226,237,1458,237,X,at(2635.15,.64),before);
 seg(1458,237,1458,620,X,at(2635.81,1.26),before);
 seg(1458,620,1226,620,X,at(2637.1,.89),before);
 tex(S`\text{add}`,1295,686,49,at(2638.65,1.21),before,X);
 tex(S`\text{to}`,1388,686,49,at(2640,.73),before,X);
 tex('1',1444,686,50,at(2641.11,.76),before,X);
 txt('Weighted average',1394,790,53,span(2649.94,2656.94),Y);
 tex(S`P(${ai(1)})=\frac13=P(${ai(2)})=P(${ai(3)})`,1407,723,54,at(2660.74,2.58),1);
 mark(1407,808,399,X,2668.42,2677.38);
 for(let i=0;i<3;i++)mark(1641,354+125*i,136,Y,2671.79+i*1.48,2678.2);
}
function priors(d:Board){
 const {at,tex,txt,mark,seg,span}=d;
 partition(d,false);
 const intro=1-at(2732.4,.95);
 tex(given(A,B),1390,425,78,1,intro);
 const prior=prob(ai('i')),like=given(B,ai('i')),post=given(ai('i'),B);
 tex(prior,1108,278,64,at(2736.18,1.86));
 txt('Prior probabilities',1513,278,51,at(2740.73),X);
 tex(like,1128,433,60,at(2754.51,2.4));
 txt('Measuring device',1539,433,49,at(2749.86),L);
 mark(1128,488,148,Y,2760.37,2766.31);
 mark(707,523,34,Y,2768.18,2778.46);
 const old=1-at(2805.98,.92);
 tex(S`${pA}=0.05`,1190,679,58,at(2783.53,2.12),old);
 seg(1367,679,1422,679,L,at(2786.38,1.53),old,4,true);
 tex(S`${given(A,B)}\approx 0.34`,1635,679,55,at(2791.65,2.38),old);
 mark(1635,743,161,Y,2795.56,2802.6);
 tex(post,1405,675,76,at(2810.47,2.56));
 mark(1367,742,49,X,2817.37,2832.2);
 mark(1493,742,41,Y,2818.85,2832.2);
 const up=span(2820.51,2824.52);
 d.oval(1108,278,144,65,X,at(2820.52,1.84),up);
 seg(1130,514,1266,620,L,at(2824.15,1.34),1,4,true);
 txt('Revised probabilities',1405,813,48,at(2826.83),Y);
}
function bayes(d:Board){
 const {at,tex,txt,mark,seg}=d;
 const prior=prob(ai('i')),like=given(B,ai('i')),post=given(ai('i'),B);
 tex(post,443,257,73);
 tex('=',665,257,68,at(2839.32,.68));
 tex(prob(ab('i')),1168,196,62,at(2840.96,2.2));
 seg(981,257,1355,257,W,at(2843.54,.69));
 tex(pB,1168,312,62,at(2844.31,1.73));
 tex('=',665,467,68,at(2852.04,.74));
 tex(prior,1003,410,61,at(2853.68,1.63));
 tex(like,1288,410,61,at(2855.73,1.95));
 seg(865,467,1471,467,W,at(2857.72,.72));
 tex(pB,1168,524,62,at(2858.45,.96));
 mark(1003,359,94,X,2861.29,2863.51);
 mark(1288,359,135,Y,2863.72,2869.87);
 mark(1168,575,88,Y,2871.86,2879.42);
 tex('=',665,690,68,at(2882.4,.61));
 tex(S`${prior}\,${like}`,1168,631,61,at(2883.04,1.47));
 seg(799,690,1537,690,W,at(2884.54,.62));
 tex(S`\sum_j`,896,766,54,at(2885.16,1.12));
 tex(given(B,ai('j')),1330,759,60,at(2886.45,2.37));
 tex(prob(ai('j')),1058,759,60,at(2889.78,1.97));
 mark(443,327,158,X,2897.46,2902.2);
 mark(1058,814,93,X,2903.25,2905.22);
 mark(1330,814,141,Y,2905.31,2908.75);
 mark(1288,359,132,Y,2915.35,2921.72);
 mark(443,327,160,X,2922.03,2934.01);
}
function directions(d:Board){
 const {at,tex,txt,seg,mark}=d;
 tex(given(ai('i'),B),960,421,75,1,1-at(2942.01));
 tex(ai('i'),473,290,98,at(2942.21,1.71));
 seg(600,290,1315,290,L,at(2945.89,1.63),1,6,true);
 tex(B,1447,290,98,at(2948.07,1.42));
 tex(S`\text{cause}`,880,209,55,at(2950.82,2.51));
 tex(S`\text{–effect}`,1032,209,55,at(2953.56,2.68));
 tex(S`P(${B}\mid`,887,385,69,at(2957.4,2.27));
 tex(S`${ai('i')})`,1043,385,69,at(2959.8,2.24));
 tex(B,1447,653,98,at(2967.39,1.39));
 seg(1315,653,600,653,L,at(2969.93,1.52),1,6,true);
 tex(ai('i'),473,653,98,at(2971.62,1.71));
 tex(S`\text{inference}`,959,565,56,at(2974.14,2.6));
 tex(S`P(${ai('i')}\mid`,882,750,69,at(2978.83,2.36));
 tex(S`${B})`,1041,750,69,at(2981.25,1.92));
 mark(960,814,168,X,2984.03,2987.53);
 mark(473,373,71,X,2992.64,2995.34);mark(1447,373,71,Y,2995.53,2998.65);
 mark(1447,736,71,Y,3003.05,3006.06);mark(473,736,71,X,3006.79,3011.6);
}
function paper(d:Board){
 const {g,tex,at,txt}=d;
 g.paper([134,70,1652,764],1,21);
 const {prussian:blue,ochre:gold,carbon:dark,emerald:green}=Ink;
 txt("Bayes' rule",464,170,63,1,dark);
 txt('Thomas Bayes',1377,170,53,at(3015.43),blue);
 g.booktabsRule(210,1710,240,dark,{double:true});
 const cause=color('A_i',blue),effect=color('B',gold);
 const numerator=S`P(${cause})\,P(${effect}\mid ${cause})`;
 const den=S`\sum_j P(${color('A_j',blue)})\,P(${effect}\mid ${color('A_j',blue)})`;
 tex(S`P(${cause}\mid ${effect})=\frac{${numerator}}{${den}}`,960,444,84,1,1,dark);
 g.booktabsRule(210,1710,625,Ink.faintRule,{double:false});
 tex(S`P(${cause})`,585,723,64,at(3037.52,1.29),1,blue);
 g.inkLine([762,720,1149,720],green,{arrow:true,t:at(3040.38,1.83),st:5});
 tex(effect,960,671,44,at(3041.05,1.08),1,gold);
 tex(S`P(${cause}\mid ${effect})`,1360,723,64,at(3044.53,1.97),1,dark);
}
export function paint(g:Stage,b:Clock,id:string):void{
 const d=new Board(g,b),i=Number(id.slice(3,5));
 if(id.startsWith('a5_')){
   if(i===1||i===7)radar(d,i===1?0:1);
   else if(i<=3||i===6)paths(d,i===6);
   else if(i<=5)proof(d);
   else if(i<=9)partition(d,true);
   else if(i<=12)totalTree(d);
   else weights(d);
 }else{
   if(i===1)radar(d,2);
   else if(i<=4)priors(d);
   else if(i<=7)bayes(d);
   else if(i<=10)directions(d);
   else paper(d);
 }
}
