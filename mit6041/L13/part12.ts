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
 if(t<60){
  const a=at(38,2),z=at(48,3)
  for(let j=0;j<7;j++){
   const x=500+j*155,h=[48,137,245,335,245,137,48][j]
   box(x-55,610-h,x+55,610,C)
   line(x,610,x,610-h,K,at(41+j*.5),6,a)
  }
  line(358,611,1563,611,W)
  word('Distributions',960,742,59,1-at(46),C)
  word('Inference',960,742,59,z,K)
  g.path(arc(960,435,415,236,at(50,3)),G,4,1,true)
  word('Time',960,131,66,at(55),W)
  return
 }
 if(t<145){
  word('Random processes',960,150,73,1-at(100),W)
  word('Bernoulli process',960,150,73,at(102),C)
  line(167,535,1744,535,L,at(61,2))
  const p=at(103,1.8),b=span(91,96)
  for(let j=0;j<8;j++){
   const x=307+j*183,u=at(65+(j<2?1.1*j:5+j*1.1),.85)
   g.dot(x,535,10,C,u,true)
   q('X_'+(j+1),x,402,66,u,C,1-p)
   coin(x,378,68,at(105+j*1.1),p*at(105+j*1.1),seq[j]=='1')
  }
  line(200,535,1724,535,K,1,9,b)
  word('Discrete time',960,697,60,span(88,90),C)
  word('Continuous time',960,697,60,b,K)
  q('t',1761,591,60,at(66),W)
  tape(seq.slice(0,8),692,119,1.26,108,582)
  if(t>=119)for(let j=0;j<8;j++)line(307+j*183,557,582+j*108,625,L,at(118+j*1.26,.7),3)
  return
 }
 if(t<179){
  word('Bernoulli',960,125,80,1,C)
  word('Switzerland',960,720,54,span(152,167),L)
  const k=at(168,2)
  disk(960,460,636,153,P.orange,.45*k)
  ring(960,460,636,153,K,k)
  for(let i=0;i<5;i++){
   const x=444+i*258,z=at(151+i*1.1),u=at(169+i*.63,1.05)
   disk(x,455,87,77,P.paper,z)
   ring(x,455,63,54,P.axis,z)
   if(i==1||i==3)word('Bernoulli',x,305,44,span(160,167),K)
   coin(x,450,49,u,k*u)
  }
  return
 }
 if(t<221){
  word('Bernoulli trials',960,116,66,1,W)
  for(let j=0;j<2;j++){
   const x=605+j*710
   coin(x,346,119,at(186+j*2,1.51),1,!j)
   word(j?'Failure':'Success',x,560,56,at(195.7+j),j?H:G)
   shelf(j?'X_t=0':'X_t=1',x,690,201.6+j,57)
   shelf(j?'1-p':'p',x,799,209.8+j,60,K)
  }
  word('Independent',960,241,52,at(216),C)
  return
 }
 if(t<237){
  for(let i=0;i<5;i++){
   const x=375+293*i,z=at(220.1+i*1.05,.88)
   box(x-118,291,x+118,572,P.paper,z)
   box(x-119,292,x+119,342,C,z)
   for(let j=0;j<6;j++){g.dot(x-80+32*j,476,7,P.bg,z,true)}
   word('Lottery',x,412,50,z,P.bg)
   q('p',x,679,64,at(232+i*.31),K)
  }
  return
 }
 if(t<273){
  word('Dow Jones',960,158,67,1,W)
  for(let j=0;j<10;j++){
   const x=335+138*j,u=at(239+j*.58),h=j%3==0?97:61,y=465+60*Math.sin(j*1.05),c=seq[j]=='1'?G:H
   line(x,y-h-37,x,y+h+37,c,u,5)
   box(x-27,y-h,x+27,y+h,c,u)
   coin(x,745,40,at(266+j*.41),at(266+j*.41),seq[j]=='1')
  }
  shelf('p\\approx 0.5',960,736,247,61,K,1-at(265))
  return
 }
 if(t<401){
  const u=at(307,2),v=at(335,2),z=at(376,2)
  const x=371,y=360-97*u
  g.poly([[x-201,y-112],[x,y-217],[x+201,y-112]],{fill:C,a:1-v})
  for(let i=-2;i<=2;i++)box(x+i*73-20,y-85,x+i*73+20,y+102,C,1-v)
  box(x-199,y+120,x+199,y+143,C,1-v)
  word('Bank',x,y+228,60,at(286)*(1-v),W)
  for(let j=0;j<5;j++){
   const xx=783+j*196-117*at(292+j*.76,2),yy=386-125*u
   const a=at(290+j*.76)*(1-v)
   disk(xx,yy-54,31,31,G,a)
   g.poly([[xx-36,yy-9],[xx+34,yy-9],[xx+26,yy+74],[xx-25,yy+74]],{fill:[C,G,U,H,K][j],a})
   for(const k of [-1,1]){
    line(xx+22*k,yy+72,xx+34*k+(j-2)*9,yy+135,W,1,12,a)
    line(xx+26*k,yy-1,xx+54*k,yy+34+j*5,W,1,11,a)
   }
   g.dot(xx-16,yy-56,6,P.bg,a,true)
   box(xx+20,yy+60,xx+91,yy+109,P.orange,a)
  }
  tape(seq,697,307,.73,120)
  word('Independent',960,153,65,v*(1-at(345)),W)
  q('p',960,346,81,at(340),K,1-at(345))
  for(let j=0;j<2;j++){
   const xx=576+j*770,a=at(347+9*j)
   q(j?'12{:}00':'9{:}30',xx,161,66,1,W,a*(1-z))
   coin(xx,364,75,1,a*(1-z))
   q(j?'p_{12{:}00}':'p_{9{:}30}',xx,538,58,1,K,a*(1-z))
   if(j)q('<',960,538,66,at(361),W,1-z)
  }
  q('10{:}00\\enspace-\\enspace10{:}15',960,146,65,at(385,1.77),W)
  word('Constant',831,375,68,at(395),C)
  q('p',1053,375,79,at(396),K)
  return
 }
 if(t<486){
  const a=at(443,2)
  for(let i=0;i<6;i++){
   const x=405+i*218
   q('X_'+(i+1),x,397-231*a,75,1,C)
   g.dot(x,594-285*a,11,K,at(422+i*.67),true)
  }
  line(275,594-285*a,1653,594-285*a,L,at(412,3))
  word('Random variables',960,174,74,span(417,440),W)
  shelf('P(X_t=1)=p',960,421,445,63,C)
  shelf('E[X_t]',380,581,458,61)
  shelf('=1\\cdot p+',726,581,460,61)
  shelf('0\\cdot(1-p)',1111,581,464,61)
  shelf('=p',1450,581,467,61,K)
  shelf('\\mathrm{var}(X_t)=p(1-p)',960,756,472,61,G)
  return
 }
 if(t<587){
  const zs=[2,5,7]
  for(let i=0;i<7;i++){
   const x=360+i*200,z=at(503+Math.max(0,zs.indexOf(i+1))*1.5)
   q('X_'+(i+1),x,234,70,1,zs.includes(i+1)?C:W,zs.includes(i+1)?1:1-.64*z)
   if(zs.includes(i+1))ring(x,234,88,79,K,z)
  }
  shelf('p_{X_2,X_5,X_7}',520,483,514,85,C)
  word('Independent',960,720,64,at(554),G)
  shelf('=p_{X_2}\\cdot',871,483,561,80)
  shelf('p_{X_5}\\cdot',1206,483,565,80)
  shelf('p_{X_7}',1490,483,569,80)
  return
 }
 if(t<685){
  const u=at(611,2)
  word('One experiment',960,392-252*u,73,1,W)
  ring(960,499,792,284,C,at(626,3))
  q('\\Omega',173,187,79,at(629),C)
  for(const [i,s] of [seq,'0001100101','1111111111'].entries()){
   tape(s,332+i*162,616+18*i,.65,100)
   q('\\ldots',1562,330+i*162,61,at(624+18*i),L)
  }
  return
 }
 if(t<828){
  const z=at(743,2)
  tape('1111111111',156,0,0,103)
  q('\\ldots',1589,156,57,1,W)
  bracket(452,1468,244,698,C)
  q('10',960,313,50,at(700),C,1-at(742))
  q('k',960,313,56,1,C,z)
  shelf('P(X_i=1,\\ \\forall i)',494,460,687,58)
  shelf('\\le',820,460,694,64)
  for(const [i,v] of ['10','k'].entries()){
   shelf('P(X_1=\\cdots=X_{'+v+'}=1)',1229,460,696,57,C,i?z:1-at(742))
   shelf('=p^{'+v+'}',1690,460,732,57,K,i?z:1-at(742))
  }
  shelf('P(X_i=1,\\ \\forall i)',494,686,789,58)
  shelf('\\le',820,686,792,64)
  shelf('\\lim_{k\\to\\infty}p^k',1128,686,798,63,K)
  shelf('=0',1461,686,803,64,G)
  return
 }
 if(t<982){
  const p=at(884,2),z=at(915,1.26)
  q('p<1',960,132,59,1,K,1-at(852))
  q('0<p<1',960,132,59,at(853),K,1-p)
  tape('0001100101',382,0,0,116,438,-1,0,1-z)
  shelf('(1-p)(1-p)(1-p)',657,594,843,60,C,1-p)
  shelf('p\\cdot p(1-p)\\cdots',1256,594,846,60,C,1-p)
  shelf('=0',1670,594,865,62,G,1-p)
  line(228,644,1692,644,W,p)
  const x=228+1464*(.0986328125)
  g.dot(x,644,18,K,p,true)
  q('P(X=x)=0',960,157,68,at(889),K)
  q('0.0001100101\\ldots{}_2',960,379,81,1,C,at(916.3,1.4))
  under(960,457,726,923,945)
  return
 }
 const split=at(1012,2),d=at(1031,1.7)
 word('Discrete time',960,156,73,1-at(997),C)
 word('Continuous time',960,156,73,span(998,1010),K)
 const bd=span(998,1010)
 line(294,432,1626,432,C,1,4+5*bd)
 for(let i=0;i<7;i++)g.dot(372+196*i,432,18,K,1-bd,true)
 line(960,275,960,580,W,split,4,1-d,true)
 word('Memorylessness',960,167,62,split*(1-at(1023)),C)
 word('Markov chains',960,167,62,at(1025),G)
 for(let i=0;i<6;i++)g.path(arc(470+196*i,433,87,95,.5*at(1034+i*.85)),G,5,d,true)


}
