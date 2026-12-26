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
 if(t<2225){
  const s='0000100010001',x=269,w=115,X=(i:number)=>x+w*i
  const z=at(2091,2.4)
  line(X(-.5),308,X(12.5),308,L)
  for(let i=0;i<=13;i++)line(X(i-.5),289,X(i-.5),327,L)
  tape(s.slice(0,5),200,0,0,w,x)
  tape(s.slice(5,9),200,2039,1.58,w,X(5))
  tape(s.slice(9),200,2065,1.51,w,X(9))
  for(const [i,j] of [0,5,9].entries()){
   const k=[5,9,13][i],c=[C,G,K][i],a=[0,2048,2072][i]
   bracket(X(j-.5),X(k-.5),367,a,c)
   shelf('T_'+(i+1),X((j+k-1)/2),447,a+1.57,61,c)
  }
  q('Y_3',481,590,70,at(2089,1.8),W)
  shelf('=T_1+',781,590,2095,67,C)
  shelf('T_2+',1074,590,2098.8,67,G)
  shelf('T_3',1301,590,2100.9,67,K)
  ring(1035,590,88,77,G,at(2112),1-at(2160))
  ring(1301,590,88,77,K,at(2114),1-at(2160))
  line(X(4.5),106,X(4.5),402,K,at(2130),6,1-at(2174))
  shelf('T_2\\sim '+geo,960,766,2153,56,G,1-at(2179))
  shelf('T_i\\sim '+geo,618,765,2180,56,G)
  word('Independent',1341,766,58,at(2198),K)
  return
 }
 const yk='Y_k=T_1+\\cdots+T_k'
 if(t<2289){
  shelf(yk,960,194,0,75,C)
  shelf('T_i\\sim '+geo,641,417,2239,61,G)
  word('Independent',1351,417,61,at(2245),K)
  shelf('k=100',960,562,2260,55,K)
  shelf('p_{T_1}\\ast p_{T_2}\\ast\\cdots\\ast p_{T_{100}}',960,732,2275,72)
  return
 }
 const p='P(Y_k=t)',n='p_{Y_k}(t)'
 const comb='{t-1\\choose k-1}'
 if(t<2605){
  const z=at(2557,1.6)
  shelf(yk,960,117,0,62,C,1-at(2322))
  shelf(p,960,241,2302,61,W,1-z)
  shelf(n+'=',581,241,2319,61,C,1-z)
  const a=1-at(2479,1.6)
  line(278,402,1655,402,L,at(2335),4,a)
  for(let j=0;j<2;j++){
   const x=297+j*1160
   bracket(x,x+(j?190:1111),451,j?2345:2338,j?G:C,false,a)
  }
  q('k-1',855,369,56,at(2342),C,a)
  q('1',1552,369,56,at(2346),G,a)
  const u=at(2397,1.8)
  shelf('1,\\dots,t',716,530,2360,51,C,a*(1-at(2396)))
  shelf('1,\\dots,t-1',716,530,2397,51,C,a)
  shelf('t',1552,530,2372,51,G,a)
  word('Independent',1140,534,47,at(2426)*a,K)
  shelf('=',348,699-298*z,2445,63)
  shelf(comb+'\\cdot',552,699-298*z,2448,60,C)
  shelf('p^{k-1}\\cdot',789,699-298*z,2452,65,C)
  const power='(1-p)'
  shelf(power+'^{t-1-(k-1)}\\cdot',1171,699-298*z,2455,58,C,1-at(2462))
  shelf(power+'^{t-k}\\cdot',1110,699-298*z,2463,61,C)
  shelf('p',1355,699-298*z,2470,70,G)
  under(866,812,1112,2474,2530)
  const u1=span(2531,2541)
  q('k\\ge t\\,?',1603,699,60,1,H,u1)
  line(1501,733,1697,651,H,at(2540),6,1-at(2542))
  shelf('t\\ge k',1603,699-298*z,2543,59,K)
  shelf(n+'='+p,960,185,2559,62)
  shelf(yk,960,566,2562,56,C)
  shelf('E[Y_k]=kE[T_1]',511,738,2566,58)
  shelf('=\\tfrac{k}{p}',929,738,2580,57,K)
  shelf('\\mathrm{var}(Y_k)=k\\,\\mathrm{var}(T_1)',1418,738,2588,51,G)
  return
 }
 const left=266,dx=86,x=(i:number)=>left+i*dx
 function rail(y:number,c:string,a=1){
  line(left-12,y,x(15)+10,y,c,1,4,a)
  for(let j=0;j<=15;j++)line(x(j),y-29,x(j),y+29,c,1,3,a)
 }
 const top=[2,8,9]
 if(t<2856){
  const down=[4,13],points=[2,4,8,9,13]
  const a=at(2627,1.55)
  rail(452,W)
  rail(192,C,a)
  rail(715,G,a)
  q('p',142,452,60,at(2619),K)
  q('q',142,192,60,at(2633),C)
  q('1-q',143,715,52,at(2637),G)
  for(const [i,j] of points.entries()){
   const yy=top.includes(j)?192:715,col=yy===192?C:G
   const u=at([2633,2637,2645,2648,2650][i],1.35)
   const xx=x(j-.5)
   g.dot(xx,452,24,K,at(2619+.79*i),true)
   line(xx,452,xx,yy,col,u,4,.76,true)
   g.dot(xx,mix(452,yy,u),24,col,u,true)
  }
  shelf('pq',1717,192,2715,67,C)
  shelf('p(1-q)',1717,715,2725,54,G)
  for(const [i,j] of [2,8].entries()){
   const z=at(2782+i*2.5)
   ring(x(j-.5),192,44,47,K,z)
   ring(x(j-.5),452,44,47,K,at(2788+i*10))
  }
  word('Independent',960,82,57,at(2824),W)
  return
 }
 const down=[4,8,13],u=at(2931,2.42),d=at(2883,2),yy=448-153*u,sep=227-74*u
 rail(yy-sep,C)
 rail(yy+sep,G)
 rail(yy,W,at(2874))
 for(const [i,arr] of [top,down].entries()){
  const y=yy+(i?sep:-sep),col=i?G:C
  for(const [k,j] of arr.entries()){
   const a=at(2864+i*5+k),x0=x(j-.5)
   g.dot(x0,y,24,col,a,true)
   const z=j===8?d:at(2887+1.4*k)
   line(x0,y,x0,yy,col,z,4,.87,true)
   g.dot(x0,mix(y,yy,z),24,K,z,true)
  }
 }
 q('p',143,yy-sep,61,1,C)
 q('q',143,yy+sep,61,1,G)
 ring(x(7.5),yy,51,48,K,at(2885),1-at(2910))
 word('Independent',960,101,52,span(2914,2928),W)
 shelf('P(\\text{arrival})',552,575,2933,52,W)
 shelf('=1-P(\\text{no arrival})',1135,575,2938,52,W)
 shelf('=1-(1-p)\\cdot',982,690,2947,55,C)
 shelf('(1-q)',1331,690,2951,55,G)
 shelf('=p+q-pq',1010,804,2972,60,K)
 for(const [i,j] of [2,8].entries()){
  const a=at(3005+i*7,2)
  for(let k=-1;k<=1;k++)ring(x(j-.5),yy+k*sep,41,42,W,a)
 }


}
