import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,type Point} from '../../studio/core';
const {cyan:X,gold:G,green:Y,coral:C,gloss:D,white:W}=P;
const R=String.raw, tint=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const A=tint('A',X),B=tint('B',G),H=tint('C',Y),Ac=tint('A^c',G);
const om=R`\Omega`,join=R`${A}\cup ${B}`,meet=R`${A}\cap ${B}`;
const xy=R`(${tint('x',X)},${tint('y',Y)})`;
const events='a subset of the sample space';
const tau=2*Math.PI;
type Pen=[string,number,number?,number?];
class Ink {
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 during=(s:number,e:number,d=.8)=>this.at(s,d)*(1-this.at(e,d));
 tex=(s:string,x:number,y:number,h=64,p=1,a=1,color:string=W,align:'left'|'center'|'right'='center')=>
  this.g.tex(s,x,y,h,'formula',{color,write:p,a:a*clamp(p*6),align});
 say=(s:string,x:number,y:number,a=1,h=50,c:string=W)=>this.g.text(s,x,y,h,'anchor',{a,color:c});
 seg=(x:number,y:number,u:number,v:number,p:number,c:string=D,a=1,w=4,arrow=false)=>
  this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,clamp(p*5)*a,arrow,true);
 row=(x:number,y:number,h:number,a:number,...terms:Pen[])=>{
  for(const [s,t,d=1,pad=15] of terms){
   this.tex(s,x,y,h,this.at(t,d),a,W,'left');
   x+=measureTex(s,h).width+pad;
  }
 };
 outline=(points:Point[],p:number,c:string,a=1,w=4)=>{
  if(p<=0||a<=0)return;
  const stop=(points.length-1)*p,i=Math.floor(stop),path=points.slice(0,i+1);
  if(p<1)path.push([mix(points[i][0],points[i+1][0],stop-i),mix(points[i][1],points[i+1][1],stop-i)]);
  this.g.path(path,c,w,a*clamp(p*5),true);
 };
 box=(x:number,y:number,w:number,h:number,p:number,a=1)=>{
  this.outline([[x,y],[x,y+h],[x+w,y+h],[x+w,y],[x,y]],p,W,a*.88);
 };
 loop=(x:number,y:number,w:number,h:number,c:string,p:number,a=1,fill=.2,tilt=0)=>{
  if(p*a<=0)return;
  const pts:Point[]=Array.from({length:101},(_,i)=>{
   const u=w*Math.cos(tau*i/100),v=h*Math.sin(tau*i/100);
   return [x+u*Math.cos(tilt)-v*Math.sin(tilt),y+u*Math.sin(tilt)+v*Math.cos(tilt)];
  });
  this.g.poly(pts,{fill:c,a:fill*a*clamp(3*p-2)});
  this.outline(pts,p,c,a,5);
 };
}
function square(d:Ink,shift:number,a=1,fill=.09){
 const {seg,tex,g}=d,x=492-shift;
 seg(x,695,x,85,1,Y,a,5,true);seg(x,695,x+610,695,1,X,a,5,true);
 g.poly([[x,695],[x+500,695],[x+500,195],[x,195]],{fill:X,a:fill*a});
 seg(x,195,x+500,195,1,W,a);seg(x+500,195,x+500,695,1,W,a);
 tex('x',x+666,695,60,1,a,X);tex('y',x-57,85,60,1,a,Y);
 tex('1',x+500,747,48,1,a);tex('1',x-57,195,48,1,a);
}
function relative(d:Ink){
 const {at,during,tex,say,seg,g}=d;
 const move=at(1277.75,2.15),sx=240*move;
 const head=1-at(1280.9);
 // The coordinate and sample point have already faded in the previous shot.
 const x=492-sx;
 seg(x,695,x+610,695,1,D,1,4,true);seg(x,695,x,85,1,D,1,4,true);
 tex('x',x+666,695,60,1,1,X);tex('y',x-57,85,60,1,1,Y);
 tex('1',x+500,747,50);tex('1',x-57,195,50);
 seg(x,195,x+500,195,1,W);seg(x+500,195,x+500,695,1,W);
 g.poly([[x,195],[x+500,195],[x+500,695],[x,695]],{fill:X,a:.09});
 tex(R`${om}=\{${xy}`,1485,373,56,1,head);
 tex(R`\mid 0\le ${tint('x',X)},${tint('y',Y)}\le 1\}`,1485,489,56,1,head);
 say('relative likelihoods',1370,238,during(1281.77,1296.32),60,G);
 say('probabilities',1370,431,during(1292.26,1296.32),55);
 say('individual outcomes',1370,233,during(1303.04,1337.01),55,G);
 const point=at(1310.61,.52),chosen=1-at(1345.8);
 g.dot(492-sx+194,558,11,W,point*chosen);
 tex(xy,492-sx+194,482,58,at(1311.18,1),chosen);
 const pr=R`P\bigl(\{${xy}\}\bigr)`;
 tex(pr,1308,456,72,at(1312.96,2.1),chosen);
 tex('?',1610,456,72,1,during(1315.46,1319.2),G);
 tex('=0',1610,456,72,at(1320.47,.85),chosen);
 say('subsets of the sample space',1370,233,at(1341.6),50,X);
 seg(252,470,483,330,at(1341.75,1.25),X,1,5);
 seg(483,330,752,430,at(1343,1.23),X,1,5);
 g.poly([[252,470],[483,330],[752,430],[752,195],[252,195]],{fill:X,a:.35*at(1344.22)});
}
function event(d:Ink){
 const {g,at,during,tex,say,seg,loop}=d;
 const keep=1-at(1464,1.25);
 const old=1-at(1378.7);
 say('subsets of the sample space',1370,233,old,50,X);
 d.box(167,185,765,508,at(1352.15,2.57),keep);
 tex(om,237,258,62,at(1354.94,1.02),keep);
 loop(567,424,318,131,X,at(1357.11,1.68),keep,.21+.23*during(1367.66,1376.61,1.1),-.44);
 tex('A',553,429,72,at(1358.88,.98),keep,X);
 tex(R`${A}\subseteq ${om}`,1370,362,64,at(1361.06,1.48),1-at(1417.78));
 tex(R`P(${A})`,1370,510,73,at(1365.84,1.66),1-at(1437.28));
 say('Event',1370,151,during(1387.65,1418.25),58,X);
 say(events,1370,235,during(1383.92,1418.25),47);
 const hit=during(1402.36,1411.13,.65),miss=during(1411.94,1418.96,.57);
 g.dot(701,378,12,Y,hit);g.dot(811,547,12,C,miss);
 say('A occurred',1370,674,during(1407.33,1411.17),48,Y);
 say('A did not occur',1370,674,during(1417.28,1418.96,.6),48,C);
 say('Probability is assigned to events',1370,362,during(1419.42,1437.28),46);
 const scale=at(1441.66,1.7);
 seg(1065,526,1675,526,scale,D,keep,5);
 for(let i=0;i<=1;i++){
  const x=1065+610*i,pen=at(1442.36+i*.55,.88);
  seg(x,506,x,546,pen,W,keep,5);
  tex(''+i,x,598,59,pen,keep);
  g.dot(x,526,13,i?Y:C,during(1447.86+i*4,1450.69+i*4,.68));
 }
 tex(R`0\le P(${A})\le 1`,1370,381,63,at(1455.58,1.81),keep);
}
function positive(d:Ink){
 const {at,tex,during,seg,say,g}=d;
 say('Probability axioms',960,178,1-at(1490.83,1.02),60,G);
 say('ground rules',960,320,during(1467.92,1479.01),56);
 say('consistency',960,320,during(1480.71,1489.36),56,X);
 const ax=(k:number,t:number,name:string,s:string,pen:number)=>{
  const y=309+k*191;
  tex(''+(k+1),243,y,55,at(t,.75),1,G);
  say(name,622,y,at(t+1.1),50);
  tex(s,1397,y,68,pen);
 };
 ax(0,1491.06,'Nonnegativity',R`P(${A})\ge 0`,at(1493.02,1.64));
 const scale=during(1498.36,1505.79);
 seg(1099,504,1695,504,scale,D,1,4);
 for(let i=0;i<2;i++){
  const x=1099+596*i;
  g.dot(x,504,10,X,scale);tex(''+i,x,575,55,1,scale);
 }
 ax(1,1506.56,'Normalization',R`P(${om})`,at(1508.43,1.95));
 tex('=1',1588,500,68,at(1512.26,1.2));
 const a=during(1516.28,1541.07,1.1);
 say('collectively exhaustive',819,700,during(1523.14,1541.07),48,X);
 d.box(1189,614,416,184,at(1517.88,1.62),a);
 tex(om,1253,678,57,at(1519.63),a);
 g.dot(1444,736,11,Y,at(1521.72)*a);
 seg(1301,560,1677,560,at(1537.53,1.46),G,1-at(1542));
}
function logic(d:Ink){
 const {at,loop,g,tex,say,during,seg}=d;
 say('Probability axioms',960,291,1-at(1555.16),60,G);
 tex('3',960,413,78,at(1549.86),1-at(1555.16),G);
 for(const i of [0,1]){
  const y=239+i*402,pa=at(i?1592.67:1555.06,1.13),pb=at(i?1593.87:1556.19,1.23);
  const fill=at(i?1595.31:1560.92,1.61);
  const la=at(i?1597.86:1557.81,.92),lb=at(i?1598.79:1558.85,1);
  const l=i?during(1607.17,1608.7,.63):during(1583.74,1586,.68);
  const r=i?during(1608.88,1610.04,.64):during(1585.32,1586.71,.68);
  // A and B are congruent ellipses in this redrawing. Their intersection is bounded
  // by the two inner arcs; union shading traverses this lens exactly once.
  const x=523,u=132,rx=234,ry=155;
  loop(x-u,y,rx,ry,X,pa,1,(i?.33*fill:0)+.24*l);
  loop(x+u,y,rx,ry,G,pb,1,(i?.31*fill:0)+.22*r);
  const lens:Point[]=[],alpha=Math.acos(u/rx);
  for(const side of [1,-1])for(let j=0;j<=50;j++){
   const t=alpha*(j/25-1); lens.push([x+side*(rx*Math.cos(t)-u),y+side*ry*Math.sin(t)]);
  }
  g.poly(lens,{fill:Y,a:fill*(.57+.26*(i?during(1622.59,1624.89):during(1564.14,1566.74)))});
  tex('A',x-202,y,64,la,1,X);tex('B',x+202,y,64,lb,1,G);
  tex(i?join:meet,1370,y-28,78,at(i?1600.49:1567.67,i?1.83:1.76));
  tex(i?'\\mathrm{or}':'\\mathrm{and}',1370,y+75,54,at(i?1628.56:1626.67,1.03),1,Y);
  say(i?'or':'and',1370,y+75,i?during(1614.12,1615.82,.55):during(1573.45,1577.53,.6),53,Y);
  if(!i)g.dot(x,y,13,W,during(1582.64,1587.58,.68));
 }
}
const sum=R`P(${join})=P(${A})+P(${B})`;
const disjoint=R`${meet}=\varnothing`;
function additivity(d:Ink){
 const {g,at,tex,say,loop,during,seg}=d;
 const old=1-at(1643.11,1.08);
 if(old) {
  const s=new Stage(true);
  logic(new Ink(s,d.b));for(const m of s.items)if(m.a>0)g.items.push({...m,a:m.a*old});
 }
 const angle=at(1685.45,2.85),flat=1-.4*angle;
 const top=425-267*flat,bottom=425+267*flat;
 const mass=at(1687.37,3.54),h=61*mass;
 const clear=at(1717.02,1.54);
 const board=1-clear;
 const y=425-h/2;
 const pts:Point[]=[[136,top-h/2],[136,bottom-h/2],[907,bottom-h/2],[907,top-h/2]];
 const base=pts.map(([x,y]):Point=>[x,y+h]);
 g.poly([...pts.slice(1,3),base[2],base[1]],{fill:P.paper,a:.44*mass*board});
 g.poly(pts,{fill:P.paper,a:.21*mass*board});
 d.outline([...pts,pts[0]],at(1648.24,2.56),W,board*.93);
 tex(om,187,top+39-h/2,57,at(1650.94,1.1),board);
 const liftA=during(1693.35,1696.5)+during(1708.83,1710.59);
 const liftB=during(1697.35,1699.32)+during(1711.59,1713.35);
 const both=during(1700.37,1708.14)+at(1714.79);
 const gap=at(1719.27,1.85);
 for(const i of [0,1]){
  const c=i?G:X,x=(i?703:342)+(2*i-1)*gap*40;
  const pen=at(i?1646.32:1643.84,i?1.24:1.16);
  const ink=at(i?1647.53:1645.07,.79);
  const focus=(i?liftB:liftA)+both;
  const v=y-32*focus,tilt=-.64*(1-angle),w=163,r=94*flat;
  // Front half of the cut. The shaded volumes stay over A and B, respectively.
  const face:Point[]=[];
  for(let k=0;k<=40;k++)face.push([x+w*Math.cos(k*Math.PI/40),v+r*Math.sin(k*Math.PI/40)]);
  g.poly([...face,...face.map(([a,b]):Point=>[a,b+h]).reverse()],{fill:c,a:.49*mass});
  loop(x,v,w,r,c,pen,1,.19+mass*(.07+.12*focus),tilt);
  tex(i?'B':'A',x,v,63,ink,1,c);
 }
 tex(disjoint,1371,283,68,at(1653.79,2.33));
 d.row(1018,474,63,1,[R`P(${join})`,1659.59,2.56],['=',1663.04,.71],[R`P(${A})+P(${B})`,1663.85,2.14]);
 const under=(u:number,v:number,t:number,e:number,c:string)=>seg(u,539,v,539,at(t,.8),c,1-at(e,.7),5);
 under(1018,1279,1667.32,1670.21,Y);under(1358,1499,1670.76,1672.05,X);under(1580,1723,1672.08,1673.58,G);
 under(1358,1499,1693.63,1696.32,X);under(1580,1723,1697.48,1699.36,G);
 under(1018,1279,1700.76,1707.56,Y);
 under(1358,1499,1709.53,1713.11,X);under(1580,1723,1711.68,1713.11,G);
 say('cream cheese',1371,653,during(1677.64,1714.96),50);
 say('one pound',1371,743,during(1679.32,1715.03),47,D);
 tex(R`P(${om})=1`,521,751-angle*89,58,at(1681.08,1.9),1-at(1715.03));
 say('mass',1371,653,at(1717.01),51);
 seg(140,535,465,535,at(1727.68,1.26),X,1-at(1732.77),5);
 seg(580,535,906,535,at(1729.32,1.26),G,1-at(1732.77),5);
}
function axioms(d:Ink,recap:boolean){
 const {tex,say,at,during,seg}=d;
 const old=recap?1:1-at(1784.61,1.85);
 ['Nonnegativity','Normalization','Additivity'].forEach((s,i)=>{
  const y=251+147*i;
  tex(''+(i+1),185,y,54,1,old,G);say(s,509,y,old,49);
  tex([R`P(${A})\ge 0`,R`P(${om})=1`,sum][i],1266,y,64,1,old);
 });
 tex(disjoint,509,633,45,1,old);
 if(!recap){
  tex(R`0\le P(${A})\le 1`,960,763,60,at(1747.7,1.64),1-at(1753.64));
  seg(1110,310,1420,310,at(1750.62,1.25),X,1-at(1754.04),5);
  tex(R`P(${A})\le 1\ \ ?`,960,763,66,at(1757.24,1.91),1-at(1789.47));
 }else{
  seg(916,614,1616,614,at(2155.65,1.23),C,1,5);
  say('Axiom 3 needs strengthening',960,760,at(2159.12,1.38),51,C);
 }
}
function complement(d:Ink){
 const {at,tex,row,say,during,seg,g}=d;
 tex(R`P(${A})\le 1\ \ ?`,960,763,66,1,1-at(1794.55));
 const eq=754,first=138;
 tex('1',eq-99,first,73,at(1790.29,.92));
 tex('=',eq,first,70,at(1791.43,.75));
 tex(R`P(${om})`,eq+151,first,72,at(1792.15,2.58));
 const tag=(i:number,x:number,y:number,t:number)=>tex('('+i+')',x,y-59,42,at(t,1.07),1,G);
 tag(2,eq,first,1798.76);
 row(eq+277,first,72,1,['=',1801.79,.8],[R`P(${A}`,1802.7,1.95],[R`\cup ${Ac})`,1804.72,2.55]);
 const box=at(1816.65,1.48),section=at(1818.22,.8);
 d.box(140,289,418,345,box);
 const fa=during(1834.17,1838.56),fb=during(1835.95,1838.56);
 g.poly([[140,289],[358,289],[252,634],[140,634]],{fill:X,a:section*(.2+fa*.2)});
 g.poly([[358,289],[558,289],[558,634],[252,634]],{fill:G,a:section*(.18+fb*.2)});
 seg(358,289,252,634,section,W);
 tex('A',227,426,63,at(1819.12,.79),1,X);
 tex('A^c',433,476,64,at(1819.99,1.12),1,G);
 tex(om,349,718,65,at(1821.63,1.09));
 tex('=',eq,320,70,at(1841.16,.77));
 tag(3,eq,320,1842.03);
 row(eq+69,320,72,1,[R`P(${A})`,1843.29,2.03],[R`+P(${Ac})`,1845.44,2.59]);
 tex(R`P(${A})`,eq+34,573,70,at(1850.45,2.27));
 row(eq+161,573,70,1,['=1',1853.02,1.46],[R`-P(${Ac})`,1854.67,2.49]);
 tex(R`\le 1`,1374,573,70,at(1858.05,2.26));
 tag(1,1347,573,1868.34);
 const why=during(1863.83,1870.97,.74);
 seg(1100,639,1280,639,at(1864.05,.88),G,why,5);
 tex(R`\ge 0`,1190,706,51,at(1865.23),why,G);
 seg(eq-72,644,1428,644,at(1872.68,1.8),Y,1-at(1877.98),5);
 say('Nonnegativity',829,768,during(1883.33,1892.4),43);
 say('Normalization',1218,768,during(1884.11,1892.4),43);
 say('Additivity',1578,768,during(1884.95,1892.4),43);
}
function three(d:Ink){
 const {at,row,tex,loop,seg,during,say}=d;

 say('Additivity',960,346,1-at(1901.98),54,G);
 const x=866;
 const up=at(1911.23,1.9);
 const dx=338*(1-up);
 d.box(132+dx,235,655,392,at(1902.11,2.02));
 for(let i=0;i<3;i++){
  const p=at(1904.37+.73*i,.78),em=during(1965.8+i*1.44,1967.53+i*1.44);
  const c=[X,G,Y][i],u=261+i*198+dx;
  loop(u,430,81,121,c,p,1,.19+.18*em,.31);
  tex(['A','B','C'][i],u,430,61,at(1906.68+.65*i,.66),1,c);
 }
 row(x+76,157,65,1,[R`P(${A}`,1914.06,1.47],[R`\cup ${B}`,1915.6,1.18],[R`\cup ${H})`,1916.85,1.78]);
 const wish=during(1924.64,1939.97);
 tex(R`P(${A})+P(${B})+P(${H})\ \ ?`,1302,508,64,at(1924.66,2.04),wish);
 say('two events',1302,661,during(1930.83,1934.37),48,G);
 const eq=(y:number,t:number)=>tex('=',x,y,65,at(t,.73));
 eq(326,1943.37);
 row(x+76,326,65,1,['P(',1944.31,1.32,7],[R`(${join})`,1946.1,2.69],[R`\cup ${H})`,1950.98,2.42]);
 const pair=during(1961.02,1971.11,.91)+during(1974.45,1993.68,.91);
 seg(177,680,546,680,at(1961.11,1.15),D,pair,5);
 seg(591,680,748,680,at(1963.1,1.12),Y,pair,5);
 seg(1023,386,1244,386,at(1962.24,1.34),D,pair,5);
 seg(1303,386,1351,386,at(1963.69,.73),Y,pair,5);
 eq(504,1983.53);
 row(x+76,504,65,1,['P(',1984.43,1.28,6],[R`${join})`,1985.88,2.35],[R`+P(${H})`,1989.27,2.57]);
 eq(693,1994.73);
 row(x+76,693,65,1,[R`P(${A})`,1995.51,1.53],[R`+P(${B})`,1997.34,1.94],[R`+P(${H})`,1999.45,2.06]);
 seg(940,759,1700,759,at(2007.44,1.73),Y,1-at(2010.4),5);
}
function finite(d:Ink){
 const {at,tex,say,row,loop,during}=d;
 const old=1-at(2023.46);
 tex(R`P(${join}\cup ${H})=P(${A})+P(${B})+P(${H})`,960,174,67,1,old);
 say('disjoint',960,267,old,50,D);
 const many=(n:number,cols:number,spacing:number,r:number,t:number,e:number)=>{
  for(let i=0;i<n;i++){
   const x=960+spacing*(i%cols-(cols-1)/2),y=504+.68*spacing*(Math.floor(i/cols)-(n/cols-1)/2);
   loop(x,y,r,.7*r,X,at(t+i/n*1.14,.56),1-at(e,.67),.18);
  }
 };
 many(10,5,197,60,2016.06,2018.68);many(100,20,82,27,2019.44,2022.56);
 say('finite',960,478,at(2023.47,.87)*(1-at(2026.75)),47,G);
 const a1=tint('A_1',X),an=tint('A_n',X);
 row(494,233,68,1,[a1+',',2024.36,1.43],[R`\ldots,`,2025.87,.85],[an,2026.85,1.17]);
 tex('\\mathrm{disjoint}',1188,233,60,at(2028.31,2.65));
 row(227,520,69,1,[R`P(${a1}`,2032.46,1.49],[R`\cup\cdots\cup`,2034.03,1.41],[an+')',2035.54,1.4],
  ['=',2036.95,.78],[R`P(${a1})`,2037.89,1.61],[R`+\cdots+`,2039.66,1.16],[R`P(${an})`,2041.06,2.56]);
}
const elem=(n:string)=>tint('s_'+n,X);
function singletons(d:Ink){
 const {at,g,loop,tex,seg,row,say,during}=d;
 say('finite sets',960,320,1-at(2058.92),62,G);
 tex(R`\{${elem('1')},${elem('2')},\ldots,${elem('k')}\}`,960,500,71,at(2055.08,2.21),1-at(2058.92));
 d.box(152,174,590,515,at(2059.03,1.83));
 tex(om,221,247,60,at(2061.29));
 for(let i=0;i<4;i++)g.dot(609+(i%2)*19,252+111*i,10,D,at(2061.93+.53*i,.43));
 loop(394,428,141,222,X,at(2066.87,1.33),1,.12);
 for(let i=0;i<3;i++){
  const y=300+i*128,p=at(2064.17+i*.86,.64);
  g.dot(349,y,10,W,p);
  tex('s_'+(i+1),423,y,51,p,1,X);
  loop(394,y,91,52,Y,at(2087.22+1.33*i,1.29),1,.09+.23*during(2135.75+i*1.08,2137.42+i*1.08));
 }
 const list=R`\{${elem('1')},${elem('2')},${elem('3')}\}`;
 tex(list,1295,292,70,at(2071.3,1.92),1-at(2076.24));
 const set=R`\{${elem('1')},${elem('2')},\ldots,${elem('k')}\}`;
 const switchToP=at(2094.39,1.55);
 tex(set,1295,292,64,at(2077.51,1.72),1-switchToP);
 say('union of single element sets',1295,454,during(2081.32,2093.68),47);
 tex(R`P(${set})`,1295,231,64,at(2096.08,1.65));
 const p=(i:string)=>R`P(\{${elem(i)}\})`,q=(i:string)=>R`P(${elem(i)})`;
 row(852,434,63,1,[R`= ${p('1')}`,2097.85,1.71],[R`+\cdots+`,2099.71,1.15],[p('k'),2100.96,1.37]);
 const brackets=during(2106.88,2113.33);
 seg(983,498,1104,498,at(2106.88,.81),G,brackets,5);
 seg(1424,498,1543,498,at(2108.36,.81),G,brackets,5);
 row(852,630,63,1,[R`= ${q('1')}`,2117.44,1.61],[R`+\cdots+`,2119.25,1.22],[q('k'),2120.86,1.7]);
 seg(1110,302,1470,302,at(2128.83,1.32),X,1-at(2135.37),5);
 seg(927,700,1446,700,at(2136.18,1.92),Y);
}
function weird(d:Ink){
 const {g,at,during,say,tex,seg}=d;
 const old=1-at(2188.95);
 say('Do weird sets have probabilities?',960,410,1-at(2170.66),60,G);
 say('Event',690,344,during(2170.9,2178.1),54,X);
 say(events,1196,344,during(2171.48,2178.1),49);
 tex(R`${A}\ \longmapsto\ P(${A})`,960,535,69,at(2173.96,1.72),old);
 say('every possible subset?',960,344,during(2180.35,2187.21),57);
 say('not always possible',960,733,during(2187.43,2189.37,.62),51,C);
 const a=at(2189.51,1.17);
 square(d,230,a);
 say('nice subsets',1348,232,during(2195.05,2203.76),56,X);
 // A straight-line cut isolates an ordinary region; never depict a pathological
 // subset as a drawable collection of points.
 seg(262,580,762,271,at(2198.42,1.23),X,1-at(2204.09),5);
 g.poly([[262,580],[762,271],[762,695],[262,695]],{fill:X,a:.36*during(2199.49,2204.09)});
 const close=at(2219.53,2.63);
 say('weird sets',1348,232+65*close,at(2205.56),56,C);
 say('no way to assign probabilities',1348,657-199*close,at(2213.31),47,G);
 say('consistent with the axioms',1348,738-199*close,at(2216.47),47,G);
}
export function paint(g:Stage,b:Clock,id:string):void{
 const ink=new Ink(g,b);
 const scene=Number(id.slice(3,5));
 if(id.startsWith('a3_')){
  if(scene<=2)relative(ink);
  else if(scene<=5)event(ink);
  else if(scene<=7)positive(ink);
  else logic(ink);
 } else {
  if(scene<=2)additivity(ink);
  else if(scene===3)axioms(ink,false);
  else if(scene<=5)complement(ink);
  else if(scene<=7)three(ink);
  else if(scene===8)finite(ink);
  else if(scene<=10)singletons(ink);
  else if(scene===11)axioms(ink,true);
  else weird(ink);
 }
}
