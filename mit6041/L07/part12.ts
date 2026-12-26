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
 // A point and its projections are used before any numerical example.
 function grid(x:number,y:number,w:number,alpha:number){
   ln(x,y,x+w+55,y,C,1,alpha,4,true)
   ln(x,y,x,y-w-55,G,1,alpha,4,true)
   m(x+w+95,y,'X',0,57,W,1,alpha)
   m(x,y-w-98,'Y',0,57,W,1,alpha)
 }
 const joint='p_{X,Y}(x,y)',cond='p_{X@mid Y}(x@mid y)',triple='p_{X,Y,Z}(x,y,z)'
 if(t<88){
   const move=at(55.7,1.68)
   label(960,193,'6.041',0,72,C,1-at(54.3))
   label(960,426,'Discrete random variables',29.8,79,W,1-move)
   label(960,673,'Quiz 1',41,58,K,1-move)
   m(960,168,joint,56.5,85,W,1.65)
   m(960,349,triple,63,77)
   label(960,565,'Conditioning',67.6,59,C)
   label(960,673,'Independence',70,59,G)
   label(960,782,'Expectation',76.8,59,K)
   return
 }
 if(t<313){
   const pick=at(124,1.2),fixed=at(160.7,.8)-at(200),column=at(217)-at(245),pair=at(258)
   grid(209,704,479,1)
   const x=500,y=412
   rect(210,y-39,478,78,G,.57*fixed)
   rect(x-39,226,78,478,C,.56*column)
   ln(x,704,x,y,C,at(100,1.4));ln(209,y,x,y,G,at(103.4,1.4))
   m(x,770,'x',100,59,C);m(143,y,'y',103.4,59,G)
   g.dot(x,y,14+6*pick,K,at(105),true)
   const trace=at(169,8.3)
   if(trace>0)g.dot(246+407*trace,y,12,W,fixed*(1-at(181.4)),true)
   for(let j=0;j<3;j++)g.dot(x,266+j*146,15,K,column*at(229+1.9*j,.5),true)
   if(t<247){
    m(1350,147,'p_X(x)=P(X=x)',0,64)
    m(1350,310,joint+'=P(X=x,Y=y)',114.3,57,W,2.22)
    m(1350,480,cond+'=P(X=x@mid Y=y)',133.8,55,W,2.33)
    mark(1179,539,289,153,179,G)
    row(691,[['@sum_x',185.7], [cond,187.25,W,2.5],['=1',189.9,K,1.6]],65,1350,1-at(209))
    m(1350,691,'p_X(x)=@sum_y '+joint,212.1,65)
    mark(1355,795,513,236,244)
   }else{
    m(1350,130,joint,0,72)
    m(1350,273,'=p_X(x)@,p_{Y@mid X}(y@mid x)',256.4,68,W,2.21)
    m(1115,467,'A=\\{X=x\\}',279.1,60)
    m(1595,467,'B=\\{Y=y\\}',283.5,60)
    row(657,[['P(A@cap B)',289],['=P(A)',294,C],['P(B@mid A)',298,G]],66,1350)
    mark(1338,339,617,305)
   }
   return
 }
 if(t<440){
   const a=at(335,2.75),near=at(388,2.2),sum=at(417,6.5)
   // Oblique coordinate lattice: fixed x selects an entire y,z plane.
   const proj=(u:number,v:number,w:number):Point=>[172+417*u+187*v,671-405*w-156*v]
   const o=proj(0,0,0)
   for(const [k,pt,l,c] of [[0,proj(1.17,0,0),'X',C],[1,proj(0,1.04,0),'Y',G],[2,proj(0,0,1.25),'Z',K]] as const){
    ln(...o,...pt,c,k===2?a:1,1,5,true)
    m(pt[0]+(k===2?0:48),pt[1]-(k===2?56:0),l,k===2?336:0,58)
   }
   const plane=[proj(.65,0,0),proj(.65,1,0),proj(.65,1,1),proj(.65,0,1)]
   g.poly(plane,{a:near,fill:C,fillAlpha:.5,line:C,st:4})
   for(let u=0;u<=4;u++){
     const y=proj(.65,u*.25,0),z=proj(.65,0,u*.25)
     ln(...y,...proj(.65,u*.25,1),G,sum,near,2)
     ln(...z,...proj(.65,1,u*.25),K,sum,near,2)
   }
   m(444,732,'x',375,59,C)
   g.dot(...proj(.65,.5,.6),16,W,span(359,405),true)
   m(1309,192,joint,0,68)
   m(1309,357,triple,349,66)
   mark(1309,418,410,367,373)
   row(594,[['p_X(x)',375],['=@sum_{y,z}',396.5,W,2.35],[triple,400.8,W,2.48]],62,1309)
   mark(1320,713,697,430)
   return
 }
 if(t<540){
   m(960,134,joint+'=p_X(x)@,p_{Y@mid X}(y@mid x)',0,71)
   row(331,[[triple,468],['=p_X(x)',481,C],['p_{Y@mid X}(y@mid x)',487,G],['p_{Z@mid X,Y}(z@mid x,y)',496,K,2.4]],62)
   row(577,[['P(A@cap B@cap C)',509],['=P(A)',524,C],['P(B@mid A)',529,G],['P(C@mid A@cap B)',533,K]],65)
   mark(960,723,1424,536.4)
   return
 }
 if(t<824){
   m(960,126,'P(A@cap B)=P(A)P(B)',0,66,W,1,1-at(674))
   m(960,281,'X,@ Y,@ Z',550,68,W,1,1-at(586))
   m(960,316,triple+'=p_X(x)@,p_Y(y)@,p_Z(z)',589.1,75,W,2.45)
   m(960,465,'@forall @ x,y,z',643.2,68,K,1.4,1-at(673))
   mark(1213,392,678,607,628)
   if(t>=674){
     row(502,[[cond,695],['=',700],['p_X(x)',701]],77)
     mark(1194,582,223,709,723,C)
     mark(801,582,377,724,734,G)
     m(1518,502,'p_Y(y)>0',757.9,57,K,2.45)
     row(715,[['p_{X@mid Y,Z}(x@mid y,z)',786,W,2.5],['=',792],['p_X(x)',793.5]],68)
     mark(960,807,738,814)
   }
   return
 }
 // The original projector table, from top y=4 to bottom y=1.
 const data=[[1,2,2,0],[2,4,1,2],[0,1,3,1],[0,1,0,0]]
 const A=at(929,3.9),reduce=at(972.4,3.8),crop=at(970.53,1.3)
 const x=mix(222,391,reduce),y=mix(151,301,reduce),cell=mix(147,192,reduce)
 const above=span(1014.75,1029.1),below=span(1030,1045)
 const row1=span(873,880),row3=span(880.65,887)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const a=i<2&&j<2?1:1-crop
   if(!a)continue
   const u=x+j*cell,v=y+i*cell,w=data[i][j]
   const focus=i===3?row1:i===1?row3:0
   rect(u,v,cell,cell,C,a*(.24+w*.12)*(w?1:0))
   rect(u,v,cell,cell,G,.44*a*focus)
   rect(u,v,cell,cell,G,.37*a*(i===0?above:i===1?below:0))
   g.rect([u,v,cell,cell],W,2,a,true)
   if(w){
    const cx=u+cell/2,cy=v+cell/2
    const k=at(975,1.13)
    m(cx,cy,'@frac{'+w+'}{20}',0,52,W,1,a*(1-k))
    m(cx,cy-25,''+w,977.24+i+j*.5,55,W,1,a)
    ln(cx-40,cy+16,cx+40,cy+16,K,at(988+i*.6+j*.4,.5),a)
    m(cx,cy+56,'9',989+i+j*.74,55,K,.7,a)
   }
 }
 for(let i=0;i<4;i++){
  const op=i<2?1:1-crop
  m(x-56,y+(i+.5)*cell,''+(4-i),0,49,G,1,op)
  m(x+(i+.5)*cell,y+cell*(4-2*crop)+51,''+(i+1),0,49,C,1,op*(1-span(969.6,973,.7)))
 }
 m(x-54,y-68,'Y',0,55)
 m(x+(4-2*crop)*cell+62,y+cell*(4-2*crop)+49,'X',0,55,W,1,1-span(969.6,973,.7))
 g.rect([x+cell,y+3*cell,cell,cell],K,7,span(843,850),true)
 g.rect([x,y,cell*2,cell*2],D,6,A*(1-reduce),true)
 m(x+cell,y-65,'A',958.4,68,D,1,1-reduce)
 if(t<940){
  m(1336,157,joint,0,71)
  m(1336,322,'P(X=2,Y=1)=@tfrac{1}{20}',844.5,61,W,2,1-at(861))
  m(1336,326,'Y=1@ @Rightarrow@ X=2',875,65,W,1.6,1-at(920))
  m(1336,469,'Y=3@ @Rightarrow@ X@in@{1,2,3,4@}',882.4,60,W,1.6,1-at(920))
  label(1336,690,'Not independent',902.6,57,D)
  m(1336,379,'X@le2,@quad Y@ge3',925,66)
 }else{
   row(142, [['p_{X,Y}',945],['(x,y)',948.4,W,2.43]],71,1370,1-at(955))
   m(1370,142,'p_{X,Y@mid A}(x,y)',955.96,68)
   m(1370,352,'1:2:2:4',979,64,K,1.6,1-at(1002))
   m(1370,517,'1+2+2+4=9',992,60,W,1.6,1-at(1002))
   m(1370,347,'Y=4',1015,62,G,1,above)
   m(1370,347,'Y=3',1031,62,G,1,below)
   m(1370,492,'1:2',1026.1,80,K,1,1-at(1051))
   row(332,[['p_{X@mid Y,A}',1060.4,W,2.45],['(x@mid y)',1067.6,W,2.49]],61,1368)
   row(453,[['=',1070.7],['p_{X@mid A}(x)',1073.8,W,2.5]],62,1368)
   m(1368,604,'(@tfrac{1}{3},@tfrac{2}{3})',1087,65,K,1,1-at(1136))
   for(let j=0;j<2;j++){
    m(x+(j+.5)*cell,y-96,'@tfrac{'+(j+1)+'}{3}',1119+3*j,57,C)
    m(x-165,y+(j+.5)*cell,'@tfrac{'+(j+1)+'}{3}',1126+5*j,57,G)
   }
   m(1368,626,'p_{X,Y@mid A}(x,y)=p_{X@mid A}(x)p_{Y@mid A}(y)',1137.15,48,W,2.31)
   for(let j=0;j<2;j++)g.rect([x+j*cell,y,cell,cell],K,7,span(1142+3*j,1144+3*j),true)
   label(1368,785,'Conditionally independent',1161.6,53,K)
 }

}
