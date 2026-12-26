import {Stage, Clock, PALETTE as P, PAPER_INK as I, onAt, mix, clamp, type Point} from '../../studio/core';
type Beat=(t:number,d?:number)=>number;
type Scene=(g:Stage,at:Beat)=>void;
const {white:W,gloss:L,cyan:C,green:G,gold:Z,coral:R,lightCyan:B,bg:K}=P;
const T=String.raw;
function tx(g:Stage,s:string,x:number,y:number,n=54,c:string=W,a=1){
 g.text(s,x,y,n,'anchor',{a,color:c});
}
function eq(g:Stage,s:string,x:number,y:number,n=62,p=1,c:string=W,a=1){
 g.tex(s,x,y,n,'formula',{color:c,write:p,a:a*clamp(6*p)});
}
function ln(g:Stage,x:number,y:number,X:number,Y:number,c:string=W,t=1,a=1,w=4,arrow=false){
 if(t>0)g.line([x,y,mix(x,X,t),mix(y,Y,t)],c,w,a*clamp(t*9),arrow,true);
}
function ring(g:Stage,x:number,y:number,w:number,h:number,c:string,t=1,a=1,th=4){
 if(t>0)g.path(Array.from({length:97},(_,i)=>{const f=Math.PI*2*i/96*t;return [x-w*Math.sin(f),y-h*Math.cos(f)]}),c,th,a,true);
}
function under(g:Stage,x:number,y:number,w:number,t:number,a=1,c:string=Z){
 ln(g,x-w/2,y,x+w/2,y,c,t,a,5);
}
function person(g:Stage,x:number,y:number,r:number,c:string,a=1){
 g.dot(x,y-r*.77,r*.69,c,a);
 g.poly(Array.from({length:25},(_,i)=>[x-1.23*r*Math.cos(Math.PI*i/24),y+r*1.45-r*1.28*Math.sin(Math.PI*i/24)]),{fill:c,a});
}
function page(g:Stage,x:number,y:number,r:number,c:string,a=1,writing=1){
 const px=(u:number)=>x+r*u,py=(v:number)=>y+r*v;
 const outline:Point[]=[[-.76,-1],[.4,-1],[.76,-.64],[.76,1],[-.76,1]].map(([u,v])=>[px(u),py(v)]);
 g.poly(outline,{fill:K,a}); g.poly(outline,{fill:c,fillAlpha:.13,line:c,a,st:3});
 g.poly([[px(.4),py(-1)],[px(.4),py(-.64)],[px(.76),py(-.64)]],{fill:c,a});
 for(let j=0;j<5;j++)ln(g,px(-.5),py(j*.29-.52),px([.25,.5,.38,.5,.15][j]),py(j*.29-.52),c,clamp(writing*5-j),a,4);
}
function pencil(g:Stage,x:number,y:number,a=1,r=1){
 const p=(i:number,j:number):Point=>[x+(i+j)*r,y+(j-i)*r];
 g.poly([p(0,0),p(20,-12),p(20,12)],{a,fill:W});
 g.poly([p(20,-12),p(123,-12),p(123,12),p(20,12)],{a,fill:Z});
 g.poly([p(127,-12),p(144,-12),p(144,12),p(127,12)],{a,fill:R});
}
const welcome:Scene=(g,t)=>{
 const up=t(39,2.5),shrink=t(40.9,1.3);
 tx(g,'MIT',960,mix(245,90,up),62,Z,1-shrink);
 for(let i=0;i<2;i++){
  const x=515+890*i;
  tx(g,['6.041','6.431'][i],x,mix(380,115,up),mix(87,60,up),i?G:C,t(26.48+i*.94,.82));
  tx(g,['Probabilistic Systems Analysis','Applied Probability'][i],x,506,56,W,t(28.48,1.18)*(1-t(38,.9)));
 }
 tx(g,'John Tsitsiklis',960,mix(679,247,up),62,W,t(31.73,.9));
 const head=t(49.8,1.4);
 for(let i=0;i<7;i++){
  const x=294+222*i,a=t(i<3?44.38+i*.36:46.69+(i-3)*.25,.77);
  person(g,x,435,mix(46,63,i===3?head:0),i<3?C:i===3?Z:G,a);
 }
 tx(g,'Recitation instructors',534,589,45,C,t(44,.92));
 tx(g,'TAs',1404,589,50,G,t(47.1,.85));
 tx(g,'Head TA',960,589,48,Z,t(49.31,.83));
 tx(g,'Uzoma',960,672,62,W,t(50.32,.77));
 under(g,960,726,226,t(54.56,.98),1-t(63.6,1.12));
};
const sections:Scene=(g,t)=>{
 const xs=[396,960,1524],ds=[74.4,106.8,117.48],cs=[C,Z,G];
 const practice=t(138.72,2.5);
 for(let i=0;i<3;i++){
  const x=xs[i],a=t(ds[i],1.07)*(i===2?1:1-practice*.65);
  tx(g,['Lectures','Recitations','Tutorials'][i],x,177,64,cs[i],i?a:1-practice*.65);
 }
 const left=1-practice*.65;
 tx(g,'Twice a week',396,697,50,W,t(76,.95)*left);
 for(let i=0;i<2;i++)page(g,363+i*66,430+i*35,147,i?C:B,t(78+i*2,1.1)*left,i?t(82.9,2.27):1);
 pencil(g,466,529,t(83,.8)*(1-t(86.1,.87)));
 under(g,396,636,298,t(89.6,1.68),1-t(95.9,1.2),C);
 ln(g,618,449,735,449,L,t(103,2.5),1-practice,4,true);
 person(g,859,440,60,Z,t(108.75,.87)*left);
 page(g,1060,468,118,W,t(111.9,1)*left,t(114,2.1));
 const A=t(119.14,1.07);
 for(let j=0;j<3;j++){
  const f=(j-1)*Math.PI*2/3;
  person(g,1524+Math.sin(f)*190,455-Math.cos(f)*155,38,j===1?Z:G,A);
 }
 page(g,1524,475,88,G,t(122.85,.79),t(124,2.58));
 tx(g,'Problem solving',1524,701,50,W,t(125.17,.87));
 under(g,1524,762,351,t(148.35,1.36),1,G);
 pencil(g,1555,521,t(153.32,1.4));
};
const schedule:Scene=(g,t)=>{
 const go=t(174.9,3),sort=t(179.8,3.2);
 for(let i=0;i<3;i++){
  const x=mix(465+i*76,920,go),y=392+i*46;
   page(g,x,y,166,[L,C,W][i],t(163.19+i*.37,1)*(1-sort));
  const dest=460+i*500;
  person(g,dest,448,61,[C,G,Z][i],sort);
  for(let j=0;j<3;j++)person(g,dest+(j-1)*116,652,34,L,t(181+j*.45,.87));
 }
 person(g,1280,435,67,Z,t(174,.87)*(1-sort));
 tx(g,'TAs',1280,641,54,Z,t(175,.96)*(1-sort));
 tx(g,'Sections',960,282,57,W,sort);
};
const assignment:Scene=(g,t)=>{
 const adjust=t(232.98,1.55);
 const off=-188*adjust;
 const edge=(x:number,y:number,X:number,Y:number,s:number,d:number,c:string,p:number,h:boolean,n:number)=>
 {
  const X0=x+off,X1=X+off;
  ln(g,X0,y,X1,Y,W,t(s,d),1,4);
  eq(g,h?'90\\%':'10\\%',(X0+X1)/2,(y+Y)/2+(h?-74:70),59,t(p,n),c);
  eq(g,h?'H':'U',X1+61,Y,68,t(p+n+.08,.69),c);
 };
 g.dot(432+off,379,11,W);
 edge(432,379,845,188,186.12,1.06,G,188.04,true,2.21);
 edge(432,379,845,519,192.41,.79,R,193.39,false,1.66);
 tx(g,'Happy',1055+off,188,49,G,t(191.33,.78)*(1-t(210.49,.72)));
 tx(g,'Unhappy',1092,519,49,R,t(196.4,.75)*(1-t(210.49,.72)));
 tx(g,'Resubmit',911,730,52,Z,t(200.97,.94)*(1-t(210,.85)));
 edge(964,519,1376,312,212.1,.97,G,213.45,true,1.91);
 edge(964,519,1376,658,217.17,.69,R,218.15,false,1.72);
 const route=t(223.8,1.75)*(1-t(227.1,.76));
 ln(g,432+off,379,845+off,519,R,1,route,8);
 ln(g,964+off,519,1376+off,658,R,1,route,8);
 eq(g,T`10\%\times10\%=1\%`,772+off,777,66,t(229.84,1.63),Z);
 const crowd=t(234.98,1.31),unhappy=t(237.77,.88);
 for(let i=0;i<100;i++){
  const x=1455+36*(i%10),y=252+36*Math.floor(i/10);
  g.dot(x,y,12,G,crowd*(i===99?1-unhappy:1));
  if(i===99)g.dot(x,y,13,R,unhappy);
 }
 tx(g,'100',1617,173,58,W,crowd);
};
const honesty:Scene=(g,t)=>{
 const put=t(267,2.34),fade=1-put*.61;
 for(let j=0;j<3;j++)person(g,482+138*j-126*put,341,47,C,t(248.96+j*.36,.84)*fade);
 page(g,620-126*put,561,140,L,t(261.51,.95)*fade);
 const write=t(269.6,2.42),u=1332-210*put;
 page(g,u,440,190,G,t(255.1,1.25),write);
 pencil(g,u+55,537,t(269.47,.68));
 tx(g,'On your own',u,721,55,W,t(270.1,1.06));
 ln(g,711,581,871,460,R,t(272.5,1),1-t(276,.65),6);
 ln(g,711,460,871,581,R,t(273.52,.87),1-t(276,.65),6);
 under(g,u,772,327,t(288.97,1.36));
};
const recitations:Scene=(g,t)=>{
 for(let j=0;j<2;j++){
  const x=520+880*j,a=t(j?306.82:298.64,1),c=j?G:C;
  tx(g,j?'6.431':'6.041',x,235,82,c,a);
  tx(g,j?'Graduate':'Undergraduate',x,357,51,W,t(304.56+j*2.26,1));
  page(g,x,637,120,c,a);
 }
 const go=t(311.52,2.95),back=t(328.97,2.9);
 person(g,mix(737,1183,go-back),589,44,C,t(310.44,.81));
 ln(g,815,574,1100,574,C,t(312.2,1.78),1-t(318,1),4,true);
 tx(g,'Advanced problem',1397,818,43,G,t(320.53,.93));
 ln(g,1100,574,815,574,C,back,1-t(333.9,.92),4,true);
 under(g,520,805,277,t(331.67,1.05),1,C);
};
const shortcut:Scene=(g,t)=>{
 const concept=t(346.95,1.67);
 tx(g,'Basic ideas and concepts',960,mix(435,177,concept),68,Z,1-t(370.6,1.25));
 const clear=1-t(391.77,1.27),forget=t(359.43,3.45)-t(366.7,1.6);
 for(let j=0;j<3;j++){
  const x=525+435*j,a=t(351+j*.41,1)*clear*(1-forget);
  page(g,x,489,147,B,a);
  ln(g,x,306,960+(j-1)*234,235,Z,t(355.1+j*.27,1.57),a*(1-t(369,1)),3);
 }
 tx(g,'Formulas',960,742,55,L,t(351.51,.81)*clear*(1-forget)*(1-t(384,.95)));
 under(g,960,663,244,t(383.34,1.81),clear);
 tx(g,'Judgment',636,746,53,C,t(386.37,.71)*clear);
 tx(g,'Intuition',1284,746,53,G,t(387.68,.75)*clear);
 const start:Point=[361,500],end:Point=[1559,500],a=t(392.41,1);
 g.dot(...start,14,C,a);g.dot(...end,14,G,a);
 tx(g,'Problem',start[0],601,52,C,a);tx(g,'Solution',end[0],601,52,G,t(393,.89));
 g.bezier(start,[1191,-191],[795,1200],end,L,{a,st:5,t:t(394.62,2.1)});
 ln(g,...start,...end,G,t(396.31,1.22),a,6);
};
function die(g:Stage,x:number,y:number,r:number,a=1){
 const p=(dx:number,dy:number):Point=>[x+dx*r,y+dy*r];
 const face=(pts:Point[],c:string)=>g.poly(pts,{line:W,fill:c,st:3,a});
 face([p(-1,-.6),p(0,-1.14),p(1,-.6),p(0,-.06)],B);
 face([p(-1,-.6),p(0,-.06),p(0,1.15),p(-1,.61)],C);
 face([p(0,-.06),p(1,-.6),p(1,.61),p(0,1.15)],P.blue);
 for(const [i,j] of [[0,-.6],[-.7,.19],[-.3,.66],[.27,.8],[.5,.4],[.73,.01]])g.dot(...p(i,j),.105*r,W,a);
}
const uncertainty:Scene=(g,t)=>{
 const fade=1-t(455.07,1.17);
 tx(g,'Uncertainty',960,424,75,W,1-t(441.52,1.05));
 const yes=t(441.89,1.6),noise=t(447.38,1.86);
 if(yes>0){
  const wave=(k:number)=>Array.from({length:401},(_,j):Point=>[348+3.06*j,446+92*Math.sin(.066*j)+k*(27*Math.sin(j*38.2)+17*Math.sin(j*45.98)+22*Math.sin(34*j))]);
  g.path(wave(0),C,6,fade*yes);
  g.path(wave(noise),Z,3.5,noise*fade);
 }
 tx(g,'Signal',475,251,54,C,yes*fade);
 tx(g,'Noise',1445,251,54,Z,noise*fade);
 for(let i=0;i<3;i++){
  const x=427+533*i,a=t([455.71,459.47,463.78][i],.94);
  tx(g,['Customer demand','Stock market','Casino'][i],x,613,50,[C,G,Z][i],a);
  if(i===0)for(let j=-1;j<=1;j++)person(g,x+j*113,418,39,C,a);
  if(i===1)for(let j=-1;j<=1;j++){
   const u=x+j*100,h=64-13*j;
   ln(g,u,299,u,528,W,1,a,3);
   ln(g,u,414-h-15*j,u,414+h-15*j,j===0?R:G,1,a,43);
  }
  if(i===2)die(g,x,417,90,a);
 }
};
function book(g:Stage,x:number,y:number,c:string,a:number,open:number){
 const leaf=(side:number)=>{
  const p=(u:number,v:number):Point=>[x+side*u,y+v];
  const h=side===1?1:open;
  if(h<=0)return;
  const w=162*h;
  g.poly([p(0,-76),p(w*.47,-100),p(w,-103),p(w,95),p(w*.47,98),p(0,124)],{line:c,fill:c,fillAlpha:.24,a:a*h,st:4});
  for(let j=0;j<5;j++)ln(g,...p(.15*w,-47+j*32),...p(w*(j===4?.68:.83),-66+j*32),W,1,a*h*.9,4);
 };
 leaf(1);leaf(-1);
}
const books:Scene=(g,t)=>{
 const opened=t(491.92,2.23),blend=t(502,3.2),move=t(512,3.6);
 for(let j=0;j<4;j++){
  const x=333+418*j,c=[C,G,P.purple,R][j],a=t([484.94,486.06,487.89,489.69][j],.95);
  book(g,x-81*(1-opened),393,c,(j?a:t(480.15,.95))*(1-move),opened);
  tx(g,['Scientists','Engineers','Social scientists','Astrologists'][j],x,603,47,c,a*(1-blend));
  ln(g,x,564,960+220*(j-1.5),686,c,blend,1-move,3);
 }
 tx(g,'Models',606,751,54,W,t(494.19,.72));
 tx(g,'Equations',960,751,54,W,t(495.76,.72));
 tx(g,'Problems',1314,751,54,W,t(496.87,.72));
 book(g,960,404,Z,move,1);
};
const text:Scene=(g,t)=>{
 g.paper([234,80,1452,750],1,68);
 tx(g,'Introduction to Probability',960,373,78,I.prussian);
 tx(g,'D. P. Bertsekas and J. N. Tsitsiklis',960,527,49,I.carbon,t(543.31,1.06));
 g.inkLine([502,442,1418,442],I.vermilion,{a:1,t:t(562.52,1.52),st:4});
};
const outline:Scene=(g,t)=>{
 const move=t(600,1.52),low=t(637.44,1.92);
 tx(g,'Lecture 1',960,mix(412,124,move),68,Z,1-low);
 tx(g,'Probability theory',960,302,65,W,t(601.92,1.12)*(1-low));
 tx(g,'Uncertainty',960,477,57,C,t(606.48,1.32)*(1-low));
 tx(g,'Probabilistic models',960,mix(697,141,t(638.53,1.85)),64,W,t(622.02,1.03));
 for(let i=0;i<2;i++){
  const x=569+782*i,c=i?G:C,a=t(i?647.94:641.05,1.32);
  ln(g,960+(i?165:-165),220,x,338,c,a);
  tx(g,i?'Probability law':'Sample space',x,431,61,c,a);
 }
 tx(g,'Possible outcomes',569,577,50,L,t(643.42,1.52));
 tx(g,'Axioms of probability',1351,577,50,Z,t(659.41,.95));
 under(g,1351,637,466,t(664,1.38),1-t(667.9,1.07));
};
function coin(g:Stage,x:number,y:number,r:number,a=1){
 g.dot(x,y,r,Z,a);
 ring(g,x,y,r*.86,r*.86,K,1,a,3);
 for(let i=0;i<24;i++){
  const f=2*Math.PI*i/24;
  ln(g,x+.89*r*Math.cos(f),y+.89*r*Math.sin(f),x+.97*r*Math.cos(f),y+.97*r*Math.sin(f),K,1,a,2);
 }
 person(g,x,y,.42*r,K,a);
}
function cards(g:Stage,x:number,y:number,r:number,a:number){
 for(let j=-1;j<=1;j++){
  const u=x+j*r*.56,v=y-15*(1-j*j),f=j*.22;
  const p=(i:number,k:number):Point=>[u+r*(i*Math.cos(f)-k*Math.sin(f)),v+r*(k*Math.cos(f)+i*Math.sin(f))];
  g.poly([p(-.67,-1),p(.67,-1),p(.67,1),p(-.67,1)],{fill:W,line:K,a,st:4});
  for(const s of [[-.46,-.73,.105],[0,0,.31]]){
   const [l,h,r]=s;g.poly([p(l-r,h),p(l,h+1.42*r),p(l+r,h),p(l,h-1.42*r)],{a,fill:R});
  }
 }
}
const experiment:Scene=(g,t)=>{
 tx(g,'Experiment',960,434,69,W,1-t(692.52,1.16));
 const end=1-t(709.52,1.32);
 coin(g,449,449,136,t(693.2,.74)*end);
 die(g,960,449,127,t(696.19,.93)*end);
 cards(g,1471,449,123,t(700.05,1.12)*end);
 tx(g,'Possible outcomes',960,753,55,Z,t(707.12,1.16));
};
const list:Scene=(g,t)=>{
 const go=t(713.1,1.44),coinMove=t(794,4.69),away=t(794.05,1.54);
 tx(g,'Possible outcomes',mix(960,543,go),753,55,Z,(1-away)*(1-t(729.96,1.32)));
 for(let i=0;i<4;i++){
  const y=302+i*100,u=t(775.23,.77)-t(787.84,.82);
  const a=(i===0?1:1-u*.67)*(1-away);
  g.dot(543,y,13,W,t(713.5+i*.78,.44)*a);
  ln(g,388,y,492,y,Z,t(783.56,.99),i===0?u:0,5,true);
 }
 ring(g,543,451,181,251,L,t(726.48,1.61),1-away);
 eq(g,T`\Omega`,274,451,68,t(728.85,1.12),W,1-away);
 const x=mix(1377,491,coinMove);
 eq(g,'H',x,355,74,t(738.54,1.05),C);
 eq(g,'T',x,548,74,t(741.52,.96),Z);
 ring(g,x,451,185,251,L,t(743.45,1.08));
 const words=t(735.83,.86)*(1-t(748.76,.77));
 tx(g,'Heads',1639,355,52,C,t(740.15,.65)*words);
 tx(g,'Tails',1639,548,52,Z,t(742.67,.66)*words);
 const show=1-t(789.35,.93);
 tx(g,'Mutually exclusive',1332,769,49,C,t(755.18,.82)*show);
 tx(g,'Collectively exhaustive',543,824,47,G,t(756.73,.92)*show);
 under(g,1332,822,419,t(773.18,1.21),1-t(778.33,1.14),C);
};
const rain:Scene=(g,t)=>{
 list(g,t);
 const pair=t(892.34,2.49),keep=t(897.67,2.21);
 const left=t(854.95,1.12)-t(859.29,1),right=t(865.63,1.3)-t(871.42,1.2);
 under(g,491,739,353,left);
 under(g,1311,739,501,right);
 const weather=1-keep*.63;
 eq(g,'H',1140,293,70,t(813.57,1.22),C);
 eq(g,'T',1140,452,70,t(816.75,1.11),Z);
 eq(g,T`+\,\text{raining}`,1364,452,56,t(818.88,2.77),W,weather);
 eq(g,'T',1140,611,70,t(822.24,1.04),Z);
 eq(g,T`+\,\text{not}`,1310,611,56,t(823.49,1.73),W,weather);
 eq(g,T`\text{raining}`,1508,611,56,t(825.54,2.72),W,weather);
 ring(g,1330,451,397,280,L,t(829.04,1.71));
 for(const [i,y] of [293,452,611].entries()){
  ln(g,1058,y,1093,y,G,t(838.63+i*.86,.57),1-t(843.46,.79),5,true);
  const Y=i?548:355;
  g.bezier([1063,y],[896,y],[832,Y],[616,Y],i?Z:C,{t:pair,a:pair,st:4,arrow:true});
 }
};
function tetra(g:Stage,x:number,y:number,r:number,angle:number,c:string,a:number){
 if(a<=0)return;
 const v=[[0,1.33,0],...Array.from({length:3},(_,i)=>[1.25*Math.cos(angle+i*2*Math.PI/3),-.44,1.25*Math.sin(angle+i*2*Math.PI/3)])];
 const p=v.map(([u,w,z]):Point=>[x+r*u,y-r*(.923*w-.383*z)]);
 const opacity=(i:number)=>.2+.6*(.5+.5*Math.cos(angle+Math.PI*(1+2*i)/3));
 for(const i of [0,1,2].sort((a,b)=>v[(a+2)%3+1][2]-v[(b+2)%3+1][2]).reverse()){
  const edge:Point[]=[p[0],p[i+1],p[(i+1)%3+1]];
  g.poly(edge,{a,fill:K});
  g.poly(edge,{a,fill:c,fillAlpha:opacity(i),line:W,st:3});
 }
}
const dice:Scene=(g,t)=>{
 const large=t(929.41,1.81),pyramid=t(934.91,1.36),cube=1-pyramid;
 coin(g,430,453,125,1-large);
 cards(g,960,453,104,t(926.66,.71)*(1-large));
 die(g,mix(1490,960,large),453,mix(105,177,large),t(927.7,.7)*cube);
 tx(g,'Tetrahedral die',960,747,57,W,t(938.74,.86)*(1-t(943.23,.91)));
 const roll=t(947.8,3.7),again=t(951.33,1.46);
 tetra(g,mix(960,569,roll),446,mix(179,143,roll),-.53+2.12*t(939.24,3.38)+2.1*t(974.12,2.45),C,pyramid);
 tetra(g,1351,446,143,1.59+2.1*t(977.33,1.54),G,again);
 eq(g,T`1,\ 2,\ 3,\ 4`,960,738,64,t(945.14,1.78),Z,1-roll);
 tx(g,'First roll',569,687,51,C,t(950.6,.68));
 tx(g,'Second roll',1351,687,51,G,again);
};
const grid:Scene=(g,t)=>{
 const move=t(1057,3.1),leave=t(1186.25,3.1);
 const x=558-147*move+147*leave,y=408,n=135;
 const iX=t(993.03,.53)*(1-t(1003,1.2)),iY=t(995.16,.57)*(1-t(1003,1.2));
 const dim=t(1009.22,1.02),both=t(1033.7,1.13)-t(1044.01,.96);
 const focus1=t(1035.72,.83)-t(1037.38,.66),focus2=t(1037.38,.77)-t(1039.74,.66);
 const focus3=t(1120.06,.76)-t(1136.41,1.5),count=t(1150.32,.79)-t(1152.14,.6);
 const background=(i:number,j:number,c:string,a:number)=>{
  const u=x+(i-2)*n,v=y+(1-j)*n;
  g.poly([[u,v],[u+n,v],[u+n,v+n],[u,v+n]],{fill:c,a});
 };
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const a=.10+count*.17;
  background(i,j,B,a);
  if(i===1)background(i,j,C,iX*.26);
  if(j===2)background(i,j,G,iY*.24);
 }
 background(1,2,Z,.18*t(997,.9)+.16*both+.25*focus1+.29*focus3);
 background(2,1,Z,.18*dim+.16*both+.25*focus2);
 for(let j=-2;j<=2;j++){
  ln(g,x+j*n,y-2*n,x+j*n,y+2*n,L,1,1,3);
  ln(g,x-2*n,y+j*n,x+2*n,y+j*n,L,1,1,3);
 }
 for(let j=1;j<=4;j++){
  const u=x+(j-2.5)*n,v=y+(2.5-j)*n;
  eq(g,''+j,u,y+313,47,1,C);
  eq(g,''+j,x-319,v,47,1,G);
 }
 tx(g,'X   First roll',x,810,49,C);
 tx(g,'Y   Second roll',x-215,84,38,G);
 eq(g,'2,3',x-n/2,y-n/2,51,t(997.08,2.59));
 eq(g,'3,2',x+n/2,y+n/2,51,t(1010.06,2.63));
 const aside=1-move+t(1189.08,1.26);
 tx(g,'First roll',1203,258,50,C,t(990.19,.88)*aside);
 tx(g,'Second roll',1542,258,50,G,t(993.56,.9)*aside);
 for(let j=0;j<2;j++){
  const u=j?1542:1203;
  eq(g,j?'3':'2',u,377,76,t(j?995.2:993,.63),j?G:C,aside);
  eq(g,j?'2':'3',u,507,76,t(j?1014.13:1012.92,.71),j?G:C,aside);
 }
 const six=t(1050.73,1.47);
 eq(g,T`4\times4=16`,1372,677,66,six,Z,aside);
 tx(g,'Finite set',1372,798,52,W,t(1053.63,.92)*aside);
};
const tree:Scene=(g,t)=>{
 grid(g,t);
 const gone=1-t(1186.25,2.6);
 const caption=t(1065.72,1.89)*(1-t(1080.78,1.52));
 tx(g,'Sequential description',1374,430,57,W,caption);
 const a:Point=[937,445],detail=t(1104.26,1.24)*(1-t(1115.1,.79));
 const path=t(1121.24,.84),path2=t(1122.07,.76),finish=t(1124.28,.83);
 const all=t(1139.54,1.59)-t(1151.75,1.05);
 for(let i=0;i<4;i++){
  const y=158+190*i,x=1283,begin=t(1084.01+i*.27,1.45),on=begin*gone;
  const bright=i===0?.87+.13*detail:.87-.59*detail;
  ln(g,...a,x,y,L,begin,bright*gone,4);
  if(i===0)ln(g,...a,x,y,C,1,detail*gone,6);
  if(i===1)ln(g,...a,x,y,Z,path,gone,8);
  g.dot(x,y,9,C,on);
  eq(g,''+(i+1),x,y-45,46,t(1098.4+i*.43,.48),C,gone);
  for(let j=0;j<4;j++){
   const Y=y+43*(j-1.5),e=1600,r=t(1086.97+i*.31+j*.18,1.23),leaf=r*gone;
   ln(g,x,y,e,Y,L,r,bright*gone,3.2);
   g.dot(e,Y,7+4*all,G,leaf);
   if(i===1&&j===2){
    ln(g,x,y,e,Y,Z,path2,gone,6);
    ln(g,x,y,e,Y,Z,finish,gone,9);
    eq(g,'2,3',1728,Y,57,t(1127.6,1.95),Z,gone);
   }
   if(i===0)eq(g,'1,'+(j+1),1725,Y,36,t(1113.4+j*.42,.52),W,gone);
   if(i===3&&j===3)eq(g,'4,4',1725,Y,39,t(1115.18,.48),W,gone);
  }
 }
 g.dot(...a,11,W,t(1084,.48)*gone);
 const result=t(1158.31,1.05)-t(1161.23,1.14);
 const label=t(1163.65,1.86);
 tx(g,'Result',1120,354,38,C,result);
 ln(g,1188,342,1246,309,C,result,result,4,true);
 tx(g,'Outcome',1741,460,46,Z,label*gone);
 const first=t(1178.92,.86)-t(1180.7,.72),second=t(1181.11,.95)-t(1183.11,.75);
 ln(g,...a,1283,348,C,1,first,8);ln(g,1283,348,1600,369.5,G,1,second,8);
};
const square:Scene=(g,t)=>{
 const extras=1-t(1266.61,2.14);
 ln(g,492,695,1102,695,L,1,1,4,true);ln(g,492,695,492,85,L,1,1,4,true);
 eq(g,'x',1158,695,60,1,C);
 eq(g,'y',435,85,60,1,G);
 eq(g,'1',992,747,50);
 eq(g,'1',435,195,50);
 const p=t(1215.85,1.37),fill=t(1234.33,2.18);
 ln(g,492,195,992,195,W,p);
 ln(g,992,195,992,695,W,t(1216.53,1.13));
 g.poly([[492,195],[992,195],[992,695],[492,695]],{fill:C,a:.09*p+.18*fill*extras});
 const point=t(1222.26,.88)*(1-t(1233.91,1.22));
 g.dot(782,536,12,Z,point);
 const X=T`\textcolor{${C}}{x}`,Y=T`\textcolor{${G}}{y}`;
 const coordinate=t(1243.72,1.44)*extras;
 g.dot(782,536,12,Z,coordinate);
 ln(g,492,536,782,536,G,coordinate,1,3);
 ln(g,782,695,782,536,C,coordinate,1,3);
 eq(g,T`(${X},${Y})`,856,480,54,t(1243.72,1.44),W,extras);
 eq(g,T`\Omega=\{(${X},${Y})`,1485,373,56,t(1240.23,2.45));
 eq(g,T`\mid 0\le ${X},${Y}\le 1\}`,1485,489,56,t(1245.86,1.97));
 tx(g,'Infinite set',1502,671,56,Z,t(1256.9,.96)*extras);
};
const catalog:Record<string,Scene>={welcome,sections,practice:sections,schedule,assignment,honesty,recitations,shortcut,uncertainty,books,text,outline,experiment,list,requirements:list,rain,detail:rain,die:dice,rolls:dice,grid,tree,path:tree,outcome:tree,square};
export function paint(g:Stage,b:Clock,id:string):void{
 const at=(t:number,d=1)=>onAt(b,Math.round(t*60),Math.round(d*60));
 catalog[id.slice(6)](g,at);
}
