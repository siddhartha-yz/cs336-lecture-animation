import {Stage,Clock,PALETTE as P,onAt,mix,clamp,ease,type Point} from '../../studio/core';
const {white:W,cyan:X,green:Y,gold:G,coral:C,gloss:D}=P;
const R=String.raw,dye=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const A=dye('a',G),an=dye('a_n',X),eps=dye(R`\epsilon`,G),ep=dye(R`\epsilon'`,C),yn=dye('Y_n',Y),n0=dye('n_0',C);
const E=R`\forall\ ${eps}>0`,tail=R`P\bigl(|${yn}-${A}|\ge ${eps}\bigr)`;
const lim=R`\lim_{n\to\infty}`,ip=R`\overset{\mathrm{i.p.}}{\longrightarrow}`;
class Board{
 constructor(readonly g:Stage, readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(60*t),Math.round(60*d));
 span=(t:number,u:number,d=.9)=>this.at(t,d)*(1-this.at(u,d));
 expr=(s:string,x:number,y:number,n=64,p=1,a=1,c:string=W,align:'left'|'right'|'center'='center')=>
   this.g.tex(s,x,y,n,'formula',{a:a*clamp(p*6),write:p,color:c,align});
 txt=(s:string,x:number,y:number,n:number,a=1,c:string=W)=>this.g.text(s,x,y,n,'anchor',{a,color:c});
 seg=(x:number,y:number,u:number,v:number,c:string,p=1,a=1,st=4,arrow=false,dash=false)=>
   this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,st,a*clamp(6*p),arrow,true,dash);
 bar=(x:number,y:number,r:number,p:number,c:string=G)=>this.seg(x-r,y,x+r,y,c,p,1,5);
 fill=(x:number,y:number,u:number,v:number,c:string,a:number)=>this.g.poly([[x,y],[u,y],[u,v],[x,v]],{fill:c,a});
}

// Lecture drawing: value at each n on a vertical slice, then replace one point by a density.
// Each slice has the same area. Integrate the two pieces outside the band using their actual boundaries.
function profile(d:Board,x:number,h:number,r:number,axis:number,pen:number,inside:number,outside:number,alpha:number){
 if(axis<=0)return;
 const {g,seg}=d;
 seg(x,408-h,x,408+h,D,axis,alpha*.82,3);
 const point=(z:number):Point=>[x+(23500/h)*(1-(z/h)**2)**2,408+z];
 const strip=(l:number,u:number,col:string,amt:number)=>{
    const pts:Point[]=[[x,408+l]];
    for(let i=0;i<=70;i++)pts.push(point(mix(l,u,i/70)));
    pts.push([x,408+u]);
    g.poly(pts,{a:amt*alpha,fill:col});
 };
 const cut=Math.min(r,h);
 strip(-h,-cut,C,outside);strip(cut,h,C,outside);strip(-cut,cut,Y,inside);
 const pts:Point[]=[];
 for(let i=0;i<=100;i++)pts.push(point(mix(-h,h,pen*i/100)));
 g.path(pts,Y,5,alpha*clamp(pen*6),true);
}
function limits(d:Board){
 const {at,span,expr,txt,seg,bar,fill,g}=d;
 const c=at(894.57,1.25),shift=at(879.12,1.3);
 txt('Limits',960,420-200*shift,90,1-at(894.11,.73),G);
 txt('random variables',960,584,57,span(876.46,879.15,.82),Y);
 txt('sequences',960,395,60,span(880.06,884.09,.86),X);
 const old=1-at(915.89,1);
 ['a_1,','a_2,','a_3,',R`\ldots`].forEach((t,i)=>{
   expr(t,750+144*i,456-345*c,78,at([886.82,887.64,888.42,889.23][i],.67),old,X);
 });
 expr(R`${lim}\,${an}=${A}`,960,101,69,at(919.82,2.35),1-at(1072.8,1));
 const bandA=1-at(1213.83,1.17);
 const numbers=1-at(1093.56,1.52),verySmall=span(1051.9,1079.96,2.84);
 const band=86+40*span(1004.72,1006.91,1.5)-21*span(1007.1,1049.01,1.6)-53*verySmall;
 const y=408,l=y+band,u=y-band;
 if(bandA===0)return;
 const axis=280;
 const upper=at(955.11,1.25),lower=at(957.13,1.16);
 fill(axis,u,axis+1420*lower,l,G,.128*bandA);
 seg(axis,651,axis,191,D,at(896.2,1.73),bandA,4,true);
 seg(axis,651,1750,651,D,at(899.26,2.44),bandA,4,true);
 expr('n',1797,651,56,at(902.08,.98),bandA);
 seg(axis-14,y,axis+12,y,G,at(907,.66),bandA);
 expr('a',189,y,60,at(907.84,1.88),bandA,G);
 seg(axis,y,1700,y,G,at(922.11,2.04),.47*bandA,2,false,true);
 const dots=[-155,-110,47,-107,24,-101,-23,-47,8,19,-18,16,9,-12,6,-6];
 const px=(i:number)=>356+86*i;
 const nmark=6+4*span(1055.21,1079.39,2.65);
 const mark=span(1019.02,1050.45,1.26)+span(1061.98,1074.12,1.46);
 const v=px(nmark);
 seg(v,622,v,223,C,mark,.86,3,false,true);
 expr(n0,v,687,50,mark);
 seg(v,621,v+mark*(1712-v),621,C,mark,.87,3,true);
 dots.forEach((z,i)=>{
   const t=i<11?910.73+i*.57:985.7+(i-11)*.81;
   const a=at(t,.36)*numbers;
   g.dot(px(i),y+z,11,X,a,true);
   g.dot(px(i),y+z,11,C,a*lower*ease((Math.abs(z)-band+6)/12),true);
 });
 const label=1-at(992.38,1.1);
 seg(1093,215,px(6)+9,y+dots[6]-24,X,at(925,.92),label,4,true);
 expr(an,1139,194,58,at(926.32,1.66),label);
 for(const sign of [-1,1]){
   const q=sign>0,yy=q?l:u;
   seg(axis-14,yy,axis+12,yy,G,at(q?942.78:941.52,.57),bandA);
   const a=at(q?945.23:947.47,2.07);
   expr(q?R`a-\epsilon`:R`a+\epsilon`,162,y+sign*Math.max(band,68),48,a,bandA,G);
   if(band<68)seg(234,y+sign*68,axis-14,yy,G,1,bandA*ease((68-band)/10),2.5);
   seg(axis,yy,1700,yy,G,q?lower:upper,bandA*.79,3);
   seg(axis,yy,1700,yy,G,span(q?974.3:971.45,q?975.86:973.42),1,7);
 }
 const formal=1-at(1073.16,1.04);
 expr(E,410,790,59,at(1009.48,1.64),formal);
 expr(R`\exists\ ${n0}`,712,790,59,at(1018.55,1.91),formal);
 expr(R`\forall\ n\ge ${n0}:`,1035,790,59,at(1021.42,1.54),formal);
 expr(R`|${an}-${A}|\le ${eps}`,1463,790,59,at(1025.96,2.29),formal);
 bar(712,844,96,span(1032.28,1034.14),C);
 bar(1463,844,179,span(1046.24,1048.83));
 const showLaw=at(1074.85,1.1);
 txt('random variables',960,101,66,showLaw*(1-at(1140.81,1)),Y);
 const pa=at(1094,1.64),p=at(1098,4.38);
 profile(d,923,188,band,pa,p,.5*at(1105.17,2.54),.68*at(1117.03,1.5)+.24*span(1169.47,1177.13,3),bandA);
 // Parallel pencil strokes where he shades first the upper and then the lower tail.
 for(const k of [-1,1])for(let j=0;j<8;j++){
   const z=band+7+10*j,h=(23500/188)*(1-(z/188)**2)**2;
   const step=at((k<0?1169.26:1173.31)+j*.19,.33);
   seg(925,408+k*z,923+h,408+k*z,W,step,bandA*.78,2.2);
 }
 expr(yn,923,731,57,at(1096.11,1.5),bandA);
 expr(tail,910,813,54,at(1132.84,2.6),1-at(1203.62,1));
 expr(R`\to 0`,1184,813,54,at(1136.38,1.13),1-at(1203.62,1),C);
 txt('Convergence in probability',960,101,63,span(1142.07,1203.03,1.22));
 profile(d,468,218,band,at(1181.12,1.47),at(1183.21,3.16),.5*at(1186.22,.9),.7*at(1186.22,.9),bandA);
 profile(d,1386,115,band,at(1192.46,1.38),at(1194.03,3.27),.5*at(1197.37,1.2),.7*at(1199.13,1.66),bandA);
}


// The prime bounds a number: the total area of the two tails. The unprimed epsilon sets their boundary.
function probability(d:Board){
 const {expr,at,seg,span,bar,txt,fill}=d;
 const lift=at(1212.34,1.26);
 expr(R`${A}\pm ${eps}`,960,98,62,at(1207.05,2.58),1-lift);
 expr(E,444,122,68,at(1213.74,1.47));
 expr(tail,1059,122,68,at(1215.32,2.5));
 expr(R`\to 0`,1410,122,68,at(1219.95,1.15),1-at(1222,.87),C);
 expr(lim,724,122,69,at(1223.24,1.42));
 expr('=0',1410,122,68,at(1224.74,1.01),1,C);
 seg(310,235,1610,235,D,at(1227.21,1.45),.39,2);
 expr(E,363,359,61,at(1234.15,2.57));
 bar(444,189,136,span(1237.7,1240.13));
 bar(1059,190,279,span(1249.04,1253.21),C);
 txt('a number',1059,359,57,span(1250.24,1257.73),C);
 expr(R`\forall\ ${ep}>0`,735,359,61,at(1260.52,2.47));
 expr(R`\exists\ ${n0}`,1089,359,61,at(1263.94,2.19));
 expr(R`\forall\ n\ge ${n0}:`,1462,359,61,at(1266.73,2.65));
 const lift2=at(1298.16,1.61),ty=618-111*lift2;
 expr(tail,870,ty,66,at(1272.38,2.22));
 expr(R`\le ${ep}`,1182,ty,66,at(1275.21,2.14));
 bar(363,420,124,span(1287.73,1290.46));
 bar(735,420,142,span(1291.53,1293.99),C);
 bar(835,693,283,span(1294.27,1296.53),C);
 const a=at(1300.2,1.32),r=173-89*at(1316.68,2.75),s=204-90*at(1305.36,4.8)-52*at(1319.68,2.29);
 const x=960,y=779;
 fill(x-r,568,x+r,y,G,.13*a);
 for(const k of [-1,1])seg(x+k*r,568,x+k*r,y,G,a,.83,3,false,true);
 seg(326,y,1594,y,D,a,1,3,true);
 expr('a',x,827,48,1,a,G);
 const curve=(v:number):Point=>[x+v,y-(11600/s)*Math.exp(-.5*(v/s)**2)];
 if(a<=0)return;
 const area=(l:number,u:number,col:string)=>{
   const p:Point[]=[[x+l,y]];
   for(let i=0;i<=124;i++)p.push(curve(mix(l,u,i/124)));
   p.push([x+u,y]);d.g.poly(p,{fill:col,a:a*.68});
 };
 area(-610,-r,C);area(-r,r,Y);area(r,610,C);
 d.g.path(Array.from({length:261},(_,i)=>curve(mix(-610,610,i/260))),Y,4,a,true);
}

// The height of the rare atom is reciprocal to its horizontal position.
// Move the same stem, retaining the distance scale for both moment calculations.
function example(d:Board){
 const {expr,txt,at,span,bar,seg,fill,g}=d;
 const a=at(1327.91,1.2);
 const n=3+at(1342.57,3.03)+2*at(1362.23,3)+2*at(1380.97,4.83)+3*at(1471,3.43)+2*at(1479,2.78);
 const p=dye(R`\frac{1}{n}`,C),q=R`1-\frac1n`,N=dye('n',C);
 const origin=295,edge=origin+52*n,y=613,h=442/n;
 const focus=at(1348.98,1.21);
 expr(R`P\bigl(|${yn}-${A}|\ge ${eps}\bigr)\to0`,960,127,63,1,1-at(1327.76,1.15));
 txt('Discrete distribution',730,107,53,at(1330.31,1.12));
 seg(106,613,1030,613,D,a,.99,4,true);
 fill(origin-111,184,origin+111,y,G,focus*.108);
 for(const k of [-1,1]){
    const m=at(k<0?1349.05:1350.27,.9);
    const x=origin+111*k;
    seg(x,184,x,y,G,m,.84,3,false,true);
    expr(k<0?R`-\epsilon`:R`\epsilon`,x,670,48,at(k<0?1351.09:1352.29,1.1),1,G);
 }
 const stem=(x:number,z:number,t:number,col:string,s:string,label:string)=>{
   const r=at(t,1.41);
   seg(x,y,x,z,col,r,.94,9);
   g.dot(x,mix(y,z,r),13,col,r,true);
   expr(label,x,671,53,at(t,.78),1,col);
   expr(s,x,z-77,49,at(t+.86,1.43),1,col);
 };
 stem(origin,y-442+h,1330.42,Y,q,'0');
 stem(edge,y-h,1331.13,C,R`\frac1n`,'n');
 expr(yn,1253,418-190*at(1337.15,1.4),60,at(1329.62,1.04),1-at(1369.79,.93));
 txt('Does',1121,418,53,span(1333.74,1337.14));
 txt('converge?',1456,418,53,span(1334.15,1337.14));
 bar(origin,720,49,span(1340.69,1344.48),Y);
 const compact=at(1387.96,1.4);
 expr(R`P\bigl(|${yn}|\ge ${eps}\bigr)`,1358,401,57,at(1356.59,2.35),1-compact);
 expr(R`= ${p}`,1615,401,56,at(1360.36,1.16),1-compact);
 expr(R`\to 0`,1760,401,55,at(1364.09,1.13),1-compact,C);
 expr(R`n\ge ${eps}`,1502,536,52,at(1359.31,1.2),1-compact,D);
 txt('yes',1445,715,56,span(1368.9,1370.8,.73),Y);
 expr(yn,1249,233-89*compact,71,at(1370.88,1.03));
 expr(ip,1425,223-89*compact,75,at(1371.92,2.02));
 expr('0',1572,233-89*compact,74,at(1374.58,.73),1,G);
 bar(1411,212,223,span(1390.5,1393.45),Y);
 expr(R`E[${yn}]`,1256,331,62,at(1394.73,2.47),1,W,'right');
 expr('=',1313,331,61,at(1397.51,.84));
 expr(R`${N}\cdot`,1430,331,61,at(1401.17,1.15));
 expr(p,1519,331,57,at(1404.83,.83));
 expr('=1',1652,331,65,at(1408.12,.83),1,G);
 bar(edge,721,47,span(1401.65,1403.04),C);
 bar(edge,y-h-15,49,span(1404.37,1405.91),C);
 expr(R`E[${yn}^2]`,1256,530,62,at(1410.92,2.5),1,W,'right');
 expr('=',1313,530,61,at(1414.44,.89));
 expr('0',1396,530,60,at(1417.02,.53));
 expr(R`\cdot\bigl(1-\tfrac1n\bigr)`,1558,530,54,at(1418.1,1.35),1,Y);
 expr(R`+${N}^2\cdot ${p}`,1508,662,54,at(1419.93,2));
 expr(R`=${N}`,1401,794,61,at(1423.56,1.29));
 expr(R`\to\infty`,1563,794,62,at(1425.83,1.56),1,C);
 bar(1411,214,215,span(1433.22,1435.36),Y);
 bar(1652,413,76,span(1437.87,1440.06));
 bar(1508,851,190,span(1442.33,1444.64),C);
 bar(edge,y-h-15,47,span(1467.26,1469.51),C);
 const distance=span(1472.05,1483.02,1.21);
 seg(origin,774,edge,774,C,distance,1,4,true);
 for(const x of [origin,edge])seg(x,750,x,794,C,distance);
 bar(1487,422,106,span(1483.34,1485.07),C);
 bar(1510,732,130,span(1485.21,1487.14),C);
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

const Mn=dye('M_n',Y),mu=dye(R`\mu`,G),sig=R`\sigma^2`;
const obs=(k:string)=>dye('X_'+k,X);
const avg=R`${Mn}=\frac{${obs('1')}+\cdots+${obs('n')}}{n}`;
const em=R`E[${Mn}]`,vm=R`\operatorname{var}(${Mn})`;
const dev=R`P\bigl(|${Mn}-${mu}|\ge ${eps}\bigr)`;
const bound=R`\frac{${sig}}{n${eps}^2}`;

function sample(d:Board){
 const {at,span,txt,expr,seg,bar}=d;
 const intro=at(1496.39,1.31)*(1-at(1512.61,.87)),first=at(1502.71,1.52),shift=at(1513.39,1.35);
 const previous=1-at(1496.52,1.18);
 if(previous>0){
   const old=new Stage(true);
   example(new Board(old,d.b));
   for(const m of old.items) d.g.items.push({...m,a:m.a*previous});
 }
 txt('Sample mean',960,413-290*first,76,intro,Y);
 const pre=1-at(1583.61,1.04);
 const t=347-214*shift;
 expr(R`${obs('1')},\ ${obs('2')},\ \ldots`,355,t,66,at(1505.41,1.43),pre);
 txt('i.i.d.',684,t,60,at(1507.44,1.89)*pre);
 expr(R`E[${obs('i')}]=${mu}`,1025,t,57,at(1511.58,1.2),pre);
 expr(R`\operatorname{var}(${obs('i')})=${sig}<\infty`,1513,t,57,at(1512.88,1.42),pre);
 const go=at(1514.73,1.62);
 const main=(1-at(1584.56,1.42))+at(1678.53,1.43);
 const back=at(1678.59,1.44),lift=at(1729.7,2.09);
 const y=359-228*back;
 expr(avg,960,y,73,go,main*(1-at(1728.54,1.06)));
 bar(981,457,233,span(1516.01,1517.08),Y);
 bar(1072,350,188,span(1525.88,1527.99),X);
 txt('convolution',960,747,56,span(1528.82,1533.35),X);
 const form=(s:string,x:number,h:number)=>expr(s,x,741,58,h,1-at(1542.24,1.61));
 form(em,444,at(1536.29,1.09));
 form(vm,863,at(1537.46,.99));
 form(R`|${Mn}-${mu}|`,1369,at(1540,1.83));
 const sy=574-225*back-224*lift;
 const a=main*(1-at(1759.95,1.16));
 expr(em,574,sy,67,at(1544.93,1.43),a,W,'right');
 expr('=',642,sy,65,at(1546.81,.71),a);
 expr(R`E[${obs('1')}]`,798,sy-46,59,at(1550.21,2.19),a);
 expr(R`+\cdots+`,1004,sy-46,59,at(1552.47,1.61),a);
 expr(R`E[${obs('n')}]`,1219,sy-46,59,at(1554.19,2.56),a);
 seg(694,sy,1321,sy,W,at(1557.14,.96),a,4);
 expr('n',1005,sy+49,60,at(1558.41,.73),a);
 expr('=',1378,sy,62,at(1560.29,.79),a);
 expr(R`${mu}\,n`,1492,sy-45,60,at(1561.53,1.8),a);
 seg(1427,sy,1557,sy,W,at(1563.45,.58),a,4);
 expr('n',1492,sy+49,60,at(1564.11,.71),a);
 expr(R`=${mu}`,1673,sy,66,at(1564.93,1.29),a);
 bar(485,652,94,span(1569.19,1573.44),Y);
 bar(1673,652,76,span(1576.18,1578.98));
 bar(519,640,48,span(1582.19,1584.36),Y);
}
function expeditions(d:Board){
 const {at,span,txt,expr,seg,bar,g}=d;
 const a=1-at(1677.52,.93);
 expr(avg,505,142,63,1,at(1585.03,1.33)*a);
 expr(R`${em}=${mu}`,1372,142,69,1,at(1588.32,1.21)*a);
 bar(1372,227,160,span(1592.4,1594.18));
 bar(502,241,250,span(1597.71,1601.08),Y);
 const intro=at(1605.49,1.23),multi=at(1627.95,1.9),close=1-at(1669.82,1.34);
 const y=604-204*multi;
 for(let i=0;i<3;i++){
    const yy=y+i*176;
    const scale=1.48-.48*multi;
    const draw=(i?at(i===1?1629.27:1630.86,1.24):intro)*close;
    const sampleHeights=[[115,133,121],[128,120,138],[137,109,117]][i];
    for(let j=0;j<3;j++){
      const x=[336,525,897][j];
      bird(g,x,yy,sampleHeights[j]*scale,draw*at(1609.42+j*.42,.7),j===2);
      if(!i)expr(obs(['1','2','n'][j]),x,yy+50,48,at(1607.81+j*.27,.74),draw*(1-multi));
    }
    expr(R`\cdots`,712,yy-54*scale,56,1,draw,D);
    seg(211,yy,1008,yy,X,1,draw*.67,2.6);
    seg(1047,yy-56*scale,1166,yy-56*scale,Y,at(1611.09,.98),draw,4,true);
    expr(Mn,1279,yy-56*scale,68,at(1612.23,1.12),draw);
 }
 txt('one expedition',728,775,53,span(1612.7,1626.51),X);
 const more=at(1631.72,1.01)*close;
 expr(R`\vdots`,1279,800,55,1,more,Y);
 bar(1279,406,56,span(1637.64,1640.8),Y);
 bar(1279,406,56,span(1657.14,1659.6),Y);
 const brace=at(1648.78,2.47)*close;
 seg(1392,289,1447,289,G,brace,.91);
 seg(1447,289,1447,825,G,brace,.91);
 seg(1447,825,1392,825,G,at(1650.64,.6),close);
 seg(1447,559,1528,559,G,at(1651.69,.93),close,4,true);
 expr(em,1680,559,59,at(1652.51,1.42),close);
 bar(1680,623,98,span(1660.91,1664.84));
 txt('a number',1370,656,61,span(1673.23,1679.22),G);
 txt('a random variable',505,656,61,span(1676.07,1679.22),Y);
}
function variance(d:Board){
 const {at,span,txt,expr,seg,bar}=d;
 const lift=at(1729.7,2.09),second=at(1760.21,1.16),a=1-second;
 const y=552-221*lift;
 const setup=span(1681.56,1728.6,1.1);
 expr(R`${obs('1')},\ ${obs('2')},\ \ldots`,309,131,55,1,setup);
 txt('i.i.d.',531,131,48,setup);
 expr(R`\operatorname{var}(${obs('i')})=${sig}`,1575,131,57,1,setup);
 bar(776,223,82,span(1680.79,1683.07),Y);
 bar(1067,112,209,span(1685.88,1688.03),X);
 expr(vm,574,y,65,at(1683.86,1.08),a,W,'right');
 expr('=',642,y,66,at(1685.43,.74),a);
 expr(R`n\,${sig}`,797,y-45,64,at(1689.22,2.38),a);
 seg(700,y,891,y,W,at(1692.12,.82),a,4);
 expr('n^2',797,y+49,58,at(1694.49,1.45),a);
 expr('=',941,y,62,at(1698.04,.88),a);
 expr(R`\frac{${sig}}{n}`,1066,y,63,at(1699.89,2.75),a);
 bar(1066,655,77,span(1705.85,1707.89),G);
 const sc=span(1707.15,1727.44,1.21),v=1+2.16*at(1712.49,4.13)+3.32*at(1718.62,4.18)+4.1*at(1723.29,3.46);
 expr(R`\operatorname{var}(${Mn})`,420,764,53,1,sc,W,'right');
 seg(474,764,1632,764,D,1,sc*.55,3);
 seg(474,764,474+1158/v,764,Y,1,sc,21);
 txt('Chebyshev’s inequality',1457,543-221*lift,49,span(1729.05,1734.1),G);
 bar(1067,430,75,span(1752.97,1754.82),G);
}
function chebyshev(d:Board){
 const {at,span,expr,seg,bar,txt}=d;
 const rise=at(1761.41,1.65),alpha=1-at(1812.52,1.64);
 const top=568-415*rise;
 expr(dev,797,top,65,at(1736.04,2.66),alpha,W,'right');
 expr(R`\le`,863,top,64,at(1741.21,.87),alpha);
 expr(vm,1072,top-52,61,at(1742.71,1.47),alpha);
 seg(924,top,1228,top,W,at(1744.19,.63),alpha,4);
 expr(R`${eps}^2`,1074,top+55,58,at(1745.29,1.02),alpha);
 expr('=',1281,top,64,at(1754.73,.65),alpha);
 expr(bound,1450,top,67,at(1755.45,1.74),alpha);
 bar(1450,674,109,span(1758.88,1760.46),G);
 const end=at(1814.05,1.51);
 expr(E,270,476,58,at(1769.08,2.11));
 expr(':',440,476,64,at(1771.22,.52));
 expr(dev,761,476,58,at(1771.88,2.19));
 expr(R`\le`,1101,476,61,at(1774.05,.59));
 expr(sig,1261,430,58,at(1774.62,1.15));
 seg(1163,476,1353,476,W,at(1775.59,.47),1,4);
 expr(R`n${eps}^2`,1261,524,56,at(1776.04,1.32));
 seg(1413,476,1625,476,C,at(1777.85,.99),1,5,true);
 expr('0',1702,476,68,at(1779.02,.72),1,C);
 expr(R`n\to\infty`,1527,545,45,at(1779.86,1.94));
 bar(761,562,261,span(1791.08,1795.48),Y);
 bar(1702,548,42,span(1795.89,1797.28),C);
 bar(270,557,118,span(1798.02,1800.88));
 expr(Mn,745,732,78,at(1805.63,.98));
 expr(ip,961,713,90,at(1806.95,1.38));
 expr(mu,1163,732,78,at(1808.79,.85));
 txt('Weak law of large numbers',960,124,72,end,G);
 expr(avg,960,284,58,at(1822.19,2.45));
 bar(745,807,80,span(1826.72,1829.02),Y);
 bar(1163,807,49,span(1830,1832.06),G);
 bar(961,818,103,span(1839.64,1843.48),W);
}
export function paint(g:Stage,b:Clock,id:string){
 const d=new Board(g,b);
 if(id.startsWith('a3_08')||id.startsWith('a3_09'))example(d);
 else if(id.startsWith('a3_')){
   limits(d);
   if(id.startsWith('a3_07'))probability(d);
 }else{
   sample(d);
   if(id.startsWith('a4_03'))expeditions(d);
   if(id.startsWith('a4_04')||id.startsWith('a4_05')||id.startsWith('a4_06'))variance(d);
   if(id.startsWith('a4_05')||id.startsWith('a4_06')||id.startsWith('a4_07'))chebyshev(d);
 }
}
