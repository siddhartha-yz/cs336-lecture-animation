import {Stage, Clock, PALETTE as P, PAPER_INK as I, onAt, mix, clamp, measureTex, phaseSwap, type Point} from '../../studio/core';
// Absolute source seconds. The rhythm of the chalk differs from the rhythm of the words.
type Beat = (t:number,d?:number)=>number;
type Paint = (g:Stage,at:Beat)=>void;
const {cyan:C,green:G,gold:Z,white:W,gloss:A,coral:R,lightCyan:B}=P;
const T=String.raw;
const ink=(s:string,c:string)=>'\\textcolor{'+c+'}{'+s+'}';
const x=ink('x',C),y=ink('y',G),z=ink('z',Z),X=ink('X',C),Y=ink('Y',G),Q=ink('Z',Z);
const r=T`\dfrac{${Y}}{${X}}`,L=T`${Q}=${r}`,cdf=ink('F_Z(z)',C),pdf=ink('f_Z(z)',G);
const fx=ink('f_X(x)',C),fy=ink('f_Y(y)',G);
const delta=ink(T`\delta`,C),dy=ink(T`\Delta y`,R);
const points=(n:number,f:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>f(i/n));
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
function bell(g:Stage,cx:number,v:number,c:string,t:number,a:number,d=0){
 const p=points(100,u=>[cx+530*(u*t-.5),v-(d?130:186)*Math.exp(-((u*t-.5)**2)/(d?.06:.029))]);
 g.line([cx-280,v,cx+290,v],A,2.4,a,true);
 g.poly([[cx-265,v],...p,[cx+530*(t-.5),v]],{fill:c,fillAlpha:.19,a});g.path(p,c,5,a);
}
const agenda:Paint=(g,at)=>{
 label(g,'Derived distributions',960,mix(411,115,at(30.5,1.65)),72,at(21.45,1.5));
 const show=1-at(48.4);
 bell(g,448,525,C,at(32.7,2),show*at(32.7));
 tex(g,fx,448,625,64,at(34),show);
 stroke(g,[801,410],[1119,410],W,at(37),show,3.5,true);
 tex(g,T`${Y}=g(${X})`,960,322,65,at(39.3,2.25),show);
 bell(g,1472,525,G,at(43.68,2.2),at(43.68)*show,1);
 tex(g,fy,1472,625,64,at(44.1),show);
 tex(g,T`g(${X},${Y})`,960,321,88,at(49.4,2.8));
 stroke(g,[960,403],[960,510],P.gloss,at(55.9),1,3,true);
 phrase(g,960,600,86,[[`${ink('W',Z)}=`,at(60.45,1.48)],[`${X}+${Y}`,at(62.04,2.14)]]);
 tex(g,T`${X}\perp\!\!\!\perp${Y}`,960,740,60,at(64.25,1.5),1,A);
 label(g,'Chapter 4',370,312,50,at(77.2),B);
 label(g,'§4.1     §4.2',370,408,51,at(85.75),W);
};
// Unit density on a square. The orthographic camera takes its final position before z is chosen.
function square(g:Stage,at:Beat) {
 const p=1-at(126.5,5.65),a=at(91.55,2.45),h=at(102.32,3.45);
 const sc=560-77*p,theta=p*.53,ct=Math.cos(theta),st=Math.sin(theta);
 function v(i:number,j:number,k=0):Point{
  return [481+sc*((i-.5)*ct+(j-.5)*st),439+100*p-sc*((j-.5)*ct-(i-.5)*st)*(1-.49*p)-k*h*p*253]
 }
 const face=(k:number)=>[v(0,0,k),v(1,0,k),v(1,1,k),v(0,1,k)];
 g.poly(face(0),{line:A,fill:P.blue,fillAlpha:.085,a,st:2.8});
 for (let i=1;i<8;i++){
  stroke(g,v(i/8,0),v(i/8,1),P.axis,1,a*.4,1.5);
  stroke(g,v(0,i/8),v(1,i/8),P.axis,1,a*.4,1.5);
 }
 for(const j of [0,1])for(const i of [0,1]) stroke(g,v(i,j),v(i,j,1),C,1,p*h,2.7);
 g.poly([v(0,0),v(0,0,1),v(1,0,1),v(1,0)],{fill:C,fillAlpha:.34,a:p*h});
 g.poly([v(1,1),v(1,1,1),v(1,0,1),v(1,0)],{fill:G,fillAlpha:.33,a:p*h});
 g.poly(face(1),{line:B,fill:C,fillAlpha:.36,a:p*h,st:3});
 for(let i=1;i<8;i++){
  stroke(g,v(i/8,0,1),v(i/8,1,1),B,1,p*h*.47*(1-at(129.4,1.35)),1.75);
  stroke(g,v(0,i/8,1),v(1,i/8,1),B,1,p*h*.47*(1-at(129.4,1.35)),1.75);
 }
 stroke(g,v(-.075,0),v(1.12,0),C,1,a,3,true);
 stroke(g,v(0,-.07),v(0,1.12),G,1,a,3,true);
 tex(g,x,...v(1.2,0),54,1,a);tex(g,y,v(0,1,1)[0]-56,v(0,1,1)[1]-69,50,1,a);
 tex(g,'1',761,777,43,1,at(130.82,1.28));tex(g,'1',151,159,43,1,at(130.82,1.28));
 tex(g,'0',157,767,43,1,at(130.82,1.28));
}
const uniform:Paint=(g,at)=>{
 square(g,at);
 const [old,to]=phaseSwap(at(121.9,1.65));
 tex(g,T`f_{${X},${Y}}(${x},${y})=1`,1380,161,66,at(105.93,2.1),old);
 tex(g,T`${X},\,${Y}\sim\mathrm{Uniform}[0,1]`,1380,330,58,at(109.2,2.5),old);
 tex(g,T`${X}\perp\!\!\!\perp${Y}`,1380,508,64,at(114.98),old);
 tex(g,L,1380,mix(703,174,to),70,at(120,2.2));
 tex(g,T`Y=g(X)`,1380,420,65,at(127.5),1-at(136.2),A);
 tex(g,T`${Q}=g(${X},${Y})`,1380,420,67,at(137.25,2),1-at(142.5));
 tex(g,cdf,1380,423,79,at(145,2));
 stroke(g,[1380,499],[1380,586],W,at(150.65),1,3.5,true);
 tex(g,pdf,1380,690,79,at(153.18,1.6));
};
const slope:Paint=(g,at)=>{
 square(g,at);
 tex(g,L,1380,174,70);
 const [c,d]=phaseSwap(at(158,1.35));
 tex(g,cdf,mix(1380,1125,d),423,mix(79,61,d));
 stroke(g,[1380,499],[1380,586],W,1,c,3.5,true);tex(g,pdf,1380,690,79,1,c);
 phrase(g,1278,423,61,[['=P(',at(161.28,1.9)],[Q,at(163.5,1.25)],[T`\le ${z})`,at(164.9,2.72)]],1,true);
 phrase(g,1278,577,61,[[T`=P\!\Bigg(`,at(170.5,1.92)],[r,at(172.65,2.28)],[T`\le ${z}\Bigg)`,at(175.01,2.33)]],1,true);
 blue(g,at);
 stroke(g,[1221,671],[1221,807],P.axis,at(247.4,1.95),.85,2);
 tex(g,T`=\tfrac12\cdot 1\cdot${z}`,1278,740,62,at(224.25,2.45),1,W,'left');
 tex(g,T`=\dfrac{${z}}{2}`,1660,740,62,at(227.45,2.8),1,W,'left');
 tex(g,T`0\le${z}\le1`,1075,740,52,at(247.4,1.95));
};
function blue(g:Stage,at:Beat,a=1){
 stroke(g,[201,719],[851,329],C,at(190.6,3.1),a,5.5);
 tex(g,T`\mathrm{slope}\ ${z}`,620,277,49,at(195.37,2.83),a,C);
 const fill=at(205.61,4.19);
 g.poly([[201,719],[201+560*fill,719],[201+560*fill,719-336*fill]],{fill:C,fillAlpha:.36,a:a*fill});
 stroke(g,[761,719],[761,383],Z,at(214.15,2.2),a,5.5);
 tex(g,z,815,547,59,at(216.77),a);
}
const cdfRows=(g:Stage,at:Beat)=>{
 stroke(g,[1221,249],[1221,811],P.axis,1,.85,2);
 tex(g,T`${cdf}=P\!\left(${r}\le${z}\right)`,1410,142,62);
 tex(g,T`0\le${z}\le1`,1075,335,52);
 tex(g,T`=\dfrac{${z}}{2}`,1250,335,62,1,1,W,'left');
 tex(g,T`${z}>1`,1075,535,52,at(274.9,1.6));
 tex(g,T`=1-`,1250,535,62,at(311.5,2.7),1,W,'left');
 phrase(g,1450,535,62,[[T`\dfrac12`,at(316.9,2.08)],[T`\cdot1\cdot`,at(319.92,2.58)]],1,true,10);
 tex(g,T`\dfrac{1}{${z}}`,1678,535,62,at(362.56,2.85));
 tex(g,T`${z}<0`,1075,745,52,at(374,1.6));
 tex(g,T`=0`,1250,745,62,at(387.98,2.7),1,W,'left');
};
const steep:Paint=(g,at)=>{
 square(g,at);cdfRows(g,at);
 blue(g,at,1-at(258,2)*.76-at(288,2)*.24);
 const draw=at(261,3.5);
 stroke(g,[201,719],[534,53],R,draw,1,6);
 tex(g,T`\mathrm{slope}`,693,104,51,at(265,2.54),1,R);
 tex(g,z,792,104,51,at(267.84,1.86));
 const fill=at(290.9,5.52);
 g.poly([[201,719],[761,719],[761,719-560*fill],[201+280*fill,719-560*fill]],{fill:R,fillAlpha:.37,a:fill});
 const gap=at(306.8,1.6);
 g.poly([[201,719],[481,159],[201,159]],{fill:Z,fillAlpha:.27,a:gap,line:Z,st:3.2});
 stroke(g,[201,719],[201,159],Z,at(319.21),1,6);
 stroke(g,[201,159],[481,159],Z,at(322.3,2.8),1,6);
 const [prompt,ans]=phaseSwap(at(356.85,.95));
 tex(g,'?',341,103,55,at(324.53),prompt,Z);
 g.dot(481,159,10,Z,at(336.1));
 tex(g,T`\dfrac{1}{${z}}`,341,96,47,at(359.02,2.83),ans);
 tex(g,T`\frac{${y}}{${x}}=${z}`,553,524,55,at(334.29,2.82),1);
 tex(g,T`${y}=1`,553,633,55,at(344.45,1.57),1);
 tex(g,T`${z}=\dfrac1{${x}}`,343,802,49,at(346.73,2.2));
 tex(g,T`\Rightarrow\ ${x}=\dfrac1{${z}}`,563,802,49,at(357.28,2.8));
};
function axis(g:Stage,at:Beat,density:boolean) {
 const start=density?448:399.1,begin=density?650:363;
 const t=at(start,2.24),u=at(start+2.15,2.84);
 stroke(g,[359,begin+24],[359,begin-(density?211:275)],A,t,1,2.75,true);
 stroke(g,[122,begin],[953,begin],A,u,1,2.75,true);
 tex(g,z,997,begin,48,1,u);
 tex(g,density?pdf:cdf,205,density?427:114,47,at(start+5.18,2.84));
 tex(g,'0',325,begin+37,40,1,u);
 const unit=at(density?465:423.72);
 stroke(g,[529,begin-8],[529,begin+9],A,unit,1,2.5);
 tex(g,'1',529,begin+38,39,1,unit);
 const half=at(density?462.72:426,1.65);
 tex(g,T`\tfrac12`,307,begin-106,44,1,half);
 stroke(g,[359,begin-106],[529,begin-106],A,half,.5,2,false,true);
}
function charts(g:Stage,at:Beat){
 axis(g,at,false);
 const h=(x:number)=>363-212*(1-1/(2*x));
 stroke(g,[359,363],[122,363],C,at(408,2.1),1,6.1);
 stroke(g,[359,363],[529,257],C,at(420.86,5.07),1,6.1);
 stroke(g,[529,257],[529,363],A,at(425.65),.73,2,false,true);
 stroke(g,[359,151],[946,151],A,at(429.8,3.95),.65,2,false,true);
 tex(g,'1',311,151,43,1,at(430.85));
 const s=at(440.36,3.05);
 g.path(points(136,u=>[529+398*u*s,h(1+398/170*u*s)]),C,6,clamp(6*s));
 // Blackboard: 447–456 axes, 459 baseline, 464–468 horizontal, 478–487 tail.
 axis(g,at,true);
 stroke(g,[359,650],[122,650],G,at(458,1.75),1,6);
 stroke(g,[359,544],[529,544],G,at(464.18,3.5),1,6);
 const d=at(478.76,3.4);
 g.path(points(125,u=>[529+398*u*d,650-106/(1+398/170*u*d)**2]),G,6,clamp(6*d));
 const arrow=at(482.3,1.55);
 stroke(g,[822,521],[721,614],G,arrow,1,3,true);
 phrase(g,864,461,46,[[T`\tfrac12\cdot`,at(484.07,1.45)],[T`\dfrac1{${z}^2}`,at(485.62,2.39)]]);
}
function table(g:Stage,at:Beat){
 tex(g,cdf,1440,107,63);
 const rows=[0,T`\dfrac{${z}}2`,T`1-\dfrac{1}{2${z}}`];
 const dx=['0',T`\tfrac12`,T`\dfrac1{2${z}^2}`];
 const cond=[T`${z}<0`,T`0\le${z}\le 1`,T`${z}>1`];
 tex(g,pdf,1710,107,63,at(446.26,1.55));
 const ts=[457.89,462.17,474.68];
 for(let i=0;i<3;i++){
  const v=260+i*195;
  tex(g,cond[i],1170,v,54);
  tex(g,String(rows[i]),1440,v,55);
  tex(g,dx[i],1710,v,55,at(ts[i],i===2?2.84:1.2));
 }
 for(const [i,t,end] of [[0,405.98,411.55],[1,412.62,429],[2,434,441.5],[2,469.25,475.9]]){
  under(g,1440,329+i*195,208,at(t),1-at(end));
 }
}
const plotting:Paint=(g,at)=>{charts(g,at);table(g,at)};
const plate:Paint=(g,at)=>{
 g.paper([125,75,1670,754],1,116);
 label(g,'Derived distributions',528,148,54,1,I.carbon);
 tex(g,T`Z=Y/X`,1507,148,57,1,1,I.emerald);
 g.booktabsRule(196,1725,218,I.carbon);
 tex(g,T`F_Z(z)=P\!\left(Y\le zX\right)`,646,348,63,1,1,I.prussian);
 tex(g,T`f_Z(z)=\dfrac{d}{dz} F_Z(z)`,646,561,63,1,1,I.emerald);
 g.inkLine([270,416,1019,416],I.prussian,{st:3,t:at(505.15,1)});
 g.inkLine([270,653,1019,653],I.emerald,{st:3,t:at(506.8,1)});
 g.booktabsRule(195,739,1725,I.faintRule,{double:false});
 label(g,'MIT 6.041     ·     John Tsitsiklis     ·     Lecture 11',1380,791,30,1,I.sepia);
 g.inkLine([1227,686,1227,247],I.emerald,{st:3,arrow:true});
 g.inkLine([1180,639,1665,639],I.prussian,{st:3,arrow:true});
 g.inkLine([1227,276,1590,276],I.faintRule,{st:2.4});
 g.inkLine([1590,276,1590,639],I.faintRule,{st:2.4});
 g.inkLine([1227,639,1634,395],I.prussian,{st:4});
 g.poly([[1227,639],[1590,639],[1590,421]],{fill:I.prussianWash,fillAlpha:.36});
 for(let i=1;i<=7;i++) g.inkLine([1227+i*45,639,1227+i*45,639-i*27],I.prussian,{st:3,t:at(512.2+i*.37,.45)});
 tex(g,'x',1702,640,48,1,1,I.prussian);tex(g,'y',1178,279,48,1,1,I.emerald);
};
const ez=T`\mathbb E[${Q}]`,ex=T`\mathbb E[${X}]`,ey=T`\mathbb E[${Y}]`;
const mean:Paint=(g,at)=>{
 const v=300;
 tex(g,pdf,166,110,56,1);
 stroke(g,[121,v],[1790,v],A,1,1,2.6,true);
 stroke(g,[340,v+15],[340,65],A,1,1,2.6,true);
 tex(g,'0',315,v+40,41);
 tex(g,'1',630,v+40,41);
 tex(g,z,1827,v,54);
 stroke(g,[340,v],[120,v],G,1,1,5);
 stroke(g,[340,130],[630,130],G,1,1,5);
 stroke(g,[630,v],[630,130],A,1,1,2,false,true);
 const h=(u:number)=>v-170/(1+u*1100/290)**2;
 g.path(points(148,u=>[630+1100*u,h(u)]),G,5,1);
 tex(g,T`\tfrac12`,483,82,49);
 tex(g,T`\dfrac{1}{2${z}^2}`,991,155,53);
 tex(g,ez,253,491,79,at(527.98,2.83));
 tex(g,'=',418,491,62,at(534.3,.7));
 phrase(g,490,491,60,[[T`\int_0^1`,at(535.51,2.65)],[T`${z}\cdot`,at(538.48,2.21)],
  [T`\tfrac12`,at(541.1,2.42)],[T`d${z}`,at(545.05,2.81)]],1,true,12);
 phrase(g,859,491,60,[['+',at(551.23,1.03)],[T`\int_1^\infty`,at(552.34,2.64)]],1,true);
 tex(g,T`\dfrac1{2${z}^2}`,1099,491,60,at(556.39,2.84));
 phrase(g,1250,491,60,[[z,at(560.26,1.49)],[T`d${z}`,at(562.84,1.91)]]);
 under(g,1095,598,460,at(570.95,1.63),1,Z);
 tex(g,T`\tfrac12\int_1^{\infty}\dfrac{1}{${z}}\,d${z}`,1076,727,54,at(572.23,2.83));
 tex(g,T`=\tfrac12\Big[\ln ${z}\Big]_1^\infty`,1462,727,54,at(578.56,2.83));
 tex(g,T`=\infty`,1745,727,57,at(584.6,2),1,Z);
 tex(g,T`=\infty`,1493,491,75,at(591.1,2.7),1,Z);
 const t=at(602.6,5.1);
 g.poly([[630,v],...points(116,u=>[630+1100*u*t,h(t*u)]),[630+1100*t,v]],{fill:G,fillAlpha:.43,a:t});
};
const poll:Paint=(g,at)=>{
 const carry=at(626.4,1.55);
 tex(g,ez,mix(253,479,carry),mix(491,155,carry),mix(79,85,carry));
 tex(g,L,479,344,77,at(632.62,2.83));
 const mark=(y:number,t:number)=>tex(g,T`\overset{?}{=}`,894,y,72,at(t,2.35));
 mark(155,629);
 tex(g,ey,1366,92,65,at(636,2.7));
 stroke(g,[1259,155],[1473,155],W,at(638.79,.91),1,3.5);
 tex(g,ex,1366,218,65,at(639.88,2.79));
 mark(409,646);
 phrase(g,1366,409,74,[[ey,at(648,2.2)],[T`\mathbb E[1/${X}]`,at(650.61,2.79)]]);
 mark(656,655.1);label(g,'None of the above',1366,656,62,at(657.31,2.58),W);
 for(const [y,start,end] of [[279,664.09,673.46],[490,675.86,680.57],[735,682.99,690.52]]){
  under(g,1366,y,y===279?350:656,at(start,.85),1-at(end,.65),Z);
 }
 const wrong=at(694,1.25);
 stroke(g,[829,206],[960,62],R,wrong,1,7);
 tex(g,T`${X}\perp\!\!\!\perp${Y}`,479,518,63,at(721.86,2.83));
 phrase(g,479,664,63,[[T`\frac1{${X}}`,at(727.3,2.35)],[T`\perp\!\!\!\perp${Y}`,at(730.33,2.77)]]);
 phrase(g,479,801,56,[[T`g(${X})`,at(757.9,2.15)],[T`\perp\!\!\!\perp h(${Y})`,at(760.39,2.57)]]);
 under(g,479,738,295,at(764.46),1-at(777.2),G);
 under(g,1366,491,656,at(771.43,5.53),1,G);
 stroke(g,[800,395],[866,458],G,at(779.38,.46),1,7);stroke(g,[866,458],[982,310],G,at(779.84,.87),1,7);
 stroke(g,[829,707],[960,570],R,at(783.75,1.25),1,7);
};
const direct:Paint=(g,at)=>{
 tex(g,T`${Y}=g(${X})`,960,139,75);
 tex(g,fx,420,383,76,at(797.83,1.24));
 stroke(g,[585,423],[805,604],W,at(801.34,1),1-at(822),3,true);
 tex(g,ink('F_Y(y)',G),960,652,73,at(802.69,1.7),1-at(822.1,2));
 stroke(g,[1121,604],[1309,423],W,at(804.51,1.6),1-at(822),3,true);
 tex(g,fy,1500,383,76,at(806.09,1.4));
 stroke(g,[585,383],[1309,383],Z,at(815.01,3.54),1,4,true);
 bell(g,420,762,C,at(829.2,1.5),at(829.2));
 bell(g,1500,762,G,at(831.23,2.35),at(831.23),1);
};
function mapping(g:Stage,at:Beat){
 // Increasing g; samples lie exactly on the same graph as the projections.
 const axis=at(837.14,1.5);
 const X0=244,Y0=708,dx=532,dh=493;
 const f=(u:number)=>.073+.48*u+.39*u*u;
 const point=(u:number):Point=>[X0+u*dx,Y0-dh*f(u)];
 const start=.52,end=.74,[l,h]=point(start),[r,k]=point(end);
 stroke(g,[182,Y0],[857,Y0],A,axis,1,2.8,true);
 stroke(g,[X0,Y0+25],[X0,131],A,axis,1,2.8,true);
 tex(g,x,903,708,50,1,axis);tex(g,y,244,88,50,1,axis);
 const show=at(840.03,3.47);
 g.path(points(110,u=>point(u*show)),G,6,show);
 tex(g,T`g(${x})`,839,199,57,at(842.98,1.42));
 const one=at(844.93,3.6);
 stroke(g,[l,Y0],[l,h],C,clamp(2*one),1,2.7,false,true);
 stroke(g,[l,h],[X0,h],G,clamp(2*one-1),1,2.7,false,true);
 g.dot(l,h,9,Z,one);
 tex(g,x,l,767,51,1,one);
 tex(g,y,X0-59,h,49,1,one);
 const strip=at(861.05,2.25);
 stroke(g,[l,Y0],[r,Y0],C,strip,1,14);
 tex(g,T`${x}+${delta}`,r+37,767,49,at(869.59,1.82));
 stroke(g,[r,Y0],[r,k],C,at(877,2.6),1,2.7,false,true);
 stroke(g,[r,k],[X0,k],R,at(880.37,3.4),1,2.7,false,true);
 g.dot(r,k,8,R,at(880.16));
 stroke(g,[X0,h],[X0,k],R,at(886.16,3.55),1,14);
 tex(g,dy,X0-98,(h+k)/2-24,44,at(946.32,1.53));
 // Small secant triangle, followed by tangent at x.
 const s=at(957.85,2.92),spr=at(965.8,1.82);
 const slope=dh*(.48+.78*start)/dx;
 stroke(g,[l-118,h+118*slope],[l+178,h-178*slope],Z,s,1,4.5);
 stroke(g,[l,h],[r,h],C,spr,1,5.6);
 stroke(g,[r,h],[r,k],R,at(967.48,1.6),1,5.6);
 tex(g,delta,(l+r)/2,h+42,50,at(970.4,1.4));
 tex(g,dy,r+63,(h+k)/2,50,at(978,1.34));
 const mx=at(1021.45),my=at(1025.43);
 under(g,l,811,62,mx,1-at(1025.39),C);
 stroke(g,[X0-78,h+38],[X0-36,h+38],G,my,1-at(1028.11),4.5);
 stroke(g,[l-63,h+63*slope],[l+104,h-104*slope],Z,at(1036.55,1.46),1-at(1040),7.2);
}
const monotone:Paint=(g,at)=>{
 mapping(g,at);
 const [first,next]=phaseSwap(at(954.35,1.6));
 tex(g,T`${Y}=g(${X})`,1420,124,69);
 label(g,'Strictly monotonic',1420,281,55,at(843,1)* (1-at(862.2)),W);
 tex(g,T`${x}\ \longleftrightarrow\ ${y}`,1420,441,73,at(845.61,2.84),1-at(862.2));
 phrase(g,1420,281,61,[[T`${x}\le ${X}`,at(867.25,2.13)],[T`\le ${x}+${delta}`,at(869.56,2.11)]],first);
 phrase(g,1420,424,61,[[T`g(${x})\le ${Y}`,at(882.44,2.04)],[T`\le g(${x}+${delta})`,at(884.6,2.25)]],first);
 tex(g,"I_x",1117,281,52,at(895.38,1),first,C);
 tex(g,"I_y",1014,424,52,at(897.93,1),first,R);
 under(g,1420,336,474,at(895.38,2.1),first,C);
 under(g,1420,481,658,at(897.93,2.93),first,R);
 phrase(g,1420,567,56,[[T`P(${ink('X\\in I_x',C)})`,at(913.93,2.31)],[T`=P(${ink('Y\\in I_y',R)})`,at(916.32,2.57)]],first);
 phrase(g,1206,738,62,[[fx,at(928.42,2.78)],[delta,at(932.32,1.91)]],first);
 tex(g,T`\approx`,1420,738,62,at(938.6),first);
 phrase(g,1652,738,62,[[fy,at(939.6,2.79)],[dy,at(943.8,2.2)]],first);
 tex(g,T`${fx}\,${delta}\approx ${fy}\,${dy}`,1420,274,61,1,next);
 const slope=T`\dfrac{dy}{dx}`;
 tex(g,T`\mathrm{slope}=${slope}`,1420,458,57,at(962.22,2.83),1-at(987.17));
 phrase(g,1420,658,61,[[T`${dy}\approx`,at(980.63,2.01)],[T`${delta}\,${slope}`,at(983.21,2.85)]],1-at(996.91));
 phrase(g,1420,474,58,[[T`${fx}\,${delta}`,at(989.42,2.43)],[T`\approx ${fy}`,at(992.11,2.35)],[T`${delta}\,${slope}`,at(994.59,2.8)]]);
 phrase(g,1420,676,63,[[fx,at(1008.88,2.77)],['=',at(1012.08,1.42)],[fy,at(1013.76,1.86)],[slope,at(1015.74,1.78)]]);
 under(g,1247,746,166,at(1021.5),1-at(1025.4),C);
 under(g,1487,746,158,at(1025.61),1-at(1030),G);
 under(g,1621,771,104,at(1036.61),1-at(1041.62),Z);
 tex(g,T`${y}=g(${x})`,1420,798,54,at(1059.52,1.93));
 under(g,1487,746,158,at(1077.41),1-at(1081.3),G);
 under(g,1495,846,44,at(1081.43),1,C);
};
const scene:Record<string,Paint>={
 a1_01_agenda:agenda,a1_02_uniform:uniform,a1_03_slope:slope,a1_04_complement:steep,a1_05_intercept:steep,
 a1_06_cdf:plotting,a1_07_pdf:plotting,a1_08_ratio:plate,a1_09_mean:mean,a1_10_poll:poll,a1_11_independence:poll,
 a2_01_direct:direct,a2_02_transform:monotone,a2_03_probability:monotone,a2_04_slope:monotone,a2_05_density:monotone,
};
export function paint(g:Stage,b:Clock,id:string){
 scene[id](g,(t,d=1)=>onAt(b,Math.round(t*60),Math.round(d*60)));
}
