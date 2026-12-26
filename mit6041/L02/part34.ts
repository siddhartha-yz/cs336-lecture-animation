import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,cyan:X,gold:G,green:Y,coral:Red,gloss:D,purple:V}=P;
const R=String.raw, tint=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const A=tint("A",X),B=tint("B",G),C=tint("C",V),AB=tint(R`A\cap B`,Y);
const ac=tint("A^c",X),bc=tint("B^c",G),redB=tint("B",Red);
const given=(e:string,c:string)=>R`P(${e}\mid ${c})`;
class Board{
 constructor(readonly g:Stage, readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(t:number,u:number,d=.7)=>this.at(t,d)*(1-this.at(u,d));
 tex=(s:string,x:number,y:number,n=64,p=1,a=1,c:string=W,align:'left'|'right'|'center'='center')=>
   this.g.tex(s,x,y,n,'formula',{a:a*clamp(p*6),write:p,color:c,align});
 text=(s:string,x:number,y:number,n:number,a=1,c:string=W)=>this.g.text(s,x,y,n,'anchor',{a,color:c});
 seg=(x:number,y:number,u:number,v:number,c:string,p=1,a=1,st=4,arrow=false)=>
   this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,st,a*clamp(6*p),arrow,true);
 line=(x:number,y:number,r:number,c:string,t:number,u:number)=>this.seg(x-r,y,x+r,y,c,this.at(t,.52),1-this.at(u,.56),5);
 fill=(x:number,y:number,w:number,h:number,c:string,a:number)=>this.g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{fill:c,a});
 oval=(x:number,y:number,w:number,h:number,c:string,p:number,a=1,power=1)=>{
   if(a*p<=0)return;
   const pts:Point[]=[];
   const arc=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),power);
   for(let j=0;j<=120;j++){
     const v=-1.1-2*Math.PI*p*j/120;
     pts.push([x+w*arc(Math.cos(v)),y+h*arc(Math.sin(v))]);
   }
   this.g.path(pts,c,3.8,a*clamp(6*p),true);
 }
}
function law(d:Board){
 const {g,at,tex,text,seg,line,fill,oval}=d;
 const apart=at(1163.8,2.5),cond=at(1180.55,1.4),resume=at(1209.91,1.5);
 const old=1-at(1161.9,.98), model=1-at(1208.93,.92);
 const x=466,y=440;
 g.path([[108,167],[824,167],[824,713],[108,713],[108,167]],D,3,.86);
 tex(R`\Omega`,161,221,55);
 const shift=apart*(1-resume);
 const r=192-43*shift, off=110+56*shift;
 const z=at(1142.85,1.43)*(1-apart)+resume;
 for(const side of [-1,1]){
   const c=side<0?X:G, cx=x+off*side;
   g.dot(cx,y,r,c,side<0?.21-.14*z:.21+.13*z);
   oval(cx,y,r,r,c,1,side<0?1-.59*z:1);
   tex(side<0?'A':'B',cx+side*44,399,72,1,side<0?1-.42*z:1,c);
 }
 if(off<r){
   const theta=Math.acos(off/r),lens:Point[]=[];
   for(const k of [1,-1])for(let i=0;i<=48;i++){
     const h=(i/24-1)*theta;
     lens.push([x+k*(r*Math.cos(h)-off),y+k*r*Math.sin(h)]);
   }
   g.poly(lens,{fill:Y,a:(.55+.39*z)*clamp((r-off)/20)});
 }
 tex(given(A,B),1335,435,92,1,old);
 line(1335,516,168,G,1142.77,1146.3);
 tex(R`P(\,\cdot\,)`,1075,646,63,at(1147.98,1.46),old);
 seg(1226,646,1398,646,W,at(1151.53,.92),old,4,true);
 tex(given(R`\,\cdot\,`,B),1566,646,63,at(1152.46,1.19),old);
 const cv=cond*model;
 fill(110,480,712,116,V,.26*cv);
 seg(110,480,822,480,V,cond,model,3);seg(110,596,822,596,V,cond,model,3);
 tex('C',144,551,47,cond,model,V);
 const union=R`${A}\cup ${B}`;
 tex(R`${A}\cap ${B}`,1235,206,71,at(1165.12,2.02),model);
 tex(R`=\varnothing`,1437,206,71,at(1167.24,1.0),model);
 tex(R`P(${A}`,1032,380,66,at(1168.98,1.69),model,W,'left');
 tex(R`\cup ${B})`,1187,380,66,at(1170.82,2.22),model,W,'left');
 tex('=',1398,380,66,at(1173.05,.57),model);
 tex('P('+A+')',1524,380,66,at(1173.79,1.76),model);
 tex('+',1647,380,66,at(1175.58,.54),model);
 tex('P('+B+')',1774,380,66,at(1176.19,1.98),model);
 text('Additivity',1376,780,57,at(1196.27,.87)*model,V);
 const a=at(1187.82,1.26);
 tex(given(union,C),1087,585,58,a,model);
 tex('=',1321,585,58,at(1189.02,.42),model);
 tex(given(A,C),1468,585,56,at(1189.38,1.08),model);
 tex('+',1614,585,56,at(1190.4,.38),model);
 tex(given(B,C),1754,585,56,at(1190.82,1.15),model);
 line(1474,639,105,V,1197.44,1199.66);
 tex(given(R`\,\cdot\,`,B),1335,334,95,at(1211.12,1.66));
 text('Probability law',1335,543,67,at(1215.1,1.16),G);
}

// The overhead transparency is a 4 by 4 grid. The two sets are hatched separately;
// the common square keeps both directions of hatching until the shortcut.
function dice(d:Board){
 const {g,at,span,tex,text,seg,line,fill}=d;
 const step=139,x=210,y=120,grid=at(1235.66,1.39);
 const intro=1-at(1235.6,.87);
 tex(given(A,B),960,430,89,1,intro);
 const shortcut=at(1385.55,1.3),restriction=at(1399.17,1.42);
 const replay=span(1445.15,1450.23,1.52),masses=span(1418.54,1444.3,1.1);
 const equal=span(1239.82,1253,1.12);
 for(let i=0;i<=4;i++){
   seg(x+i*step,y,x+i*step,y+4*step,D,grid,.93,3);
   seg(x,y+i*step,x+4*step,y+i*step,D,grid,.93,3);
   if(i===4)break;
   tex(String(i+1),x+(i+.5)*step,719,48,1,grid);
   tex(String(i+1),164,y+(3.5-i)*step,48,1,grid);
 }
 tex(R`${tint('X',X)}=\text{first roll}`,488,798,47,1,grid);
 tex(R`${tint('Y',Y)}=\text{second roll}`,488,66,46,1,grid);
 const cell=(i:number,j:number):Point=>[x+(i-1)*step+5,y+(4-j)*step+5];
 const w=step-10;
 const hatch=(i:number,j:number,p:number,c:string,a:number,reverse=false)=>{
   if(p*a<=0)return;
   const [l,u]=cell(i,j);
   for(let k=1;k<=11;k++){
     const t=k*w/6,start=Math.max(0,t-w),stop=Math.min(t,w);
     const z=(v:number)=>reverse?w-v:v;
     seg(l+start,u+z(t-start),l+stop,u+z(t-stop),c,clamp(11*p-k+1),a,6);
   }
 };
 for(let i=1;i<=4;i++)for(let j=1;j<=4;j++){
   const [l,u]=cell(i,j);
   const inB=Math.min(i,j)===2;
   fill(l,u,w,w,D,.095*grid);
   const light=equal+shortcut*(1-restriction)+replay;
   fill(l,u,w,w,X,.34*light);
   const e=at(1243.67,1.94)*(1-at(1253,.86))+replay;
   tex(R`\tfrac{1}{16}`,l+w/2,u+w/2,52,1,e);
   if(inB){
     const pen=at(i>2?(i===3?1266.06:1267.55):j===2?1264.35:j===4?1273.35:1274.32,i===2&&j>2?.98:1.43);
     fill(l,u,w,w,Red,pen*(.42+.38*restriction)*(1-replay));
     hatch(i,j,pen,Red,(1-restriction)*(i===2&&j===2?1-.08*at(1343.64):1));
     tex(R`\tfrac{1}{5}`,l+w/2,u+w/2,60,1,masses+at(1452.74,1.31));
   }
   if(Math.max(i,j)===2){
     const pen=at(i===1?1342.22:j===2?1343.64:1345.11,1.22);
     const a=1-shortcut;
     fill(l,u,w,w,X,(i===2&&j===2?.11:.5)*pen*a);
     hatch(i,j,pen,X,a,true);
   }
 }
 const [l,u]=cell(1,1);
 fill(l,u,w,w,W,span(1300.75,1385.57,.76)*.92);
 hatch(1,1,at(1300.87,1.9),P.bg,1-shortcut);
 const [ix,iy]=cell(2,2);
 const common=span(1355.24,1367.01,.9)+span(1389.1,1393.2,.89)+span(1422.89,1427.74,.94);
 g.poly([[ix,iy],[ix+w,iy],[ix+w,iy+w],[ix,iy+w]],{line:Y,a:common,st:8});
 const r=at(1277.54,.78);
 seg(829,467,782,467,Red,r,1,4,true);
 tex('B',870,467,56,at(1278.32,.67),1,Red);
 text('Equally likely',1363,338,55,at(1242.2,.68)*(1-at(1254.24,.91)),X);
 tex(R`\frac{1}{16}`,1363,558,83,at(1243.63,1.92),1-at(1254.24,.91));
 const Xy=tint('X',X)+','+tint('Y',Y);
 tex(R`${redB}:\ \min(${Xy})=2`,1370,120,62,at(1256.07,2.35));
 line(1456,177,189,Red,1262.15,1276.2);
 tex(R`M=\max(${Xy})`,1370,259,62,at(1289.24,1.57));
 const detail=1-shortcut;
 tex(given('M=1',redB),1237,393,60,at(1292.74,2.26),detail);
 line(1187,446,83,W,1299.89,1306.88);
 tex('=0',1512,393,64,at(1311.43,.92),detail);
 const move=at(1387.07,1.52),row=561-104*move;
 tex(given('M=2',redB),1060+176*move,row,53+9*move,at(1313.65,2.49));
 line(1017,606,75,X,1339.74,1347);
 tex('=',1263+216*move,row,57,at(1322.37,.54));
 tex('P(M=2',1411,509,50,at(1323.26,2.8),detail);
 tex(R`\cap ${redB})`,1588,509,50,at(1326.69,1.54),detail);
 seg(1313,561,1670,561,W,at(1328.36,.82),detail,3);
 tex('P('+redB+')',1491,612,50,at(1329.52,1.62),detail);
 tex('=',1712,561,52,at(1362.61,.7),detail);
 tex('1/16',1800,509,47,at(1363.52,1.62),detail,Y);
 seg(1744,561,1856,561,W,at(1365.16,.51),detail,3);
 tex('5/16',1800,613,47,at(1372.52,1.68),detail,Red);
 tex('=',1263,749,56,at(1374.7,.54),1-at(1385.37,.87));
 tex(R`\frac15`,1370+218*move,749-292*move,63,at(1375.61,1.58),1,Y);
 text('Equally likely',1378,687,61,span(1395.58,1427.27),Red);
 text('Uniform distribution',1378,687,61,at(1431.41,1.12),G);
}
// Projection, 1488 s: branch lengths are schematic, numbers are conditional.
const root:Point=[86,434],fork:Point[]=[[330,231],[330,637]];
const tip:Point[]=[[506,132],[506,312],[506,544],[506,730]];
function plane(d:Board,x:number,y:number,s:number,a:number){
 const pts:Point[]=[[122,0],[108,-10],[78,-14],[30,-14],[-39,-103],[-56,-103],[-27,-13],[-85,-10],[-109,-39],[-121,-39],[-111,0]];
 const full=pts.concat(pts.slice(1,-1).reverse().map(([u,v]):Point=>[u,-v]));
 d.g.poly(full.map(([u,v])=>[x+u*s,y+v*s]),{fill:X,a});
}
function radar(d:Board){
 const {g,at,span,tex,text,line,seg,oval,fill}=d;
 const intro=1-at(1488.54,1.21);
 tex(given(A,B),960,437,83,1,1-at(1488.32,1.13));
 text('Probability model',960,651,60,span(1475.76,1487.31,1.22),G);
 line(960,505,154,G,1481.07,1484.39);
 const model=at(1495.9,1.38),example=1-at(1515.94,1.36);
 const fly=at(1488.65,1.39),pic=at(1488.98,1.02)*example;
 const px=960+395*model;
 plane(d,px,356,1.26,fly*example);
 const rad=292;
 g.path(Array.from({length:61},(_,i):Point=>[px+rad*Math.sin((i-30)*.035),558-rad*Math.cos((i-30)*.035)-76]),D,3,span(1491.86,1495.64,.9));
 for(const i of [-1,1])seg(px,600,px+i*rad*Math.sin(1.05),482-rad*Math.cos(1.05),D,at(1491.86,.9),1-at(1495.64,.9),3);
 const glyph=(u:number,v:number,a:number)=>{
   const q:Point[]=[];
   for(let i=0;i<=72;i++){
     const h=(i/72-.5)*2.3;
     q.push([u+142*Math.sin(h),v+142*Math.cos(h)]);
   }
   g.path(q,W,8,a);
   seg(u-69,v+49,u,v+142,D,1,a,6);seg(u+69,v+49,u,v+142,D,1,a,6);
   seg(u,v+142,u,v+207,W,1,a,8);seg(u-62,v+207,u+62,v+207,W,1,a,8);
   g.dot(u,v+42,12,G,a);
   g.dot(u,v-181,14,G,at(1528.05,.89)*a);
 };
 const radarIcon=span(1517.13,1537.69,1.15);
 glyph(1370,379,radarIcon);
 tex(R`${B}:\ \text{blip}`,1370,113,56,at(1528.47,1.09),radarIcon);
 const explain=span(1539.62,1613.46,1.09);
 const lower=at(1580.53,1.64);
 const active=explain*(1-lower);
 const likelihood=[.99,.01,.1,.9];
 const times=[1525.84,1533.57,1590.03,1606.75],values=[1530.79,1535.94,1605.65,1607.69];
 const yes=span(1648.17,1653.61)+span(1691.68,1696.45)+span(1717.98,1721.47)+span(1788.92,1792.17)+span(1812.82,1815.04)+span(1818.44,1819.85,.5)+span(1952.4,1956.96)+span(1969.21,1971.52);
 const no=span(1722.95,1727.29)+span(1742.14,1754.49)+span(1792.4,1797.31)+span(1815.03,1817.33)+span(1819.94,1821.48,.5)+span(1938.03,1948.82)+span(1962.38,1968.76);
 const correct=span(1888.71,1893.98),correct2=span(1894.13,1898.28);
 const paths=[yes,no];
 const show=1-at(1978.56,1.07);
 const mark=at(1615.48,.92)*(1-at(1619.76,.92));
 const overview=span(1619.85,1624.02);
 const post=at(1776.19,1.51);
 g.dot(...root,10,W,model*show);
 const tiny=1-.36*post;
 for(let k=0;k<2;k++){
   const upper=k===0,t=upper?1495.55:1496.91;
   const [u,v]=fork[k],c=upper?X:D;
   const level=paths[k],alive=(1-.5*(upper?explain*lower:active));
   const entry=at(t,1.15);
   seg(...root,u,v,c,entry,show*alive,5);
   seg(...root,u,v,upper?Y:Red,at(t,1.15),show*level,8);
   g.dot(u,v,12,c,show*entry);
   const name=upper?A:ac,pr=upper?'0.05':'0.95';
   const y=upper?237:649;
   tex(pr,166,y,53,at(upper?1501.44:1505.18,1.12),show*alive,c);
   seg(100,y+41,232,y+41,G,mark,show,4);
   tex(name,316,upper?171:722,61,at(upper?1512.34:1582.33,1.52),show);
   const onset=upper?1538.63:1585.44;
   oval(623,upper?227:636,385,172,X,at(onset,2.76),show*(1-.78*at(1623.51,1.61)),.55);
   for(let j=0;j<2;j++){
     const i=2*k+j,[l,h]=tip[i],p=at(times[i],1.3);
     const attention=upper?(j?span(1569.04,1571.38):span(1566.31,1568.47)+correct):j?correct2:span(1601.47,1606.4);
     const trace=j===1?0:level*(i===0?(1-span(1691.5,1693.59,.45)):1);
     const light=clamp(attention+trace+overview);
     const color=j?D:G;
     const alpha=show*alive*(j?tiny+(1-tiny)*light:1);
     seg(u,v,l,h,color,p,alpha,5);
     seg(u,v,l,h,upper?Y:Red,p,light*show,8);
     g.dot(l,h,9,color,p*alpha);
     tex(given(j?bc:B,name),655,h,46,at(times[i]+.37,1.52),alpha);
     tex('='+likelihood[i].toFixed(2),873,h,45,at(values[i],1.15),alpha,color);
     seg(557,h+43,951,h+43,upper?Y:Red,light,show,4);
     if(j===0){
       const star=at(i===0?1648.92:1716.05,1.28);
       tex(R`\ast`,l,h-39,52,star,show,i===0?Y:Red);
     }
   }
 }
 const note=span(1541.8,1578.91,1.05);
 text('Probability model',1411,229,62,note);
 tex(R`\text{Given }${A}`,1411,399,64,at(1552.73,1.72),note);
 tex('0.99+0.01',1322,598,61,at(1575.05,1.15),note);
 tex('=1',1582,598,61,at(1576.22,.79),note,Y);
 const announce=1-at(1623.75,1.41);
 seg(951,543,1121,432,Red,at(1589.45,1.22),announce,4);
 tex(R`\text{false}`,1230,414,60,at(1590.72,1.65),announce,Red);
 tex(R`\text{alarm}`,1391,414,60,at(1592.39,2.03),announce,Red);
 tex('P('+ac+')=0.95',1408,237,60,at(1595.09,1.83),announce);
 tex(given(B,ac)+'=0.10',1408,591,59,at(1605.78,1.76),announce);
 const source=span(1624.24,1639.48,1.07);
 text('Conditional probabilities',1427,313,60,source,G);
 seg(1427,390,1427,503,W,at(1630.33,1.24),source,4,true);
 text('Ordinary probabilities',1427,582,60,at(1631.46,1.04)*source);
 // The original page remains in place during all three calculations.
 const keep=1-at(1936.94,1.18),probs=1-at(1978.41,1.05);
 tex('P('+AB+')',1215,129,58,at(1641.49,2.43),keep);
 line(1215,179,144,Y,1644.95,1656.45);
 tex('=',1393,129,56,at(1657.63,.45),keep);
 tex('P('+A+')',1496,129,56,at(1658.15,1.78),keep);
 tex(given(B,A),1709,129,56,at(1660.05,2.7),keep);
 tex('=',1159,235,53,at(1663.36,.59),keep);
 tex('0.05',1261,235,55,at(1664.01,2.14),keep,X);
 tex(R`\times`,1361,235,53,at(1666.24,.59),keep);
 tex('0.99',1462,235,55,at(1666.94,2.31),keep,G);
 tex('=',1566,235,53,at(1670.72,.64),keep);
 tex('0.0495',1700,235,56,at(1673.01,2.62),keep,Y);
 line(1700,284,99,Y,1737.37,1740.62);
 line(1700,284,99,Y,1836.31,1839.12);
 const bottom=at(1755.64,1.26);
 tex('P('+B+')',1163,402,59,at(1701.02,1.88),keep);
 line(1163,455,82,G,1703.61,1712.11);
 const ord=at(1714.14,1.35);
 tex('=',1297,402,55,ord,keep);
 tex('P('+AB+')',1460,402,50,at(1714.48,1.68),keep);
 tex('+',1610,402,49,at(1720.77,.68),keep);
 tex('P('+ac+R`\cap ${B})`,1750,402,47,at(1722.91,2.26),keep);
 line(1460,449,117,Y,1736.93,1740.43);
 line(1750,449,105,Red,1741.06,1754.22);
 tex('=',1102,512,48,bottom,keep);
 tex('0.05',1190,512,48,at(1756.98,1.8),keep,X);
 tex(R`\times0.99`,1343,512,48,at(1758.81,2.13),keep,G);
 tex('+',1466,512,48,at(1761.04,.52),keep);
 tex('0.95',1553,512,48,at(1761.73,1.66),keep,X);
 tex(R`\times0.1`,1689,512,48,at(1763.46,2.24),keep,G);
 tex('=',1102,606,51,at(1766.23,.6),keep);
 tex('0.1445',1240,606,55,at(1767.36,2.56),keep,G);
 line(1240,653,116,G,1839.66,1842.69);
 const yy=761-618*at(1938.18,1.68);
 tex(given(A,B),1177,yy,57,at(1778.12,2.47),probs);
 tex('=',1339,yy,55,at(1824.25,.55),probs);
 tex(R`P(${A}`,1441,yy-54,49,at(1825.04,1.43),probs);
 tex(R`\cap ${B})`,1550,yy-54,49,at(1826.53,1.92),probs);
 seg(1381,yy,1633,yy,W,at(1828.69,.63),probs,3);
 tex('P('+B+')',1507,yy+49,49,at(1829.47,2.22),probs);
 tex(R`\approx`,1681,yy,54,at(1847.63,.75),probs);
 tex('0.34',1786,yy,61,at(1848.98,1.93),probs,Y);
 line(1786,816,66,Y,1863.37,1866.05);
 line(1177,817,106,G,1872.96,1878.74);
 line(1177,817,106,G,1903.97,1913.24);
 line(1786,816,66,Y,1916.63,1921.76);
 // Compare masses on the same scale. No new data, only the two products above.
 for(let i=0;i<2;i++){
   const c=i?Red:Y,h=i?350:635,begin=i?1944.57:1950.92;
   const joint=i?R`${ac}\cap ${B}`:AB;
   const value=i?.95*.10:.05*.99;
   tex('P('+joint+')',1235,h,54,at(begin,1.28),probs);
   tex(R`\approx ${i?'10':'5'}\%`,1536,h,54,at(begin+1.47,1.02),probs,c);
   fill(1104,h+68,730*value/.095*at(begin+1.44,1.26),48,c,probs*at(begin+1.44,.32));
 }
 const analog=at(1981.87,1.4);
 text("Doctors",755+205*at(1979.79,1.38),433-325*at(1979.79,1.38),57,at(1978.96,1.03)*(1-at(1986.71)));
 text('Test',1275,233,71,analog,G);
 text('Disease',641,233,71,at(1986.19,1.27),X);
 tex('A',641,369,90,at(1986.41,1.38),1,X);
 tex('B',1275,369,90,at(1985.15,1.53),1,G);
 text('Positive',1275,485,53,at(1985.24,.95),G);
 tex(given(A,B),960,683,78,at(1988.02,2.34));
 text('Eradicated',641,485,53,at(1993.47,1.23),X);
 line(960,752,151,G,1996.03,2001.81);
}
export function paint(g:Stage,b:Clock,id:string):void{
 const d=new Board(g,b);
 if(id.startsWith('a3_')){if(id.slice(3,5)<='03')law(d);else dice(d);}
 else radar(d);
}
