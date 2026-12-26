import {Stage,Clock,PALETTE as P,PAPER_INK as Ink,onAt,mix,clamp,ease,phaseSwap,type Point} from '../../studio/core';

type Brush = (t:number,d?:number)=>number;
const R=String.raw;
const {cyan:A,green:B,gold:C,white:K,gloss:D}=P;
const dye=(c:string,v:string)=>R`\textcolor{${c}}{${v}}`;
const X=dye(A,'X'),Y=dye(B,'Y'),W=dye(C,'W'),x=dye(A,'x'),y=dye(B,'y'),w=dye(C,'w');
const fx=dye(A,'f_X(x)'),fy=dye(B,'f_Y(y)'),px=dye(A,'p_X(x)'),py=dye(B,'p_Y(y)'),pw=dye(C,'p_W(w)');
const slope=dye(C,R`g'(${x})`);
function eq(g:Stage,t:string,u:number,v:number,n=58,a=1,color:string=K,align:'center'|'left'|'right'='center',write=1) {
 g.tex(t,u,v,n,'formula',{color,align,write,a});
}
function pen(g:Stage,t:string,u:number,v:number,n:number,f:number,a=1,color:string=K,align:'center'|'left'|'right'='center'){
 eq(g,t,u,v,n,a*clamp(f*5),color,align,f);
}
function line(g:Stage,p:Point,q:Point,c:string,progress=1,a=1,st=4,arrow=false,dash=false){
 if(progress>0)g.line([p[0],p[1],mix(p[0],q[0],progress),mix(p[1],q[1],progress)],c,st,a*clamp(progress*5),arrow,true,dash);
}
function trace(g:Stage,fn:(t:number)=>Point,c:string,a=1,lo=0,hi=1,st=6){
 if(a>0&&hi>lo)g.path(Array.from({length:181},(_,i)=>fn(mix(lo,hi,i/180))),c,st,a,true);
}
function guide(g:Stage,u:number,v:number,r:number,a:number,c:string=C){
 line(g,[u-r,v],[u+r,v],c,a,1,4);
}

function cube(g:Stage,at:Brush){
 const axes=at(1085.48,1.9),graph=at(1096.12,2.16),t=.68;
 const a=144,h=709,dx=598,dy=516;
 const u=a+t*dx,v=h-dy*t**3;
 const inX=at(1110.84,1.6),inY=at(1112.54,1.48),forward=at(1127.62,2.78),back=at(1134.44,2.88);
 line(g,[a-45,h],[801,h],D,axes,1,3,true);
 line(g,[a,h+40],[a,130],D,axes,1,3,true);
 eq(g,'x',841,h,52,axes,A);eq(g,'y',a,85,52,axes,B);
 trace(g,q=>[a+q*dx,h-dy*q*q*q],B,1,0,graph);
 pen(g,R`${Y}=${X}^3`,446,112,72,at(1094.05,2.74));
 pen(g,R`g(${x})`,1062,108,68,at(1099.2,2.42));
 pen(g,R`=${x}^3`,1210,108,68,at(1102.15,2.72));
 pen(g,R`= ${y}`,1347,108,68,at(1106.7,2.72));
 pen(g,R`${x}=`,1591,108,68,at(1116.25,2.05));
 pen(g,R`${y}^{1/3}`,1727,108,68,at(1118.66,2.76));
 line(g,[u,h],[u,v],A,inX,1,3,false,true);
 line(g,[u,v],[a,v],B,inY,1,3,false,true);
 g.dot(u,v,9,C,inX);
 eq(g,'x',u,h+51,48,inX,A);eq(g,'y',a-47,v,48,inY,B);
 function project(frac:number){
  const q=clamp(frac*2),r=clamp(frac*2-1);
  g.dot(u-r*(u-a),mix(h,v,q),10,C,ease(12*frac)*ease(12*(1-frac)));
 }
 project(forward);project(1-back);
 const inv=at(1121.85,1.15)*(1-at(1126.42))+at(1133)*(1-at(1139.5))+at(1177.6,3.36);
 guide(g,1656,174,119,inv);
 guide(g,1147,174,136,at(1126.8)*(1-at(1132.2)));
 pen(g,fx,1186,278,67,at(1142.59,2.73),1,K,'right');
 pen(g,R`=\,${fy}`,1218,278,67,at(1147.35,2.71),1,K,'left');
 const tang=at(1149.56,2.93);line(g,[u-112,v+112*dy*3*t*t/dx],[u+112,v-112*dy*3*t*t/dx],C,tang,1,5);
 // Same glyph anchors as the joined expression; the dot precedes the pause.
 pen(g,R`\cdot`,1517,278+.18095*67,67,at(1150.12,.32),1,K,'left');
 pen(g,dye(C,'3x^2'),1517+.445*67,278,67,at(1156.16,2.47),1,K,'left');
 pen(g,fy,1186,470,67,at(1162.16,2.73),1,K,'right');
 pen(g,R`=`,1218,470,67,at(1165.32,.9),1,K,'left');
 pen(g,R`\frac{${fx}}{${dye(C,'3x^2')}}`,1328,470,64,at(1167.68,2.73),1,K,'left');
 pen(g,R`=`,1218,716,67,at(1181.3,.58),1,K,'left');
 pen(g,dye(A,'f_X(y^{1/3})'),1310,716,62,at(1183.21,2.77),1,K,'left');
 pen(g,R`\cdot`,1603,716,62,at(1188.16,.5));
 pen(g,'1',1701,675,59,at(1189.6,1.11));
 line(g,[1621,716],[1781,716],K,at(1190.64,1.12),1,3.6);
 pen(g,'3y^{2/3}',1701,769,57,at(1191.85,2.75),1,C);
 guide(g,1494,830,252,at(1197.4,2.53)*(1-at(1215.8)),B);
 guide(g,1697,831,102,at(1221.85,2.38),C);
}

// Use one monotone correspondence for both drawings: the horizontal measure
// assigned to a y interval by the left plot is its exact area at right.
const peakWidth=.183, b0=.052, mass=(1-b0*(2+2*peakWidth))/2;
function quant(v:number){return Math.max(-1,Math.min(1,v/peakWidth));}
function smooth(v:number){const t=quant(v);return .5+.75*t-.25*t*t*t;}
function coord(v:number){return (v+peakWidth)*b0+mass*(smooth(v)+smooth(v-2));}
function dens(v:number){return b0+mass*.75/peakWidth*(2-quant(v)**2-quant(v-2)**2);}
const high=2+peakWidth,low=-peakWidth;
function sigmoid(g:Stage,at:Brush){
 const x0=170,wid=613,h=640,step=184,place=(v:number):Point=>[x0+wid*coord(v),h-step*(v-low)];
 const remind=1-at(1249.11,1.53);
 eq(g,R`${fx}=${fy}\cdot${slope}`,1450,275,64,remind);
 guide(g,1682,337,90,remind);
 const gx=at(1232.66,1.65),gy=at(1234.58,1.42),name=at(1236.15,1.58);
 const ax=at(1250.86,1.7),ay=at(1252.61,1.86),marked=at(1287.2,2.15);
 const L=1110,wide=605,dy=409,z=684,placeY=(v:number):Point=>[L+wide*(v-low)/(high-low),z-dy*dens(v)/dens(0)];
 const traceG=(a:number,t:number,u:number,col:string,st=6)=>trace(g,v=>place(v),col,a,t,u,st);
 line(g,[x0-38,h],[864,h],D,gx,1,3,true);
 line(g,[x0,h+31],[x0,139],D,gy,1,3,true);
 eq(g,'x',906,h,52,gx,A);
 pen(g,'g(x)',x0,86,55,name,1,B);
 const prog=mix(low,peakWidth,at(1240.62,2.96))+(2-2*peakWidth)*at(1243.55,1.72)+2*peakWidth*at(1245.32,3.12);
 traceG(1,low,prog,B);
 line(g,[L-42,z],[1801,z],D,ax,1,3,true);
 line(g,[L,z+22],[L,152],D,ay,1,3,true);
 pen(g,'y',1838,z,53,at(1259.57,1),1,B);
 pen(g,'f_Y(y)',L,100,56,at(1267.11,2.77),1,B);
 const unit=at(1256.93,2.85);
 const ux=x0+wid*unit;
 g.poly([[x0,818],[ux,818],[ux,763],[x0,763]],{fill:A,fillAlpha:.16,a:unit});
 g.path([[x0,818],[x0,763],[ux,763],[ux,818]],A,4,unit);
 eq(g,'f_X',111,788,50,unit,A);
 line(g,[x0-36,818],[858,818],D,unit,1,2,true);
 const left=at(1279.52,1.52)*(1-at(1286.8)),right=at(1290.7,2.24)*(1-at(1297.22));
 const middle=at(1298.9,1.91)*(1-at(1304.16));
 const l=left+at(1356.51,1.02)*(1-at(1395.02));
 const r=right+at(1358.03,1.07)*(1-at(1395.02));
 const mid=middle+at(1320.4,1.17)*(1-at(1324.94))+at(1374.7,1)*(1-at(1377.19));
 const upper=place(2)[1],lower=place(0)[1];
 for(const [s,t,u] of [[low,peakWidth,l],[2-peakWidth,high,r],[peakWidth,2-peakWidth,mid]]){
  const [lpx]=place(s),[rpx]=place(t);
  traceG(u,s,t,C,8);
  line(g,[lpx,h+6],[rpx,h+6],C,u,1,10);
  g.poly([[lpx,818],[rpx,818],[rpx,763],[lpx,763]],{fill:C,fillAlpha:.55,a:u});
 }
 line(g,[x0,upper],[place(2)[0],upper],C,marked,.65,2.3,false,true);
 eq(g,'2',x0-47,upper,44,marked,C);
 eq(g,'0',x0-47,lower,44,at(1311.85),C);
 for(const v of [0,2]){
  const t=placeY(v)[0],vis=v===0?at(1311.66):at(1340.22);
  eq(g,String(v),t,z+48,48,vis,B);
  line(g,[t,z-8],[t,z+8],B,vis,1,3);
 }
 const a1=at(1313.62,2.78),a2=at(1326.35,4.72),a3=at(1341.6,3.23);
 const end=low+2*peakWidth*a1+(2-2*peakWidth)*a2+2*peakWidth*a3;
 function shade(left:number,right:number,col:string,alpha:number){
  if(alpha<=0||right<=left)return;
  const pts:Point[]=Array.from({length:101},(_,i)=>placeY(mix(left,right,i/100)));
  g.poly([[pts[0][0],z],...pts,[pts[100][0],z]],{fill:col,a:alpha,fillAlpha:.48});
 }
 shade(low,end,B,a1*.45);
 shade(low,peakWidth,C,at(1371.43,1.15)*(1-at(1396)));
 shade(2-peakWidth,high,C,at(1372.56,1.14)*(1-at(1396)));
 shade(peakWidth,2-peakWidth,C,mid*at(1332.41));
 trace(g,placeY,B,1,low,end,5);
 pen(g,R`${fy}\propto \frac{1}{${slope}}`,1494,122,55,at(1394.46,2.74));
}
function signs(g:Stage,at:Brush){
 const inc=at(1428,1.15),dec=at(1430.24,1.86);
 const old=1-at(1430.32,1.7);
 const a=151,h=711,wid=625,step=448;
 const graph=(q:number,r:number):Point=>[a+q*wid,h-step*(.09+.84*mix(q*q,1-q*q,r))];
 line(g,[a-52,h],[845,h],D,1,1,3,true);
 line(g,[a,h+47],[a,193],D,1,1,3,true);
 eq(g,'x',884,h,55,1,A);eq(g,'g(x)',a,135,52,1,B);
 trace(g,u=>graph(u,0),B,old);trace(g,u=>graph(u,1),B,dec);
 const pair=at(1419.54,1.24),u=.626;
 for(const [j,alpha] of [[0,old],[1,dec]]){
  const pt=graph(u,j),show=alpha*pair;
  line(g,[pt[0],h],pt,A,pair,alpha,3,false,true);
  line(g,pt,[a,pt[1]],B,at(1422.62,1.32),alpha,3,false,true);
  eq(g,'y',a-44,pt[1],48,show*at(1423),B);g.dot(...pt,10,C,show);
  const len=119,m=(j?1:-1)*1.68*u*step/wid;
  line(g,[pt[0]-len,pt[1]-len*m],[pt[0]+len,pt[1]+len*m],C,j?at(1431.5,1.5):inc,alpha,5);
 }
 eq(g,'x',graph(u,0)[0],h+47,48,pair,A);
 eq(g,R`${y}=g(${x})`,1397,106,66);
 eq(g,"g'(x)>0",1054,284,49,inc,C);
 eq(g,R`${fx}=${fy}\cdot${slope}`,1510,284,60);
 guide(g,1739,343,86,at(1402.85,.93)*(1-at(1406.88)));
 pen(g,R`${fy}=\frac{${fx}}{${slope}}`,1491,502,67,at(1404.33,2.73));

 eq(g,"g'(x)>0",468,126,54,inc*(1-at(1430.24,.95)),C);
 eq(g,R`g'(x)<0`,468,126,54,at(1431.75),C);
 eq(g,"g'(x)<0",1054,736,49,at(1433.78),C);
 pen(g,R`${fy}=\frac{${fx}}{\lvert${slope}\rvert}`,1485,736,67,at(1437.38,2.76));
}
function plate(g:Stage,at:Brush){
 const a=at(1442.56,1.47);
 g.paper([120,67,1680,778],a);
 g.text('A general formula',195,143,62,'anchor',{a,color:Ink.carbon,align:'left'});
 eq(g,'Y=g(X)',1539,143,57,a,Ink.prussian);
 g.booktabsRule(192,204,1732,Ink.carbon,{a,t:at(1444.12,1.16)});
 for(let j=0;j<2;j++){
  const base=235+j*549,alpha=at(1445.15+j*2.59,2.05);
  const draw=(u:number):Point=>[base+u*364,639-264*(.05+.91*(j?1-u*u:u*u))];
  g.inkLine([base-26,645,base+423,645],Ink.sepia,{a:alpha,arrow:true});
  g.inkLine([base,675,base,301],Ink.sepia,{a:alpha,arrow:true});
  trace(g,draw,Ink.emerald,alpha,0,alpha,5);
  const pt=draw(.665),m=(j?1:-1)*.878;
  line(g,[pt[0]-77,pt[1]-m*77],[pt[0]+77,pt[1]+m*77],Ink.ochre,at(1447.1+j*2.59),1,4);
  eq(g,j?R`g'(x)<0`:R`g'(x)>0`,base+180,751,54,alpha,Ink.ochre);
 }
 eq(g,R`y=g(x)`,1485,343,56,at(1450.47),Ink.prussian);
 pen(g,R`f_Y(y)=\frac{f_X(x)}{\lvert g'(x)\rvert}`,1485,543,63,at(1452.1,2.75),1,Ink.carbon);
}


const event=R`P(${X}+${Y}=${w})`, pxj=R`P(${X}=${x})`,pyj=R`P(${Y}=${w}-${x})`;
const arg=dye(B,'p_Y(w-x)'),kernel=R`\sum_x ${px}\,${arg}`,result=R`${pw}=${kernel}`;
function diagonal(g:Stage,at:Brush){
 // The four atoms on the instructor's w=3 transparency, not the later cut-out PMFs.
 const a=175,h=702,d=148,vis=at(1482.9,1.85);
 const sub=at(1498.58,1),generic=at(1518.43,1.92);
 eq(g,R`${X},\;${Y}`,523,115,77,at(1465.38,1.41));
 g.text('independent',524,213,51,'anchor',{color:D,a:at(1473.57,1.2)});
 pen(g,R`${W}=${X}+${Y}`,1320,103,75,at(1477.64,1.87));
 line(g,[a-41,h],[789,h],D,vis,1,3,true);
 line(g,[a,h+42],[a,123],D,vis,1,3,true);
 eq(g,'x',829,h,53,vis,A);eq(g,'y',a,76,53,vis,B);
 for(let k=0;k<=3;k++){
  const pos=a+d*k,level=h-d*k;
  for(let j=0;j<=3;j++)g.dot(pos,h-d*j,5,P.gloss,vis*.39);
  eq(g,String(k),pos,h+51,40,vis,A);
  if(k>0)eq(g,String(k),a-48,level,40,vis,B);
 }
 const question=1-at(1518.43,1);
 pen(g,event,1042,278,62,at(1490.68,2.73),1,K,'left');
 pen(g,R`${w}=3`,1320,443,66,sub,question);
 const points=at(1514.83,2.54);
 line(g,[a-39,h-3*d-39],[a+3*d+39,h+39],C,points,.92,3);
 const point=at(1531.36)*(1-at(1552.86))+at(1561.42)*(1-at(1575.74));
 const traceX=at(1533.7,1.62)*(1-at(1552.86))+at(1561.42)*(1-at(1575.74));
 const traceY=at(1536.93,1.87)*(1-at(1552.86))+at(1565.91)*(1-at(1575.74));
 line(g,[a+2*d,h],[a+2*d,h-d],A,traceX,1,3,false,true);
 line(g,[a,h-d],[a+2*d,h-d],B,traceY,1,3,false,true);
 for(let k=0;k<4;k++){
  const px=a+k*d,py=h-(3-k)*d,p=at(1508.33+.86*k,1.08);
  g.dot(px,py,11+(k===2?5*point:0),C,p);
  eq(g,R`(${dye(A,String(k))},${dye(B,String(3-k))})`,px+81,py-40,46,p);
 }
 const combo=at(1544.81,2.38)*(1-at(1549.97,.78));
 const spec=at(1561.49)*(1-at(1575.94));
 pen(g,R`${pw}=`,1017,278,62,generic,1,K,'right');
 pen(g,R`(${x},\,${w}-${x})`,1303,458,63,combo);
 pen(g,R`=\sum_x P(${X}=${x},\,${Y}=${w}-${x})`,1323,442,58,at(1553.29,2.76));
 pen(g,R`P(${X}=2)`,1174,634,61,at(1561.41,1.26),spec);
 pen(g,R`\cdot\, P(${Y}=1)`,1480,634,61,at(1564.12,2.74),spec);
 guide(g,525,245,146,at(1573.37,1.19)*(1-at(1576.63)),C);
 pen(g,R`=\sum_x`,971,610,56,at(1576.89,1.14),1,K,'left');
 pen(g,pxj,1134,604,56,at(1578.11,2.06),1,K,'left');
 pen(g,pyj,1392,604,56,at(1580.44,2.69),1,K,'left');
 pen(g,R`= ${kernel}`,1254,790,58,at(1588.17,2.72));

}
function operation(g:Stage,at:Brush){
 eq(g,result,960,148,74);
 g.text('Convolution',960,319,56,'anchor',{color:C,a:1});
 const left=at(1597.52,1.51),right=at(1599.67,1.56),out=at(1604.87,1.93);
 eq(g,'p_X',415,576,86,left,A);
 eq(g,'p_Y',792,576,86,right,B);
 eq(g,'*',600,576,78,out);
 line(g,[980,576],[1272,576],D,out,1,4,true);
 eq(g,'p_W',1496,576,86,out,C);
 guide(g,603,696,299,at(1610.78,1.26)*(1-at(1614.27)),B);
 guide(g,1496,695,109,at(1614.07,1.3)*(1-at(1617.3)));
}


function pmfs(g:Stage,at:Brush,replay:boolean){
 // One horizontal scale for both strips. A quarter turn of the lower one
 // makes it edge-on; the second quarter turn reverses the abscissae.
 const center=replay?1:at(1696.42,3.99),flip=replay?at(1864.68,1.53):at(1705.32,2.12);
 const slide=replay?at(1871.11,2.27):at(1765.76,3.58);
 const Xvis=replay?at(1859.17,1):at(1639.62,3.09),Yvis=replay?at(1860.77,1.77):at(1643.41,2.25);
 const initial=replay?0:at(1660.7,1.12)*(1-at(1744.04));
 const zero=replay?0:at(1739.35,2.7)*(1-at(1744.04));
 const offset=replay?0:at(1783.35,1.2)*(1-at(1794.23));
 const v0=mix(422,899,center),step=mix(232,154,center);
 const top=(j:number)=>v0+j*step;
 const v1=top(5*slide),angle=Math.PI*flip;
 const z=(j:number)=>1/(1+.092*j*Math.sin(angle));
 const bottom=(j:number)=>v1+j*step*Math.cos(angle)*z(j);
 const alpha=1-ease((Math.sin(angle)-.2)/.63);
 const [front,back]=phaseSwap(flip);
 const tx=431,ty=764,level=(j:number)=>ty-54*(1-z(j));
 const hx=112,hy=(j:number)=>j===2?185:j===4?92.5:0;
 eq(g,result,960,100,59);
 // Original top margin annotation starts in the teacher's pause, before the flip.
 pen(g,R`${w}=0`,384,228,59,initial);
 pen(g,R`\sum_x`,632,223,53,at(1662.24,1.72),initial);
 pen(g,px,820,221,60,at(1664.36,1.75),initial);
 pen(g,dye(B,'p_Y(-x)'),1111,221,60,at(1667.49,2.76),initial);
 pen(g,R`${dye(C,'p_W(0)')}=0`,1550,221,60,zero);
 guide(g,821,271,94,at(1674.2,1.28)*(1-at(1676.29)),A);
 guide(g,1110,273,123,at(1677.39,2.41)*(1-at(1684.7)),B);
 guide(g,1090,164,161,at(1754.47,1.8)*(1-at(1762.32)),B);
 const xv=at(1630.18,2.01),yv=at(1632.24,2.68);
 line(g,[top(-.24),tx],[top(5.53),tx],D,xv,1,2.9,true);
 eq(g,'p_X(x)',156,367,54,xv,A);
 eq(g,'x',top(5.92),tx,48,xv,A);
 line(g,[bottom(-.16),level(-.16)],[bottom(4.77),level(4.77)],D,yv,1,2.9,true);
 eq(g,'p_Y(y)',156,610,54,yv,B);
 eq(g,'y',bottom(5.15),level(5.15),49,alpha*yv,B);
 for(let i=0;i<=5;i++){
  const x=top(i);
  line(g,[x,tx-9],[x,tx+9],D,1,xv,3);
  eq(g,String(i),x,tx+50,44,xv,A);
  if(i>0&&i<5){
   const t=clamp(Xvis*2.35-.45*(i-1));
   line(g,[x,tx],[x,tx-hx],A,t,1,7);
   g.dot(x,tx-hx*t,9,A,t);
  }
 }
 eq(g,R`\tfrac14`,top(.28),tx-hx,53,Xvis,A);
 for(let j=0;j<=4;j++){
  const x=bottom(j),lower=level(j);
  line(g,[x,lower-9],[x,lower+9],D,1,yv*alpha,3);
  eq(g,String(j),x,lower+50,44,yv*alpha,B);
  if(j!==2&&j!==4)continue;
  const hh=hy(j)*z(j),t=clamp(Yvis*1.55-.275*(j-2)),depth=.36+.64*alpha;
  line(g,[x,lower],[x,lower-hh],B,t,depth,7);
  g.dot(x,lower-hh*t,9,B,t*depth);
  eq(g,j===2?R`\tfrac23`:R`\tfrac13`,x+(front-back)*47,lower-hh+8,51,alpha*t,B);
 }
 // A cut and turn of the actual support, not a new pair of example PMFs.
 if(!replay){
  line(g,[266,523],[1654,523],D,at(1696.14,2.68),1-at(1699.06),2.5,false,true);
  line(g,[v0,tx+85],[v0,ty-18],C,at(1701.55,1.95),1-at(1708.6),3,false,true);
  guide(g,bottom(2),ty+92,42,at(1710.08,1.12)*(1-at(1713.05)),B);
  for(let j=1;j<=4;j++){
   const a=(at(1719.39+(j-1)*1.16,.78)-at(1721.59+(j-1)*1.16,.78));
   line(g,[top(j),tx+85],[top(j),ty-9],C,a,1,3,false,true);
  }
  const distinct=at(1727.76,2.45)*(1-at(1735.34));
  line(g,[top(-4),ty+92],[top(-2),ty+92],B,distinct,1,6);
  line(g,[top(1),tx+89],[top(4),tx+89],A,distinct,1,6);
  line(g,[top(4),tx+77],[top(4),ty-13],C,at(1775.16,2.55),1-at(1780.67),3,true);
  pen(g,R`${w}=5`,960,223,64,offset);
  const origin=at(1785.58,1.35)*(1-at(1793.1));
  line(g,[v1,tx+77],[v1,ty-23],C,origin,1,3,false,true);
  line(g,[v0,ty],[v0+5*step,ty],C,at(1789.8,2.1),1-at(1793.56),4,true);
 }
 const h1=replay?0:at(1804.88,.91)*(1-at(1813.65,.79));
 const h2=replay?0:at(1807.84,.95)*(1-at(1813.65,.79));
 pen(g,dye(A,'p_X(3)'),754,223,61,h1);
 pen(g,R`\cdot\,${dye(B,'p_Y(2)')}`,1034,223,61,h2);
 pen(g,R`${dye(C,'3+2=5')}`,1440,223,55,at(1809.49,1.81),h2);
 if(h1>0)line(g,[top(3),tx],[top(3),tx-hx],C,h1,1,6);
 if(h2>0)line(g,[top(3),ty],[top(3),ty-hy(2)],C,h2,1,6);
 const prodStart=[1829.53,1834.28,1836.1,1838.51];
 const pairs=[1821.3,1822.44,1823.48,1824.55];
 const plus=replay?at(1880.37,1.0):at(1844.2,1.35);
 const all=replay?at(1877.12,1.32):at(1814.23,2.88);
 for(let j=1;j<=4;j++){
  const u=top(j),value=hy(5-j);
  const show=replay?all:at(1813.82+j*.72,.7);
  const row=replay?0:at(pairs[j-1],.52)*(1-at(pairs[j-1]+1.04,.62));
  const prod=replay?at(1877.2+j*.39,.52):at(prodStart[j-1],1.37);
  const hi=row+(prod*(1-at(prodStart[j-1]+1.8,.96)))*(replay?0:1);
  line(g,[u,tx+84],[u,ty-value-21],C,show,.47+.53*hi,3,false,true);
  if(hi>0){
   line(g,[u,tx],[u,tx-hx],C,1,hi,6);
   if(value)line(g,[u,ty],[u,ty-value],C,1,hi,6);
   else g.dot(u,ty,9,C,hi);
  }
  const term=R`${dye(A,'\\tfrac14')}\cdot${dye(B,j===1?'\\tfrac13':j===3?'\\tfrac23':'0')}`;
  const xAnchor=600+(j-1)*286;
  pen(g,term,xAnchor,223,55,prod);
  if(j>1)eq(g,'+',xAnchor-144,223,50,plus);
 }
 pen(g,R`${dye(C,'p_W(5)')}=`,318,223,57,replay?at(1877.31,.8):at(1826.3,2.06));
}


function continuous(g:Stage,at:Brush){
 const l=211,h=634,d=440;
 const xAt=(u:number)=>l+d*u,yAt=(u:number)=>h-d*(1-u);
 const v=at(1885.25,1.51),s=at(1896.11,1.33);
 eq(g,R`${W}=${X}+${Y}`,504,91,62,1);
 line(g,[xAt(-.29),h],[xAt(1.38),h],D,v,1,3,true);
 line(g,[l,h+162],[l,h-499],D,v,1,3,true);
 eq(g,'x',xAt(1.46),h,49,v,A);
 eq(g,'y',l,89,49,v,B);
 for(let i=0;i<=3;i++)g.dot(xAt(i/3),yAt(i/3),10,C,v*(1-s));
 eq(g,pw,1090,166,60,1,K,'right');
 eq(g,R`= ${kernel}`,1123,166,60,1,K,'left');
 const fw=dye(C,'f_W(w)'),integrand=R`${fx}\,${dye(B,'f_Y(w-x)')}`;
 pen(g,fw,1090,409,60,s,1,K,'right');
 pen(g,R`=\int_{-\infty}^{\infty}`,1123,409,60,at(1899.67,2.35),1,K,'left');
 pen(g,R`${integrand}\,dx`,1310,409,60,at(1902.21,2.74),1,K,'left');
 guide(g,1004,479,93,at(1909.88)*(1-at(1912.33)),C);
 guide(g,1421,475,76,at(1912.57)*(1-at(1914.71)),A);
 guide(g,1628,475,108,at(1914.71)*(1-at(1917.68)),B);
 const fixed=at(1923.78,1.2);
 eq(g,'w',xAt(1),h+48,46,fixed,C);eq(g,'w',l-56,yAt(0),46,fixed,C);
 line(g,[xAt(-.23),yAt(-.23)],[xAt(1.3),yAt(1.3)],C,at(1903.3,2.38),1,4.5);
 pen(g,R`${x}+${y}=${w}`,556,249,53,at(1930.25,2.16));
 const narrow=at(1933.17,2.18)*(1-at(1947.32,2.05));
 g.poly([[-.21,-.25],[1.32,1.28],[1.28,1.32],[-.25,-.21]].map(([u,v])=>[xAt(u),yAt(v)] as Point),{fill:C,fillAlpha:.43,a:narrow});
 const u=.506,a=xAt(u),b=yAt(u),show=at(1952.24),xp=at(1959.44,1.77),yp=at(1963.87,2.48);
 const rise=at(1955.01,1.54),radius=26*rise;
 g.poly([[a-radius,b-radius],[a+radius,b-radius],[a+radius,b+radius],[a-radius,b+radius]],{fill:C,fillAlpha:.39,a:rise*(1-at(1971))});
 g.dot(a,b,10,C,show);
 line(g,[a,b],[a,h],A,xp,1,3,false,true);
 line(g,[a,b],[l,b],B,yp,1,3,false,true);
 eq(g,'x',a,h+50,48,xp,A);eq(g,'w-x',l-87,b,44,yp,B);
 pen(g,R`${fx}`,1282,664,62,xp);
 pen(g,R`\cdot\,${dye(B,'f_Y(w-x)')}`,1562,664,62,yp);
 line(g,[xAt(-.23),yAt(-.23)],[xAt(1.3),yAt(1.3)],K,at(1973.01,4.59),1-at(1978.21,1.25),3);
 guide(g,1415,274,317,at(1993.73,1.84),C);
}

export function paint(g:Stage,b:Clock,id:string):void {
 const at:Brush=(t,d=.85)=>onAt(b,Math.round(t*60),Math.round(d*60));
 const shot=Number(id.slice(3,5));
 if(id.startsWith('a3')) (shot<=3?cube:shot<=6?sigmoid:shot===7?signs:plate)(g,at);
 else if(shot<=4){
  if(shot<=3)diagonal(g,at);
  else operation(g,at);
 } else if(shot<=10)pmfs(g,at,shot===10);
 else continuous(g,at);
}
