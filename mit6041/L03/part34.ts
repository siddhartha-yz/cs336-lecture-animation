import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,type Point} from '../../studio/core';

const {white:W,cyan:X,gold:Y,green:Z,gloss:D,coral:L}=P;
const R=String.raw;
const tint=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const A=tint("A",X),B=tint("B",Y),C=tint("C",Z);
const meet=R`${A}\cap ${B}`,joint=`P(${meet})`,pa=`P(${A})`,pb=`P(${B})`;
const rule=R`${joint}=${pa}\,${pb}`,half=R`\frac{1}{2}`;
type Term=[string,number,number?,number?];
class Board {
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(s:number,t:number,d=.7)=>this.at(s,d)*(1-this.at(t,d));
 tex=(s:string,x:number,y:number,h=64,p=1,a=1,color:string=W,align:'left'|'center'|'right'='center')=>
  this.g.tex(s,x,y,h,'formula',{write:p,a:a*clamp(6*p),color,align});
 text=(s:string,x:number,y:number,a=1,h=53,c:string=W)=>this.g.text(s,x,y,h,'anchor',{a,color:c});
 row=(x:number,y:number,h:number,a:number,...terms:Term[])=>{
  for(const [s,t,d=1,pad=15] of terms){
   this.tex(s,x,y,h,this.at(t,d),a,W,'left');
   x+=measureTex(s,h).width+pad;
  }
 };
 line=(x:number,y:number,u:number,v:number,c:string,p=1,a=1,w=4,arrow=false)=>
  this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,a*clamp(6*p),arrow,true);
 bar=(x:number,y:number,w:number,c:string,p:number)=>this.line(x-w,y,x+w,y,c,p,1,5);
 stroke=(pts:Point[],c:string,p=1,a=1,w=5)=>{
  if(a*p<=0)return;
  const end=p*(pts.length-1),j=Math.floor(end),out=pts.slice(0,j+1);
  if(p<1)out.push([mix(pts[j][0],pts[j+1][0],end-j),mix(pts[j][1],pts[j+1][1],end-j)]);
  this.g.path(out,c,w,a*clamp(6*p),true);
 };
 space=(x:number,y:number,w:number,h:number,p:number,a=1)=>this.stroke([[x,y],[x,y+h],[x+w,y+h],[x+w,y],[x,y]],W,p,a*.84,4);
 shape=(pts:Point[],c:string,p:number,a=1,fill=.2)=>{
  if(p*a<=0)return;
  this.g.poly(pts,{fill:c,a:a*fill*clamp((p-.5)*2)});
  this.stroke(pts,c,p,a);
 };
}
function oval(x:number,y:number,u:number,v:number,theta=0,origin=-Math.PI/2):Point[]{
 return Array.from({length:101},(_,j)=>{
  const t=2*Math.PI*j/100+origin,a=u*Math.cos(t),b=v*Math.sin(t);
  return [x+a*Math.cos(theta)-b*Math.sin(theta),y+a*Math.sin(theta)+b*Math.cos(theta)];
 });
}
// Intersection uses exactly the same polygon vertices as the two outlines.
function clipped(pts:Point[],by:Point[]){
 for(let i=1;i<by.length;i++){
  const [x,y]=by[i-1],[u,v]=by[i],side=([a,b]:Point)=>(u-x)*(b-y)-(v-y)*(a-x);
  const out:Point[]=[];
  pts.forEach((q,j)=>{
   const p=pts[(j+pts.length-1)%pts.length],l=side(p),r=side(q);
   if((l<0)!=(r<0))out.push([mix(p[0],q[0],l/(l-r)),mix(p[1],q[1],l/(l-r))]);
   if(r>=0)out.push(q);
  });
  pts=out;
 }
 return pts;
}
function reasons(d:Board){
 const {at,span,tex,text,bar,line,stroke,g}=d;
 const hero=at(1009.25,2),finish=at(1080.6,1.6);
 const y=403-242*hero+166*finish;
 tex(rule,960,y,80);
 bar(967,y+78,405,W,span(1003.33,1008,.94));
 const interaction=span(1082.96,1095.3);
 for(const i of [0,1]){
  const col=i?Y:X,x=579+762*i;
  const show=span(i?1021.79:1015.17,1079.92);
  tex(i?B:A,x,500,89,1,show,col);
  text(i?'elsewhere':'in this room',x,713,span(i?1034.89:1026.64,1059.94),51,col);
  text('five years later',x,790,i?span(1033.18,1059.91):0,46,D);
  const exp=span(i?1035.83:1024.8,1059.88);
  // Two separate laboratory vessels; incoming arrows represent the two sources of noise.
  const flask:Point[]=[[x-42,338],[x-42,399],[x-142,566],[x-144,581],[x-138,595],[x-126,601],
   [x+126,601],[x+138,595],[x+144,581],[x+142,566],[x+42,399],[x+42,338]];
  stroke(flask,col,at(i?1035.75:1024.8,1.75),exp);
  line(x-56,338,x+56,338,col,1,exp,6);
  g.poly([[x-76,456],...flask.slice(2,10),[x+76,456]],{fill:col,a:.23*exp});
  const noise=span(i?1039.01:1030.26,1059.91);
  const s=i?1:-1;
  text('noise',x+s*335,327,noise,53,D);
  line(x+s*280,377,x+s*104,454,col,at(i?1039.1:1030.44),noise,5,true);
  bar(x,644,103,col,span(i?1051.9:1044.85,i?1054:1048.8));
  const flip=span(i?1062.67:1060.34,1075.1);
  stroke(oval(x,500,129,129),col,1,flip,6);
  stroke(oval(x,500,111,111),col,1,flip*.62,3);
  text(i?'in my office':'here',x,705,flip,52,col);
  text(i?'tomorrow':'today',x,777,span(i?1064.19:1061.57,1075.11),48,D);
  tex(i?B:A,x,552,77,1,interaction);
 }
 line(653,553,1267,553,W,at(1083.36,1.4),interaction,4,true);
 line(1267,583,653,583,W,at(1083.36,1.4),interaction,4,true);
 text('distinct physical phenomena',960,745,span(1076.32,1079.86),52,D);
 text('a numerical accident',960,738,at(1086.48,.85),58,Y);
 bar(969,y+77,53,Z,at(1095.04,.76));
}
function apart(d:Board){
 const {at,span,tex,text,shape,bar,space,line,stroke}=d;
 const h=at(1100.31,2.2);
 tex(rule,960,327-198*h,80-18*h);
 tex('?',945,74,43,1,span(1103.41,1198.35));
 line(932,154,958,101,L,at(1199.32,.62),1,6);
 text('a numerical accident',960,738,1-at(1100.04,.93),58,Y);
 bar(969,404-198*h,53,Z,1-at(1100.04,.93));
 const slide=at(1121.48,2.4),left=570-437*slide;
 space(left,243,780,496,at(1104.19,1.44));
 const fx=left+211,gx=left+569;
 const af=span(1127.72,1131.13)+span(1134.63,1139.83)+span(1145.11,1151.06)+span(1227.76,1230.35);
 const bf=span(1131.11,1133.28)+span(1140.36,1143.76)+span(1152.87,1155.68)+span(1230.59,1234.27);
 const separate=span(1115.63,1118.82);
 const numbers=at(1180.36,.71);
 shape(oval(fx,481,127,198,.35),X,at(1105.68,1),1,.18+.26*af+.12*separate);
 shape(oval(gx,501,126,178,.47),Y,at(1107.62,1.06),1,.18+.26*bf+.12*separate);
 tex(A,fx,480-55*numbers,78,at(1106.76,.68));
 tex(B,gx,500-55*numbers,78,at(1108.69,.69));
 tex(R`\frac{1}{3}`,fx,545,62,at(1180.9,1.1));
 tex(R`\frac{1}{4}`,gx,565,62,at(1182.27,1.85));
 line(left+390,675,left+390,584,D,span(1184.73,1186.27,.53),1,5,true);
 const info=1-at(1165.98,.84);
 text('dependent',1371,329,at(1123.12)*info,65,L);
 tex(R`${A}\ \Longrightarrow\ ${B}^{c}`,1371,497,80,at(1131.49,1.26),info);
 bar(1250,564,46,X,span(1145.14,1149.12));
 bar(1477,564,62,Y,span(1153.19,1154.94));
 tex(R`${meet}=\varnothing`,1371,666,61,at(1162.45,1.4),1-at(1179.92));
 bar(762,180,164,X,span(1169.16,1172.63,.54));
 bar(1171,180,184,Y,span(1174,1178.92,.65));
 const eq=(s:string,y:number,start:number,t:number,r:string,u:number,duration:number)=>{
  tex(s,1490,y,64,at(start,Math.min(2.65,t-start)),1,W,'right');
  tex('=',1558,y,62,at(t,.52));tex(r,1681,y,61,at(u,duration));
 };
 tex(joint,1490,294,64,at(1187.81,2.68),1,W,'right');
 tex('=',1558,294,62,at(1190.48,.47));tex('0',1681,294,61,at(1191.02,.60));
 tex(pa,1165,446,64,at(1192.29,1.71),1,W,'left');
 tex(pb,1490,446,64,at(1194.25,1.65),1,W,'right');
 tex('=',1558,446,62,at(1195.93,.55));
 tex(R`\frac{1}{12}`,1681,446,59,at(1196.48,1.28));
 bar(1681,353,47,L,span(1198.35,1203.01));
 bar(1681,524,58,L,span(1198.66,1203.01));
 eq(R`P(${A}\mid ${B})`,605,1213.62,1216.69,'0',1217.51,.76);
 eq(pa,758,1219.19,1221.55,R`\frac{1}{3}`,1222.02,1.38);
 stroke([[1761,543],[1775,543],[1775,665],[1793,680],[1775,697],[1775,822],[1761,822]],W,at(1223.62,1.46),span(1223.61,1239.02));
 bar(1356,814,114,X,span(1227.62,1230.28));
 bar(1335,661,147,Y,span(1230.67,1235.43));
}
const regionA=oval(352,430,154,269,.14),regionB=oval(536,591,315,141);
const regionC=oval(589,355,306,60,.665,Math.PI);
const ab=clipped(regionA,regionB),ac=clipped(regionA,regionC),bc=clipped(regionB,regionC);
// Chalk hatching in the intersection. Intersect each diagonal x + y = k with both sides.
const hatch:Point[][]=[];
for(let k=760;k<1110;k+=39){
 const ends:Point[]=[];
 ab.forEach(([x,y],j)=>{
  const [u,v]=ab[(j+1)%ab.length],a=x+y,b=u+v;
  if((a<k)!=(b<k)){
   const t=(k-a)/(b-a);
   ends.push([mix(x,u,t),mix(y,v,t)]);
  }
 });
 if(ends.length===2)hatch.push(ends);
}
function venn(d:Board){
 const {tex,at,span,bar,space,shape,g,text,line}=d;
 text('Venn diagram',1388,131,1-at(1257.1),62);
 space(112,149,809,655,at(1256.27,1.55));
 const f=span(1262.89,1263.88,.38),s=span(1263.94,1265.53,.53);
 shape(regionA,X,at(1257.95,.94),1,.19+.22*f);
 shape(regionB,Y,at(1259.03,.95),1,.19+.22*s);
 g.poly(ab,{fill:Z,a:.52*span(1268.28,1273.21)});
 hatch.forEach(([[x,y],[u,v]],j)=>line(x,y,u,v,Z,at(1267.52+j*.144,.34),.83,4));
 tex(A,320,342,65,at(1258.34,.67));tex(B,628,596,65,at(1259.64,.67));
 text('independence',1397,326,at(1247.88),63,Y);
 tex(R`${pa}\,${pb}`,1397,474,70,at(1262.26,2.35));
 tex(R`\overset{?}{=}`,1397,589,66,at(1265.51,.93));
 tex(joint,1397,704,70,at(1268.02,1.83));
 bar(1397,784,181,Z,span(1274.38,1276.17));
}

function conditional(d:Board){
 const {at,span,tex,text,line}=d;
 const upper=at(1308.24,1.62);
 const fade=1-at(1307.56,.84);
 const left=at(1285.36,1.35);
 tex(R`P(\cdot)`,960-403*left,390,91,1,fade);
 text('ordinary probabilities',557,547,at(1284.39)*fade,54,D);
 line(773,390,1064,390,W,at(1288.73,1.76),fade,5,true);
 tex(R`P(\cdot\mid\cdot)`,1363,390,91,at(1291.94,1.62),fade,Z);
 text('conditional probabilities',1363,547,at(1294.74)*fade,54,Z);
 text('independence',557+403*upper,729-530*upper,at(1300.56)*(1-at(1355.36)),61);
 text('conditional independence',1363,729,span(1305.32,1307.65),56,Z);
 // The lecturer deliberately leaves a space before each closing parenthesis.
 const gap=151,h=79,y=377;
 const slot=(x:number,s:string,t:number,dur:number,close:number,n:number)=>{
  const u=x+measureTex(s,h).width;
  tex(s,x,y,h,at(t,dur),1,W,'left');
  tex(')',u+gap,y,h,at(close,.5),1,W,'left');
  tex(R`\mid ${C}`,u+gap/2,y,h,at(n,1.22));
  return u+gap+56;
 };
 let x=302;
 tex('P(',x,y,h,at(1312.35,1.12),1,W,'left');
 x+=measureTex('P(',h).width+7;
 x=slot(x,meet,1313.53,1.71,1315.56,1338.28);
 tex('=',x+32,y,h,at(1316.04,.51));
 x=slot(x+103,`P(${A}`,1316.67,1.27,1318.37,1340.07);
 slot(x,`P(${B}`,1319.08,1.37,1320.64,1341.61);
 line(959,545,959,448,Z,at(1356,.9));
 tex(R`\mathrm{definition\ of}`,960,596,51,at(1356.92,2.03),1,D);
 tex(R`\mathrm{conditional}`,796,683,60,at(1359.23,1.69),1,Z);
 tex(R`\mathrm{independence}`,1172,683,60,at(1361.07,2.18),1,Z);
 tex(R`P(${B}\mid ${A},${C})=P(${B}\mid ${C})`,827,802,56,at(1375.69,2.31));
 tex(R`\mathrm{if}\ P(${A}\cap ${C})>0`,1397,802,47,at(1374.22,1.2),1,D);
}
function restrict(d:Board){
 const {at,span,tex,text,space,shape,g,bar,line,stroke}=d;
 const focus=at(1393.86,2.78),dim=(1-.76*at(1395.97,1.65))*(1-.8*at(1419.3,.7));
 space(112,128,809,676,1,dim);
 shape(regionA,X,1,dim,.22+.11*span(1383.29,1386.66));
 shape(regionB,Y,1,dim,.22+.11*span(1384.52,1386.88));
 tex(A,320,342,65,1,dim);tex(B,628,596,65,1,dim);
 const cOutline=regionC;
 stroke(cOutline,Z,1,.57,3);
 line(862,136,749,324,W,span(1388.69,1390.1,.37),1,4,true);
 stroke(cOutline,Z,focus,1,7);
 g.poly(regionC,{fill:Z,a:focus*.16});
 tex(C,702,273,62,1,1,Z);
 const part=(pts:Point[],c:string,t:number)=>{
  const mark=at(t,.83);
  g.poly(pts,{fill:c,a:.19*focus+.44*mark});
  stroke([...pts,pts[0]],c,1,mark);
 };
 part(ac,X,1414.72);part(bc,Y,1417.44);
 text('independent',1398,171,at(1385.02),58);
 tex(rule,1398,283,57,at(1385.83,1.43));
 const q=at(1399.92);
 tex(R`P(${meet}\mid ${C})`,1398,437,63,at(1399.95,1.53));
 tex(R`\overset{?}{=}`,1398,545,63,1,q*(1-at(1410.22,.48)));
 tex(R`P(${A}\mid ${C})\,P(${B}\mid ${C})`,1398,649,62,at(1401.57,2.4));
 tex(R`\mathrm{No}`,1398,777,61,at(1429.52,1.17),1,L);
 tex(R`\ne`,1398,545,74,at(1410.75,.86),1,L);
 tex(R`(${A}\cap ${C})\cap(${B}\cap ${C})`,511,614,53,at(1419.74,1.55));
 tex(R`=\varnothing`,511,701,57,at(1421.05,.95));
 bar(1404,351,282,W,span(1438.65,1440.43));
 bar(1404,710,288,Z,span(1441.91,1443.46));
}


const h11='H_{11}',prior=`P(${h11})`;
const firstTen=R`H_1\cap\cdots\cap H_{10}`;
const next=R`P(${h11}\mid ${firstTen})`;
const given=(coin:string,i='')=>R`P(H${i}\mid ${coin})`;
const submodel=(y:number):Point[]=>Array.from({length:113},(_,j)=>{
 const t=2*Math.PI*j/112-Math.PI/2;
 const x=Math.cos(t),z=Math.sin(t),r=(x**6+z**6)**(-1/6);
 return [565+353*x*r,y+175*z*r];
});
function tree(d:Board){
 const {at,span,tex,line,stroke,g}=d;
 const root=at(1519.88,1.4),full=at(1590.8,2.78),link=at(1840.35,1.2);
 stroke([[950,60],[72,60],[72,836],[950,836],[950,60]],D,full,.79,3);
 // The shared first choice is outside both conditionally independent subtrees.
 g.dot(118,448,7,W,root);
 for(const i of [0,1]){
  const y=253+390*i,col=i?Y:X,coin=i?B:A,t=i?1499.07:1470.38;
  const a=at(t,.75),p=i?'0.1':'0.9',q=i?'0.9':'0.1';
  const local=i?span(1580.49,1585.35):span(1542.64,1579.64);
  const evidence=i?span(1722.87,1734.59):span(1736.26,1779.71);
  const emphasis=local+evidence+span(i?1680.47:1666.41,i?1686.03:1678.21);
  const show=a*(1-.42*span(i?1542.8:1580.52,i?1579.71:1585.36));
  const pen=at(i?1501.1:1471.41,i?3.98:3.15);
  const outline=submodel(y);
  g.poly(outline,{fill:col,a:(.063+.11*emphasis)*pen});
  stroke(outline,col,pen,.67+.33*emphasis,4);
  const path=span(i?1679.3:1664.65,i?1686:1678.36);
  line(118,448,240,y,col,root,.72+.28*link,4+4*path+4*link);
  tex('0.5',134,i?571:325,41,at(1522.44,.96),1,col);
  tex(coin,273,y,57,at(t,.67),show);
  const head=span(i?1509.96:1483.93,i?1515.61:1486.34);
  const compare=span(1556.98,1573.63);
  for(const j of [0,1]){
   const v=y+(j?86:-86),pt=at(t+.29,1.32);
   line(313,y,506,v,col,pt,show,4+(!j?4*head:0));
   tex(j?q:p,393,(v+y)/2+(j?35:-35),41,1,at(t+.8,.83)*show);
   tex(j?'T':'H',540,v,45,1,at(t+1.13,.65)*show,col);
   for(const k of [0,1]){
    const z=v+(k?44:-44),beat=at(t+1.08,1.31);
    const point=!i&&!k?span(j?1559.02:1556.63,j?1563.74:1559.15,.54):0;
    line(572,v,762,z,col,beat,show,4+(j===0&&k===0?4*head:0)+4*point);
    tex(k?q:p,666,v+(k?53:-53),41,1,at(t+1.61,.73)*show);
    tex(k?'T':'H',795,z,41,1,at(t+1.99,.67)*show,col);
    if(!i&&!k)line(635,z-30,697,z-30,X,compare,1,4);
    line(828,z,864,z-15,col,at(1626.42,1.36),span(1626.42,1630.33),3);
    line(828,z,864,z+15,col,at(1626.42,1.36),span(1626.42,1630.33),3);
   }
  }
 }
 line(992,183,858,223,X,at(1542.87,.86),span(1542.87,1554.07),5,true);
}
function coins(d:Board){
 const {at,span,tex,text,bar,stroke,line,row}=d;
 const setup=1-at(1468.7,1.5);
 text('Conditioning may affect independence',960,184,1-at(1459.78,1.14),64);
 for(const i of [0,1]){
  const col=i?Y:X,coin=i?B:A,x=633+594*i;
  const spot=at(1452.83+.71*i,.75)*setup;
  stroke(oval(x,428,117,117),col,1,spot,6);
  stroke(oval(x,428,98,98),col,1,.59*spot,3);
  tex(coin,x,428,81,1,spot);
  text(i?'tails':'heads',x,612,at(i?1464.18:1460.45,.8)*setup,51,col);
  tex(R`90\%`,x,737,66,at(1466.48,.84),setup);
 }
 tree(d);
 const early=1-at(1531.9,.86);
 tex(given(A),1304,239,60,at(1469.24,1.57),early);
 tex('=0.9',1600,239,60,at(1470.6,1.15),early,X);
 tex(given(B),1304,633,60,at(1499.91,1.66),early);
 tex('=0.1',1600,633,60,at(1502.1,1.17),early,Y);
 tex(R`P(H_1\cap H_2\mid ${B})`,1429,741,54,at(1508.21,1.84),1-at(1516.5,.91));
 tex(R`= 0.1\cdot0.1`,1429,816,51,at(1514.48,1.31),1-at(1516.55,.91));
 text('conditional model',1431,349,span(1490.03,1497.39),49,D);
 text('equal probability',1436,440,span(1522.91,1531.86),56);
 text('Independent?',1439,437,span(1537.16,1541.68,.87),64);
 const conditional=span(1542.45,1555.4);
 text('Independent?',1430,151,conditional,60);
 tex(R`\mathrm{Yes}`,1431,250,67,at(1586.46,1.78),1-at(1600.56),Z);
 const eq=1-at(1612.89,.95);
 row(1151,393,57,eq,[R`P(H_2\mid ${A},H_1)`,1554.66,2.16],['=',1558.04,.73],['0.9',1558.96,.85]);
 row(1151,509,57,eq,[R`P(H_2\mid ${A},T_1)`,1560.64,1.93],['=',1562.73,.58],['0.9',1563.46,.82]);
 bar(1578,574,54,X,span(1568.18,1572.93));
 tex(R`P(H_2\mid ${B},H_1)=P(H_2\mid ${B},T_1)`,1442,701,46,at(1582.4,2.54),eq);
 text('Independent?',1430,151,span(1601.68,1612.86),60);
 text('ten heads in a row',1425,445,span(1618.16,1623.67),59);
 // The printed event is on the slide. Do not write the value while he waits.
 const lift=at(1655.22,1.88);
 tex(prior,1415-302*lift,429-253*lift,72-13*lift,at(1630.84,1.44));
 text('symmetry',1415,579,span(1646.46,1651.94),51,D);
 tex(half,1415,695,64,at(1650.77,.99),1-at(1655.22));
 tex('=',1259,176,59,at(1657.65,1.1));
 tex(half,1332,176,55,at(1664.38,2.34),1,X);
 tex(R`\cdot`,1384,176,58,at(1671.02,.53));
 tex('0.9',1455,176,59,at(1671.75,1.53),1,X);
 tex('+',1545,176,59,at(1679.01,.8));
 tex(half,1627,176,55,at(1679.92,1.87),1,Y);
 tex(R`\cdot`,1679,176,58,at(1682.62,.52));
 tex('0.1',1750,176,59,at(1683.16,1.57),1,Y);
 tex('=',1259,352,59,at(1685.25,.7));
 tex(half,1332,352,59,at(1686.75,2.33));
 bar(1455,247,55,X,span(1693.07,1700.87));
 bar(1750,247,55,Y,span(1694.67,1700.87));
 bar(1332,426,44,Z,span(1703.78,1706.49));
 tex(next,1374,523,55,at(1710.31,2.45));
 const plausible=1-at(1780.84,1.22);
 const likelihood=(coin:string,c:string,y:number,t:number,s:number,num:string)=>{
  tex(R`P(${firstTen}\mid ${coin})`,1508,y,49,at(t,2.3),plausible,W,'right');
  tex('=',1552,y,50,at(s,.63),plausible);
  tex(R`${num}^{10}`,1671,y,54,at(s+.54,1.42),plausible,c);
 };
 likelihood(B,Y,782,1725.02,1731.66,'0.1');
 likelihood(A,X,669,1737.51,1741.06,'0.9');
 bar(1671,719,78,X,span(1747.95,1752.29)+span(1759.13,1763.82)+span(1768.21,1772.46));
 bar(1671,833,78,Y,span(1750.52,1752.29));
 const accent=at(1785.53,1.74);
 line(1336,588,1606,588,Z,accent);
 tex(R`\approx`,1696,523,56,at(1798.38,1.18));
 tex('0.9',1791,523,58,at(1799.56,2.56));
 bar(1696,581,38,L,span(1802.12,1806.72));
 bar(1332,426,44,Z,span(1814.12,1816.43));
 bar(1791,596,52,Z,span(1817.52,1819.76));
 text('dependent',1419,736,at(1829.29),63,L);
}
export function paint(g:Stage,b:Clock,id:string){
 const board=new Board(g,b);
 const n=Number(id.slice(3,5));
 if(id.startsWith('a3_')){
  if(n<=3)reasons(board);
  else if(n<=8)apart(board);
  else venn(board);
 }else if(n<=3)conditional(board);
 else if(n<=5)restrict(board);
 else coins(board);
}
