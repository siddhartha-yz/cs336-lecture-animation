import {Stage,Clock,PALETTE as P,onAt,mix,clamp,ease,type Point} from '../../studio/core';
const {cyan:A,green:B,gold:C,white:K,gloss:D,purple:M}=P;
const R=String.raw;
const dye=(c:string,s:string)=>R`\textcolor{${c}}{${s}}`;
const X=dye(A,'X'),Y=dye(B,'Y'),Z=dye(C,'Z'),V=R`\operatorname{var}`;
const ex=R`E[${X}]`,vx=R`${V}(${X})`;
const em=R`E[${X}\mid ${Y}]`,vm=R`${V}(${X}\mid ${Y})`;
const ve=R`${V}(${em})`,ev=R`E[${vm}]`,ee=R`E[${em}]`;
const frac=(a:number,b:number)=>R`\frac{${a}}{${b}}`;
const p=frac(1,3),q=frac(2,3),u=frac(1,2),v=frac(3,2),r=frac(1,12),mu=frac(7,6);
const cond=(i:number,variance=false)=>R`${variance?V+'(':'E['}${X}\mid ${Y}=${i}${variance?')':']'}`;
type Align='left'|'center'|'right';
class Board {
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(s:number,d=1)=>onAt(this.b,Math.round(s*60),Math.round(d*60));
 span=(s:number,t:number,d=.84)=>this.at(s,d)*(1-this.at(t,d));
 ink=(tex:string,x:number,y:number,n=64,h=1,a=1,color:string=K,align:Align='center')=>
   this.g.tex(tex,x,y,n,'formula',{a:a*clamp(h*6),color,align,write:h});
 line=(x:number,y:number,X:number,Y:number,col:string,h=1,st=4,a=1,arrow=false,dash=false)=>
   this.g.line([x,y,mix(x,X,h),mix(y,Y,h)],col,st,a*clamp(h*6),arrow,true,dash);
 mark=(x:number,y:number,rad:number,h:number,c:string=C)=>this.line(x-rad,y,x+rad,y,c,h,5);
 lab=(str:string,x:number,y:number,n:number,alpha=1,color:string=K)=>
   this.g.text(str,x,y,n,'anchor',{color,a:alpha});
}

// Two groups of literally ten and twenty people. Nobody is assigned an invented score.
function classRoom(d:Board){
 const {at,span,ink,line,lab,mark,g}=d;
 const laws=1-at(1179.54,1.48);
 ink(R`${ex}=${ee}`,960,166,85,1,laws);
 ink(R`${vx}=${ev}+${ve}`,960,719,82,1,laws);
 mark(960,256,333,span(1173.3,1175.8),B);
 mark(960,804,670,span(1176.1,1178.5),A);
 const title=at(1179,1.5)*(1-at(1212.01,1.05)),lift=at(1186.73,1.68)*191;
 lab('Section means and variances',960,334-lift,78,title);
 line(552,414-lift,1368,414-lift,B,at(1180.6,1.45),4,title);
 lab('Quiz scores',960,510,58,title*(1-at(1187.33,1.28)),A);
 const a=at(1188.84,1.42),b=at(1206,1.22),exit=1-at(1213.77,1.1);
 ink(`${X}=`,354,441,80,a,exit);
 lab('quiz score',610,441,74,at(1202.14,2.44)*exit,A);
 ink(`${Y}=`,1216,441,80,b,exit);
 lab('section',1427,441,74,at(1207.62,2.53)*exit,B);
 const groups=1-at(1303.12,1.16),home=at(1213.52,1.58);
 for (let i=0;i<2;i++){
   const x=505+i*904,k=i+1,c=i?M:B;
   const h=at(1217.03+1.52*i,1.26)*groups;
   lab(`Section ${k}`,x,109,55,home*groups,c);
   const seen=(i?span(1271.6,1294.35):span(1294.79,1299.9))*.66;
   for(let j=0;j<k*10;j++){
     const xx=x+(j%(k*5)-(k*5-1)/2)*66,yy=215+83*Math.floor(j/(k*5));
     const a=at(1217.03+1.52*i+j*.038,.65)*groups*(1-seen);
     g.dot(xx,yy-17,13,c,a,true);
     g.bezier([xx-15,yy+19],[xx-15,yy-2],[xx+15,yy-2],[xx+15,yy+19],c,{a,st:15,main:true});
   }
   lab(`${10*k} students`,x,389,44,h*(1-seen),c);
   const H=i?1223.44:1221.53;
   ink(R`\frac{1}{${10*k}}\sum_{j=${i?11:1}}^{${i?30:10}}${dye(A,'x_j')}=${dye(c,i?'60':'90')}`,x,525,56,at(H,1.7),groups*(1-at(1258.52,1.12)));
   mark(x,446,128,(i?span(1249.1,1251.75):span(1243.64,1247.5)),c);
   const reveal=at(i?1294.58:1260.06,2.5);
   ink(cond(k),x+90,543,62,reveal,groups,K,'right');
   ink(`=${dye(c,i?'60':'90')}`,x+122,543,62,at(i?1297.5:1282.63,1.49),groups,K,'left');
   mark(x-25,610,180,i?span(1298.9,1301.64):span(1285.1,1292.93),c);
 }
 const move=at(1303.22,1.46);
 const hidden=1-move;
 ink(ex,296,744,68,at(1225.9,1.8),hidden);
 ink(R`=\frac{1}{30}\sum_{i=1}^{30}${dye(A,'x_i')}`,591,744,61,at(1236.1,2.64),hidden);
 ink('=',831,744,68,at(1241.3,.96),hidden);
 line(905,744,1505,744,K,at(1242.62,1.14),4,hidden);
 ink('30',1205,802,59,at(1243.9,.83),hidden);
 ink(R`90\cdot10`,1035,681,60,at(1246.89,1.66),hidden,B);
 ink(R`+\,${dye(M,R`60\cdot20`)}`,1334,681,60,at(1250.54,1.72),hidden);
 ink(`=${dye(C,'70')}`,1652,744,68,at(1254.30,1.03),hidden);
}

function pmf(d:Board,variance:boolean){
 const {ink,at,line,lab,mark,span}=d;
 const origin=variance?1551.6:1303.44,late=variance?1658.5:1406.58;
 const h=1-at(late,1.15);
 const values=variance?['10','20']:['90','60'];
 const l=variance?vm:em;
 // Lift both numerical equalities out of the preceding drawing, preserving ink and baseline.
 const rise=at(origin+.39,variance?2.29:1.91);
 for (let i=0;i<2;i++){
   const c=i?M:B, x=variance?xFor(i):505+i*904;
   const y=mix(variance?698:543,116,rise),size=variance?61:62;
   ink(cond(i+1,variance),x+(variance?112:90),y,size,1,1,K,'right');
   ink(`=${dye(c,values[i])}`,x+(variance?151:122),y,size,1,1,K,'left');
 }
 const v0=variance?1564.52:1317.22,v1=variance?1576.75:1325.67;
 ink(l+'=',629,389,69,at(origin+2.82,2.1),h);
 ink(R`\left\{\vphantom{\dfrac{\dfrac{1}{2}}{\dfrac{1}{2}}}\right.`,921,389,61,at(origin+5,1.04),h);
 for(let i=0;i<2;i++){
   const col=i?M:B, y=296+i*186, t=i?v1:v0;
   lab('w.p.',1248,y,47,at(t,.9)*h);
   ink(i?q:p,1379,y,63,at(t+.87,1.45),h);
   ink(values[i],1065,y,71,at((variance?[1574.6,1584.4]:[1324.24,1332.26])[i],1.1),h,col);
   const mark1=variance?span(1599.61+i*2.5,1602+i*2.5):span(1339.7+i*2.77,1342.4+i*2.77);
   mark(xFor(i),177,234,mark1,col);
   mark(1220,y+79,222,mark1,col);
   const bars=at(variance?1589.73:1335.89,1.52);
   line(1480,y,1480+158*(i+1),y,col,bars,26,h);
 }
 const lift=variance?at(1658.97,1.64):0, row=mix(731,344,lift);
 if(variance){
   mark(598,462,178,span(1619.38,1635.41,1.5));
   ink(`${Z}=`,266,389,69,at(1636.8,2.33),h);
   ink(R`E[${Z}]=${ev}`,472,row,62,at(1648.13,2.55));
 } else {
   ink(ee,454,731,69,at(1348.67,2.61),h);
 }
 const t=variance?1650.72:1355.68,n=64;
 ink('=',variance?864:757,row,n,at(variance?1650.3:1353.61,.8));
 ink(R`${p}\cdot${dye(B,values[0])}`,variance?1043:926,row,n,at(t,variance?1.51:2.2));
 ink(R`+\,${q}\cdot${dye(M,values[1])}`,variance?1308:1193,row,n,at(variance?1652.34:1358.11,variance?1.81:2.08));
 ink(`=${dye(C,variance?frac(50,3):'70')}`,variance?1570:1453,row,n,at(variance?1654.4:1362.30,1.26));
 if (!variance) {
   ink(`=${ex}`,1680,731,n,at(1364.18,2.1),h);
   mark(973,824,493,span(1369.55,1374,1.46));
   mark(870,821,39,span(1386.45,1393.42),B);
   mark(1220,375,222,span(1387.11,1393.19),B);
   mark(492,180,226,span(1375.2,1384.65),B);
   mark(1428,180,226,span(1378.25,1384.65),M);
 }
}
function xFor(i:number){return 492+i*936;}

function distances(d:Board){
 const {ink,g,line,lab,mark,span,at}=d;
 ink(ve,960,109,76);
 const H=350,L=332; // 60→70→90 in ratio 1:2
 const x1=L+155,x2=x1+3*335,avg=x1+335;
 line(246,H,1675,H,D,at(1414.1,1.5),3,1,true);
 const a=at(1419.41,1.17),b=at(1420.45,1.09),m=at(1425.61,1.43);
 for(const [xv,col,pow] of [[x1,M,b],[x2,B,a],[avg,C,m]] as const){
   line(xv,H-20,xv,H+20,col,pow,5);
   g.dot(xv,H,11,col,pow);
 }
 ink('90',x2,H+73,66,a,1,B);
 ink('60',x1,H+73,66,b,1,M);
 ink('70',avg,H+73,66,at(1431.84,1.11),1,C);
 const w=at(1434.16,1.4);
 ink(p,x2,230,59,w);
 ink(q,x1,230,59,at(1436,1.6));
 const start=at(1440.34,1.19);
 ink(ve+'=',427,622,58,start);
 const term=(x:number,c:string,delta:number,t:number,s:number)=>{
   const amount=at(t,1.37);
   line(avg,H,x,H,c,amount,7);
   ink(String(delta),(x+avg)/2,284,54,at(s,1),1,c);
 };
 term(x2,B,20,1443.82,1444.92);term(x1,M,10,1451.68,1452.28);
 ink(p,777,622,62,start);
 ink(`(${dye(B,'90')}-${dye(C,'70')})`,975,622,61,at(1441.29,2.28));
 ink('2',1132,583,42,at(1443.38,.69));
 // Match the original MathJax + and 2/3 anchors; reserve the second weight for its cue.
 ink('+',1270-.5535*62,622+.0665*62,62,at(1443.91,.54));
 ink(q,1270+.4725*62,622,62,at(1448.51,1.31));

 ink(`(${dye(M,'60')}-${dye(C,'70')})`,1503,622,61,at(1449.61,1.84));
 ink('2',1662,583,42,at(1451.32,.77));
 mark(1311,708,42,span(1454.7,1457.4));
 ink(R`=\frac{600}{3}`,756,788,61,at(1458.72,1.81));
 ink(`=${dye(C,'200')}`,1012,788,66,at(1461.28,1.39));
}

function sectionVar(d:Board){
 const {at,ink,mark,span,lab,line}=d;
 const show=1-at(1476.68,1);
 ink(R`${ve}=${dye(C,'200')}`,960,321,72,1,show);
 ink(R`${vx}=${ev}+${ve}`,960,540,69,at(1467.29,2.65),show);
 mark(818,619,200,span(1472.16,1475.25),B);
 for (let i=0;i<2;i++){
   const x=xFor(i),col=i?M:B;
   const t=at(1476.53+i*2,1.42),t2=at(i?1499.68:1487.73,2.67);
   lab(`Section ${i+1}`,x,119,59,t,col);
   line(x-224,181,x+224,181,col,t,4);
   const sum=R`\frac{1}{${i?20:10}}\sum_{i=${i?11:1}}^{${i?30:10}}`;
   const step=R`(${dye(A,'x_i')}-${dye(col,i?'60':'90')})^2`;
   ink(sum,x-174,320,59,t2);
   ink(step,x+141,320,59,at(i?1502.34:1490.86,2.58));
   ink(`=${dye(col,i?'20':'10')}`,x,500,69,at(i?1505:1498.26,1.4));
   mark(x+164,395,61,span(i?1509.81:1493.33,i?1511.62:1498.58),col);
   ink(cond(i+1,true),x+112,698,61,at(i?1533.9:1514.08,2.62),1,K,'right');
   ink(`=${dye(col,i?'20':'10')}`,x+151,698,61,at(i?1537.35:1523.89,1.28),1,K,'left');
   if(!i){
     mark(x+3,771,77,span(1526.08,1527.92),B);
     mark(x-148,771,24,span(1528.39,1531.44),A);
   }
   mark(x+41,776,282,span(1542.56+1.9*i,1548.53),col);
 }
}

function components(d:Board){
 const {at,mark,ink,span}=d;
 pmf(d,true);
 ink(`${vx}=`,518,565,66,at(1660.39,2.34));
 ink(ev,925,565,66,at(1663.66,1.56));
 ink(R`+\,${ve}`,1445,565,66,at(1665.35,1.81));
 mark(925,640,200,span(1667.08,1668.9));
 ink('=',650,765,65,at(1670.17,.68));
 ink(frac(50,3),925,765,67,at(1671.57,1.74),1,A);
 mark(1606,437,61,span(1672.25,1674.63),A);
 mark(1489,639,193,span(1676.22,1679.87));
 ink('+',1206,765,65,at(1675.91,.63));
 ink('200',1484,765,69,at(1682.38,1.16),1,C);
 // Pointer comes back to the within-section term at 1699. No new chalk.
 mark(1489,639,193,span(1695.13,1698.96));
 mark(925,639,195,span(1699.11,1702.96),A);
 mark(501,196,211,span(1703.26,1708.3),B);
 mark(1419,196,211,span(1708.79,1711.3),M);
 mark(1172,431,272,span(1712.16,1717.97),C);
 mark(925,639,195,span(1719.36,1726.88),A);
}

// Stylized copy of the three schematic clusters drawn on the transparency.
// No individual observations or invented numerical scale.
function sketch(d:Board){
 const {at,mark,ink,span,line,lab,g}=d;
 const x=[430,960,1490],col=[B,A,M],H=667;
 const lift=at(1731.08,2.29), top=mix(565,121,lift), size=mix(66,70,lift);
 ink(`${vx}=`,mix(518,418,lift),top,size);
 ink(ev,mix(925,854,lift),top,size);
 ink(R`+\,${ve}`,mix(1445,1423,lift),top,size);
 const w=span(1762.69,1779.5)+span(1845.21,1850.32);
 const gap=span(1799.38,1831.57)+span(1851.45,1855.97);
 mark(853,193,209,w,A);
 mark(1472,193,220,gap,C);
 const step=at(1734.01,1.72);
 line(134,H,1786,H,D,step,4);
 const between=span(1794.1,1799.07,1.35)+span(1812.66,1831.14,1.41)+span(1851.42,1856.17,1.41);
 const all=span(1781.7,1786.36,1.26)+at(1856.63,1.53);
 line(223,305,1697,305,A,all,5);
 for (const z of [223,1697])line(z,289,z,321,A,all,5);
 line(x[0],319,x[2],319,C,between,4);
 for (let i=0;i<3;i++){
   const X=x[i],c=col[i],t=[1735.6,1738.05,1741.31][i];
   const width=[37,43,36][i],height=[176,207,182][i];
   const show=at([1750.1,1756.28,1759.28][i],1.24);
   const measure=at([1753.27,1757.29,1759.61][i],1.28);
   const spread=measure,alpha=1-.64*between;
   for (let j=-4;j<=4;j++){
     const u=X+j*width,k=at(t+(j+4)*.17,.58);
     const y=H-height*Math.exp(-j*j/8.8);
     line(u,H-9,u,y,c,k,13,1-.42*between);
   }
   const a=span(1808.62+i*1.37,1810.12+i*1.37);
   g.dot(X,H,11+5*a,C,show,true);
   line(X,H-17,X,319,C,between,3,.95,false,true);
   g.dot(X,319,10,C,between,true);
   lab(`Section ${i+1}`,X,819,46,at(1747.33+i*.76,.7),c);
   line(X-4*width,732,X+4*width,732,c,spread,4+3*w,alpha);
   for(const k of [-4,4])line(X+k*width,720,X+k*width,744,c,spread,4+3*w,alpha);
   if (i===0)lab('undergraduates',X,359,47,span(1741.87,1746.76),B);
   if (i===2)lab('postdoctoral students',X,359,47,span(1743.57,1746.76),M);
 }
 mark(367,192,158,span(1777.29,1781.72)+span(1833.85,1842.8));
}

function density(d:Board){
 const {at,line,ink,mark,span,g}=d;
 // Original plot with a width of exactly 1 on both sides, first seen at 31:16.
 // The difference in the *areas* persists through both changes of scale.
 const small=at(1907.6,2.68),left=at(2025.42,2.63);
 const x0=547-373*small,dx=407-144*small;
 const y=724-198*small,dh=184-59*small;
 const graph=at(1877.84,2.22);
 mark(854,191,213,span(1871.63,1874.23));
 mark(1472,191,218,span(1874.51,1877.46));
 const x1=x0+dx,x2=x1+dx;
 ink(`${vx}=`,418,121,70);
 ink(ev,854,121,70);
 ink(R`+\,${ve}`,1423,121,70);
 mark(350,188,149,span(1885.11,1889.42));
 mark(854,190,212,span(1930.22,1931.93));
 mark(1474,190,221,span(1932.17,1934.7));
 line(x0-49,y,x2+78,y,D,graph,3,1,true);
 line(x0,y+28,x0,y-2*dh-48,D,graph,3,1,true);
 ink('x',x2+111,y,48,1,graph,A);
 ink('f_X(x)',x0,y-2*dh-90,44,1,graph,A);
 const division=at(1895.95,1.96);
 for(let i=0;i<3;i++){
   const xv=x0+i*dx;
   line(xv,y,xv,y+14,D,graph,3);
   ink(String(i),xv,y+51,44,1,graph);
 }
 for(let i=0;i<2;i++){
   const c=i?M:B,xx=x0+i*dx,h=y-(i+1)*dh,m=xx+dx/2,value=i?q:p;
   const level=at(1881.78+1.02*i,1.49);
   const choose=i?span(1903.13,1906.72):span(1898.06,1902.96);
   const selected=at(i?1903.22:1898.14,1.36);
   const area=at(i?1941.29:1938.06,1.81);
   const phase=at(1887.57,2.16);
   const fill=.21+.27*phase+.25*choose;
   ink(value,x0-68,h,47,1,level);
   line(x0-10,h,x0+6,h,D,level,3);
   line(x0+9,h,xx,h,D,level,2,.6,false,true);
   const full:Point[]=[[xx,y],[xx,h],[xx+dx,h],[xx+dx,y]];
   g.poly(full,{fill:A,a:level*(1-selected),fillAlpha:fill});
   g.poly(full,{fill:c,a:selected,fillAlpha:fill});
   line(xx,h,xx+dx,h,A,level,6);
   line(xx,h,xx+dx,h,c,selected,6);
   line(xx+dx,h,xx+dx,i?y:y-2*dh,A,at(1882.51+i*1.21,.81),4);
   if(!i)line(x1,y,x1,y-dh,D,division,3);
   ink(R`${Y}=${dye(c,String(i+1))}`,m,y+54,49,selected);
   mark(m,y+105,85,span(1917.76+i*2.29,1920+i*2.29),c);
   ink(value,m,(h+y)/2,48,area);
   // Hand underlines the actual unit intervals; add the same marks.
   const unit=span(i?1953.37:1950.48,i?1960.07:1953.32)+span(i?1987.36:1965.78,i?1992.87:1972.17);
   line(xx,y,xx+dx,y,c,unit,8);
   const s0=at(i?1956.38:1948.6,2.31),s1=at(i?1983.02:1976.47,2.54);
   const y0=310+i*239,vis=1-left;
   ink(cond(i+1),1180,y0,54,at(i?1953.39:1944.52,2.25),vis,K,'right');
   ink('=',1234,y0,54,at(i?1955.38:1946.88,.78),vis);
   ink(i?v:u,1310,y0,58,s0,vis,c);
   ink(cond(i+1,true),1715,y0,50,at(i?1981.94:1961.12,2.33),vis,K,'right');
   ink('=',1761,y0,50,at(i?1983.13:1964.16,.79),vis);
   ink(r,1822,y0,49,s1,vis,C);
   mark(1310,y0+87,54,span(1999.12+i*1.43,2000.58+i*1.43),c);
   mark(m,y+7,119,span(2003+i*1.32,2004.21+i*1.32),c);
   mark(m,(h+y)/2+56,46,span(2043.72+i*1.18,2044.8+i*1.18),c);
   // A permanent tick at each halfway point ties the written number back to its interval.
   line(m,y,m,y+16,c,s0,5);
   g.dot(m,y,8,c,s0,true);
 }
 const func=span(1921.72,1933.78);
 ink(`${Y}=g(${X})`,1338,407,77,at(1921.72,2.37),func);
 // Carry the whole weighted average across to the lower left rather than erase it.
 const origin=527-350*left,sz=60-9*left,row=746;
 ink(`${ex}=`,origin,row,sz,at(1993.87,2.08));
 ink(p,origin+175-43*left,row,sz,at(2006.05,1.62));
 ink(R`\cdot\,${dye(B,u)}`,origin+306-85*left,row,sz,at(2008.97,1.66));
 const second=origin+488-133*left;
 ink('+',second-.5535*sz,row+.0665*sz,sz,at(2010.88,.46));
 ink(q,second+.4725*sz,row,sz,at(2012.31,1.32));
 ink(R`\cdot\,${dye(M,v)}`,origin+640-155*left,row,sz,at(2013.78,1.91));
 ink(`=${dye(C,mu)}`,origin+818-195*left,row,sz,at(2017.17,2.67));


 mark(824,836,49,span(2068.61,2073.05));
}

function contrast(d:Board){
 const {at,span,ink,mark,line}=d;
 const y=344;
 mark(1472,191,215,span(2031.41,2035.9)+span(2097.82,2100.13));
 // Revisit the two means above their working; they remain as reference points.
 ink(`${cond(1)}=${dye(B,u)}`,1150,y,49,at(2036.62,2.07),1-at(2100.19,1.16));
 ink(`${cond(2)}=${dye(M,v)}`,1622,y,49,at(2038.95,1.8),1-at(2100.19,1.16));
 mark(1311,y+76,38,span(2041.15,2042.22),B);
 mark(1782,y+76,38,span(2042.32,2043.47),M);
 ink(ve,1117,548,49,at(2030.74,2.47));
 ink('=',1330,548,54,at(2033.58,.81));
 function part(i:number,t:number,n:number,k:number,sign:number,result:number,end:number){
   const h=i?753:548;
   if(i)ink('+',1330,h,54,at(t,.88));
   ink(i?q:p,1411,h,53,at(t+.89,1.58));
   ink(R`\Big(`,1480,h,49,at(n,.74));
   ink(i?v:u,1540,h,55,at(k,1.88),1,i?M:B);
   ink('-',1617,h,55,at(sign,.77));
   ink(mu,1694,h,55,at(result,1.75),1,C);
   ink(R`\Big)`,1758,h,49,at(end,.79));
   ink('2',1812,h-67,42,at(end+.85,.83));
 }
 part(0,2048.33,2051.47,2054.09,2057.16,2074.08,2076.13);
 part(1,2079.04,2086.97,2084.72,2088.63,2089.76,2091.72);
 // 35:01–35:09: point, wait, then hear the student. No hold or reveal in that interval.
 mark(854,190,214,span(2101.72,2111.56));
 ink(`${cond(1,true)}=${dye(C,r)}`,1150,y,47,at(2112.26,2.39));
 ink(`${cond(2,true)}=${dye(C,r)}`,1622,y,47,at(2115.92,2.38));
 mark(1319,y+78,46,span(2119.48,2123.43));
 mark(1787,y+78,46,span(2119.48,2123.43));
 mark(854,190,214,span(2124.17,2129.42));
 // Chalk annotation over the first term, written at 35:35–35:37.
 line(667,183,1045,183,C,at(2134.52,1.04),4);
 ink(r,855,277,51,at(2135.51,1.92),1,C);
}

export function paint(g:Stage,b:Clock,id:string):void {
 const d=new Board(g,b);
 const key=id.slice(0,5);
 switch(key){
  case 'a3_01':case 'a3_02':case 'a3_03':classRoom(d);break;
  case 'a3_04':case 'a3_05':pmf(d,false);break;
  case 'a3_06':distances(d);break;
  case 'a3_07':sectionVar(d);break;
  case 'a3_08':case 'a3_09':pmf(d,true);break;
  case 'a3_10':components(d);break;
  case 'a3_11':case 'a3_12':sketch(d);break;
  default:density(d);contrast(d);
 }
}
