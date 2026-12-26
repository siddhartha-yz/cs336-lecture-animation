import {Stage, Clock, PALETTE as P, onAt, mix, clamp, measureTex, phaseSwap, type Point} from '../../studio/core';
// L19. All beats are absolute MIT source seconds. Marks survive semantic cuts.
type Beat = (t:number,d?:number)=>number;
type Paint = (g:Stage,at:Beat)=>void;
const {cyan:C,green:G,gold:Z,white:W,gloss:A,coral:R,lightCyan:B}=P;
const T=String.raw;
const ink=(s:string,c:string)=>'\\textcolor{'+c+'}{'+s+'}';
const X=ink('X',C),x=ink('x',C),mu=ink(T`\mu`,Z),mn=ink('M_n',G);
const EX=`E[${X}]`,varX=T`\operatorname{var}(${X})`;
const D=T`(${X}-${mu})^2`, absD=T`|${X}-${mu}|`;
const sample=T`${mn}=\dfrac{${X}_1+\cdots+${X}_n}{n}`;
function tex(g:Stage,s:string,x:number,y:number,size=62,t=1,a=1,color:string=W,align:'center'|'left'|'right'='center'){
 g.tex(s,x,y,size,'formula',{a:a*clamp(t*6),color,write:t,align});
}
function row(g:Stage,x:number,y:number,n:number,chunks:[string,number,number?][],a=1,left=false,gap=13){
 const widths=chunks.map(([s])=>measureTex(s,n).width);
 let u=left?x:x-(widths.reduce((l,r)=>l+r,0)+(chunks.length-1)*gap)/2;
 chunks.forEach(([s,t,dy=0],i)=>{tex(g,s,u,y+dy,n,t,a,W,'left');u+=widths[i]+gap});
}
function label(g:Stage,s:string,x:number,y:number,size=51,a=1,color:string=Z){
 g.text(s,x,y,size,'anchor',{color,a});
}
function stroke(g:Stage,p:Point,q:Point,c:string,t=1,a=1,w=5,arrow=false,dash=false){
 if(t>0)g.line([...p,mix(p[0],q[0],t),mix(p[1],q[1],t)],c,w,a,arrow,true,dash);
}
function point(g:Stage,at:Beat,t:number,end:number,cx:number,y:number,w:number,c:string=Z){
 stroke(g,[cx-w/2,y],[cx+w/2,y],c,at(t,.66),at(t,.26)*(1-at(end,.68)),4)
}
// Silhouette: original vector illustration of the penguins in the lecture.
function bird(g:Stage,x:number,footY:number,height:number,alpha=1,flip=false){
 if(alpha<=.001)return;
 const h=height/100,p=(u:number,v:number):Point=>[x+(flip?-u:u)*h,footY+(v-100)*h];
 const shape=(fill:string,s:number[],edge?:string)=>{
   let [u,v]=s;
   const q:Point[]=[p(u,v)];
   for(let i=2;i<s.length;i+=6){
     const [a,b,c,d,e,f]=s.slice(i,i+6);
     for(let j=1;j<=8;j++){
       const t=j/8,r=1-t;
       q.push(p(u*r**3+3*a*t*r*r+3*c*r*t*t+e*t**3,v*r**3+3*b*t*r*r+3*d*r*t*t+f*t**3));
     }
     u=e;v=f;
   }
   g.poly(q,{fill,line:edge,a:alpha,st:edge?1.55*h:0});
 };
 const eye=(u:number,v:number,r:number,c:string)=>g.dot(...p(u,v),r*h,c,alpha);
 for(const i of [-11,10]){
   shape(P.gold,[i-12,99,i-13,90,i+10,90,i+13,99,i+6,100,i-7,100,i-12,99]);
 }
 for(const f of [-1,1]){
   shape(P.bg,[14*f,34,25*f,33,40*f,61,37*f,66,33*f,70,21*f,60,17*f,54],P.lightCyan);
 }
 shape(P.bg,[0,1,-19,1,-17,19,-21,34,-29,60,-33,92,-8,94,-4,95,5,95,11,94,35,89,25,55,19,35,15,20,21,1,0,1],P.cyan);
 shape(P.white,[2,25,-13,21,-21,52,-21,70,-21,88,-13,94,1,94,21,94,24,78,20,59,16,40,13,25,2,25]);
 shape(P.gold,[-13,25,-16,16,-8,13,-6,20,-5,24,-11,25,-10,36,-12,32,-13,29,-13,25]);
 shape(P.gold,[10,19,14,17,22,18,28,22,23,22,19,23,13,25]);
 eye(7,13,3.35,P.white); eye(7.8,13.5,1.82,P.bg);
}
const penguins:Paint=(g,at)=>{
 const intro=at(30.43,3.2),away=1-at(35.58,1.04);
 label(g,'Lecture 19',960,334,61,1-at(29.53,1.47),Z);
 label(g,'Limit theorems',960,mix(473,112,intro),mix(90,69,intro),at(26.84,1.12)*away,W);
 const flock=at(35.6,1.25),pick=at(40.09,1),collect=at(70.56,2.56);
 const h=[146,201,171,123,166,200,184,140,176],ids=[1,4,6],xs=[290,615,1004];
 const mean=h.reduce((a,b)=>a+b)/h.length,meanN=ids.reduce((a,i)=>a+h[i],0)/ids.length;
 const scale=mix(1,.73,collect),foot=mix(539,370,collect),end=1-at(140.6,1.79);
 const repick=at(131.28,1.35),[old,next]=phaseSwap(repick),other=[2,3,7];
 const kept=at(47.1,2.7),all=at(51,2.45);
 const ruler=(x:number,y:number,H:number,t:number,c:string,a:number)=>{
   stroke(g,[x,y],[x,y-H],c,t,a,4);stroke(g,[x-9,y],[x+9,y],c,1,a,4);
   stroke(g,[x-9,y-H*t],[x+9,y-H*t],c,1,a,4)
 };
 const s0=at(55.34,2.3);
 const tag=1-at(69,1.35);
 label(g,'Population',mix(960,679,collect),mix(202,111,collect),56,flock*(1-at(139.91,1.01)),W);
 for(let i=0;i<h.length;i++){
   const x=mix(187+190*i,158+126*i,collect),H=h[i]*scale;
   const one=i===3?1:1-.68*pick*(1-kept);
   const a=at(35.66+i*.14,1.2)*one*end;
   bird(g,x,foot,H,a,[2,5,6,8].includes(i));
   const t=i===3?at(42.22,1.18):at(46.93+i*.18,1);
   ruler(x+78,foot,H,t,C,t*end*(1-s0+at(64.33+i*.19,.56)*(1-collect)));
   const k=ids.indexOf(i),sel=at(72.19+k*.73,.78);
   stroke(g,[x-42,foot+13],[x+42,foot+13],G,sel,(k<0?0:old)*sel*end,6);
   stroke(g,[x-42,foot+13],[x+42,foot+13],G,1,other.includes(i)?next*end:0,6);
   stroke(g,[x-42,foot+13],[x+42,foot+13],B,all,all*(1-s0),5);
 }
 stroke(g,[101,foot+4],[mix(1792,1243,collect),foot+4],A,1,flock*end,.94);
 tex(g,X,835,foot-h[3]-45,60,at(42.51,.8),1-kept);
 const e=at(44.07,1.24),muLine=foot-mean*scale;
 stroke(g,[99,muLine],[mix(1793,1243,collect),muLine],Z,kept,.85*kept*end,3,false,true);
 tex(g,mu,mix(1824,1280,collect),muLine,52,kept,end);
 tex(g,EX,960,691,79,e,tag);
 point(g,at,55.47,59.1,960,759,177,Z);
 tex(g,'=?',1120,691,76,at(60.32,.88),tag);
 // The sample is copied out of the same row; its heights stay on the same scale.
 for(let k=0;k<3;k++){
   const i=ids[k],s=at(72.82+.8*k,1.87),xx=mix(158+126*i,xs[k],s);
   const yy=mix(foot,724,s),H=scale*h[i],v=at(77.63+k*.62,.93);
   bird(g,xx,yy,H,s*end*old,k===2);
   bird(g,xx,yy,scale*h[other[k]],next*end,k===0);
   ruler(xx+86,yy,mix(H,scale*h[other[k]],repick),v,C,v*end);
   tex(g,X+'_'+['1','2','n'][k],xs[k],792,53,v,end);
 }
 tex(g,T`\cdots`,813,662,57,at(76,1.2),end);
 tex(g,sample,1503,622,64,at(81.39,2.71),end);
 const sm=at(84.12,2.03),meanSample=mix(meanN,other.reduce((a,i)=>a+h[i],0)/3,repick);
 stroke(g,[191,724-meanSample*scale],[1115,724-meanSample*scale],G,sm,sm*end,3,false,true);
 point(g,at,89.16,92.63,1503,725,465,G);
 row(g,1503,476,50,[[T`\text{Sample}`,at(94.25,2.76)],[T`\text{mean}`,at(98.72,2.1)]],end);
 tex(g,EX,1503,247,70,at(106.12,2.58),end);
 label(g,'Expected value',1503,111,54,at(112.34,1.17)*(1-at(139.91,1.01)),Z);
 point(g,at,114.56,117.77,675,406,1115,Z);
 point(g,at,118.43,122.76,650,846,813,G);
 label(g,'number',1503,345,48,at(124.71)*end,A);
 label(g,'random variable',1503,786,48,at(127.31)*end,A);
};
const close:Paint=(g,at)=>{
 penguins(g,at);
 label(g,'Limit theorems',960,104,71,at(141.03,1.06));
 tex(g,T`n\longrightarrow\infty`,960,259,71,at(142.37,1.75));
 tex(g,sample,687,464,75,at(145.55,2.12));
 tex(g,T`\overset{?}{\longrightarrow}`,1142,440,74,at(150.15,1.11));
 tex(g,EX,1368,463,78,at(151.53,1.06));
 label(g,'What does it mean to get close?',960,711,57,at(154.61,1)*(1-at(161.2,1.7)),W);
 point(g,at,163.7,167.46,960,172,482);
 tex(g,T`${X}_1,\,\ldots,\,${X}_n\quad\text{i.i.d.}`,960,705,66,at(168.45,2.44),1-at(174.23,.73));
 point(g,at,172,174.3,690,571,504,G);
 label(g,'Why bother?',960,710,57,at(175.09,1.34),W);
 point(g,at,184.07,186.53,690,571,500,G);
 point(g,at,186.89,188.1,1368,538,172,Z);
};
const exact:Paint=(g,at)=>{
 label(g,'Why bother?',960,111,68);
 const wide=at(214.24,1.34),limit=at(236.66,2.12);
 tex(g,T`${X}_1,\,${X}_2`,475,279,66,at(197.34,1.43));
 tex(g,T`p_{\!\scriptscriptstyle X_1,X_2}(x_1,x_2)`,475,458,57,at(200.74,1.2));
 tex(g,T`f_{\!\scriptscriptstyle X_1,X_2}(x_1,x_2)`,475,610,57,at(202.27,1.23));
 stroke(g,[927,233],[927,725],A,at(210.6,1.67),.5,2);
 tex(g,T`${X}_1,\,\ldots,\,${X}_{100}`,1381,279,66,wide,1-limit);
 tex(g,T`${X}_1,\,\ldots,\,${X}_n`,1381,279,66,at(238.78,1.22));
 label(g,'Exact answers',1379,455,55,at(218.18,1.2)*(1-limit),W);
 tex(g,T`\displaystyle\sum_{${x}_1}\sum_{${x}_2}\cdots\sum_{${x}_{100}}`,1381,631,63,at(224.94,2.54),1-at(240.09,1.47));
 tex(g,T`n\longrightarrow\infty`,1381,455,71,at(240.66,1.2));
 label(g,'Useful answers',1381,630,54,at(248.7,1.21),G);
};

const plan:Paint=(g,at)=>{
 const fade=1-at(331.77,2.32);
 label(g,'Limit theorems',960,109,70,fade);
 const pair=at(267.04,1.2)*(1-at(344.75,.82));
 label(g,'Probabilities',646,276,55,pair,C);
 tex(g,T`\longleftrightarrow`,957,276,66,at(267.79,1.18),1-at(344.75,.82));
 label(g,'Expected values',1305,276,55,at(268.38,1.05)*(1-at(344.75,.82)),Z);
 label(g,'Markov inequality',644,389,52,at(270.75,1.47)*fade,W);
 label(g,'Chebyshev’s inequality',1305,389,52,at(276.92,1.29)*fade,W);
 stroke(g,[318,475],[1602,475],A,at(280.12,1.37),.59*fade,2);
 label(g,'Convergence',640,571,55,at(282.08,1.38)*fade,W);
 row(g,1305,571,62,[[mn,at(297.15,1.13)],[T`\longrightarrow`,at(298.8,.9)],[EX,at(301.98,1.42)]],fade);
 label(g,'Weak law of large numbers',960,741,60,at(305.77,1.55)*fade,G);
 point(g,at,321.96,325,960,806,675,G);
};

const aZ=ink('a',Z),cZ=ink('c',Z),pX=T`p_{${X}}(${x})`,tail=T`P(${X}\ge ${aZ})`;
const markov=T`${EX}\ge ${aZ}\,${tail}`;
const mark:Paint=(g,at)=>{
 plan(g,at);
 const shrink=at(470.72,2.34),alpha=1-shrink;
 row(g,960,91,64,[[T`\text{Markov}`,at(337.68,2.8)],[T`\text{inequality}`,at(340.67,2.8)]]);
 stroke(g,[1232,143],[688,143],Z,at(344.04,1.05),at(344.04,.45),3);
 tex(g,T`${X}\ge 0`,429,236,72,at(345.81,1.92),alpha);
 tex(g,EX,1043,236,67,at(355.13,1.99),alpha);
 tex(g,'=',1187,236,67,at(357.14,.56),alpha);
 function sum(y:number,t:number,sub:number,end:number,term:string,base:number,pmf:number,sel=false){
   tex(g,T`\displaystyle\sum`,1305,y,64,at(t,1.28),alpha);
   tex(g,sel?T`${x}\ge ${aZ}`:x,1305,y+74,44,at(sub,end-sub),alpha);
   tex(g,term,1409,y,63,at(base,.83),alpha);
   tex(g,pX,1557,y,63,at(pmf,2.56),alpha)
 }
 sum(236,357.72,359,359.72,x,360.2,361.46);
 point(g,at,371.6,373.44,1305,347,54,C);
 point(g,at,374.16,376.14,1409,285,56,C);
 point(g,at,376.9,379.14,1557,294,177,C);
 tex(g,T`\ge`,1187,412,66,at(386.14,.96),alpha);
 sum(412,387.55,389.08,391.48,x,391.69,393.38,true);
 point(g,at,402.53,405.29,1305,527,127);
 point(g,at,405.29,408.64,1409,460,62,C);
 tex(g,T`\ge`,1187,588,66,at(409.26,1.11),alpha);
 sum(588,411.09,412.95,414.65,aZ,414.73,415.42,true);
 point(g,at,418.79,422,1409,637,54);
 point(g,at,423.47,426.35,1557,641,176,C);
 row(g,1160,776,65,[['=',at(429.14,.61)],[aZ,at(429.98,.78)],[T`P(${X}`,at(430.9,1.73)],[T`\ge ${aZ})`,at(432.67,1.64)]],alpha,true,17);
 point(g,at,440.89,442.56,1043,297,161,C);
 point(g,at,443.01,446.62,1397,832,339);
 point(g,at,452.06,454.24,1043,297,161,C);
 point(g,at,455.14,458.11,1448,832,270);
 // Each step has width p_X(x), height x: its area is the summand.
 // Two reductions of area mirror the two inequalities on the right.
 const by=658,cut=211,r=at(391.18,1.57),drop=at(393.26,2.23),cap=at(414.86,2.27);
 const choose=at(423.19,1.8);
 let u=135;
 [80,117,99,90,80,147].forEach((w,i)=>{
   const h=[64,110,156,233,265,341][i],t=at(364.36+i*.37,1.7);
   const y=by-t*(i<3?h:mix(h,cut,cap));
   const box:Point[]=[[u,by],[u,y],[u+w,y],[u+w,by]];
   const a=alpha*t;
   g.poly(box,{fill:C,fillAlpha:.47,line:C,st:2.2,a:a*(i<3?1-.87*drop:1-.64*cap)});
   if(i>=3)g.poly(box,{fill:Z,fillAlpha:.57,line:Z,st:2,a:a*cap});
   u+=w;
 });
 stroke(g,[112,by],[779,by],A,at(361.86,1.3),alpha,2);
 tex(g,x,807,494,49,at(364.75,1.17),alpha*(1-r));
 const height=at(364.74,1.44);
 stroke(g,[775,by],[775,by-341],C,height,alpha*(1-r),4);
 tex(g,pX,674,746,51,at(367.12,1.52),alpha*(1-choose));
 stroke(g,[601,685],[748,685],C,at(367.04,1.47),alpha*(1-choose),4);
 stroke(g,[98,by-cut],[768,by-cut],Z,r,alpha*r,3,false,true);
 tex(g,aZ,83,by-cut,47,r,alpha);
 stroke(g,[431,690],[748,690],Z,choose,alpha*choose,4);
 tex(g,tail,590,756,49,at(427.19,2.04),alpha);
 tex(g,markov,960,381,82,at(473.38,1.7));
 tex(g,T`${X}\ge0`,960,586,62,1,at(473.4,1.14));
};
const squared:Paint=(g,at)=>{
 const lift=at(488.44,3.71);
 row(g,960,91,64,[[T`\text{Markov}`,1],[T`\text{inequality}`,1]],1-at(488.44,1.52));
 stroke(g,[1232,143],[688,143],Z,1,1-at(488.44,1.52),3);
 tex(g,markov,mix(960,784,lift),mix(381,110,lift),mix(82,57,lift));
 tex(g,T`${X}\ge0`,mix(960,1284,lift),mix(586,110,at(490.4,1.92)),mix(62,57,lift),1,1);
 point(g,at,482.03,485.63,960,641,190,C);
 const d=at(494.56,2.5);
 tex(g,T`(${X}-${mu})`,508,361,72,d);
 tex(g,'2',654,322,47,at(497.1,.79));
 tex(g,T`${mu}=${EX}`,510,223,62,at(498.58,2.75));
 point(g,at,502,503.77,515,432,317,C);
 tex(g,T`E\big[`,315,361,72,at(508.12,1.55));
 tex(g,T`\big]`,705,361,72,at(509.86,1.08));
 tex(g,T`\ge`,813,361,72,at(511.28,.95));
 point(g,at,519.07,523.82,784,169,512);
 tex(g,T`P\big(`,941,361,70,at(530.35,1.96));
 tex(g,T`(${X}-${mu})`,1149,361,70,at(532.4,2.64));
 tex(g,'2',1297,322,45,at(535.16,.71));
 tex(g,T`\ge`,1377,361,70,at(536.14,.92));
 tex(g,aZ,1460,361,70,at(538.29,.78));
 tex(g,'2',1491,322,45,at(541.49,.78),1,Z);
 tex(g,T`\big)`,1540,361,70,at(542.51,1.11));
 tex(g,T`${aZ}^2`,1652,351,70,at(546.76,1.32));
 tex(g,T`${aZ}>0`,1638,223,49,at(553.05,1.29),1,A);
 tex(g,'=',813,528,70,at(554.69,.78));
 tex(g,T`P\big(`,941,528,70,at(555.62,1.72));
 tex(g,T`|${X}-${mu}|`,1149,528,70,at(557.61,2.79));
 tex(g,T`\ge`,1377,528,70,at(561.45,1.22));
 tex(g,T`${aZ}\big)`,1489,528,70,at(562.91,1.21));
 tex(g,T`${aZ}^2`,1652,518,70,at(565.55,1.36));
 for(let i=0;i<2;i++){
   const u=179+i*20;
   g.bezier([u+45,381],[u-41,445],[u-41,633],[u+45,717],W,{st:3.5,t:at(568+i*.61,.66),a:at(568+i*.61,.32)});
 }
 tex(g,varX,436,727,72,at(569.66,2.8));
 point(g,at,574.65,578.26,436,795,242,C);
 point(g,at,578.43,581.43,1206,600,624);
 point(g,at,586.24,588.17,436,795,242,C);
 point(g,at,588.63,594.17,1206,600,624);
};


const prob=(size:string)=>T`P\big(${absD}\ge ${size}\big)`;
const sig=T`\sigma^2`,sq=T`(${x}-${mu})^2`,fd=T`f_{${X}}(${x})\,d${x}`;
const lo=T`\displaystyle\int_{-\infty}^{${mu}-${cZ}}`,hi=T`\displaystyle\int_{${mu}+${cZ}}^{\infty}`;
const title=(g:Stage,a=1)=>label(g,'Chebyshev’s inequality',960,92,64,a);
const bound=T`${prob(cZ)}\le\dfrac{${sig}}{${cZ}^2}`;
const direct:Paint=(g,at)=>{
 const project=at(621.57,1.22),page=1-project;
 const [prev,now]=phaseSwap(project);
 label(g,'Markov inequality',960,92,64,prev);
 tex(g,T`${markov},\qquad ${X}\ge0`,960,239,58,1,page);
 tex(g,T`${varX}=E\big[${D}\big]`,960,431,70,1,page);
 point(g,at,601.4,603.9,1122,499,268,C);
 tex(g,T`${varX}\ge ${prob(aZ)}\,${aZ}^2`,960,674,75,1,page);
 point(g,at,609.9,612.41,960,762,796);
 title(g,now);
 const keep=1-at(641.86,1.68);
 tex(g,T`${mu}=${EX},\quad ${sig}=${varX}`,960,526,61,1,project*keep);
 label(g,'Continuous',960,716,52,at(626.54)*keep,B);
 const shift=at(641.52,3.14),dx=mix(0,-476,shift);
 const alpha=1-at(718.82,.92);
 const op=dx+759;
 tex(g,sig,op-108,228,58,at(632.97,1.04),alpha);
 tex(g,'=',op,235,57,at(633.91,.53),alpha);
 tex(g,T`\displaystyle\int ${sq}${fd}`,op+62,232,56,at(634.39,2.55),alpha,W,'left');
 tex(g,T`\ge`,283,400,57,at(642.21,1.11),alpha);
 const x0=345;
 row(g,x0,400,55,[[lo,at(646.91,2.54)],[sq+fd,at(649.48,2.34)],['+',at(665.51,.64)],[hi,at(666.08,1.53)],[sq+fd,at(667.79,2.51)]],alpha,true,17);
 // The two tails are disjoint. Keep the distances on the same horizontal axis.
 const axis=at(643.85,2.23),base=753;
 const center=at(651.12,.9);
 stroke(g,[191,base],[1727,base],A,axis,axis*alpha,3,true);
 tex(g,x,1776,base,53,axis,alpha);
 stroke(g,[960,base-17],[960,base+17],Z,center,center*alpha,5);
 tex(g,mu,960,base+62,51,center,alpha);
 const l=at(654.99,1.72),r=at(665.7,1.82);
 for(const side of [-1,1]){
   const u=960+side*329,s=side<0?l:r;
   stroke(g,[u,base],[u+side*428,base],R,s,alpha*s,8,true);
   g.dot(u,base,9,R,s*alpha);
   tex(g,T`${mu}${side<0?'-':'+'}${cZ}`,u,base+62,50,s,alpha);
 }
 point(g,at,659.76,664.06,636,493,561,R);
 point(g,at,666.72,669.76,1233,493,565,R);
 const example=at(676.47,1.33),far=1-at(689.78,1.03);
 g.dot(1515,base,12,C,example*far);
 tex(g,x,1515,base+62,51,example,far);
 stroke(g,[960,base-52],[1515,base-52],C,at(679.2,1.09),far,4,true);
 tex(g,T`${x}-${mu}\ge ${cZ}`,1238,base-111,53,at(680.66,1.88),far);
 tex(g,T`${sq}\ge ${cZ}^2`,636,base-111,53,at(683.47,2.2),far);
 point(g,at,686.53,690.01,1192,466,180,Z);
 // Replacing the squared distance by its lower bound factors out c^2.
 const [integral,result]=phaseSwap(at(710.77,1.04));
 tex(g,T`\ge`,283,582,57,at(691.02,.73),alpha);
 tex(g,T`${cZ}^2`,387,572,58,at(691.82,1.1),alpha);
 row(g,467,582,51,[[T`\Big(`,at(693.05,.74)],[lo+fd,at(696.61,1.6)],['+',at(696.22,.70)],[hi+fd,at(693.47,2.32)],[T`\Big)`,at(698.35,.67)]],alpha*integral,true,12);
 point(g,at,699.13,701.53,388,624,81,Z);
 point(g,at,704.01,706.93,680,665,325,R);
 point(g,at,707.76,710.47,1047,665,292,R);
 tex(g,prob(cZ),466,582,59,at(711.64,2.75),alpha*result,W,'left');
 const carry=at(719.82,.77);
 const equation=T`${sig}\ge ${cZ}^2\,${prob(cZ)}`;
 tex(g,equation,960,306,69,1,carry);
 tex(g,T`${sig}\ge ${aZ}^2\,${prob(aZ)}`,960,589,69,at(725.86,1.63),1-at(730.66,1.45));
 point(g,at,733.05,735.04,799,382,94,Z);
 tex(g,bound,960,586,75,at(735.32,2.74));
 tex(g,T`${cZ}>0`,1483,586,48,at(742.57,1.19),1,A);
 point(g,at,746.38,749.92,860,689,502,C);
 point(g,at,750.51,753.85,1246,689,111,Z);
};


const K=ink('k',Z),ks=T`${K}\sigma`;
const spread:Paint=(g,at)=>{
 title(g);
 const transfer=at(755.13,2.67),replace=at(786.42,2.25);
 tex(g,T`${sig}\ge ${cZ}^2\,${prob(cZ)}`,960,306,69,1,1-at(754.97,1.04));
 tex(g,bound,960,mix(586,265,transfer),75);
 tex(g,T`${cZ}>0`,1483,mix(586,265,transfer),48,1,1,A);
 const sd=mix(290,211,at(761.69,3.14));
 const c=mix(293,433,at(775.56,2.94));
 const a=at(757.96,1.33)*(1-replace);
 const y=708,f=(x:number)=>y-172*290/sd*Math.exp(-.5*((x-960)/sd)**2);
 const curve=(x0:number,x1:number,color:string)=>{
   const ps:Point[]=Array.from({length:81},(_,i)=>{const x=mix(x0,x1,i/80);return [x,f(x)]});
   g.poly([[x0,y],...ps,[x1,y]],{fill:color,fillAlpha:color===R?.76:.26,a});
   g.path(ps,color,4,a,true);
 };
 curve(98,960-c,R);curve(960-c,960+c,C);curve(960+c,1822,R);
 stroke(g,[85,y],[1835,y],A,1,a,3,true);
 stroke(g,[960,y+8],[960,f(960)-11],Z,1,a,3,false,true);
 tex(g,mu,960,y+77,58,1,a);
 for(const side of [-1,1]){
   const u=960+side*c;
   stroke(g,[u,y+11],[u,f(u)-42],Z,1,a,4);
   tex(g,T`${mu}${side<0?'-':'+'}${cZ}`,u,y+77,55,1,a);
 }
 point(g,at,769.13,771.14,1260,267,93,Z);
 point(g,at,772.01,774.12,839,351,447,C);
 point(g,at,789.18,791.45,1053,351,67,Z);
 const [prev,now]=phaseSwap(at(798.81,1.21));
 tex(g,T`${K}>0`,666,471,59,at(794.21,.97),prev);
 tex(g,T`\sigma=\sqrt{${varX}}`,1127,471,59,at(796.17,1.64),prev);
 tex(g,T`${cZ}=${ks}`,776,471,62,at(799.74,1.08),now);
 tex(g,T`${K},\,\sigma>0`,1153,471,54,at(800.94,1.33),now,A);
 tex(g,T`${prob(ks)}\le`,781,688,68,at(800.84,1.6));
 tex(g,T`\dfrac{${sig}}{${K}^2\sigma^2}`,1165,688,68,at(802.92,2.12));
 stroke(g,[1129,682],[1208,592],R,at(805.56,.69),at(805.56,.33),5);
 stroke(g,[1169,774],[1245,695],R,at(806.21,.68),at(806.21,.31),5);
 tex(g,T`=\dfrac{1}{${K}^2}`,1373,688,68,at(807.28,1.64));
 point(g,at,812.22,815.98,876,780,120,Z);
};
const quiz:Paint=(g,at)=>{
 title(g);

 tex(g,T`${prob(ks)}\le\dfrac{1}{${K}^2}`,960,272,69);
 tex(g,T`${K},\,\sigma>0`,1473,272,48,1,1,A);
 label(g,'Quiz scores',960,470,56,at(821.16,1.06),B);
 const three=ink('3',Z);
 tex(g,T`${prob(three+T`\sigma`)}`,772,675,72,at(826.31,2.44));
 tex(g,T`\le`,1130,675,72,at(833.56,.67));
 tex(g,T`\dfrac{1}{9}`,1250,675,74,at(834.09,1.38));
 point(g,at,837.37,840.13,781,772,499);
};
const recap:Paint=(g,at)=>{
 title(g);
 tex(g,bound,960,387,82);
 tex(g,T`${cZ}>0`,1512,387,48,1,1,A);
 tex(g,T`${K},\,\sigma>0`,1512,674,48,1,1,A);
 tex(g,T`${prob(ks)}\le\dfrac{1}{${K}^2}`,960,674,76);
 point(g,at,850.32,851.28,846,493,522,C);
 point(g,at,851.61,852.61,1274,493,114,Z);
 point(g,at,856.16,858.32,1274,388,93,Z);
 point(g,at,858.72,860.91,846,493,522,R);
};

export function paint(g:Stage,b:Clock,id:string):void{
 const at:Beat=(t,d=1)=>onAt(b,Math.round(t*60),Math.round(d*60));
 const a1=[penguins,penguins,penguins,penguins,close,exact,plan,mark,mark,mark,squared,squared];
 const a2:Paint[]=[direct,direct,direct,direct,spread,spread,quiz,recap];
 (id.startsWith('a1')?a1:a2)[Number(id.slice(3,5))-1](g,at);
}
