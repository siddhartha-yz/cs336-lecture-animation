import {paint as previousBoard} from './part12';
import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,cyan:C,green:V,gold:G,gloss:D}=P;
const R=String.raw, col=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const X=col('X',C),x=col('x',V),k=col('k',V),pm=(v:string)=>R`p_{${X}}(${v})`, E=R`\mathrm E[${X}]`;
const def=(v:string)=>R`${pm(v)}=P(${X}=${v})`, geom=R`(1-p)^{${k}-1}`, T=R`\mathrm{TTT}\cdots\mathrm{T}`, H=col(R`\mathrm H`,G);

class Pen {
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(a:number,b:number,d=.75)=>this.at(a,d)*(1-this.at(b,d));
 eq=(s:string,x:number,y:number,size=66,p=1,a=1,c:string=W,align:'center'|'left'|'right'='center')=>{
  if(a*p>0)this.g.tex(s,x,y,size,'formula',{a:a*clamp(6*p),write:p,color:c,align});
 };
 text=(s:string,x:number,y:number,size:number,a=1,c:string=W)=>this.g.text(s,x,y,size,'anchor',{a,color:c});
 line=(x:number,y:number,u:number,v:number,c:string,p=1,a=1,w=4,arrow=false,dash=false)=>
  this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,a*clamp(5*p),arrow,true,dash);
 bar=(x:number,y:number,w:number,h:number,p:number,c:string,a=1)=>{
  if(a*p>0)this.g.poly([[x-w/2,y],[x-w/2,y-h*p],[x+w/2,y-h*p],[x+w/2,y]],{a:a*clamp(p*6),fill:c});
 };
 under=(x:number,y:number,r:number,a:number)=>this.line(x-r,y,x+r,y,G,1,a,5);
}

// The first head terminates the string. Reuse the last row in the PMF derivation.
function coin(p:Pen,a:number,move:number){
 const {g,at}=p;
 const phase=Math.PI*4*at(876.1,4.42), h=95*(1-.49*move);
 const cx=960-200*move, cy=435-256*move-95*Math.abs(Math.sin(phase));
 const rim=(v:number,r:number)=>Array.from({length:65},(_,i):Point=>{
  const t=i*Math.PI/32;
  return [cx+r*h*Math.cos(t),cy+v*h+Math.cos(phase)*h*r*Math.sin(t)];
 });
 g.poly(rim(.1,1),{fill:P.orange,a});
 g.poly(rim(0,1),{fill:G,a});
 g.path(rim(0,.82),P.bg,3,a*.65);
}
function first(p:Pen){
 const {line,eq,at,under,span}=p;
 const retire=1-at(947.57,1.45), raise=at(948.4,2.27);
 const move=at(882.64,2.6);
 const carry=1-at(874.14,1.11);
 if(carry>0){
  previousBoard(p.g,p.b,'a2_09_total');
  for(const mark of p.g.items)mark.a*=carry;
 }
 coin(p,span(874.4,886.46,1.1),move);
 eq(H,760,179,78,at(886.48,1),retire);
 eq(R`${X}=${col('1',V)}`,1190,179,74,at(892.87,1.65),retire);
 // On board the lecturer writes H then prepends T.
 eq(H,806,346,78,at(896.3,1),retire);
 eq(R`\mathrm T`,714,346,78,at(897.52,.78),retire);
 eq(R`${X}=${col('2',V)}`,1190,346,74,at(902.24,1.53),retire);
 const y=524-344*raise;
 eq(T,675,y,70,at(905.25,2.7));
 line(484,y+62,866,y+62,D,at(908.87,1.33));
 eq(R`${k}-1`,675,y+118,54,at(910.28,1.32));
 eq(H,948,y,74,at(912.28,.94));
 eq(R`${X}=${k}`,1190,y,74,at(914.42,1.68));
 eq(R`\Omega`,332,346,70,at(933.4,.8),retire,D);
 for(let i=0;i<3;i++){
  const py=179+i*170;
  under(762,py+54,[46,91,217][i],span(930.8+.48*i,934.68));
  under(1190,py+64,96,span(935.5+.5*i,939.5));
 }
 under(1190,y+58,92,span(945.93,947,.45));
 under(948,y+56,42,span(967.14,969.7)+span(979,981.86));
 under(1188,y+60,99,span(962.98,966.4)+span(982.58,985.8));
 under(675,y+62,190,span(975.84,978.87));
 const draw=at(1018.66,1.32);
 p.text("Geometric PMF",1452,744,56,at(1013.08,.96),G);
 eq(pm(k),572,428,70,at(951.73,2.67),1-draw);
 eq(R`=P(${X}=${k})`,700,428,70,at(957.87,2.44),1-draw,W,'left');
 eq(R`=P(${T}\,${H})`,700,580,68,at(986.43,2.62),1-draw,W,'left');
 eq(R`=${geom}`,700,744,68,at(1004.34,1.95),1-draw,W,'left');
 eq('p',1100,744,68,at(1008.96,.68),1-draw,G);
 // Show individual tail probabilities before collapsing them to the power.
 const product=1-at(1003.68,.58);
 [999.32,1000.9,1002.26].forEach((t,i)=>eq(i===0?'(1-p)':R`\cdot(1-p)`,[738,967,1229][i],744,62,at(t,.96),product,W,'left'));
 eq(R`\cdots`,1532,744,59,at(1003.23,.45),product);
}
function geometric(p:Pen){
 const {line,eq,at,bar,span,under}=p;
 const event=at(1084.54,1.1);
 eq(R`${pm(k)}=${geom}\,${col('p',G)}`,960,112,72);
 const bottom=714;
 line(215,bottom+16,215,213,D,at(1020.17,1.29),1,4,true);
 line(187,bottom,1688,bottom,D,at(1022.03,1.5),1,4,true);
 eq(k,1754,bottom,60,at(1025.2,.86));

 const pos=[393,622,851,1080,1309,1538];
 pos.forEach((u,i)=>{
  const v=390*Math.pow(.565,i);
  const show=at([1029.48,1036.46,1040.44,1046,1047.24,1048.25][i],i<3?1.45:.84);
  bar(u,bottom,58,v,show,C);
  if(i<3){
   eq(String(i+1),u,778,55,at([1028.56,1035.24,1040.6][i],.72),1,V);
   eq(['p','p(1-p)','p(1-p)^2'][i],u,bottom-v-64,54,at([1033.36,1037.66,1043.15][i],[.82,2.32,2.2][i]));
  }
 });
 const factor=span(1056.54,1063.3);
 line(1105,428,1276,557,G,1,factor,4,true);
 eq(R`\times(1-p)`,1328,410,59,1,factor,G);
 eq(R`\mathrm{Geometric}\ \ ${X}`,1370,274,58,1,span(1069.75,1083.78),G);
 eq(R`${X}=${k}\quad\Longleftrightarrow\quad${T}\,${H}`,1360,300,55,1,event);
 under(1490,356,176,span(1089.9,1094.46));
}

function outcomes(p:Pen,fade=1){
 const {line,eq,g,span}=p;
 if(fade<=0)return;
 const y=393;
 const active=span(1107.36,1114.45)+span(1118.75,1127.1)+span(1236.7,1253.41);
 const trace=span(1109.74,1114.45)+span(1120.66,1127.1)+span(1247.98,1253.41);
 const ellipse=(cx:number,cy:number,w:number,h:number)=>g.path(Array.from({length:97},(_,i):Point=>[cx+w*Math.cos(i*Math.PI/48),cy+h*Math.sin(i*Math.PI/48)]),D,3,fade*.8);
 ellipse(520,652,385,164);
 eq(R`\Omega`,924,738,62,1,fade);
 line(155,y,886,y,D,1,fade,4,true);
 line(155,y,155,145,D,1,fade,4,true);
 eq(x,948,y,71,1,fade);
 eq(pm(x),146,78,61,1,fade);
 eq(def(x),1409,211,66,1,fade);
 const src=[[[-62,652],[-23,707],[23,649],[62,694]],[[0,686]],[[-37,689],[37,646]]];
 src.forEach((set,i)=>{
  const u=310+i*210;
  if(i!==1)ellipse(u,676,i===0?95:76,73);
  set.forEach(([dx,dy])=>{
   line(u,y,u+dx,dy,P.lightCyan,1,fade,4);
   if(!i)line(u,y,u+dx,dy,G,1,fade*trace,5);
   g.dot(u+dx,dy,11,W,fade);
  });
  const h=[268,86,164][i];
  g.data([u-23,y-h,46,h],C,fade);
  if(!i)g.data([u-23,y-h,46,h],G,active*fade);
  line(u-35,y-h,u+35,y-h,W,1,fade,5);
  g.dot(u,y,12,V,fade);
 });
 // Event preimage on the transparency; the same drawing returns when he points back.
 eq(R`=P\big(\{\omega\in\Omega:`,1491,390,58,1,fade);
 eq(R`${X}(\omega)=${x}\}\big)`,1578,491,58,1,fade);
 p.under(1560,552,141,trace*fade);
}
function rolls(p:Pen){
 const {line,eq,at,g,span,bar}=p,fade=1-at(1229.65,1.05), grid=1-at(1230.3,1.48);
 // Project a tetrahedron once, resolving the two throws onto perpendicular axes.
 const die=span(1130.62,1137.42,1.17);
 if(die>0){
  const a:Point=[1394,492],b:Point=[1229,732],c:Point=[1576,750],d:Point=[1436,826];
  g.poly([a,b,c],{fill:P.blue,line:W,st:4,a:die});
  g.poly([a,b,d],{fill:P.cyan,line:W,st:4,a:die});
  g.poly([a,d,c],{fill:P.lightCyan,line:W,st:4,a:die});
 }
 // F runs horizontally, S upwards, just as on the transparency.
 const cx=(n:number)=>234+144*(n-.5),cy=(n:number)=>728-144*(n-.5);
 for(let j=0;j<=4;j++){
  line(234+j*144,728,234+j*144,152,D,at(1132.13+.22*j,1),.8*grid,3);
  line(234,728-144*j,810,728-144*j,D,at(1132.13+.22*j,1),.8*grid,3);
  if(j){
   eq(String(j),cx(j),784,49,at(1135+j*.28,.57),fade,V);
   eq(String(j),177,cy(j),49,at(1135+j*.28,.57),fade,V);
  }
 }
 eq('F',886,784,60,at(1140.64,.82),fade,C);
 eq('S',177,92,60,at(1150.68,.82),fade,C);
 eq('F',1384,191,62,at(1140.64,.82),fade,C);
 eq('S',1384,303,62,at(1150.68,.82),fade,C);
 eq(R`${X}=\min(F,S)`,1026,415,62,at(1153.64,2.04),fade,W,'left');
 const single=span(1165.62,1175.64,.81);
 bar(cx(2),cy(3)+71,141,142,1,G,single);
 ['2','3','2'].forEach((n,i)=>eq(R`=${col(n,V)}`,1470,191+i*112,62,at([1168.93,1170.7,1172.84][i],.82),1-at(1176.14,1.1),W,'left'));
 [0,1,2,3].forEach((n,i)=>eq(pm(col(String(n),V)),1000+208*i,612,54,at([1182.56,1184.36,1185.26,1186.08][i],.69),1-at(1189.2,1)));
 eq(pm(col('2',V)),1071,642,62,at(1195.19,.95),fade);
 eq('=',1215,642,62,at(1196.32,.5),fade);
 const cells=[[2,4],[2,3],[2,2],[3,2],[4,2]];
 cells.forEach(([i,j],r)=>{
  const pen=at(1200.65+.55*r,.57),ox=cx(i),oy=cy(j);
  bar(ox,oy+70,140,140,pen,G,grid);
 });
 eq('5',1291,642,64,at(1223.37,.76),fade,G);
 eq(R`\cdot\frac{1}{16}`,1404,644,63,at(1224.2,1.62),fade);
 eq(R`=\frac{5}{16}`,1626,644,63,at(1227,1.28),fade,G);
}

function binomial(p:Pen){
 const {eq,at,span,under}=p;
 const fade=1-at(1380.6,1.31), f4=1-at(1375.44,.92);
 const dock=1-at(1271.04,2.47),nx=259+571*dock,ny=142+245*dock;
 eq('n',nx,ny,71,at(1264.06,.54),fade);
 eq(R`\mathrm{fixed}`,nx+159,ny,54,at(1265.29,2.76),fade,G);
 p.line(nx+120,ny+55,nx+14,ny+49,G,at(1268.05,.74),fade,3,true);
 p.text("independent",814,142,54,at(1275.28,.86)*fade,D);
 eq(R`P(${H})=p`,1254,142,65,at(1278.72,1.86),fade);
 eq(R`${X}=\mathrm{number\ of\ heads}`,960,293,64,at(1283.18,2.35),1-at(1300.15,1.2));
 eq(R`n=${col('4',V)}`,1616,142,65,at(1299.74,1.15),f4);
 eq(pm(col('2',V)),697,359,68,at(1305.3,1.28),f4);
 eq(R`=P(${X}=${col('2',V)})`,823,359,68,at(1310.7,2.49),f4,W,'left');
 const pairs=['HHTT','HTHT','HTTH','THHT','THTH','TTHH'];
 pairs.forEach((s,i)=>{
  const seq=s.split('').map(ch=>ch==='H'?H:R`\mathrm T`).join(R`\,`);
  const px=459+i%3*491,py=560+158*Math.floor(i/3);
  eq(seq,px,py,69,at(1323.95+i*.44,.85),1-at(1339.7,1.15));
  under(px,py+62,127,span(1331.14+.18*i,1335.4));
 });
 eq(R`p^2(1-p)^2`,976,804,60,at(1336.26,2.61),1-at(1339.7,1.15));
 eq('=',854,525,68,at(1341.06,.52),f4);
 eq('6',933,525,68,at(1341.54,.66),f4,G);
 eq(R`p^2(1-p)^2`,986,525,68,at(1342.08,1.91),f4,W,'left');
 under(933,590,38,span(1351.31,1356.78));
 eq(R`\binom42`,577,723,66,at(1357.61,1.74),f4,G);
 eq('=',707,723,66,at(1360.48,.58),f4);
 eq('4!',916,666,56,at(1361.15,1.1),f4);
 p.line(773,720,1058,720,W,at(1362.35,.85),f4,4);
 eq('2!',850,780,56,at(1363.42,1),f4);
 eq(R`\cdot\,2!`,969,780,56,at(1364.83,1.25),f4);
 eq('=6',1192,723,66,at(1367.97,1),f4,G);
 const lift=at(1399.75,2.33);
 const y=434-lift*305;
 eq(pm(k),436,y,66,at(1380.62,1.39));
 eq(R`=\binom{n}{${k}}p^{${k}}(1-p)^{n-${k}}`,563,y,66,at(1382.56,2.76),1,W,'left');
 eq(R`${k}=0,1,\ldots,n`,1457,y,58,at(1385.85,1.84));
 under(436,y+59,97,span(1389.24,1391.25)+span(1395.14,1397.67));
}
function bell(p:Pen){
 const {line,eq,bar,span,at,g}=p;
 line(248,736,248,250,D,at(1406.94,1.82),1,4,true);
 line(223,708,1658,708,D,at(1408.78,1.26),1,4,true);
 eq(k,1722,710,61,at(1412.45,2.4));
 const when=[1418.4,1419.66,1420.86,1422.06,1423.1,1424.13,1425.20,1426.3,1427.42,1428.26,1429.08,1429.96,1430.71,1431.43,1432.28,1433];
 // Hand-traced (height in source pixels, after discounting the tilt of the
 // baseline), not sampled data or a new numerical choice for n and p.
 const h=[2,4,7,14,23,32,44,55,66,78,71,55,38,24,12,6];
 const height=(t:number)=>{
  const i=Math.min(14,Math.floor(t)),r=t-i;
  const a=h[i],b=h[i+1],u=.5*(b-h[Math.max(i-1,0)]),v=.5*(h[Math.min(i+2,15)]-a);
  return 4.85*(a+r*(u+r*(3*(b-a)-2*u-v+r*(2*(a-b)+u+v))));
 };
 const pos=(i:number)=>315+84*i;
 when.forEach((t,i)=>{
  const progress=at(t,Math.min(.91,(when[i+1]??1433.88)-t));
  const focus=Math.abs(i-9)<3?span(1439.84,1442.25):Math.abs(i-9)>4?span(1443.55,1446.72):0;
  bar(pos(i),708,46,height(i),progress,C);
  bar(pos(i),708,46,height(i),progress,G,focus);
 });
 const q=at(1449.8,3.42);
 if(q>0)g.path(Array.from({length:161},(_,n):Point=>[pos(15*q*n/160),708-height(15*q*n/160)]),G,5,clamp(5*q));
 eq('n',1375,330,58,at(1457.99,.61),1,G);
 eq(R`\mathrm{big}`,1475,330,58,at(1458.76,1.32),1,G);
}

// Value axis doubles as the beam; its spacing is linear, leaving a gap at x=3.
function payoff(p:Pen){
 const {eq,text,line,bar,span,at,under,g}=p;
 const welcome=1-at(1527.78,1.39),shrink=at(1539.99,1.95);
 outcomes(p,welcome);
 text('Expected value',1150-597*shrink,312-182*shrink,75-20*shrink,span(1528.08,1552.6,1.05),G);
 text('average',1150,479,56,span(1535.42,1541.65),W);
 const x0=201,y=564,dx=176;
 const axis=at(1542.76,1.23);
 line(205,y,1022,y,D,axis,1,6,true);
 eq(x,1085,y,61,at(1543.92,.76));
 const rows=[
  [1,6,1553.5,1554.68,1555.84,1583.66,1585.16,1697.39],
  [2,2,1558.84,1559.75,1561.69,1591.32,1592.8,1699.73],
  [4,3,1564.27,1565.02,1566.56,1594.67,1598.76,1701.64]
 ];
 rows.forEach(([n,den,val,pen,mass,prob,amt,lift],i)=>{
  const u=x0+dx*n,h=672/den,f=R`\frac{1}{${den}}`,prod=1193+i*206;
  eq(String(n),u,y+58,59,at(val,.86),1,V);
  const growth=at(pen,1.13);
  bar(u,y,64,h,growth,C);
  bar(u,y,64,h,growth,G,span(lift,lift+1.54,.38)+span([1583.68,1588.16,1595.79][i],[1586.24,1590.88,1598.44][i]));
  eq(f,u,y-h-85,55,at(mass,i===1 ? 1.04 : 1.46));
  if(i>0)eq('+',prod-67,298,55,at(prob-.57,.61));
  eq(f,prod,298,55,at(prob,1.31));
  eq(R`\cdot\,${col(String(n),V)}`,prod+69,298,54,at(amt,.85));
  if(i<2){
   under(prod,383,28,span([1631,1638.45][i],[1632.62,1639.6][i],.45));
   under(prod+91,383,25,span([1632.1,1639.69][i],[1633.33,1640.3][i],.44));
  }
 });
 eq(R`=${col('2.5',G)}`,1451,454,67,at(1602.54,1.77));
 // He writes probability, then its value, only then the sigma and subscript.
 eq(pm(x),1460,672,63,at(1627.77,2.7));
 eq(R`\cdot\,${x}`,1611,672,63,at(1633.49,1.34));
 eq(R`\sum_{${x}}`,1292,674,62,at(1640.81,2.46));
 eq(R`${E}=`,1083,672,60,at(1653.14,2.12));
 under(1450,539,85,span(1669.6,1675.22));
 under(1450,786,217,span(1706.9,1709.29));
 const pivot=x0+dx*2.5,pin=at(1710.99,1.71);
 g.poly([[pivot,y+4],[pivot-26,y+70],[pivot+26,y+70]],{fill:G,a:pin});
 line(pivot-26,y+70,pivot+26,y+70,W,1,pin,4);
 eq('2.5',pivot,713,57,at(1733.24,.85),1,G);
}

function uniform(p:Pen){
 const {line,eq,at,bar,span,g,under}=p;
 const y=441;
 line(326,y+22,326,134,D,at(1741.79,1.2),1,4,true);
 line(304,y,1621,y,D,at(1743.01,1.61),1,4,true);
 eq(pm(x),326,82,56,at(1743.28,1.36));
 eq(x,1684,y,56,at(1744.66,.82));
 const u=[490,687,1233,1430];
 u.forEach((tx,i)=>{
  const q=at(1747.18+i*.49,1.07);
  bar(tx,y,61,221,q,C);
  eq(['0','1','n-1','n'][i],tx,504,54,at(1750.41+.37*i,.86),1,V);
  under(tx,177,45,span(1787.13+(i===1||i===2 ? .43 : 0),1789.14,.54));
 });
 eq(R`\cdots`,960,317,65,at(1748.02,.84),1-at(1788.34,.75),D);
 const mass=R`\frac{1}{n+1}`;
 eq(mass,184,220,56,at(1755.92,1.56));
 eq(R`${E}=`,473,704,62,at(1758.6,1.85));
 const fade=1-at(1791.94,.86);
 ['0','1','n'].forEach((v,i)=>{
  const tx=[656,1010,1488][i];
  if(i)eq(i===1?'+':R`+\cdots+`,i===1?935:1337,704,59,at(1765.56+(i-1)*1.31,.88),fade);
  eq(v,tx,704,59,at(1764.15+i*1.62,.76),fade,V);
  // Finish each repeated weight before beginning the next one.
  eq(R`\cdot${mass}`,tx+126,704,56,at(1768.96+1.16*i,i===2 ? 1.48 : .94),fade);
 });
 const pin=at(1789.18,.89);
 g.poly([[960,y],[934,y+66],[986,y+66]],{fill:G,a:pin});
 line(960,y-15,960,152,G,at(1789.21,1.05),1,3,false,true);
 under(490,560,39,span(1793.54,1797.01));
 under(1430,560,39,span(1793.54,1797.01));
 eq(R`\frac{0+n}{2}`,735,704,66,at(1793.76,1.83));
 eq(R`=\frac{n}{2}`,1030,704,68,at(1798.94,1.37),1,G);
 under(1030,820,86,span(1813.28,1817.45));
}
export function paint(g:Stage,b:Clock,id:string):void{
 const p=new Pen(g,b),{at,eq,span}=p;
 const [act,s]=id.split('_'),j=Number(s);
 if(act==='a3'){
  if(j<=2)first(p);
  if(j===3)geometric(p);
  if(j>=4&&j<=7){
   const a=1-at(1130.37,1.74)+span(1230.62,1259.51,1.53);
   if(a>0)outcomes(p,a);
   if(j===5||j===6)rolls(p);
   if(j===7)eq(R`\mathrm H,\ \mathrm T`,1280,685,78,1,span(1259.54,1264.22,1.34));
  }
  if(j>=7)binomial(p);
  if(j===10)bell(p);
 }else if(j<6)payoff(p);
 else{
  uniform(p);
  eq(R`${E}=\sum_{${x}}${pm(x)}\cdot ${x}`,1190,697,62,1,1-at(1757.28,.9));
 }
}
