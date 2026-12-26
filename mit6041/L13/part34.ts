import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core'
const {white:W,cyan:C,green:G,gold:K,gloss:L,coral:H,purple:U}=P
const R=String.raw,pi=Math.PI
type Curve=(u:number)=>number
const arc=(x:number,y:number,u:number,v:number,p=1):Point[]=>Array.from({length:81},(_,i)=>[x+Math.cos(i*p*pi/40)*u,y+Math.sin(i*p*pi/40)*v])
export function paint(g:Stage,b:Clock,id:string):void{
 const t=b.frame/60,at=(s:number,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60))
 const span=(s:number,e:number,d=.8)=>at(s,d)*(1-at(e,d))
 function q(s:string,x:number,y:number,h=60,p=1,c:string=W,a=1,align:'center'|'left'|'right'='center'){
  if(p>0&&a>0)g.tex(s,x,y,h,'formula',{write:p,color:c,a:a*clamp(6*p),align})
 }
 function word(s:string,x:number,y:number,h=56,a=1,c:string=W){g.text(s,x,y,h,'anchor',{a,color:c,align:'center'})}
 function line(x:number,y:number,u:number,v:number,c:string=L,p=1,w=4,a=1,dash=false){
  g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,clamp(p*10)*a,false,true,dash)
 }
 function box(l:number,u:number,r:number,d:number,c:string,a=1){
  if(r>l&&d>u)g.poly([[l,d],[l,u],[r,u],[r,d]],{fill:c,a})
 }
 function under(x:number,y:number,w:number,s:number,e:number,c:string=K){
  line(x-w/2,y,x+w/2,y,c,at(s,.62),5,1-at(e,.62))
 }
 const disk=(x:number,y:number,u:number,v:number,c:string,a=1)=>g.poly(arc(x,y,u,v),{fill:c,a})
 function coin(x:number,y:number,r:number,p=1,a=1,head=true) {
  if(a<.01)return
  const w=Math.max(.045,Math.abs(Math.cos(2*pi*p))),h=y-r*1.24*Math.sin(pi*p)
  disk(x-r*.06,h,r*.9*w,r,P.orange,a)
  disk(x,h,r*.90*w,r,K,a)
  g.path(arc(x,h,r*.78*w,r*.88),P.orange,3,a,true)
  if(p>.5)q(head?'H':'T',x,h,r*.95,1,P.bg,a*clamp(3.2*(p-.68)))
 }
 function bracket(x:number,z:number,y:number,s:number,col:string=K,top=false,a=1){
  const p=at(s,1.77),n=mix(x,z,p),k=top?1:-1
  line(x,y,n,y,col,1,5,a*clamp(8*p))
  for(const u of [x,n])line(u,y+17*k,u,y-17*k,col,1,4,a*clamp(8*p))
 }
 function tape(seq:string,y:number,start:number,step:number,w=108,x=960-(seq.length-1)*w/2,focus=-1,limit=0,a=1){
  for(let i=0;i<seq.length;i++){
   const l=x+w*i,u=at(start+step*i,.59),m=a*u
   if(m<.01)continue
   box(l-w*.45,y-w*.46,l+w*.45,y+w*.46,seq[i]==='1'?C:P.axis,m*(seq[i]==='1'?.96:.42))
   q(seq[i],l,y,w*.54,1,seq[i]==='1'?P.bg:W,m)
   if(i>=focus&&i<limit&&focus>=0)line(l-w*.44,y+w*.54,l+w*.44,y+w*.54,K,1,6,m)
  }
 }
 function ring(x:number,y:number,u:number,v:number,c:string,p=1,a=1){if(p>0)g.path(arc(x,y,u,v,p),c,4,a,true)}
 function shelf(s:string,x:number,y:number,v:number,n=67,c:string=W,a=1){q(s,x,y,n,at(v,1.97),c,a)}
 const seq='1001011100',pm=R`\operatorname{P}`,ev=R`\mathrm E`,va=R`\mathrm{var}`,geo=R`\mathrm{Geometric}(p)`
 const a='00001',w=115,start=961-6*w
 function ticks(s:number,h:number,n:number){
  line(start-w*.5,h,start+(n-.5)*w,h,L,at(s,2))
  for(let j=0;j<=n;j++)line(start+(j-.5)*w,h-16,start+(j-.5)*w,h+16,L,at(s+j*.15),4)
 }
 if(t<1174){
  tape(seq,218,0,0,118)
  bracket(371,1549,308,1098)
  shelf('n',960,383,1101,57,K)
  for(let j=0;j<seq.length;j++)if(seq[j]=='1')ring(429+118*j,218,53,59,K,at(1119+.71*j))
  word('Arrivals',960,561,72,1-at(1132),C)
  shelf('P(S=k)',370,546,1135,60)
  shelf('={n\\choose k}\\cdot',711,546,1142,57,C)
  shelf('p^k(1-p)^{n-k}',1102,546,1146,56)
  shelf('k=0,\\ldots,n',1559,546,1151,51,K)
  shelf('E[S]=np',560,753,1158,60,C)
  shelf('\\mathrm{var}(S)=np(1-p)',1265,753,1162,60,G)
  return
 }
 if(t<1325){
  const u=at(1193,5)
  word('First arrival',960,111,65,1,W)
  line(291,339,1629,339,L)
  for(let j=0;j<=5;j++)line(468+196*j,339-20*u,468+196*j,339+20*u,L,1,4,u)
  for(let j=0;j<5;j++){
   const x=566+196*j
   coin(x,237,51,at(1198+j*1.86),at(1198+j*1.86),j===4)
   q(a[j],x,303,47,at(1204+j*1.45),j===4?C:W)
  }
  bracket(468,1448,390,1212)
  shelf('T_1',958,466,1215,61,K)
  shelf('P(T_1=t)',388,600,1224,59)
  under(388,654,254,1239,1250)
  shelf('=(1-p)^{t-1}\\cdot',793,600,1266,56)
  shelf('p',1036,600,1273,62,C)
  shelf('t=1,2,\\ldots',1377,600,1276,56,K)
  word('Geometric',960,754,57,span(1281,1294),G)
  shelf('E[T_1]=\\tfrac1p',503,754,1297,62,C)
  shelf('\\mathrm{var}(T_1)=\\tfrac{1-p}{p^2}',1278,754,1313,57,G)
  return
 }
 if(t<1461){
  word('Memorylessness',960,135,68,1,W)
  ticks(1338,466,13)
  tape(a,369,1342,.64,w,start)
  bracket(start-.5*w,start+4.5*w,553,1348,C)
  shelf('T_1',start+2*w,638,1351,65,C)
  const z=at(1413,2),x=start+w*(4.5+3*(1-z))
  line(x,159+76,x,700,K,at(1355,1.5),5,1,true)
  q('12{:}00',x,772,58,1,K,span(1378,1397))
  const u=span(1360,1400)
  for(let j=8;j<=12;j++)q('p',start+j*w,372,60,at(1361+(j-8)*1.1),G,u)
  ring(start+4*w,369,65,67,K,at(1410),1-at(1430))
  for(let j=5;j<13;j++)q('p',start+j*w,372,60,at(1423+(j-5)*1.15),G)
  bracket(start+4.5*w,start+12.5*w,557,1437,G)
  word('Independent',start+8.5*w,681,52,at(1442),G)
  return
 }
 if(t<1504){
  const u=at(1472,3)
  for(let j=0;j<100;j++){
   const x=441+j%10*65,y=153+Math.floor(j/10)*65
   disk(x,y,25,25,C,1)
   q('1',x,y,34,1,P.bg,at(1464+j*.086,.4))
  }
  shelf('100',1255,288,1474,83,K)
  coin(1428,554,99,at(1492,1.7),u)
  q('p',1428,750,71,at(1495),G)
  return
 }
 if(t<1536){
  const x=631,y=454,r=302
  for(let j=0;j<24;j++){
   const phi=j*pi/12
   const edge=(b:number,v:number):Point=>[x+Math.cos(b)*v,y+Math.sin(b)*v]
   g.poly([edge(phi,r),edge(phi+pi/12,r),edge(phi+pi/12,201),edge(phi,201)],{fill:j%2?H:P.bg,line:W,st:2,a:1})
  }
  ring(x,y,193,193,K);ring(x,y,315,315,K)
  for(let j=0;j<3;j++)disk(1178+j*170,327,57,57,H,at(1509+j*.86))
  const u=at(1513,2.4)
  disk(1263,550,56,56,H,u)
  ring(1433,550,56,56,W,u)
  line(1348,467,1348,629,L,u,3)
  return
 }
 if(t<1622){
  word('Foresight',960,181,69,1-at(1593),K)
  line(302,272,302,735,K,1,5)
  tape('1111111111',427,1546,.65,125,400,-1,0,1-at(1594))
  bracket(340,1584,550,1556,C,false,1-at(1594))
  word('Independent',960,707,59,span(1566,1593),L)
  line(767,709,1153,709,H,at(1573),6,1-at(1593))
  tape(a,473,1595,.59,124,408)
  ring(904,473,79,79,K,at(1607))
  line(986,293,986,668,C,at(1612),4)
  for(let j=0;j<5;j++)q('p',1072+j*132,472,61,1,G,at(1614+j*.54,.43))
  return
 }
 const l='111000001101',x=339,z=113,X=(j:number)=>x+j*z
 const paper=at(1983,2.3)
 if(t<1986){
  const a=1-paper
  word('Lottery',960,120,62,a*(1-at(1651)),C)
  line(241,415,1679,415,L,1,4,a)
  tape(l,329,1648,.7,z,x,-1,0,a)
  word('First string of losing days',960,705,60,span(1640,1671),W)
  under(960,760,594,1668.2,1671,G)
  bracket(X(2.5),X(7.5),478,1673,H,false,a)
  shelf('L',X(5),545,1677,63,H,a)
  const b=span(1699,1929)
  bracket(X(2.5),X(8.5),605,1702,C,false,b)
  shelf('L+1',X(5.5),681,1705,58,C,b)
  shelf('\\stackrel{?}{\\sim}',1150,681,1741,51,W,b)
  shelf(geo,1481,681,1746,54,C,b)
  shelf('1,2,3,\\ldots',1425,804,1770,52,K,1-at(1813))
  shelf('0,1,2,\\ldots',612,804,1774,52,L,1-at(1813))
  ring(522,803,33,37,H,at(1782),1-at(1813))
  line(1320,724,1638,636,H,at(1816,1.4),7,1-at(1929))
  ring(X(3),329,59,61,K,at(1842),1-at(1915))
  line(X(2.5),146,X(2.5),454,K,at(1827),4,1-at(1896),true)
  line(X(3.5),145,X(3.5),456,K,at(1908),4,a,true)
  bracket(X(3.5),X(8.5),231,1912,G,true,a)
  shelf(geo,X(6),123,1919,56,G,a)
  shelf('L\\sim '+geo,960,720,1960,63,G,a)
 }
 if(t>=1983){
  const f=at(1987,2),v=at(1999,2),b=at(2019,2)
  for(let i=0;i<3;i++){
   const p=[f,v,b][i],cx=1130+21*i-583*p
   box(cx-216,168-12*i,cx+216,720-12*i,i===2?P.paper:i===1?L:P.axis,paper)
   line(cx-201,195-12*i,cx+201,195-12*i,C,1,8,paper)
   const a=paper*(i===2?1:i===1?b:0)
   for(let j=0;j<12;j++){
    const px=cx-175+j*31
    box(px-12,415,px+12,466,l[j]==='1'?P.blue:P.axis,a)
   }
   line(cx-84,489,cx+63,489,H,1,6,a)
   line(cx-53,390,cx+94,390,G,1,6,a)
   if(i===2){
    q('E[T_1]=1/p',cx,268,45,1,P.bg,a)
    q('L',cx,545,55,1,H,a)
   }
  }
  q('L\\sim '+geo,960,803,50,1,G,paper)
 }

}
