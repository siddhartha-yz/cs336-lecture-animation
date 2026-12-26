import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,cyan:X,gold:G,green:Y,coral:C,gloss:D}=P;
const R=String.raw, ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const B=R`\binom{n}{k}`, F=R`\frac{n!}{(n-k)!}`, ratio=R`\frac{n!}{k!\,(n-k)!}`;
class Board{
 constructor(readonly g:Stage, readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(t:number,u:number,d=.7)=>this.at(t,d)*(1-this.at(u,d));
 math=(s:string,x:number,y:number,n=64,p=1,a=1,c:string=W)=>
   this.g.tex(s,x,y,n,'formula',{a:a*clamp(p*6),write:p,color:c});
 label=(s:string,x:number,y:number,n:number,a=1,c:string=W)=>this.g.text(s,x,y,n,'anchor',{a,color:c});
 line=(x:number,y:number,u:number,v:number,c:string,p=1,a=1,st=4,arrow=false)=>
   this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,st,a*clamp(6*p),arrow,true);
 point=(x:number,y:number,r:number,t:number,u:number,c:string=G)=>this.line(x-r,y,x+r,y,c,this.at(t,.51),1-this.at(u,.59),5);
 set=(x:number,y:number,w:number,h:number,p:number,a:number,c:string,power:number)=>{
   if(a*p<=0)return;
   const pts:Point[]=[],f=(v:number)=>Math.sign(v)*Math.abs(v)**power;
   for(let j=0;j<=120;j++){
     const v=-Math.PI*.67-Math.PI*2*p*j/120;
     pts.push([x+w*f(Math.cos(v)),y+h*f(Math.sin(v))]);
   }
   this.g.path(pts,c,5,a*clamp(6*p),true);
 };
}
function choose(d:Board){
 const {at,span,math,label,line,point,g,set}=d;
 const into=at(1019.55,1.77), lift=at(1086.05,1.89), out=1-at(1211.56,.76)+at(1239.47,.98)*(1-at(1364.38,1.13));
 const y=399-215*lift, no=1-at(1018.67,.78);
 label('Combinations',960,423-172*at(990.93,1.38),80,1-at(1019.76,.85),G);
 math(R`n\ \text{elements}`,960,427,72,at(995.52,1.6),no,X);
 math(R`k\text{-element subsets}`,960,595,68,at(1009.34,1.99),no,Y);
 const demo=span(1053.6,1060.28,.9);
 set(378,y,246,185-49*lift,at(1022.71,2.62),out,X,.69);
 set(1542,y,202,137-28*lift,at(1028.7,1.96),out,Y,.84);
 math('n',mix(960,378,into),mix(427,y,into),88,at(995.52),at(1019.33,.46)*out*(1-span(1057.02,1060.1,.59)),X);
 math('k',1542,y,88,at(1030.72,.82),out*(1-demo),Y);
 g.bezier([642,y+27*lift],[834,y+102*lift],[1124,y+102*lift],[1320,y+27*lift],D,{a:out,t:at(1026.19,1.73),st:5,arrow:true,main:true});
 label('group',378,679,57,span(1041.25,1052.54),X);
 label('committee',1542,679,57,span(1045.1,1052.54),Y);
 if(demo>0){
   for(let j=0;j<100;j++)g.dot(234+32*(j%10),y-139.5+31*Math.floor(j/10),9.7,X,demo*at(1057.42+.006*j,.51),true);
   for(let i=0;i<5;i++)g.dot(1542+91*Math.cos(1.2566*i-1.57),y+78*Math.sin(1.2566*i-1.57),19,Y,demo*at(1053.28+.12*i,.55),true);
   math('100',378,678,69,at(1057.5,.8),demo,X);math('5',1542,678,69,at(1053.22),demo,Y);
 }
 math(B,960,y-146+92*lift,67,at(1067.15,2.65),out,G);
 point(378,y+72,65,1075.64,1077.23,X);point(1542,y+72,65,1077.32,1079.39,Y);
 const slots=out,sx=420,sy=498,w=216;
 const pos=(i:number)=>sx+(i+.5)*w;
 const grid=(s:number,t:number,u:number,v:number,k:number,l:number)=>line(s,t,u,v,D,at(k,l),slots,4);
 grid(sx+32,sy,sx,sy,1096.35,.28);grid(sx,sy,sx,sy+115,1096.6,.38);
 grid(sx,sy+115,sx+w*5,sy+115,1096.93,1.28);grid(sx+w*5,sy+115,sx+w*5,sy,1098.17,.36);
 grid(sx+w*5,sy,sx+32,sy,1098.46,1.4);
 for(let i=1;i<=4;i++)grid(sx+i*w,sy,sx+i*w,sy+115,1100.04+.46*(i-1),.48);
 ['1','2','3',R`\cdots`,'k'].forEach((s,i)=>{
    const t=[1115.64,1118.13,1119.8,1121.08,1129.05][i];
    math(s,pos(i),sy+56,55,at(t,.61),slots,D);
    const p=[1142,1151.55,1162.8,1168.78,1171.72][i];
    point(pos(i),sy+98,58,p,p+[8,8,5,1.4,5][i],X);
    point(pos(i),sy+98,58,[1266.5,1267.37,1268.05,1272.39,1273.12][i],[1267.55,1268.4,1269.6,1273.78,1274.9][i],Y);
 });
 line(402,337,550,474,X,at(1122.6,2.36),out,5,true);
 line(1519,309,1367,474,Y,at(1263.08,2.24),out,5,true);
 // Lift the slot factors intact; expand n! and cancel the common tail.
 const up=span(1212.33,1237.97,1.48),py=702-562*up;
 const product=1-at(1316.25,1.3);
 ['n','(n-1)','(n-2)',R`\cdots`].forEach((s,i)=>math(s,pos(i),py,58,at([1143.37,1157.82,1165.93,1168.82][i],[1.2,2.22,2.42,.93][i]),product,X));
 math('n-k',pos(4),py,56,at(1173.36,2.12),1-at(1187.49,.5),X);
 math('?',pos(4)+112,py,58,at(1175.35,.62),1-at(1187.49,.5),C);
 math('(n-k+1)',pos(4)+42,py,55,at(1188.04,2.51),product,X);
 point(pos(4)+42,py+60,130,1190.72,1194.19);point(961,py+60,614,1198.34,1203.19);
 const proof=at(1214.49,.5)*(1-at(1237.18,.78));
 math('=',960,268,62,at(1214.62,.69),proof);
 const expand=span(1219.47,1236.96,.98),fr=1-at(1218.75,.61);
 math(F,960,435,73,at(1215.46,1.78),proof*fr);
 math(R`n(n-1)\cdots(n-k+1)`,818,378,60,at(1219.44,2.4),expand*proof,X);
 math(R`(n-k)\cdots 1`,1417,378,60,at(1221.21,1.21),expand*proof);
 line(384,466,1645,466,W,at(1219.37,1.4),expand*proof,4);
 math(R`(n-k)\cdots 1`,1417,550,60,at(1222.65,2.52),expand*proof);
 for(const v of [378,550])line(1218,v+46,1616,v-46,C,at(v===378?1226.77:1227.35,.79),proof,5);
 point(998,440,166,1232.11,1236.18);
 const path=at(1365.69,1.79);
 const fx=mix(262,1250,path),fy=mix(448,530,path);
 math('n!',fx,fy-60,62,at(1241.98,1.34),1,X);
 line(fx-112,fy,fx+112,fy,X,at(1243.29,.54));
 math('(n-k)!',fx,fy+57,57,at(1243.91,2.65),1,X);
 point(378,y+72,65,1254.12,1257.91,X);point(1542,y+72,65,1258.1,1261.79,Y);
 point(1542,y+72,65,1270.14,1272.28,Y);
 label('permutations',1300,803,52,span(1277.36,1296.91),Y);
 math('k!',1649,438,70,at(1297.47,2.42),out,Y);
 point(378,y+72,65,1306.34,1309.23,X);
 point(960,646,539,1312.02,1315.65);
 const lower=mix(748,530,at(1367.47,1.41));
 math(B,672,lower,70,at(1321.29,1.45),1,G);
 math(R`\cdot`,791,lower,68,at(1323.87,.56));math('k!',886,lower,69,at(1324.45,1.12),1,Y);
 point(672,837,66,1331.38,1333.87);point(886,822,52,1332.79,1334.4,Y);
 point(262,558,122,1339.12,1342.2,X);
 point(262,558,122,1360.47,1361.83,X);point(770,837,178,1361.91,1364.02);
 math('=',1023,530,73,at(1369.62,1.09));
}
function coefficient(d:Board){
 const {at,span,math,line,point,label}=d;
 if(d.b.frame<1375*60)choose(d);
 else{
   const a=1-at(1416.26,1.38), y=530-341*at(1375.16,2.23);
   math(B,672,y,70,1,a,G);math(R`\cdot`,791,y,68,1,a);math('k!',886,y,69,1,a,Y);
   math('=',1023,y,73,1,a);
   math('n!',1250,y-60,62,1,a,X);line(1138,y,1362,y,X,1,a);
   math('(n-k)!',1250,y+57,57,1,a,X);
   point(886,y+63,56,1387.45,1390.96,Y);
 }
 const move=at(1417.67,2.31), y=488-340*move+263*span(1557.56,1584.73,1.96);
 const den=at(1389.98,1.35);
 math(B,683,y,78,at(1385.82,1.11),1,C);
 math('=',839,y,72,at(1386.87,.62));
 math('n!',1150,y-65,67,at(1387.38,.65),1,C);
 line(966,y,1334,y,C,at(1387.89,.68),1,5);
 math('k!',1010,y+62,63,den,1,C);
 math('(n-k)!',1195,y+62,63,at(1388.63,1.12),1,C);
 math(R`\text{binomial}`,811,743,62,at(1402.85,2.72),1-at(1416.75,.93),C);
 math(R`\text{coefficients}`,1124,743,62,at(1406.86,2.72),1-at(1416.75,.93),C);
 const end=1-at(1556,1.57);
 // He starts with n =, rubs out the equals, then inserts k = on the left.
 math('n',451,417,68,at(1428.39,.73),end,G);
 math('=',525,417,68,at(1429.18,.63),1-at(1429.88,.66),G);
 math('k=',341,417,68,at(1431.25,1.58),end,G);
 line(292,471,467,471,G,at(1432.79,.87),end,4);
 math('1',648,417,73,at(1454.58,.93),end);
 math('=',818,417,70,at(1479.16,1.13),end);
 const frac=(v:number,t:number,u:number,i:number,j:number,reverse:boolean)=>{
   math('n!',1108,v-64,65,at(t,1.04),end);
   line(977,v,1239,v,W,at(u,.72),end);
   math(reverse?'0!':'n!',1048,v+62,61,at(i,1.28),end,reverse?G:W);
   math(reverse?'n!':'0!',1168,v+62,61,at(j,1.23),end,reverse?W:G);
 };
 frac(417,1467.56,1468.67,1470.58,1473.78,false);
 point(1168,531,45,1488.04,1508.48);
 label('Def.',1435,417,52,at(1499.13,1.75)*end,D);
 math('0!',1559,417,66,at(1502.24,1.33),end,G);
 math('=1',1718,417,68,at(1506.33,1.27),end);
 math('k=0',380,688,68,at(1512.57,2.37),end,G);
 line(292,741,467,741,G,at(1515.31,.76),end);
 frac(688,1517.17,1518.28,1519.14,1520.83,true);
 math('=',1310,688,70,at(1522.46,.64),end);
 math('1',1421,688,73,at(1523.36,.73),end);
 point(1048,801,45,1523.74,1527.35);
 math(R`\varnothing`,1617,688,78,at(1541.93,1.82),end,Y);
 // The slide's bottom line asks for the sum. Keep the factorial definition visible above it.
 point(1151,y+117,180,1557.2,1561.23,C);
 point(683,y+111,80,1560.31,1563.83,C);
 math(R`\sum_{k=0}^{n}`,364,504,76,at(1587.12,2.04));
 math(B,589,504,75,at(1589.38,1.11),1,G);
 math('=',752,504,75,at(1592.78,.92));
 point(364,667,84,1595.91,1600.08);
 point(1151,y+120,180,1603.54,1605.84,C);
 math(R`\sum_{k=0}^{n}${ratio}`,1224,504,70,at(1605.6,2.68),1-at(1615.37,1.27),C);
 point(589,619,68,1625.9,1629.49);
 const phase=1-at(1670.68,.91);
 ['0','1','2',R`\cdots`,'n'].forEach((k,i)=>{
   const t=[1637.96,1642.76,1646.48,1653.77,1654.92][i],x=925+203*i;
   if(i)math('+',x-101.5,504,51,at(t-.36,.5),phase);
   math(i===3?k:R`\binom{n}{${k}}`,x,504,59,at(t,.94),phase,G);
 });
 line(844,635,1810,635,Y,at(1654.73,1.79),phase,4);
 math(R`k=0,1,2,\ldots,n`,1324,730,55,at(1656.74,2.1),phase,Y);
 math(R`\text{total}`,957,504,60,at(1672.2,2.54),1,Y);
 math(R`\#`,1090,504,60,at(1674.85,1.16),1,Y);
 math(R`\text{of subsets}`,1293,504,60,at(1676.16,2.63),1,Y);
 math('=',1598,504,69,at(1680.02,.76));
 math('2^n',1730,500,77,at(1680.91,1.47),1,G);
}
export function paint(g:Stage,b:Clock,id:string){
 const d=new Board(g,b);
 if(id.startsWith('a3_'))coefficient(d);else coin(d);
}
const h=ink('H',X);
const event=R`P(k\ \text{heads})`, tosses=R`n\ \text{independent coin tosses}`;
function coin(d:Board){
 const {g,at,span,point,label,math,line}=d;
 const enter=1-at(1715.02,1.32), top=at(1718.91,1.55);
 math(B,960,424-210*at(1712.09,1.38),121,1,enter,G);
 math(tosses,960-253*top,427-300*top,65,at(1714.69,2.44),1-at(1795.4,1.26));
 math(R`P(${h})=${ink('p',X)}`,1461,127,68,at(1721.32,2.44),1-at(1795.4,1.26));
 const seq=(s:string,x:number,y:number,a:number,size:number,prob=true)=>{
   if(prob)math('P(',x-3.45*size-43,y,69,1,a*at(1731.21,.76));
   if(prob)math(')',x+3.45*size,y,69,1,a*at(1731.94,.73));
   for(let i=0;i<6;i++){
     const head=s[i]==='H',color=head?X:Y;
     const cx=x+(i-2.5)*size;
     const appear=a*at(1729.31+i*.47,.75);
     g.dot(cx,y,size*.381,color,appear,true);
     math(s[i],cx,y,size*.45,1,appear,P.bg);
   }
 };
 const move=at(1796.66,1.62),keep=1-at(1849.48,1.28);
 const along=(i:number)=>960+(i-2.5)*246;
 const yy=377-217*move;
 seq('HTTHHH',960-389*move,yy,keep,166-64*move);
 // Move the six outcomes above their own factors, then condense the two rows.
 const fact=1-at(1795.4,1.26);
 const t0=[1742.14,1743.77,1747.19,1750.41,1751.87,1752.98];
 for(let i=0;i<6;i++){
   const x=along(i),head='HTTHHH'[i]==='H';
   const t=t0[i];
   math(head?'p':'(1-p)',x,533,58,at(t,head?.85:2.3),fact,head?X:Y);
   if(i)math(R`\cdot`,x-123,533,62,at(t-.51,.56),fact,D);
   const cx=960+(i-2.5)*166;
   line(cx,451,x,478,D,at(t-.58,.61),fact,3);
 }
 point(960,595,701,1753.96,1755.56);
 const center=at(1764.91,1.48);
 const ax=960-center*507+943*at(1796.55,1.29),ay=708-549*at(1797.36,1.24);
 math('=',ax-242,ay,66,at(1754.32,.71),keep);
 math('p^4',ax-118,ay,76,at(1754.99,1.22),keep,X);
 math('(1-p)^2',ax+107,ay,70,at(1756.36,2.55),keep,Y);
 const second=1-at(1795.37,1.1);
 math('=',761,708,66,at(1767.09,.63),second);
 math('P(',881,708,64,at(1767.86,1.67),second);
 for(let i=0;i<6;i++){
   const v='HHTTHH'[i],sec=[1770.09,1771.46,1772.9,1774.05,1775.16,1776.38][i];
   math(v,1015+i*106,708,70,at(sec,1.13),second,v==='H'?X:Y);
   point(1015+i*106,766,32,[1786.42,1787.06,1788.67,1789.53,1787.6,1788.15][i],1791.51,v==='H'?X:Y);
 }
 math(')',1640,708,65,at(1777.63,.92),second);
 seq('HHTTHH',571,296,at(1798.94,1.05)*keep,102);
 math('=',1154,296,66,at(1799.06,.65),keep);
 math('p^4',1278,296,76,at(1799.15,.76),keep,X);
 math('(1-p)^2',1503,296,70,at(1799.91,.92),keep,Y);
 point(1278,357,53,1810.39,1814.92,X);point(1503,357,143,1815.01,1819.97,Y);
 const general=1-at(1849.38,1.16);
 math(R`P(\text{sequence})`,502,511,66,at(1802.02,2.47),general);
 math('=',893,511,66,at(1805.11,.65),general);
 math(R`p^{\#\ \text{heads}}`,1091,511,72,at(1806.12,2.66),general,X);
 math(R`(1-p)^{\#\ \text{tails}}`,1483,511,72,at(1815.23,2.69),general,Y);
 const one=1-at(1918.93,1.26),up=at(1850.96,1.84);
 const y=741-584*up;
 math(R`P(\text{one } k\text{-head sequence})`,605,y,60,at(1822.18,2.61),one);
 math('=',1059,y,64,at(1831.55,.88),one);
 math('p^k',1175,y,74,at(1834.3,1.03),one,X);
 math('(1-p)^{n-k}',1441,y,66,at(1835.5,2.47),one,Y);
 point(1333,y+80,235,1901.35,1906.01);
 const sumout=1-at(1920.89,1.34);
 // In the six-toss example both sequences now belong to the same event.
 const any=span(1857.33,1871.75,1.39);
 seq('HTTHHH',1280,362,any,102,false);
 seq('HHTTHH',1280,487,any,102,false);
 math(R`\Biggl\{`,876,455,139,at(1857.21,.84),any,D);
 math(R`\vdots`,1280,626,60,at(1863.57,.87),any,D);
 math(event,408,400,68,at(1853.46,2.6),sumout);
 math('=',680,400,68,at(1873.47,.71),sumout);
 math(R`\sum_{k\text{-head seq.}}`,988,400,74,at(1874.07,2.42),sumout,G);
 math(R`P(\text{seq.})`,1430,400,74,at(1876.44,2.57),sumout);
 point(988,567,205,1888.96,1895.26);point(1430,471,136,1898.85,1901.4);
 const retained=1-at(2065.18,1.59);
 const slide=at(1922.55,1.7),ey=701-280*slide-281*at(1939.33,1.93);
 math('=',680,ey,62,at(1907.38,.7),retained);
 math(R`\#\ k\text{-head seqs.}`,985,ey,56,at(1915.31,2.48),retained,G);
 math(R`\cdot`,1256,ey,61,at(1914.71,.65),retained);
 math('p^k',1360,ey,68,at(1910.09,1.53),retained,X);
 math('(1-p)^{n-k}',1612,ey,60,at(1911.72,2.5),retained,Y);
 math(event,408,ey,68,at(1922.81,1.45),retained);
 point(985,ey+62,203,1925.56,1930.04);
 if(d.b.frame>=1940*60)positions(d);
}
function positions(d:Board){
 const {at,math,line,point}=d;
 const old=1-at(2064.12,1.08),side=at(2024.22,2.34);
 const w=172-58*side,mid=960-448*side,l=mid-3.5*w,r=mid+3.5*w;
 const cell=(i:number)=>l+(i+.5)*w;
 const chalk=(x:number,y:number,u:number,v:number,t:number,d:number,c:string=D,arrow=false)=>
   line(x,y,u,v,c,at(t,d),old,4,arrow);
 chalk(l+60,383,l,383,1942.26,.54);
 chalk(l,383,l,504,1942.78,.57);
 chalk(l,504,r,504,1943.34,1.49);
 chalk(r,504,r,383,1944.88,.67);
 chalk(r,383,l+60,383,1945.57,1.27);
 for(let i=1;i<7;i++)chalk(l+i*w,383,l+i*w,504,1950.3+.47*(i-1),.49);
 math(R`n\ \text{slots}`,mid-116,293,56,at(1953.88,2.45),old);
 math(R`(\text{tosses})`,mid+102,293,56,at(1957.28,2.73),old);
 const x=cell(1);
 line(x-27,413,x+27,473,W,at(1970.14,.42),1-at(1971.34,.6));
 line(x+27,413,x-27,473,W,at(1970.58,.45),1-at(1971.34,.6));
 [1,2,4].forEach((i,j)=>{
    const a=cell(i), b=mid-57;
    math('H',a,443,67,at([1972.25,1973.25,1974.42][j],1.07),old,X);
    const start=[1975.47,1976.31,1977.09][j],v=b+(j-1)*12;
    if(!j){
      const r=at(start,.62);
      line(mix(a,v,r),mix(522,690,r),a,522,X,1,old*clamp(5*r),4,true);
    }else chalk(v,690,a,522,start,.81,X,true);
    point(a,488,35,1996.4+j*.46,2001.28,X);
 });
 math(R`k\ \text{slots}`,mid-57,754,61,at(1978.57,2.73),old,X);
 point(mid,346,241,2004.11,2006.59);point(mid-57,814,122,2007.25,2011.12,X);
 point(mid,347,245,2019.24,2022.35);point(mid-57,811,124,2022.74,2025.73,X);
 math(R`\#\ k\text{-head}`,1264,298,57,at(2027.86,2.67),old,G);
 math(R`\text{sequences}`,1550,298,57,at(2030.92,2.36),old,G);
 math('=',1027,437,59,at(2034.24,.83),old);
 math(R`\#\ k`,1170,437,56,at(2035.25,1.86),old);
 math(R`\text{-element}`,1334,437,56,at(2037.23,2.5),old);
 math(R`\text{subsets of}`,1604,437,56,at(2040.39,2.67),old);
 math(R`\{1,\ldots,n\}`,1405,555,62,at(2045.86,2.77),old);
 math('=',1027,721,59,at(2054.12,.66),old);
 math(B,1190,721,72,at(2055.09,2.65),old,G);
 if(d.b.frame>=2065*60)probability(d);
}
function probability(d:Board){
 const {math,at,span,point,label}=d;
 const y=439-269*at(2083.03,1.87);
 math(event,479,y,70,at(2065.22,1.15));
 math('=',791,y,69,at(2065.92,.7));
 math(B,960,y,76,at(2066.18,1.51),1,G);
 math('p^k',1138,y,74,at(2067.35,.9),1,X);
 math('(1-p)^{n-k}',1424,y,70,at(2068.07,1.47),1,Y);
 label('binomial probabilities',960,656,63,span(2070.07,2081.57,1.16),G);
 math('k=0,1,',824,373,60,at(2087.61,2.18));
 math(R`\ldots,n`,1045,373,60,at(2089.84,1.47));
 const off=1-at(2113.37,1.18);
 math('k>n',521,621,65,at(2092.34,1.51),off,C);
 math(event,1056,621,66,at(2095.16,1.98),off);
 math('=0',1371,621,66,at(2101.46,1.37),off);
 const sy=604;
 math(R`\sum`,391,sy,86,at(2116.58,1.49));
 math('k=0',391,716,49,at(2118.27,1.44));
 math('n',391,487,50,at(2119.87,.77));
 math(B,616,sy,76,at(2120.96,2.16),1,G);
 math('p^k',794,sy,74,at(2123.44,1.37),1,X);
 math('(1-p)',1026,sy,70,at(2124.93,1.76),1,Y);
 math('n-k',1196,sy-44,48,at(2126.91,1.48),1,Y);
 math('=',1415,sy,70,at(2128.98,.86));
 point(918,717,385,2138.15,2142.29);
 const a=1-at(2156.74,1.14);
 ['0','1','2',R`\cdots`,'n'].forEach((k,i)=>{
   const x=434+272*i,t=[2145.37,2147.75,2149.18,2150.29,2150.98][i];
   if(i)math('+',x-136,799,45,at(t-.36,.52),a);
   math(i===3?k:R`P(${k}\ \text{${i===1?'head':'heads'}})`,x,799,44,at(t,.98),a);
 });
 math('1',1558,sy,84,at(2158.94,.94),1,G);
}
