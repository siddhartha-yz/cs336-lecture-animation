import {Stage, Clock, PALETTE as P, onAt, mix, clamp, measureTex, phaseSwap, type Point} from '../../studio/core';
// Absolute source seconds. The rhythm of the chalk differs from the rhythm of the words.
type Beat = (t:number,d?:number)=>number;
type Paint = (g:Stage,at:Beat)=>void;
const {cyan:C,green:G,gold:Z,white:W,gloss:A,coral:R,lightCyan:B}=P;
const T=String.raw;
const ink=(s:string,c:string)=>'\\textcolor{'+c+'}{'+s+'}';
const x=ink('x',C),y=ink('y',G),X=ink('X',C),Y=ink('Y',G);
function tex(g:Stage,s:string,x:number,y:number,size=62,t=1,a=1,color:string=W,align:'center'|'left'|'right'='center'){
 g.tex(s,x,y,size,'formula',{a:a*clamp(t*6),color,write:t,align});
}
// Reserve a whole row before writing its clauses so the previous ink never moves.
function phrase(g:Stage,x:number,y:number,n:number,chunks:[string,number][],a=1,left=false,gap=13){
 const widths=chunks.map(([s])=>measureTex(s,n).width);
 let u=left?x:x-(widths.reduce((l,r)=>l+r,0)+(chunks.length-1)*gap)/2;
 chunks.forEach(([s,t],i)=>{tex(g,s,u,y,n,t,a,W,'left');u+=widths[i]+gap});
}
function label(g:Stage,s:string,x:number,y:number,size=51,a=1,color:string=Z){
 g.text(s,x,y,size,'anchor',{color,a});
}
function stroke(g:Stage,p:Point,q:Point,c:string,t=1,a=1,w=5,arrow=false,dash=false){
 if(t>0)g.line([...p,mix(p[0],q[0],t),mix(p[1],q[1],t)],c,w,a,arrow,true,dash);
}
function under(g:Stage,x:number,y:number,w:number,t:number,a=1,c:string=Z){
 stroke(g,[x-w/2,y],[x+w/2,y],c,t,a,4)
}
const ey=T`E[${X}\mid ${Y}]`, obs=T`${Y}=${y}`,eyv=T`E[${X}\mid ${obs}]`;
const vy=T`\operatorname{var}(${X}\mid ${Y})`, vyv=T`\operatorname{var}(${X}\mid ${obs})`;
const ex=`E[${X}]`, vx=T`\operatorname{var}(${X})`, hx=T`\dfrac{${y}}2`,hY=T`\dfrac{${Y}}2`;
const it=T`E\big[${ey}\big]`, vMean=T`\operatorname{var}\big(${ey}\big)`, meanV=T`E\big[${vy}\big]`;
const pp=T`p_{${Y}}(${y})`, gx=T`${ink('g',Z)}(${Y})`, gy=T`${ink('g',Z)}(${y})`;
function point(g:Stage,at:Beat,t:number,end:number,cx:number,y:number,w:number,c:string=Z){
 under(g,cx,y,w,at(t,.85),at(t,.33)*(1-at(end,.9)),c)
}
const intro:Paint=(g,at)=>{
 const shift=at(42.9,2.3);
 label(g,'Lecture 12',960,mix(352,121,shift),62,at(21.3,1.7),Z);
 label(g,'Probability theory',960,490,82,at(28.45,1.8)*(1-shift),W);
 label(g,'Chapter 4',960,248,55,at(44.8),A);
 stroke(g,[350,319],[1570,319],P.axis,at(47.1,2),.8,2);
 const words=['Conditional expectation','Conditional variance','Sum of a random number of','independent random variables'];
 words.forEach((s,i)=>label(g,s,727,[413,551,690,755][i],52,at([50.9,65.49,84.36,87.4][i],1),W));
 tex(g,ey,1460,413,72,at(56.6,2.67));
 tex(g,vy,1460,551,72,at(66.65,2.8));
 tex(g,T`${X}_1+\cdots+${X}_{${ink('N',R)}}`,1460,724,68,at(87.05,2.7));
};
const conditional:Paint=(g,at)=>{
 label(g,'Conditional expectation',960,mix(402,119,at(97.39,2.22)),73);
 tex(g,obs,960,260,73,at(108.9,2));
 label(g,'Discrete',350,443,58,at(99.9),B);
 tex(g,T`${X},\,${Y}`,350,531,57,at(101.7,1.7));
 const lhs=T`${eyv}=`;
 phrase(g,1146,455,65,[[lhs,at(105.6,2.7)],[T`\displaystyle\sum_{${x}}${x}`,at(112.5,2.6)],[T`p_{${X}\mid ${Y}}(${x}\mid ${y})`,at(117.9,2.55)]]);
 point(g,at,121.6,127.8,1525,520,295,G);
 label(g,'Continuous',350,694,58,at(132),B);
 phrase(g,1146,694,65,[[lhs,at(134.7,2.1)],[T`\displaystyle\int ${x}`,at(137,1.33)],[T`f_{${X}\mid ${Y}}(${x}\mid ${y})\,d${x}`,at(138.86,2.8)]]);
};
const cuts:Paint=(g,at)=>{
 const u=at(188.04,3.7),q=at(163.35,1.5),r=at(183,1.63),A0=at(157.14,1.68);
 const len=1380-568*u,left=270-154*u,line=445-22*u;
 const first=left+len*.68, second=left+len*.22;
 const read=1-at(193.64,2.1),prior=1-at(224,1.3);
 label(g,'Conditional expectation',960,119,73,1-at(150.13,1.38));
 tex(g,eyv,960,409,85,1,1-at(153.2,2.31));
 label(g,'Stick example',960,118,69,at(152.29,1.31)*(1-at(187.94,2.5)));
 stroke(g,[left,line],[left+len,line],Z,A0,A0,13);
 stroke(g,[left,line-25],[left,line+25],W,at(157),A0,5);
 stroke(g,[left+len,line-25],[left+len,line+25],W,at(158.5),at(158.5),5);
 tex(g,'0',left,line+81,58,at(157.8));
 tex(g,T`\ell`,left+len,line+81,66,at(159,1.2));
 stroke(g,[left,line],[first,line],G,1,q,14);
 stroke(g,[first,line-43],[first,line+43],G,at(163.2,.75),q,6);
 tex(g,Y,first,line-103,74,at(164.5,.9),read);
 tex(g,y,first,line-103,74,at(195.9,1.35));
 stroke(g,[left,line],[second,line],C,1,r*read,14);
 stroke(g,[second,line-37],[second,line+37],C,at(183,.83),r*read,6);
 tex(g,X,second,line-103,74,at(184,1.26),read);
 // The first and second cuts each cover an entire uniform interval.
 const move=(start:number,end:number,width:number,hei:number,c:string)=>{
  const a=at(start,1.27)*(1-at(end,1.2)),v=line+244;
  g.poly([[left,v],[left+width,v],[left+width,v-hei],[left,v-hei]],{fill:c,fillAlpha:.28,a});
  stroke(g,[left,v-hei],[left+width,v-hei],c,at(start,1.6),a,5)
 };
 move(161.66,168.98,len,83,G);
 move(176.9,199.28,first-left,83/.68,C);
 tex(g,eyv,1390,263,80,at(189.15,2.7));
 tex(g,T`${X}\mid ${obs}\sim \operatorname{Unif}(0,${y})`,1390,128,54,at(201.6,2.67));
 const center=(left+first)/2,k=at(207.85,1.5);
 stroke(g,[center,line-39],[center,line+39],Z,k,k,6);
 tex(g,hx,center,line+121,68,at(211.6,1.7));
 tex(g,T`=${hx}`,1390,447,78,at(211.19,2.5));
 label(g,'number',1390,611,54,at(219.6,1.18)*prior,Z);
 tex(g,T`E[${X}\mid ${Y}=3.5]`,1390,611,72,at(226.37,2.58));
 tex(g,T`=${ink('1.75',Z)}`,1390,744,78,at(237.2,1.74));
 point(g,at,239.95,243.1,1390,802,272);
};

// Fan out copies of the retained interval. Heights are conditional densities,
// not the joint density. Every sheet runs 0..v and has height 1/v in stick units.
function intervals(g:Stage,at:Beat,v:number,opening:number,rise:number,guide:number){
 const n=812-240*opening,depth=260*opening;
 const map=(a:number,u:number,z=0):Point=>[116+depth*u+n*a,423+opening*(331-411*u)-z*rise*124];
 const axis=map(0,0);
 stroke(g,axis,map(1,0),A,1,opening,3,true);
 stroke(g,axis,map(0,1.07),G,1,opening,3,true);
 tex(g,x,727,798,56,1,opening);
 tex(g,y,314,308,56,1,opening*(1-rise));
 stroke(g,map(0,v),map(1,v),Z,1,1-opening,13);
 const edge=map(1,v);stroke(g,[edge[0],edge[1]-25],[edge[0],edge[1]+25],W,1,1-opening,5);
 tex(g,T`\ell`,928,504,66,1,1-opening);
 tex(g,'0',116,mix(504,807,opening),58);
 for(let j=10;j>=3;j--){
  const u=j/10, p=map(0,u),q=map(u,u),h=map(u,u,1/u),k=map(0,u,1/u);
  stroke(g,p,q,C,1,opening*.48,3.5);
  g.poly([p,q,h,k],{fill:P.blue,fillAlpha:.18,a:rise});
  stroke(g,k,h,C,1,rise*.62,2);stroke(g,p,k,C,1,rise*.38,2);
  stroke(g,q,h,C,1,rise*.38,2);
 }
 stroke(g,map(0,0),map(1,1),G,1,opening,4);
 stroke(g,map(0,0),map(.5,1),Z,guide,opening,5);
 const l=map(0,v),r=map(v,v),m=map(v/2,v),u=map(0,v,1/v),w=map(v,v,1/v),c=map(v/2,v,1/v);
 g.poly([l,r,w,u],{fill:P.cyan,fillAlpha:.34,a:rise});
 stroke(g,u,w,C,1,rise,6);stroke(g,l,u,C,1,rise,4);
 stroke(g,r,w,C,1,rise,4);stroke(g,m,c,Z,1,rise,5);
 stroke(g,l,r,G,1,1,14-5*opening);
 const tick=(p:Point,h:number,col:string)=>stroke(g,[p[0],p[1]-h],[p[0],p[1]+h],col,1,1,6);
 tick(l,25-13*opening,W);tick(r,43-26*opening,G);tick(m,39-23*opening,Z);
 tex(g,y,r[0]+74*opening,r[1]-103*(1-opening),74-7*opening);
 const foot=map(v/2,0);
 stroke(g,m,foot,Z,1,opening*.91,2.3,false,true);
 tex(g,hx,foot[0],foot[1]+121-57*opening,68-11*opening);
}
const before:Paint=(g,at)=>{
 const fan=at(248.44,3.78);
 const v=.68-.29*at(264.93,2.5)+.42*at(270.25,2.7)-.36*at(284.89,2.56)+.23*at(294.8,2.78)-.24*at(333,2.15)+.24*at(347.56,2.9)-.28*at(392.6,3.3)+.37*at(403.74,3.36)-.09*at(431.44,3.29);
 intervals(g,at,v,fan,at(375.25,4.51),at(295.22,2.9));
 const old=1-at(244.2,2.12),head=at(246.52,2.75);
 tex(g,T`${X}\mid ${obs}\sim \operatorname{Unif}(0,${y})`,1390,128,54,1,old);
 tex(g,T`E[${X}\mid ${Y}=3.5]`,1390,611,72,1,old);
 tex(g,T`=${ink('1.75',Z)}`,1390,744,78,1,old);
 const r=mix(1390,1305,head);
 tex(g,eyv,r,mix(263,279,head),80-16*head);
 tex(g,T`=${hx}`,1390+255*at(246.52,1.45),mix(447,279,at(247.6,2.1)),78-14*head);
 label(g,'number',1400,126,56,at(252.32,1.34),B);
 point(g,at,258.43,262.22,1400,367,488,G);
 const k=at(310.23,2.6);
 label(g,'random variable',1400,518,56,at(268.15,1.56),Z);
 point(g,at,277.44,282.6,1303,342,390);
 tex(g,ey,1284,674,71,at(305.43,2.74));
 tex(g,T`=${hY}`,1568,674,68,k);
 point(g,at,323.4,329.04,1284,739,292,G);
 point(g,at,329.35,332.85,1600,774,80);
 point(g,at,339.17,341.12,1400,377,530,B);
 point(g,at,343.72,346.66,1400,774,530);
 point(g,at,352.36,365.33,1284,734,315,B);
 point(g,at,379.22,382.31,1646,370,87);
 point(g,at,383.06,386.3,1375,348,161,G);
 tex(g,T`f_{${X}\mid ${Y}}(${x}\mid ${y})`,513,105,55,at(377.87,2.74),1,B);
 point(g,at,394.04,397.2,1646,370,87);
 point(g,at,405.3,409.92,1400,774,530);
 point(g,at,417.08,420.96,1400,377,530,B);
 point(g,at,429.07,434.22,1600,774,91,G);
};
const own:Paint=(g,at)=>{
 label(g,'Conditional expectation',960,146,71);
 tex(g,ey,960,332,92);
 label(g,'random variable',960,479,56,at(456.48,1.3),B);
 stroke(g,[960,542],[960,622],A,at(462.64,1.43),1,4,true);
 tex(g,it,960,732,83,at(465.94,2.8));
};
// Piecewise ink follows chalk, including the long pauses between strokes.
const chalk:Paint=(g,at)=>{
 const h=at(475.55,1.65),s=at(528.75);
 const line=(yy:number,u:number,chunks:[string,number][],size=68,l=false)=>phrase(g,u,yy,size,chunks,1,l,11);
 label(g,'Conditional expectation',960,146,71,1-at(474.95,.77));
 tex(g,ey,960,332,92,1,1-h);
 label(g,'random variable',960,479,56,1-h,B);
 stroke(g,[960,542],[960,622],A,1,1-h,4,true);
 tex(g,it,960,732,83,1,1-at(510.52,1.68));
 line(99,845,[[ey,at(475.75,2.8)],['=',at(480.69,.7)],[gx,at(481.52,2.68)]]);
 line(233,776,[[T`E[${X}`,at(489.53,2.4)],[T`\mid ${obs}]`,at(492.07,2.6)],['=',at(496.28,.8)],[gy,at(497.38,2.15)]]);
 label(g,'random variables',1435,99,48,at(503.4),Z);
 label(g,'numbers',1435,233,48,at(506.07),B);
 point(g,at,500.93,502.99,985,285,142);
 stroke(g,[341,319],[1579,319],P.axis,at(510.12,1.5),.8,2);
 line(401,422,[['E[',at(512.2,1.42)],[ey,at(513.73,2.76)],[']',at(516.56,.55)]],67,true);
 line(401,876,[['=',at(517.1,.6)],['E[',at(518.43,1.4)],[gx,at(519.87,2.18)],[']',at(522.01,.66)]],67,true);
 line(552,876,[['=',s],[T`\displaystyle\sum`,at(530.22,1.61)],[gy,at(537.41,2.34)],[pp,at(546.8,2.79)]],67,true);
 tex(g,y,988,644,44,at(535.16,1.63));
 point(g,at,552.66,555.3,1156,621,145);
 line(738,876,[['=',at(556.83,.42)],[T`\displaystyle\sum`,at(557.31,1.58)],['E[',at(560.36,1.43)],[T`${X}\mid ${Y}`,at(561.94,2.45)],[T`=${y}]`,at(564.44,1.65)],[pp,at(566.32,2.71)]],67,true);
 tex(g,y,988,830,44,at(559,.97));
 point(g,at,590.42,595.55,1286,803,185,G);
 point(g,at,596.3,599.18,1214,803,333,C);
 point(g,at,599.52,601.47,1480,803,149,Z);
 line(738,1620,[['=',at(602.92,.75)],[ex,at(603.79,2.56)]],67,true);
};
const total:Paint=(g,at)=>{
 label(g,'Law of iterated expectations',960,130,69);
 tex(g,T`${it} = \displaystyle\sum_{${y}} ${eyv}\,${pp} = ${ex}`,960,344,66);
 point(g,at,613.32,617.99,1000,470,733);
 phrase(g,960,670,91,[[it,at(622.88,2.48)],['=',at(625.89,.6)],[ex,at(626.53,1.62)]]);
 point(g,at,633.06,638.28,960,773,724);
};
const quarter:Paint=(g,at)=>{
 label(g,'Law of iterated expectations',960,130,69);
 tex(g,T`${it} = ${ex}`,960,270,66);
 const start=138,end=936,len=end-start,v=474,h=at(644.27,1.85);
 stroke(g,[start,v],[end,v],Z,h,h,12);
 tex(g,'0',start,v+71,54,1,h);
 tex(g,T`\ell`,end,v+71,65,1,h);
 const a=at(667.34,1.35),f=at(670.89,1);
 stroke(g,[start,601],[start+len/2,601],G,a,a,12);
 tex(g,T`\ell/2`,start+len/2+94,601,56,a,a,G);
 stroke(g,[start,739],[start+len/4,739],C,f,f,12);
 tex(g,T`\ell/4`,start+len/4+94,739,56,f,f,C);
 tex(g,ex,1247,451,62,at(648.53,1.87),1,W,'right');
 phrase(g,1275,451,62,[[T`=${it}`,at(657.4,2.42)]],1,true);
 tex(g,T`=E\!\left[\dfrac{${Y}}{2}\right]`,1275,606,62,at(660.48,2.75),1,W,'left');
 phrase(g,1275,782,61,[[T`=\dfrac12\cdot\dfrac{\ell}2`,at(667.17,2.64)],[T`=\dfrac{\ell}4`,at(670.85,1.13)]],1,true);
};

// The horizontal support and the uniform density above it are the same slice
// as in the stick example. Mark one distance; square on that exact segment.
const centered:Paint=(g,at)=>{
 label(g,'Conditional expectation',960,100,72,1-at(690.74,1.8));
 tex(g,ey,960,375,84,1,1-at(690.74,1.8));
 tex(g,T`${it} = ${ex}`,960,638,68,1,1-at(693.31,1.8));
 label(g,'Conditional variance',960,100,72,at(693.01,1.42));
 const read=at(697.85,1.53),u=at(705.07,2.69);
 const stretch=1-.28*at(763.33,3.81)+.28*at(789.49,2.65)-.45*at(796.74,2.82)+.39*at(808.68,3.05)-.12*at(826.22,2.18);
 const ox=144,y0=555,end=ox+730*stretch,mid=(ox+end)/2,bar=y0-151/stretch;
 label(g,'Stick example',516,194,47,read,B);
 stroke(g,[ox-40,y0],[939,y0],A,read,read,3,true);
 tex(g,x,905,627,50,1,read);
 tex(g,'0',ox,625,52,1,read);
 stroke(g,[ox,y0],[end,y0],G,read,read,9);
 tex(g,y,end+42,500,54,1,read);
 g.poly([[ox,y0],[end,y0],[end,bar],[ox,bar]],{fill:C,fillAlpha:.24,a:u});
 stroke(g,[ox,bar],[end,bar],C,u,u,5);
 stroke(g,[ox,bar],[ox,y0],C,1,u,3);
 stroke(g,[end,bar],[end,y0],C,1,u,3);
 const av=at(710.13,1.65);
 stroke(g,[mid,bar-21],[mid,y0+19],Z,av,av,5);
 tex(g,hx,mid,652,61,av,1,Z);
 tex(g,T`${eyv}= ${hx}`,509,804,54,at(712.16,2.58));
 const dist=at(741.77,1.69),sq=at(744.6,1.42);
 const px=mid+(end-mid)*(.65-.52*at(747.72,2.5)+.64*at(750.96,2.47)-.39*at(765.85,3.61)+.52*at(797.38,2.84)-.32*at(812.86,2.72));
 const h=mid+(px-mid)*dist;
 stroke(g,[mid,y0],[h,y0],R,dist,dist,10);
 stroke(g,[h,y0-15],[h,y0+14],R,1,dist,4);
 const corner=y0-(px-mid)*sq;
 g.poly([[mid,y0],[px,y0],[px,corner],[mid,corner]],{fill:R,fillAlpha:.56,a:sq,line:R,st:3});
 const [normal,later]=phaseSwap(at(777,3.25));
 tex(g,eyv,1399,282,69,at(695.58,2.79),normal);
 tex(g,vyv,1399,437,69,at(716.38,2.72),normal);
 point(g,at,728.12,732.55,1515,502,165,G);
 point(g,at,737.52,741.28,1402,345,353);
 phrase(g,1399,607,60,[[T`=E\big[`,at(746.79,1.58)],[T`(${X}-${eyv})^2`,at(743.04,2.78)],[T`\mid ${obs}\big]`,at(750.85,2.67)]],normal);
 label(g,'number',1399,764,49,at(755.24)*normal,B);
 point(g,at,769.1,773.02,1399,503,383,B);
 tex(g,vy,1399,274,74,at(781.04,2.65),later);
 label(g,'random variable',1399,407,54,at(785.96),Z);
 point(g,at,789.43,792,1535,339,88,G);
 point(g,at,812.74,815.9,1535,339,88,G);
 point(g,at,818.13,822.27,1399,339,371);
 tex(g,obs,1399,559,65,at(827.33,2.48));
 stroke(g,[1399,615],[1399,680],A,at(835.98,1.68),1,3,true);
 tex(g,vyv,1399,767,70,at(839.14,2.73));
};
const guess:Paint=(g,at)=>{
 label(g,'Law of iterated expectations',960,126,59);
 tex(g,T`${it}=${ex}`,960,269,74,at(855.66,2.76));
 const [asking,after]=phaseSwap(at(875.4,3.53));
 tex(g,vx,590,519,71,at(867.38,1.8),asking);
 tex(g,T`\overset{?}{=}`,829,512,72,at(868.46,.9),asking,Z);
 tex(g,meanV,1195,519,71,at(869.81,2.77),asking);
 stroke(g,[782,561],[876,463],R,at(874.66,.52),asking,6);
 label(g,'Law of total variance',960,469,62,after);
 phrase(g,960,645,68,[[vx,1],['=',1],[meanV,at(880.35,2.25)],['+',at(882.6,.73)],[vMean,at(883.32,2.69)]],after);
 point(g,at,893.56,895.78,806,719,412,C);
 point(g,at,896.03,899.16,1335,719,425,G);
};
const e2=T`E[${X}^2]`,mu2=T`(${ex})^2`, ey2=T`E[${X}^2\mid ${Y}]`,m2=T`(${ey})^2`;
const common=T`E\big[(${ey})^2\big]`;
const cond=T`E\big[${ey2}\big]`,nested=T`\big(${it}\big)^2`;
const identity=T`${vx} = ${meanV}+${vMean}`;
// Same register across the four proof shots: the two coloured occurrences of
// the long middle term carry the same gold ink for the cancellation.
const proof:Paint=(g,at)=>{
 const n=61,launch=at(921.9,2.8);
 const row=(key:string,i:number,t:number,lhs:string,parts:[string,number][],a=1)=>{
  const y=234+142*i;
  tex(g,'('+key+')',161,y,48,1,a*at(t,1.23),A);
  tex(g,lhs,755,y,n,at(t,2.21),a,W,'right');
  tex(g,'=',826,y,n,at(t+2.2,.68),a);
  const ell=[1203,1412,1528,1437][i],begin=[934.66,970.04,996.45,1050.28][i],stop=[936.7,973.11,1012.3,1055.1][i];
  tex(g,T`\ldots`,ell,y,n,1,a*at(begin,.47)*(1-at(stop,.48)),A);
  phrase(g,895,y,n,parts,a,true,17);
 };
 label(g,'Proof',960,166,59,1-at(921.1,.85));
 tex(g,identity,960,mix(360,89,launch),67-8*launch);
 label(g,'Law of total variance',960,602,56,1-launch,B);
 row('a',0,925.31,vx,[[e2,at(934.69,2.05)],['-',at(937.3,.52)],[mu2,at(937.82,1.71)]]);
 point(g,at,941.5,946.51,1176,295,519,G);
 point(g,at,951.36,955.33,627,297,239);
 row('b',1,959.2,vy,[[ey2,at(970.14,2.69)],['-',at(973.65,.62)],[m2,at(974.04,2.8)]]);
 point(g,at,963.92,967,1176,295,519);
 point(g,at,968.39,970.06,579,434,300,G);
 point(g,at,981.34,984.06,1078,435,365,Z);
 point(g,at,985.07,990.57,585,435,319,G);
 const [initial,collapse]=phaseSwap(at(1009.4,2.63));
 row('c',2,993.73,meanV,[]);
 tex(g,cond,1150,518,n,at(996.47,2.8),initial);
 point(g,at,1001.1,1009.19,1148,578,475,C);
 tex(g,e2,895,518,n,1,collapse,W,'left');
 const middle=1363, margin=measureTex(common,n).width/2;
 tex(g,'-',middle-margin-42,518,n,at(1013,.65));
 tex(g,common,middle,518,n,at(1016.98,2.76),1,Z);
 point(g,at,1019.99,1021.76,middle,578,2*margin,Z);
 point(g,at,1026.19,1029.59,1167,295,565);
 row('d',3,1029.92,vMean,[]);
 point(g,at,1038.21,1043.69,628,720,232,G);
 tex(g,common,895,660,n,at(1050.35,2.8),1,Z,'left');
 const rhs=895+2*margin+34;
 tex(g,'-',rhs,660,n,at(1055.75,.63));
 const [explicit,simple]=phaseSwap(at(1069.13,2.3));
 tex(g,nested,rhs+39,660,n-7,at(1056.62,2.78),explicit,W,'left');
 tex(g,mu2,rhs+39,660,n,1,simple,W,'left');
 point(g,at,1063.64,1068.66,rhs+206,721,342);
 point(g,at,1074.86,1078.51,1167,295,565);
 point(g,at,1080.45,1083.6,547,722,375);
 point(g,at,1089.74,1093.5,535,579,406,C);
 point(g,at,1091.15,1093.5,535,722,406,G);
 point(g,at,1093.78,1096.72,1140,152,860,Z);
 const cancel=at(1097.29,1.56);
 stroke(g,[middle-margin,559],[middle+margin,471],R,cancel,cancel,5);
 stroke(g,[895,702],[895+2*margin,619],R,cancel,cancel,5);
 phrase(g,960,807,61,[[T`${ink('(c)',C)}+${ink('(d)',G)}=`,at(1090.17,2.75)],[e2,at(1099.06,1.12)],['-',at(1100.48,.44)],[mu2,at(1101.03,1.28)],[T`=${vx}`,at(1102.38,2.08)]]);
};
const error:Paint=(g,at)=>{
 tex(g,identity,960,89,59);
 const center=495,measure=at(1146.86,1.34),estimate=at(1140.19,2.78),noise=at(1151.2,2.83);
 label(g,'Conditional expectation',center,272,53,at(1136.93,1.61),W);
 tex(g,ey,center,436,81,estimate);
 label(g,'estimate',center,573,56,at(1142.92,1.35),Z);
 tex(g,Y,center-362,436,72,measure);
 stroke(g,[center-306,436],[center-216,436],A,measure,measure,3,true);
 label(g,'Estimation error',1393,272,54,noise,R);
 tex(g,T`${X}-${ey}`,1393,436,78,noise);
 point(g,at,1149.5,1153.79,888,149,403,C);
};
const scene:Record<string,Paint>={
 a1_01_outline:intro,a1_02_conditional:conditional,a1_03_twocuts:cuts,a1_04_number:cuts,
 a1_05_before:before,a1_06_variable:before,a1_07_slice:before,a1_08_mean:own,
 a1_09_function:chalk,a1_10_average:chalk,a1_11_total:total,a1_12_stick:quarter,
 a2_01_center:centered,a2_02_square:centered,a2_03_variable:centered,a2_04_guess:guess,
 a2_05_moments:proof,a2_06_mean:proof,a2_07_variance:proof,a2_08_cancel:proof,a2_09_estimate:error
};
export function paint(g:Stage,b:Clock,id:string){
 scene[id](g,(t,d=1)=>onAt(b,Math.round(t*60),Math.round(d*60)));
}
