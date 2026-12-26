import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,type Point} from '../../studio/core'
const {white:W,cyan:C,green:G,gold:K,coral:F,pink:H,gloss:L,bg:B}=P, R=String.raw
const ink=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`
const pi=R`\pi`, rho=R`\rho`, ij=ink('i',C), jj=ink('j',G)
const rec=R`r_{ij}(n)=\sum_k r_{ik}(n-1)\,p_{kj}`,bal=R`\pi_j=\sum_k\pi_k\,p_{kj}`
type Piece=[string,number?,string?,number?]
export function paint(g:Stage,b:Clock,id:string){
 const t=b.frame/60,at=(s:number,d=.88)=>onAt(b,Math.round(60*s),Math.round(60*d))
 const span=(s:number,e:number,d=.68)=>at(s,d)-at(e,d)
 function M(f:string,x:number,y:number,n=68,s=0,c:string=W,d=1.25,a=1){
  const q=at(s,d)
  g.tex(f,x,y,n,'formula',{color:c,a:a*clamp(q*6),write:q})
 }
 function row(x:number,y:number,n:number,parts:Piece[],a=1){
  if(!parts.some(([,s=0])=>s<=t))return
  let u=x
  for(const [f,s=0,c=W,d=1.24] of parts){
   const w=measureTex(f,n).width
   M(f,u+w/2,y,n,s,c,d,a); u+=w+17
  }
 }
 function T(v:string,x:number,y:number,s=0,c:string=W,n=51,a=1){
  g.text(v,x,y,n,'anchor',{color:c,a:at(s,.7)*a,align:'center'})
 }
 function line(x:number,y:number,u:number,v:number,s=0,c:string=L,w=5,d=.95,a=1,arrow=false,dash=false){
  const h=at(s,d)
  g.line([x,y,mix(x,u,h),mix(y,v,h)],c,w,a*clamp(h*5),arrow,true,dash)
 }
 function under(x:number,y:number,w:number,s:number,e:number,c:string=K){
  line(x-w/2,y,x+w/2,y,s,c,6,.74,1-at(e))
 }
 function oval(x:number,y:number,w:number,h:number,s:number,c:string=K,d=1.25,a=1){
  const q=at(s,d)
  if(q<=0)return
  g.path(Array.from({length:85},(_,i)=>[x+w*Math.sin(i*q*Math.PI/42),y-h*Math.cos(i*q*Math.PI/42)]),c,5,a,true)
 }
 function node(p:Point,label:string,s=0,c:string=C,r=54,a=1){
  const q=at(s,.62)*a
  g.dot(...p,r,c,q,true)
  if(label) M(label,...p,r*(label.length>1?.61:1.03),0,B,1,q)
 }
 function arc(p:Point,z:Point,s=0,c:string=W,h=0,r=54,d=.8,a=1,w=5){
  const [x,y]=p,[u,v]=z,l=Math.hypot(v-y,u-x),m=(u-x)/l,n=(v-y)/l
  const pt=(j:number,k:number):Point=>[x+m*j-n*k,y+n*j+m*k]
  const k=Math.atan2(3*h,l)
  const i=(r+7)*Math.cos(k),j=(r+7)*Math.sin(k)
  const q=at(s,d)
  if(q>0)g.bezier(pt(i,j),pt(l/3,h),pt(2*l/3,h),pt(l-i,j),c,{st:w,t:q,a:a*clamp(q*6),arrow:true,main:true})
 }
 function loop(p:Point,s=0,c:string=W,angle=-Math.PI/2,r=54,a=1,d=1.1,w=5){
  const u=Math.cos(angle),v=Math.sin(angle)
  const pt=(x:number,y:number):Point=>[p[0]+r*(x*u-y*v),p[1]+r*(x*v+y*u)]
  const q=at(s,d)
  if(q>0)g.bezier(pt(.91,-.68),pt(3.8,-2.2),pt(3.8,2.2),pt(.91,.68),c,{st:w,t:q,a:a*clamp(q*5),arrow:true,main:true})
 }
 function bar(x:number,y:number,w:number,h:number,c:string,a=1){
  g.poly([[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],{fill:c,a})
 }
 function two(s=0,a=1){
  const U:Point=[650,208],V:Point=[1270,208]
  node(U,'1',s,C,66,a);node(V,'2',s,G,66,a)
  arc(U,V,s,W,-101,66,.83,a);arc(V,U,s,W,-101,66,.83,a)
  loop(U,s,W,Math.PI,66,a);loop(V,s,W,0,66,a)
  for(const [v,x,y] of [[5,357,208],[5,960,67],[2,960,350],[8,1563,208]])M('0.'+v,x,y,53,0,W,1,a*at(s,.82))
 }
 // 1 21 review
 if(t<136){
  const q:Point[]=[[330,323],[729,323],[1128,323],[1582,323]]
  node(q[0],'i',0,C,69)
  T('Markov chains',965,100,0,W,66)
  for(let i=1;i<4;i++){
   const x=q[i][0],s=[0,26,33,38][i]
   if(i<3)node(q[i],'',s,C,69)
   else node(q[i],'j',s,G,69)
   if(i<3)arc(q[i-1],q[i],s-.1,W,0,69)
   else M(R`\cdots`,1356,323,73,s,W)
   M(['','1','2','n'][i],x,482,56,s+.35,L)
  }
  M('0',330,482,56,24,L)
  T('Steady state',960,648,33,K,60)
  M(R`\Pr(X_n=j)`,960,778,69,41,G,1.86)
  under(960,141,398,45,55)
  under(330,410,149,61,70,C)
  return
 }
 // 1 136 discrete
 if(t<162){
  for(let i=0;i<2;i++){
   const y=288+i*360,s=142+2.8*i
   T(i?'State space':'Time',306,y,0,W,59)
   line(620,y,1020,y,s,C,8,1,1,false)
   for(let j=0;j<6;j++)g.dot(1250+j*88,y,21,G,at(s+1.4+j*.09),true)
   T('Continuous',820,y+105,s,L);T('Discrete',1470,y+105,s+1.4,G)
   under(1470,y+150,224,151-i,162)
  }
  return
 }
 // 1 162 whistle
 // 1 193 markov
 if(t<229){
  const q:Point[]=[[407,220],[926,220],[1445,220],[658,530],[1185,530]]
  q.forEach((p,i)=>{
   oval(...p,63,63,i?163+1.28*i:0,C,.92)
   const a=i===3?at(171)-at(186)+at(191):i===1?span(186,191):0
   g.dot(...p,57,i===1?G:C,a,true)
  })
  T('Discrete time',1530,530,175,K,46,1-at(189))
  loop(q[3],183,W,Math.PI,60,1-at(191))
  arc(q[3],q[1],186,K,0,63,1.24)
  M('i',658,530,68,191,B);M('j',926,220,68,191.5,G)
  M('p_{ij}',706,334,61,193,K)
  row(481,752,68,[['p_{ij}=',193.2,K],[R`\Pr(X_{n+1}=j\mid X_n=i)`,195,W,2.3]])
  arc(q[0],q[3],211,C,0,63,.8,1-at(218))
  arc(q[4],q[3],214,C,0,63,.8,1-at(218))
  T('Time homogeneous',1530,530,219,C,52)
  return
 }
 // 1 229 nstep
 // 1 271 total_probability
 // 1 328 warmup
 if(t<351){
  const u:Point=[289,284],v:Point=[1631,284]
  node(u,'i',0,C,68);node(v,'j',240,G,68)
  M('0',289,409,56);M('n',1631,409,56,238)
  arc(u,v,236,W,0,68,1.7,1-at(286))
  M(R`r_{ij}(n)=\Pr(X_n=j\mid X_0=i)`,960,579,67,235,C,2.29)
  M('r_{ij}(1)=p_{ij}',960,750,73,249,K,2.21,1-at(266))
  under(1077,645,636,253,261,G)
  M(rec,960,758,67,267,W,2.35)
  T('Total probability',960,89,284,K,52,1-at(294))
  for(let j=0;j<3;j++){
   const m:Point=[960,107+j*175],focus=j===1
   node(m,focus?'k':'',296+j*.37,focus?K:L,49)
   arc(u,m,293+j,W,0,68,.88,1,4)
   arc(m,v,296+j,W,0,68,.88,1,4)
   if(focus){
    arc(u,m,305,C,0,68,1.4,1,8);arc(m,v,311,G,0,68,1.3,1,8)
   }
  }
  M('n-1',1137,443,54,302,K)
  under(1075,828,253,305,321,C);under(1300,828,125,311,321,G)
  under(960,838,810,321,332)
  under(690,636,228,338,343,C)
  return
 }
 // 1 351 graph
 // 1 369 trajectory
 // 1 398 product
 // 1 428 conditional
 // 1 474 event
 // 1 523 first_path
 // 1 551 second_path
 // 1 572 third_path
 // 1 602 total
 if(t<625){
  const q:Point[]=[[0,0],[648,370],[963,370],[648,109],[290,109],[290,370],[1289,229],[1610,229],[963,109],[1610,451]]
  const arcs=[[4,3,-52],[3,4,-52],[4,5,-52],[5,4,-52],[1,5,0],[1,8,0],[8,3,0],[8,2,0],[1,2,-46],[2,1,-46],[2,6,0],[6,7,-55],[7,6,-55],[9,7,0]]
  for(let i=1;i<=9;i++)node(q[i],'',0,i===7?G:C,45)
  for(const [i,j,h] of arcs)arc(q[i],q[j],0,W,h,45,.75,1,4)
  loop(q[4],0,W,Math.PI,45);loop(q[5],0,W,Math.PI,45);loop(q[6],0,W,-Math.PI/2,45)
  for(const [i,j,h] of arcs)arc(q[i],q[j],362,C,h,45,.72,1-at(367),6)
  function trace(path:number[],times:number[],end:number,col:string,origin:number){
   for(let i=0;i<path.length-1;i++){
    const u=path[i],v=path[i+1],s=times[i],a=1-at(end)
    if(u===v)loop(q[u],s,col,-Math.PI/2,45,a,.82,9)
    else arc(q[u],q[v],s,col,arcs.find(x=>x[0]===u&&x[1]===v)?.[2],45,.84,a,10)
   }
   path.forEach((v,k)=>{
    const a=span(k?times[k-1]+.46:origin,times[k]??end,.4)
    if(a>0)node(q[v],'',0,col,45,a)
   })
  }
  if(t<474){
   trace([1,2,6,7],[376.7,378.3,379.3],473,K,369)
   M(R`\Pr(X_1=2,\,X_2=6,\,X_3=7\mid X_0=1)`,960,561,65,372,W,2.33)
   row(622,691,68,[['=',385],['p_{12}\\cdot',400,K,2.12],['p_{26}\\cdot',424,G,1.62],['p_{67}',456,C,1.55]])
   M(R`\Pr(X_2=6\mid X_1=2)`,960,814,55,413,G,2.2,1-at(446))
   under(960,756,141,429,446,G)
   under(491,621,198,403,407,K);under(696,621,196,417,423,G)
   under(960,761,627,464,474)
  }else{
   const m=at(514,1.52)
   M(R`\Pr(X_4=7\mid X_0=2)`,mix(960,477,m),mix(605,580,m),62,478,W,2.18)
   M('r_{27}(4)',960,755,67,490,C,1.25,1-at(504))
   trace([2,6,7,6,7],[527,529.7,531.3,533.2],551,K,523)
   trace([2,6,6,6,7],[557.4,560,563.7,567.2],572,G,556)
   trace([2,1,2,6,7],[583.4,583.97,584.49,584.84],615,C,579)
   function prod(y:number,op:string,terms:string[],ss:number[],c:string){
    row(913,y,60,[[op,ss[0]-.59],...terms.map((v,i):Piece=>[i<3?v+R`\cdot`:v,ss[i],c,1.28])])
   }
   prod(580,'=',['p_{26}','p_{67}','p_{76}','p_{67}'],[538,539.5,541.1,543.6],K)
   M('+',1485,580,60,544.7,K,.8,1-at(556))
   M('+',1485,692,60,569,G,.8,1-at(587))
   prod(692,'+',['p_{26}','p_{66}','p_{66}','p_{67}'],[557.7,561.4,563.7,567.7],G)
   prod(804,'+',['p_{21}','p_{12}','p_{26}','p_{67}'],[589.1,594.7,596.9,599.7],C)
   M('p_{16}',1153,804,60,590.99,F,1.43,1-at(593.68,.76))
   line(1098,837,1223,774,593.51,F,5,.39,1-at(594.24,.44))
   line(1560,531,1560,846,604,K,5,1.7)
   under(475,641,642,611,618)
  }
  for(let i=1;i<=9;i++)M(String([0,1,2,3,9,5,6,7,4,8][i]),...q[i],46,0,B)
  return
 }
 // 1 625 complexity
 if(t<679){
  M(R`\Pr(X_4=7\mid X_0=2)`,960,114,63)
  M('4',245,422,73);M(R`\longrightarrow 100`,491,422,67,638,K)
  const step=(x:number,j:number,i:number):Point=>[x+j*86,422+390*((i+.5)/2**j-.5)]
  for(let j=0;j<6;j++)for(let i=0;i<2**j;i++){
   const p=step(766,j,i),s=628+j*2.5
   if(j)line(...step(766,j-1,i>>1),...p,s,C,3,1.08)
   g.dot(...p,7,C,at(s+1),true)
  }
  T('Exponential',1519,422,648,C,53)
  M(rec,816,752,59,655,G,2.2)
  T('Linear',1519,752,667,G,53)
  under(810,831,695,672,677,G)
  return
 }
 // 2 679 return
 // 2 717 transient
 // 2 747 closed
 // 2 776 two_classes
 // 2 792 one_class
 // 2 831 memory
 if(t<850){
  const q:Point[]=[[320,436],[620,436],[620,692],[320,692],[808,170],[1112,170],[1310,436],[1610,436],[1460,692]]
  const right=1-span(792,831,1.3)
  const flow=(i:number,j:number,s:number,h=0,c:string=W,a=1)=>arc(q[i],q[j],s,c,h,55,.94,a,6)
  for(let i=0;i<4;i++){
   node(q[i],i===0?'i':'',i===0?0:697+i*1.3,C,55)
   flow(i,(i+1)%4,697.8+i*1.77)
   flow(i,(i+1)%4,706+i*1.5,0,K,1-at(715))
   flow(i,(i+1)%4,760+i*.81,0,K,1-at(764))
   flow(i,(i+1)%4,803+i*1.1,0,K,1-at(811))
  }
  T('Recurrent',455,250,692,C,57)
  node(q[4],'',717,K,55);node(q[5],'',718,K,55)
  flow(4,5,719,-43);flow(5,4,720,-43)
  flow(4,1,722);flow(4,1,727,0,K,1-at(734))
  T('Transient',960,58,723,K,53)
  ;[6,7,8].forEach(i=>node(q[i],'',735+(i-6)*1.37,G,55,right))
  flow(6,7,738,-54,W,right);flow(7,6,739,-54,W,right)
  flow(6,8,740,0,W,right);flow(8,7,741,0,W,right)
  loop(q[8],742,W,0,51,right)
  flow(5,6,744,0,W,right)
  oval(1460,570,329,251,749,G,4.6,right)
  oval(470,570,329,251,754,C,3.4)
  T('Recurrent',1460,250,764,G,57,right)
  flow(7,6,766,-54,K,1-at(770));flow(6,8,767,0,K,1-at(770));flow(8,7,768,0,K,1-at(770))
  under(470,298,236,784,792);under(1460,298,236,787,792)
  flow(5,4,798,-43,K,1-at(805));flow(4,1,800,0,K,1-at(806))
  M(R`\Pr(X_n=i)`,1445,550,70,818,C,1.83,1-at(830))
  return
 }
 // 2 850 groups
 // 2 891 alternate
 // 2 918 thirds
 // 2 938 parity
 if(t<985){
  const centers:Point[]=[[436,217],[436,604],[1119,217],[1595,217],[1357,604]]
  const colors=[C,G,C,G,K]
  const marks=[0,875,918,919,920]
  const visible=1-at(936,1.2)
  centers.forEach((p,i)=>{
   const a=i<2?1:visible
   oval(...p,152,93,marks[i],colors[i],1.3,a)
   for(let j=-1;j<2;j++)node([p[0]+j*80,p[1]],'',marks[i]+.07,colors[i],24,a)
  })
  M('d>1',439,804,59,880,W,1,1-at(889))
  M('d=2',439,804,59,891,K)
  M('d=3',1357,804,59,920,K,1.2,visible)
  function move(i:number,j:number,s:number,a=1,c:string=W,w=5){
   const q=centers[i],p=centers[j]
   arc(q,p,s,c,i<2?182:43,i===2?152:130,1,a,w)
  }
  move(0,1,884);move(1,0,887)
  move(0,1,896,1-at(903),K,9);move(1,0,898,1-at(903),K,9)
  move(0,1,906,1-at(917),K,9);move(1,0,914,1-at(917),K,9)
  move(2,3,923,visible);move(3,4,927,visible);move(4,2,929,visible)
  T('Even',793,217,940,C);T('Odd',793,604,944,G)
  M(R`\Pr(X_n=j)`,1382,125,66,955)
  node([436,217],'j',960,K,36)
  M('0',1382,490,72,963,G);T('Odd',1191,490,963,G)
  M('>0',1382,333,69,967,C);T('Even',1191,333,967,C)
  for(let j=0;j<6;j++){
   const x=1130+j*104,s=970+j*.59
   if(j%2)bar(x,766,52,120*at(s,.48),C)
   else g.dot(x,766,12,G,at(s,.48),true)
  }
  line(1052,766,1748,766,969,L,3,.84,1,true)
  return
 }
 // 2 985 colouring
 // 2 1018 red
 // 2 1045 partition
 // 2 1072 self_loop
 // 2 1105 aperiodic
 const q:Point[]=[[0,0],[865,622],[507,622],[318,376],[507,127],[865,127],[950,376],[1455,622],[1539,376],[1355,127]]
 const marked=[1,3,5,8]
 for(let i=1;i<=9;i++){
  node(q[i],'',0,W,55)
  const k=marked.indexOf(i)
  if(k>=0)node(q[i],'',[1020.57,1018.12,1019.34,1022.22][k],F,55)
  M(String(i),...q[i],56,0,B)
 }
 for(const [i,j] of [[1,2],[2,3],[3,4],[4,5],[5,6],[6,1],[1,7],[7,8],[8,9],[9,1]]){
  arc(q[i],q[j],0,L,0,55,.86,1,5)
  const k=marked.includes(i)
  arc(q[i],q[j],k?1029:1034,k?F:W,0,55,1.2,1-at(1038),8)
 }
 const a=1-at(1064)
 for(let i=0;i<2;i++){
  const x=636+i*636,grp=i?[2,4,6,7,9]:marked
  grp.forEach((v,j)=>node([x+(j-(grp.length-1)/2)*95,794],String(v),1045+.22*j,i?W:F,37,a))
 }
 arc([789,794],[1069,794],1049,F,-39,47,.8,a)
 arc([1069,794],[789,794],1051,W,-39,47,.8,a)
 loop(q[7],1076,K,0,55,1,2.2,7)
 M('7'+R`\to 7`,824,793,58,1098,K)
 M(R`\text{not periodic}`,1260,793,56,1111.43,K,2.33)
 line(973,793,1065,793,1109.2,K,5,1.31,1,true)

}
