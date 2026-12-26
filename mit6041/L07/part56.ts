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
 const v='@operatorname{var}',vx=v+'(X)',vi=v+'(X_i)',expo='E[X]',ei='E[X_i]',iq='E[X_i^2]'
 const total='X=@sum_{i=1}^{n}X_i',mean=expo+'=@sum_{i=1}^{n}'+ei
 const bin='@sum_{k=0}^{n}k{n @choose k}p^k(1-p)^{n-k}'
 const a='@frac{1}{n}',q='@frac{1}{n-1}',ij='X_i X_j',prod='E['+ij+']'
 const sumsq='@sum_{i=1}^{n}X_i^2',sumcross='@sum_{i@ne j} X_i X_j'
 const sq='E[X^2]',identity=vx+'='+sq+'-E[X]^2'
 function coin(x:number,y:number,p:number,c:string,op=1){
   if(op<=0)return
   const r=91
   g.dot(x-7,y+4,r,W,op,true)
   g.dot(x,y,r,c,op,true)
   const q:Point[]=[]
   for(let j=0;j<=80;j++)q.push([x+r*.82*Math.sin(j*Math.PI/40),y+r*.82*Math.cos(j*Math.PI/40)])
   g.path(q,W,3,op,true)
   m(x,y,p?'H':'T',0,85,P.bg,1,op)
 }
 if(t<2014){
   const lift=at(1936,2.18),split=at(1977,2.7),x=mix(960,515,split)
   if(t<1916){
     m(960,309,'E[X+Y]=E[X]+E[Y]',0,72)
     m(960,562,'X@perp Y@quad@Longrightarrow@quad E[XY]=E[X]E[Y]',0,64)
     return
   }
   label(960,161,'Binomial',0,66,C,1-lift)
   const yy=mix(383,216,lift)
   coin(x-186,yy,1,K)
   coin(x+186,yy,0,G)
   m(x-186,yy+173,'p',1927,67,K)
   m(x+186,yy+173,'1-p',1929,67,G)
   row(651,[[expo,1938.1],['=',1945],['@sum_{k=0}^{n} k',1949,W,2.16],['{n @choose k}p^k(1-p)^{n-k}',1959,K,2.39]],61)
   mark(1194,795,548,1963,1974)
   m(1362,210,'X_i',1984,75)
   m(1310,356,'1',1990,69,K)
   m(1470,356,'0',1991,69,G)
   label(1391,463,'Indicator',1996,48,W)
   ln(389,306,1269,355,K,at(2007,1.27),1-at(2011),4,true)
   return
 }
 if(t<2092){
   m(960,134,'X_i@in@{0,1@}',0,61)
   row(309,[['@sum_{i=1}^{n}X_i',2017.2,W,2.3],['=X',2028,C]],65)
   row(516,[[ei,2042],['=1@cdot p',2049,K],['+0@cdot(1-p)',2052],['=p',2056,K]],69)
   row(724,[[expo,2058],['=n@cdot p',2061,K,2.41]],66,960,1-at(2076))
   row(729,[[bin,2077.1,W,2.4],['=pn',2085.4,K,2.35]],56)
   return
 }
 if(t<2241){
   m(960,100,ei+'=p',0,68)
   row(241,[[vi,2093],['=p(1-p)^2+',2105,K,2.28],['(1-p)(0-p)^2',2114,G,2.38]],65)
   row(400,[[vi,2133],['=',2135],[iq+'-',2137],['E[X_i]^2',2139.2]],64)
   row(537,[['X_i^2=X_i',2157],['@Longrightarrow',2164,L],[iq+'=p',2168,K,2.4]],62,960,1-at(2198))
   row(660,[[vi,2171],['=p-',2172,K],['p^2',2176],['=p(1-p)',2180,K]],63,960,1-at(2198))
   mark(961,305,1077,2186,2193)
   row(602,[[vx,2206],['=@sum_i',2216], [vi,2219],['=np(1-p)',2225,K,2.43]],63)
   m(960,787,'E[X]=np',2234,63)
   return
 }
 if(t<2333){
   m(960,109,vx+'=np(1-p)',0,76)
   const u=at(2256.2,2.41),x=441,y=734,w=1042,h=458
   ln(x,y,x,y-h-68,L,at(2251.27,1.5),1,4,true)
   ln(x,y,x+w+69,y,L,at(2253.5,1.58),1,4,true)
   m(x-126,y-h-39,vx,2250,54)
   m(x+w+112,y,'p',2260,62,K)
   if(u>0){
    const pts:Point[]=[]
    for(let j=0;j<=88;j++){
     const p=u*j/88
     pts.push([x+p*w,y-4*p*(1-p)*h])
    }
    g.poly([...pts,[x+u*w,y]],{fill:C,fillAlpha:.22,a:clamp(u*6)})
    g.path(pts,C,8,clamp(u*6),true)
   }
   m(x,y+63,'0',2259.6,52)
   m(x+w,y+63,'1',2261.2,52)
   m(x+w*.5,y+70,'@tfrac{1}{2}',2268.7,57,K,2.23)
   const p=.5+.447*span(2301.8,2318.4,2.1),v=4*p*(1-p)
   const xp=x+w*p,yp=y-h*v
   ln(xp,y,xp,yp,K,at(2266.36,1.63))
   g.dot(xp,yp,14,K,at(2266.7),true)
   return
 }
 // Identical silhouettes; indices identify their owners, not a visible marking on a real hat.
 function hat(x:number,y:number,k:number,col:string,op=1){
   if(op<=0)return
   const poly=(p:Point[],c:string)=>g.poly(p.map(([u,v])=>[x+u*k,y+v*k]),{fill:c,a:op,st:3})
   poly([[-106,-100],[106,-100],[86,56],[-86,56]],col)
   poly([[-91,12],[91,12],[87,47],[-87,47]],K)
   poly([[-151,46],[-97,38],[-85,48],[85,48],[97,38],[151,46],[146,64],[112,79],[-114,79],[-146,65]],col)
   poly([[-90,-90],[-62,-90],[-50,5],[-73,5]],W)
   ln(x-141*k,y+57*k,x+141*k,y+57*k,W,1,.59*op,2)
 }
 if(t<2413){
   const set=at(2356,1.6),swap=at(2362,3),collect=at(2374,1.7)
   m(960,120,'n',2366,76,K)
   for(let j=0;j<4;j++){
    const x=318+428*j,xx=318+428*mix(j,[2,1,3,0][j],swap)
    const y=364-204*Math.sin(Math.PI*swap)*(j===3?1:j===0?-1:0)
    hat(xx,y,.81,C,at(2348.8+j*.16,1))
    m(x,638,['1','2','@ldots','n'][j],2356+j*.27,60,W,1,set)
    ln(x,553,x,494,L,at(2358),1-at(2361),4,true)
    ln(x-62,698,x+62,698,K,collect,j===1?1:0,6)
   }
   label(960,772,'Equally likely',2392,63,G)
   m(960,332,expo+'=np',0,63,W,1,1-at(2348.7))
   m(960,558,vx+'=np(1-p)',0,63,W,1,1-at(2348.7))
   return
 }
 if(t<2529){
   const u=at(2418,1.5)
   hat(343,237,1.32,C)
   m(343,486,'i',0,76)
   m(1194,132,total,2420,69,W,2.28)
   row(346,[['X_i=',2426],['1',2430,K],['@quad@text{or}@quad',2432,L],['0',2433]],67,1223)
   row(525,[['P(X_i=1)',2459],['='+a,2474,K]],66,1219)
   row(727,[[ei,2478],['=1@cdot'+a,2480],['+0@Big(1-'+a+'@Big)',2485],['='+a,2490.4,K,2.45]],62,1080)
   mark(1184,241,528,2499)
   return
 }
 if(t<2558){
   const last=at(2539.65,1.64)
   for(let i=0;i<10;i++){
    const x=270+345*(i%5),y=214+339*Math.floor(i/5)
    const p=i===9?last:at(2531.71+i*.19,.83)
    hat(x,y-29*(1-p),.72,i===9?K:C,i===9?.32+.68*last:1)
    m(x,y+135,'X_{'+(i+1)+'}',0,49)
    m(x+83,y+135,'=1',0,49,G,1,p)
   }
   label(960,813,'Not independent',2554,52,K)
   return
 }
 if(t<2648){
   m(960,126,total,0,65)
   label(960,303,'Not independent',0,54,D)
   m(960,463,'E[X_i]='+a,0,66)
   row(665,[[mean,2582,W,2.3],['=n@cdot'+a,2596],['=1',2600,K]],64)
   label(960,819,'Always',2589,46,K)
   return
 }
 if(t<2784){
   row(113,[[identity,0],['='+sq+'-1',2669,K]],61)
   m(960,306,total,2683,64,W,1.8,1-at(2692.4))
   m(960,304,'X^2=@Big(@sum_i X_i@Big)^2',2695,61,W,2.46)
   row(527,[['X^2=',2704],[sumsq,2706,C],['+',2710],[sumcross,2712,D]],64)
   mark(796,642,226,2732,2740,C);mark(1226,642,329,2735,2740,D)
   mark(796,642,226,2768.6,2783,C);mark(1226,642,329,2781,2783,D)
   row(749,[[iq,2741],['='+ei,2756],['='+a,2760,C]],60,580)
   m(1492,749,'n@cdot'+a,2776,60,C)
   return
 }
 if(t<2944){
   const take=at(2886.44,2.49)
   row(114,[[prod,0],['=E[X_1 X_2]',2799,W,2.26],['@quad i@ne j',2938,L]],62)
   m(960,255,'X_1 X_2@in@{0,1@}',2814,60,W,1,1-at(2849))
   row(272,[['P(X_1 X_2=1)',2851],['=P(X_1=1)@cdot',2858,C],['P(X_2=1@mid X_1=1)',2863,G]],54)
   for(let j=0;j<2;j++){
    const u=530+j*828,op=j===0?1-take:1
    hat(u,480,1.04,C,op*at(2799.5+j*.3,1.45))
    m(u,640,'X_'+(j+1)+'=1',2836+j*1.51,55,K,1,op)
   }
   row(765,[['P(X_1 X_2=1)',2878],['='+a+'@cdot',2880,C],[q,2905,G,2.4],['='+prod,2931,D,2.36]],58)
   return
 }
 row(106,[[identity,0],['='+sq+'-1',0]],63)
 row(306,[['X^2=',0],[sumsq,0,C],['+',0],[sumcross,0,D]],61)
 m(1207,476,'n^2-n',2965,64,D)
 mark(1207,537,227,2985.9,2993,D)
 m(387,647,sq,0,65)
 m(625,647,'=n@cdot'+a,0,65,C)
 m(800,647,'+',0,65)
 m(974,647,'@sum_{i@ne j}',0,65,D,1,1-at(2987.95,.42))
 m(974,647,'(n^2-n)',2988.37,62,D,1.2)
 m(1170,647,'@cdot',2988.37,65)
 m(1369,647,a+'@cdot'+q,2950,65)
 m(1620,647,'=2',3003,65,K)
 row(806,[[vx,3007],['=2-1',3010],['=1',3014,K],['='+expo,3025]],59)

}
