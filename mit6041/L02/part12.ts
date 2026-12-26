import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,phaseSwap,type Point} from '../../studio/core';
// All times in original L02 source seconds. No scene-relative replays.
type Beat=(s:number,d?:number)=>number;
type Scene=(g:Stage,at:Beat)=>void;
const {cyan:C,green:G,gold:Y,white:W,gloss:L,coral:R}=P;
const tint=(s:string,c:string)=>'\\textcolor{'+c+'}{'+s+'}';
const A=tint('A',C),B=tint('B',Y),AB=tint('A\\cap B',G),om='\\Omega',pair=tint('(x,y)',C);
const pA='P('+A+')',pB='P('+B+')',pAB='P('+AB+')',given='P('+A+'\\mid '+B+')';
function eq(g:Stage,s:string,x:number,y:number,n=64,t=1,a=1,color:string=W){
 g.tex(s,x,y,n,'formula',{write:t,a:a*clamp(t*6),color});
}
function label(g:Stage,s:string,x:number,y:number,n=52,a=1,color:string=W){
 g.text(s,x,y,n,'anchor',{color,a});
}
function row(g:Stage,x:number,y:number,n:number,parts:[string,number,number?][],a=1,gap=14){
 const widths=parts.map(([s])=>measureTex(s,n).width);
 let u=x-(widths.reduce((v,w)=>v+w,0)+gap*(widths.length-1))/2;
 parts.forEach(([s,t,dy=0],i)=>{eq(g,s,u+widths[i]/2,y+dy,n,t,a);u+=widths[i]+gap});
}
function line(g:Stage,p:Point,q:Point,t:number,c:string,a=1,w=4){
 if(t>0)g.line([...p,mix(p[0],q[0],t),mix(p[1],q[1],t)],c,w,a*clamp(t*6),false,true)
}
function mark(g:Stage,at:Beat,s:number,e:number,x:number,y:number,w:number,c:string=Y){
 line(g,[x-w/2,y],[x+w/2,y],at(s,.6),c,1-at(e,.54),5);
}
function loop(x:number,y:number,w:number,h:number,t=1,r=0):Point[]{
 return Array.from({length:97},(_,i)=>{
  const a=(i*t/48-.5)*Math.PI,u=w*Math.cos(a),v=h*Math.sin(a);
  return [x+u*Math.cos(r)-v*Math.sin(r),y+u*Math.sin(r)+v*Math.cos(r)] as Point;
 });
}
function oval(g:Stage,x:number,y:number,w:number,h:number,c:string,t:number,a=1,r=0,fill=.36){
 if(!t||!a)return;
 g.path(loop(x,y,w,h,t,r),c,5,a*clamp(t*6),true);
 g.poly(loop(x,y,w,h,1,r),{fill:c,a:a*fill*clamp((t-.74)*4)});
}
function square(x:number,y:number,w:number,h=w):Point[]{return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];}
const outline:Scene=(g,at)=>{
 label(g,'Lecture 2',960,126,66,1,Y);
 label(g,'Review',960,279,53,at(24.76));
 label(g,'Partial information',960,391,53,at(34.66),C);
 label(g,'Conditional probability',960,501,65,at(45.67));
 line(g,[960,577],[960,673],at(50.66),L,.65,2);
 label(g,'Multiplication rule',577,593,48,at(53.9),G);
 label(g,'Total probability theorem',577,689,48,at(56.8),G);
 label(g,"Bayes’ rule",1343,593,48,at(60.45),Y);
 label(g,'Inference',1343,689,48,at(65.4));
};
const model:Scene=(g,at)=>{
 label(g,'Review of probability models',960,430,62,1-at(79.05),Y);
 label(g,'Random experiment',518,302,53,at(79.45));
 eq(g,'\\{\\omega_1,\\;\\omega_2,\\;\\ldots\\}',550,455,73,at(84.2,2));
 eq(g,om+'=',238,455,73,at(89.45),1,C);
 label(g,'Sample space',474,601,55,at(90.34),C);
 label(g,'Mutually exclusive',1390,333,52,at(99.75));
 label(g,'Collectively exhaustive',1390,463,52,at(104.77));
 label(g,'Right granularity',1390,593,52,at(116.26));
 mark(g,at,101.2,102.65,424,511,79,C); mark(g,at,102.7,104.6,560,511,79,C);
};
const events:Scene=(g,at)=>{
 const next=at(237.84,2.2),away=1-at(235.95,1.2);
 label(g,'Allocation of probabilities to events',960,430,58,1-at(139.94),G);
 // The lecturer swings the board down, then draws the enclosure.
 const region:Point[]=[[173,235],[331,218],[554,225],[763,258],[896,323],[887,501],[874,721],[632,692],[382,709],[177,727],[156,553],[154,362],[173,235]];
 const t=at(140.09,2.54),k=Math.floor(t*12);
 if(t>0){
  const q=region.slice(0,k+1);
  if(k<12)q.push([mix(region[k][0],region[k+1][0],12*t-k),mix(region[k][1],region[k+1][1],12*t-k)]);
  g.path(q,L,5,clamp(t*5),true);
 }
 eq(g,om,227,294,60,at(142.57,.84));
 const x1=mix(390,319,next),y1=mix(430,457,next),x2=mix(704,514,next);
 const [gone,sub]=phaseSwap(at(240.7,1.46));
 oval(g,x1,y1,mix(184,110,next),mix(106,74,next),C,at(143.52,1.16),1,-.72,.31+.27*(at(221.5)-at(225.8)));
 eq(g,'A',x1,y1,65,at(144.83,.94),gone,C);
 eq(g,'A_1',x1,y1,54,1,sub,C);
 eq(g,pA,1354,284,71,at(148.95,1.35),away);
 g.dot(454,415,11,W,at(158.39,.67)*(1-at(161.7)),true);
 eq(g,'\\geq 0',1545,284,65,at(164.72),away);
 eq(g,'P('+om+')=1',1413,442,66,at(166.87,2.02),away);
 oval(g,x2,452,mix(128,87,next),mix(92,66,next),Y,at(187.85,1.61),1,-.42,.32+.26*(at(222.94)-at(225.8)));
 const [goneB,subB]=phaseSwap(at(241.62,1.75));
 eq(g,'B',x2,452,65,at(189.5,1),goneB,Y);
 eq(g,'A_2',x2,452,54,1,subB,Y);
 eq(g,AB+'=\\varnothing',1413,580,61,at(189.68,1.46),away);
 row(g,1403,724,56,[['P('+A+'\\cup '+B+')',at(192.88,2.4)],['=',at(203.42,.78)],[pA+'+'+pB,at(205.22,2.1)]],away);
 mark(g,at,205.35,208.11,x1,587,160,C);
 mark(g,at,206.45,208.11,x2,568,160,Y);
 oval(g,678,443,63,56,G,at(243.04,.91),1,-.3); eq(g,'A_3',678,443,46,at(243.95,.71),1,G);
 oval(g,794,428,42,42,P.purple,at(244.94,.72)); eq(g,'A_4',794,428,36,at(245.56,.76),1,P.purple);
 eq(g,'\\ldots',864,431,34,at(246.34,.8));
 eq(g,'A_i\\cap A_j=\\varnothing\\quad(i\\ne j)',1394,304,56,at(264.89,2));
 eq(g,'P\\!\\left(\\bigcup_{i=1}^{\\infty} A_i\\right)',1394,493,66,at(251.9,2.5));
 eq(g,'=\\sum_{i=1}^{\\infty}P(A_i)',1394,703,66,at(271.38,2.44));
 label(g,'Countable additivity',520,793,48,at(274.52),Y);
};
const sx=175,sy=173,side=544,px=476,py=495;
const sq=tint('\\square',C), singleton='\\{'+pair+'\\}';
const sqName=(g:Stage,at:Beat)=>{
 const q=square(sx,sy,side);
 const u=at(285.11,1.65),v=at(286.94,1.23);
 line(g,q[0],q[3],u,L); line(g,q[3],q[2],v,L);
 line(g,q[0],q[1],at(288.23,.73),L);
 line(g,q[1],q[2],at(288.94,.76),L);
 eq(g,'0',139,760,46,at(289.51,.5));eq(g,'1',719,766,46,at(289.96,.52));
 eq(g,'1',128,173,46,at(290.58,.58));
};
const areaLaw=(g:Stage,at:Beat)=>{
 oval(g,332,307,139,67,C,at(305.35,1.14),1,-.67);
 eq(g,'A',333,308,56,at(306.48,.73),1,C);
 eq(g,pA+'=',1224,120,62,at(295.12,2.57));
 eq(g,'\\operatorname{area}',1408,125,62,at(298.02,2.1));
 eq(g,'('+A+')',1521,120,62,at(301.21,2.27));
};
const dots:Point[]=[[462,474],[469,423],[478,365],[503,310],[552,352],[515,415],[597,378],[562,463],[647,386],[605,431],[640,477],[677,455]];
const squareBoard:Scene=(g,at)=>{
 sqName(g,at);
 const intro=1-at(292.8,1);
 label(g,'Unit square',1372,402,68,intro,Y);
 areaLaw(g,at);
 row(g,1298,259,60,[[sq,at(313.82,1.28)],['=',at(315.2,.72)],['\\bigcup',at(323.83,1.25)],
 ['\\{',at(325.27,.75)],[pair,at(326.15,1.9)],['\\}',at(328.15,.74)]]);
 eq(g,'x,y',1236,323,37,at(330.03,1.49));
 // The first equality is true; the switch to a sum is the false step.
 row(g,1164,402,61,[['1',at(341.12,.56)],['=',at(341.8,.67)],['P(',at(342.72,1.13)],[sq,at(344.08,1.1)],[')',at(345.18,.51)]]);
 const e1=at(350.46,.55),e2=at(364.66,.77),u=at(352.75,.84);
 eq(g,'=',1095,506,61,e1);
 row(g,1353,506,59,[['P\\Big(',at(351.23,1.37)],['\\bigcup',u],['\\{',at(355.19,.93)],[pair,at(356.29,1.61)],['\\}',at(357.96,.71)],['\\Big)',at(359.03,.59)]],1,9);
 eq(g,'x,y',1265,571,36,at(353.65,1.38));
 eq(g,'=',1095,635,61,e2);
 row(g,1350,635,59,[['\\sum',at(365.48,1)],['P(',at(366.88,1.57)],['\\{',at(368.62,.81)],
 [pair,at(369.48,2.62)],['\\}',at(372.12,.97)],[')',at(373.19,.83)]],1,9);
 eq(g,'x,y',1185,701,36,at(374.97,1.32));
 mark(g,at,377.64,379.9,1446,696,284,C);
 g.dot(px,py,10,C,at(381.95,.46),true);
 mark(g,at,384.52,390.52,1446,696,284,C);
 eq(g,'=',1095,772,61,at(391.04,.49));
 row(g,1258,772,58,[['\\sum',at(391.6,.81)],['0',at(392.49,.68)],['=',at(393.55,.65)],['0',at(394.41,.8)]]);
 mark(g,at,413.76,418.56,1095,681,74,R);
 mark(g,at,420.95,425.39,1320,351,496,Y);
 label(g,'Sequence of disjoint events',439,92,48,at(430.97)* (1-at(462.97)),Y);
 // The original chalk dots fill a small patch, not the whole square.
 dots.forEach(([x,y],i)=>g.dot(x,y,8,Y,at(453.24+i*.39,.23),true));
 eq(g,'\\mathbb Z',429,92,59,at(470.29),1-at(475.23),Y);
 label(g,'Uncountable',429,92,56,at(480.17),Y);
 // No claim about arbitrary A_i: here the indexed pieces are singletons.
 eq(g,'\\ne',1553,259,58,at(489.6,1.23),1,R);
 eq(g,'\\bigcup',1639,259,57,at(490.98,1.21));
 eq(g,'A_i',1724,259,56,at(492.28,1.05));
 eq(g,'\\infty',1639,201,35,at(493.61,.89));
 eq(g,'i=1',1639,320,33,at(494.53,1.41));
 eq(g,'A_i=\\{(x_i,y_i)\\}',438,794,48,at(491.87,2.34),1,Y);
 line(g,[1065,669],[1125,601],at(510.17,.82),R,1,6);
};
const pointLaw='P('+singleton+')=0';
const smallPoint:Scene=(g,at)=>{
 sqName(g,at);
 g.dot(px,py,10,C,1,true);
 eq(g,'\\operatorname{area}('+singleton+')=0',1341,303,60,at(524.83,2),1-at(542.66));
 const whole=at(527.66,2.11);
 g.poly(square(sx,sy,side,side*whole),{fill:C,a:.26*whole*(1-at(540.73))});
 eq(g,'\\operatorname{area}('+sq+')=1',1341,464,60,at(529.68,1.87),1-at(542.66));
 eq(g,pointLaw,1341,303,65,at(545.84,1.86));
 eq(g,pair,px,py+77,53,at(549.94));
 mark(g,at,557.65,561.36,1341,377,494,C);
 mark(g,at,565.14,568.65,px,py+133,120,C);
 label(g,'Zero probability',1341,483,54,at(578.4),C);
 label(g,'does not mean impossible.',1341,567,54,at(580.1));
 label(g,'Always expect the unexpected.',1341,741,54,at(599.16,1.27),Y);
};
const one:Scene=(g,at)=>{
 sqName(g,at);
 const old=1-at(644.7),near=at(619.95,1.13),r=mix(91,24,at(623.17,2.08));
 g.dot(px,py,10,C,old,true);
 eq(g,pair,px,py+77,53,1,old*(1-at(618.79)));
 g.poly(square(px-r,py-r,2*r),{line:C,fill:C,fillAlpha:.34,a:near*old,st:4});
 eq(g,pointLaw,1341,303,65,1,old);
 eq(g,'P('+A+')\\in\\mathbb R',1341,463,62,at(610.15,1.96),old);
 eq(g,pA+'=0\\quad\\text{or}\\quad '+pA+'>0',1341,612,58,at(612.67,2.39),old);
 row(g,1337,324,60,[['P(',at(647.4,1.45)],[pair,at(648.96,1.84)],['\\ne',at(650.91,.91)],[tint('(0,0)',Y)+')',at(651.93,2.07)],['=1',at(658.71,1.59)]]);
 const all=at(654.2,1.36);
 g.poly(square(sx,sy,side),{fill:C,a:all*.35});
 g.dot(sx,sy+side,16,P.bg,at(656.01,.44),true);
 g.path(loop(sx,sy+side,14,14),Y,5,at(656.19,.58),true);
 eq(g,'(0,0)',sx+96,sy+side-62,46,at(664.1),1,Y);
 label(g,'Essential certainty',1341,533,58,at(670.6),C);
 mark(g,at,674.91,678.08,sx+96,sy+side-21,116,Y);
};
const review:Scene=(g,at)=>{
 const steps=['Specify sample space','Define probability law','Identify event of interest','Calculate'];
 const tokens=[om,'P',A,pA];
 [689.7,695.3,704.74,713.93].forEach((s,i)=>{
  label(g,steps[i],679,269+135*i,53,at(s),i===2?C:W);
  eq(g,tokens[i],1382,269+135*i,62,at(s+.46),1,i===2?C:W);
 });
 eq(g,'=\\operatorname{area}('+A+')',1640,674,54,at(717.81,2.24));
};
// Two ellipses in the same orientation as the original slide. Their geometric
// area carries no probability here. Only the lengths below encode the masses.
const vA=loop(394,420,192,251),vB=loop(573,535,294,164);
const lens=vA.filter(([x,y])=>((x-573)/294)**2+((y-535)/164)**2<=1)
 .concat(vB.filter(([x,y])=>((x-394)/192)**2+((y-420)/251)**2<=1))
 .sort(([x,y],[u,v])=>Math.atan2(y-507,x-434)-Math.atan2(v-507,u-434));
const tag=(s:number,t:number,at:Beat)=>at(s,.43)*(1-at(t,.47));
const venn:Scene=(g,at)=>{
 const old=1-.65*at(850.32,2.21),base=at(732.12,1.42);
 const bound=square(106,90,842,675);
 g.path([...bound,bound[0]],L,4,old*base,true);
 eq(g,om,170,157,57,1,old*base);
 const here=tag(909.36,912.36,at)+tag(915.12,918.21,at)+tag(921.28,928.58,at)+tag(931.44,936.41,at)+tag(946.32,948.74,at)+tag(968.15,970.23,at)+tag(1003.68,1009.86,at)+tag(1096.32,1099.6,at)+tag(1110.9,1112.73,at);
 const there=tag(905.74,909.03,at)+tag(928.68,930.31,at)+tag(936.52,938.64,at)+tag(948.91,950.66,at)+tag(970.38,972.81,at);
 const pointB=tag(853.41,856.14,at)+tag(880.88,885.86,at)+tag(998.2,1002.79,at)+tag(1088.02,1090.38,at)+tag(1103.83,1106.06,at);
 const fillA=at(737.02),fillB=at(738.3);
 g.poly(vA,{fill:C,a:fillA*old*(.28+.3*tag(837.41,839.73,at))});
 g.poly(vB,{fill:Y,a:fillB*(.23+.16*pointB+.24*there)});
 g.poly(lens,{fill:G,a:fillB*(.59+.13*pointB+.3*here)});
 g.path(vA,C,5,fillA*(.66+.34*old),true);
 g.path(vB,Y,5,fillB,true);
 // Teacher traces B counterclockwise with the colored pen at 809–814.
 g.path(loop(573,535,294,164,-at(808.96,4.8)),P.magenta,8,at(808.91,.64),true);
 eq(g,'A',392,228,55,1,fillA,C);
 eq(g,'B',805,518,54,1,fillB,Y);
 const numbers=1-at(1054.19);
 eq(g,'3/6',392,307,57,at(786.2,2.61),numbers*(.52+.48*old));
 eq(g,'2/6',435,514,60,at(789.44,1.87),numbers);
 eq(g,'1/6',683,538,58,at(792.15,1.43),numbers);
 eq(g,'0',784,203,55,at(795.17,1.13),old*numbers);
};
const intro2:Scene=(g,at)=>{
 label(g,'Conditional probability',1401,141,59,1,Y);
 label(g,'Probability model',1401,326,51,at(740.6));
 label(g,'New information',1401,469,51,at(751.09),C);
 label(g,'Revise our beliefs',1401,610,51,at(766.83),G);
 mark(g,at,769.89,775.67,1401,210,600,Y);
};
function probabilityBar(g:Stage,at:Beat){
 const gone=1-at(985.17,1.06),scale=at(964.96,2.74),x=1068,y=618,w=732,h=67;
 const cut=mix(w/2,0,scale),boundary=cut+(w-cut)*2/3;
 const active=at(921.29,1.19);
 [[0,cut,C,at(921.33)],[cut,boundary,G,at(921.35,1.29)],[boundary,w,Y,at(928.82)]].forEach(([a,b,c,t])=>{
  const width=Number(b)-Number(a);
  if(width>0)g.poly(square(x+Number(a),y,width,h),{fill:String(c),a:gone*Number(t)*(c===C?1-at(942.82,1.72):1)*.81});
 });
 g.path([...square(x,y,w,h),[x,y]],L,3,active*gone,true);
 line(g,[x+boundary,y],[x+boundary,y+h],at(928.82),P.bg,gone,5);
 const x2=x+(cut+boundary)/2,x1=x+(boundary+w)/2;
 eq(g,'3/6',x+w/4,y+122,47,1,at(921.33)*gone*(1-at(942.77)),C);
 eq(g,'2/6',x2,y+122,47,1,at(921.35)*gone*(1-at(951.31)),G);
 eq(g,'1/6',x1,y+122,47,1,at(928.82)*gone*(1-at(951.31)),Y);
 // The numerators appear first. Only after pointing back to P(B|B)
 // does the teacher add both bars and denominators.
 for(const [u,num,start,end,c] of [[x2,2,954.18,962.55,G],[x1,1,956,964.21,Y]] as const){
  eq(g,String(num),u,730,52,at(start,.71),gone,c);
  line(g,[u-35,765],[u+35,765],at(end,.49),c,gone);
  eq(g,'3',u,801,50,at(end+.44,.67),gone,c);
 }
}
const givenB:Scene=(g,at)=>{
 const remove=1-at(894.26,.85),prior=1-at(828.31);
 label(g,'Initial beliefs',1401,320,55,at(786.2)*prior,C);
 label(g,'B occurred',1401,470,58,at(807.12)*prior,Y);
 mark(g,at,807.56,827.72,1401,519,280,P.magenta);
 eq(g,given,1401,309,79,at(829.67,1.78));
 mark(g,at,833.77,839.68,1356,371,70,C);
 mark(g,at,840.05,845.11,1466,371,70,Y);
 label(g,'B is the new universe',1401,470,51,at(854.06)*(1-at(861.1)),Y);
 row(g,1401,480,66,[['P('+B,at(863,2.03)],['\\mid '+B+')',at(865.18,1.88)],['=1',at(874.02,1.33)]],remove);
 row(g,1401,677,61,[[pB,at(881.4)],['=\\dfrac{2+1}{6}',at(883.16,1.69)],['=\\dfrac{1}{2}',at(884.98,1.16)]],remove);
 mark(g,at,891.87,892.57,1557,536,119,Y);
 eq(g,'=\\;?',1626,309,68,at(896.42,1.41),1-at(953.31),L);
 row(g,1401,477,62,[['2:1',at(954.33,2.37)]],1-at(957.77));
 eq(g,'P('+B+'\\mid '+B+')=1',1401,477,62,at(960.6,1.96));
 probabilityBar(g,at);
};
const definition:Scene=(g,at)=>{
 const old=1-at(1053.97,1.48),middle=1-at(985.21);
 probabilityBar(g,at);
 eq(g,'P('+B+'\\mid '+B+')=1',1401,477,62,1,middle);
 const slide=at(986.38,1.72);
 eq(g,given,mix(1401,1186,slide),309,mix(79,63,slide));
 eq(g,'=',1390,309,61,at(993.15,.79));
 const frac=1623;
 line(g,[frac-186,309],[frac+186,309],at(995.21,.94),W);
 eq(g,pB,frac,369,61,at(997.16,1.27));
 eq(g,pAB,frac,249,61,at(1003.24,2.41));
 // The two numbers written at the bottom of the overhead remain for comparison.
 eq(g,'\\dfrac{2}{3}',1212,727,58,1,slide*old*(1-at(1038.44)),G);
 eq(g,'\\dfrac{1}{3}',1493,727,58,1,slide*old*(1-at(1038.44)),Y);
 eq(g,'=',1390,526,61,at(1018.96,.62),old);
 eq(g,'2/6',1556,469,57,at(1022.07,1.32),old,G);
 line(g,[1452,526],[1660,526],at(1023.93,.7),W,old);
 eq(g,'3/6',1556,581,57,at(1025.87,1.22),old,Y);
 eq(g,'=',1716,526,58,at(1027.67,.59),old);
 eq(g,'\\dfrac{2}{3}',1807,526,60,at(1028.44,1.31),old,G);
 g.path(loop(1212,727,63,94,at(1030.81,1.12)),P.magenta,5,at(1030.8,.4)*old*(1-at(1038.44)),true);
 const zero=at(1040.97,1.5);
 mark(g,at,1043.43,1048.62,frac,416,153,R);
 eq(g,pB+'=0',1291,722,55,zero,old,R);
 label(g,'undefined',1640,722,49,at(1050.31)*old,R);
 const nz=at(1055.21,1.21);
 eq(g,pB+'\\ne 0',1622,449,44,nz,1,L);
 // Board handwriting order: P(A ∩ B), then P(B), lastly P(A | B).
 const y=573;
 row(g,1402,y,55,[['P(',at(1057.09,1.86)],[AB,at(1059.17,2.55)],[')',at(1061.87,.59)],
  ['=',at(1062.62,.55)],[pB,at(1063.28,2.32)],['P('+A,at(1066.02,2.62)],['\\mid '+B+')',at(1068.73,2.24)]],1,9);
 mark(g,at,1082.87,1085.7,1201,627,235,G);
 mark(g,at,1087.83,1091.44,1448,627,143,Y);
 mark(g,at,1097.04,1101.24,1622,627,195,C);
 mark(g,at,1103.98,1106.91,1448,627,143,Y);
 mark(g,at,1109.53,1112.79,1622,627,195,C);
 row(g,1529,730,55,[['=',at(1115.11,1.19)],[pA,at(1116.38,2.39)],['P('+B,at(1119.27,2.21)],['\\mid '+A+')',at(1121.68,1.69)]],1,9);
};
export function paint(g:Stage,b:Clock,id:string):void{
 const at:Beat=(t,d=1)=>onAt(b,Math.round(t*60),Math.round(d*60));
 const k=Number(id.split('_')[1]);
 if(id.startsWith('a1_')){
  [outline,model,events,events,events,squareBoard,squareBoard,squareBoard,smallPoint,one,review][k-1](g,at);
 }else{
  venn(g,at);(k===1?intro2:k<7?givenB:definition)(g,at);
 }
}
