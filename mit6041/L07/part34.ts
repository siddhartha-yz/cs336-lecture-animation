import {Stage,Clock,PALETTE as P,onAt,mix,clamp,texBounds,type Point} from '../../studio/core'
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:D,purple:V}=P;
const latex=(s:string)=>s.replaceAll('@','\\').replace(/X|Y|Z/g,k=>'\\textcolor{'+(k==='X'?C:k==='Y'?G:K)+'}{'+k+'}');
export function paint(g:Stage,b:Clock,id:string):void {
 const t=b.frame/60
 const at=(s:number,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60))
 const span=(s:number,e:number,d=.75)=>at(s,d)-at(e,d)
 const m=(x:number,y:number,s:string,start=0,n=66,col:string=W,d=1.6,op=1,align:'center'|'left'|'right'='center')=>{
   const u=at(start,d)
   if(u*op>0)g.tex(latex(s),x,y,n,'formula',{a:clamp(u*6)*op,write:u,color:col,align})
 }
 const label=(x:number,y:number,s:string,start=0,n=58,col:string=W,op=1)=>g.text(s,x,y,n,'anchor',{a:op*at(start,.72),color:col})
 const ln=(x:number,y:number,z:number,w:number,c:string=L,u=1,op=1,r=4,arrow=false)=>g.line([x,y,mix(x,z,u),mix(y,w,u)],c,r,clamp(u*5)*op,arrow,true)
 const mark=(x:number,y:number,w:number,s:number,e=5000,c:string=K)=>ln(x-w/2,y,x+w/2,y,c,at(s,.71),1-at(e,.6),5)
 const rect=(x:number,y:number,w:number,h:number,c:string,op=1)=>g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{a:op,fill:c})
 const row=(y:number,v:[string,number,string?,number?][],n=65,x=960,a=1)=>{
   const ws=v.map(([s])=>texBounds(latex(s),0,0,n,'left')[2])
   let u=x-(ws.reduce((a,b)=>a+b,0)+20*(ws.length-1))/2
   v.forEach(([s,start,col,d],i)=>{m(u,y,s,start,n,col,d,a,'left');u+=ws[i]+20})
 }
 const v='@operatorname{var}',ex='E[X]',ey='E[Y]',prod='E[XY]',fn='E[g(X,Y)]',one='E[g(X)]',two='E[h(Y)]'
 const fact='p_{X,Y}(x,y)=p_X(x)@,p_Y(y)'
 const total='E[X+Y+Z]',lin='E[X]+E[Y]+E[Z]'
 const exp='E[X]=@sum_x x@,p_X(x)'
 if(t<1279){
   const shift=at(1223,2.3)
   label(960,238,'Expectation',0,83,K,1-at(1217))
   m(960,mix(438,160,shift),exp,1179,76,W,2.26)
   mark(1200,544,209,1194,1204,G)
   row(422,[[fn,1226],['=@sum_x@sum_y',1238,W,1.83],['g(x,y)',1245,K],['p_{X,Y}(x,y)',1246.17,W,1.98]],68,960,shift)
   row(705,[['(x,y)',1243],['@longrightarrow',1246,L],['g(x,y)',1249,K]],66)
   mark(960,543,415,1256,1267)
   return
 }
 if(t<1407){
   const except=at(1306,2)
   row(151,[[fn,0],['@ne',1288,D],[ 'g(E[X],E[Y])',1290]],70,960,1-at(1312))
   label(960,316,'in general',1297,55,L,1-except)
   m(960,mix(470,146,at(1315,2.3)),'E[aX+b]=aE[X]+b',1309,68)
   if(t<1341){
    const a=at(1316,1.12)
    m(489,479,'{}^{@circ}@mathrm{F}',0,71,C,1,a)
    m(1430,479,'{}^{@circ}@mathrm{C}',0,71,G,1,a)
    ln(645,479,1275,479,L,at(1322,1.6),1,5,true)
    m(489,724,'E[X]',1319,67)
    m(1430,724,'aE[X]+b',1324,67)
    ln(645,724,1130,724,L,at(1328,1.6),1,5,true)
   }else{
    const a=at(1341.4,.9),r=at(1355,1.9)
    label(397,397,'SAT',1344,62,W)
    for(let i=0;i<3;i++){
     const u=709+328*i
     m(u,391,['X','Y','Z'][i],1341.6+i*.75,80)
     ln(u-105,470,u+105,470,[C,G,K][i],at(1346+i*.4,.89))
    }
    row(680,[[total,1349],['=',1360],['E[X]',1363],['+',1367],['E[Y]',1367.5],['+',1370],['E[Z]',1370.5]],68)
    mark(629,765,398,1378,1387)
    mark(1210,765,499,1373,1378)
   }
   return
 }
 if(t<1484){
   const z=at(1420,1.9)
   m(960,101,fact,0,62,W,1.93)
   m(960,424,prod,1409.9,76,W,1,1-z)
   m(960,586,'=E[X]E[Y]',1415,76,W,2,1-z)
   row(280,[[prod,1421.5],['=@sum_x@sum_y',1424,W,2.38],['xy',1427.16,C,1.22],['p_{X,Y}(x,y)',1428.5,W,2.47]],65)
   m(1060,416,'g(x,y)',1440,51,K,1,1-at(1446))
   row(531,[['=@sum_x@sum_y',1449,W,2.4],['xy',1453.13,W,1.41],['p_X(x)',1454.7,C,2.25],['p_Y(y)',1457.1,G,2.4]],65,1100)
   row(749,[['=@Big(@sum_x x@,p_X(x)@Big)',1461,C,2.34],['@Big(@sum_y y@,p_Y(y)@Big)',1465,G,2.38],['=E[X]',1471],['E[Y]',1474]],58)
   label(334,525,'independent',1478.7,57,K)
   mark(335,592,345,1479.7)
   return
 }
 if(t<1635.5){
   m(960,125,'X@perp Y@quad@Longrightarrow@quad '+prod+'=E[X]E[Y]',0,64)
   const a=at(1509,1.8)
   m(960,298,'E[g(X)h(Y)]=E[g(X)]E[h(Y)]',1491,65,W,2.3)
   const xp=551,yp=1369
   m(xp,494,'X',1509,83)
   m(yp,494,'Y',1509.5,83)
   m(960,494,'@perp',1520,85,K)
   ln(xp,577,xp,653,C,at(1563,2),1,4,true)
   ln(yp,577,yp,653,G,at(1543,2),1,4,true)
   m(yp,747,'h(Y)',1544,71)
   m(xp,747,'g(X)',1566,71)
   m(960,748,'@text{independent}',1582.9,53,K,2.45)
   mark(978,365,831,1623)
   mark(1370,814,211,1604,1611,G)
   return
 }
 const sx=v+'(aX)',vx=v+'(X)',vy=v+'(Y)',su=v+'(X+Y)'
 if(t<1698){
   label(960,149,'Variance',0,74,W)
   row(383,[[sx,1646],['=E[',1651],['(aX',1653],['-E[aX]',1656,W,2.39],[')^2]',1667,K]],73)
   row(628,[['=a^2',1684.6,K,1.48],['E[(X-E[X])^2]',1686.22,W,2.16],['=a^2'+vx,1690]],66)
   return
 }
 if(t<1727){
   m(960,139,sx+'=a^2'+vx,0,70)
   // Width explicitly survives the translation of a discrete mass function.
   const width=94+35*at(1704,1.74),shift=280*at(1711.4,2.65)
   ln(221,606,1690,606,L,1,1,3,true)
   for(let i=-3;i<=3;i++){
    const h=[74,111,200,282][3-Math.abs(i)],x=793+i*width+shift
    rect(x-32,606-h,64,h,C,.95)
   }
   const x=793+shift
   ln(x-3*width,662,x+3*width,662,K,at(1702,1.4))
   for(let j of [-1,1])ln(x+j*3*width,648,x+j*3*width,677,K,at(1702,1.4))
   m(960,787,v+'(X+a)='+vx,1718,68)
   return
 }
 if(t<1837){
   const off=1-at(1742)
   m(960,129,'E[X+Y]=E[X]+E[Y]',0,64,W,1,off)
   m(960,654,'X@perp Y',1744,60,K,1,1-at(1763.02))
   row(348,[[su,1727.4],['@stackrel{?}{=}',1731,K],[vx+'+'+vy,1732.8]],65,960,1-at(1747.85))
   m(960,348,su+'='+vx+'+'+vy,1748.95,65,W,2.1,1-at(1763.02))
   m(960,144,sx+'=a^2'+vx,1762.75,67)
   row(354,[['X=Y',1769],['@Longrightarrow',1771,L],[su,1772],['='+v+'(2X)',1776],['=4'+vx,1780,K]],62)
   m(1096,496,vx+'+'+vx+'=2'+vx,1786,59,L)
   row(711,[['X=-Y',1797],['@Longrightarrow',1800,L],[su,1802],['='+v+'(0)',1806],['=0',1814,K]],62)
   return
 }
 m(960,117,'X@perp Y@quad@Longrightarrow@quad '+su+'='+vx+'+'+vy,0,60)
 row(302,[['X@perp Y,@qquad',1839],['Z=X-3Y',1843]],74)
 row(470,[['X@perp(-Y)',1858],['@Longrightarrow',1861,L],['X@perp(-3Y)',1865]],64)
 row(628,[[v+'(Z)',1873],['='+vx,1876],['+'+v+'(-3Y)',1879]],65)
 row(788,[['='+vx,1881],['+',1883,K],['9'+vy,1884]],65)
 mark(1071,846,77,1891,1901)

}
