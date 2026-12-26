import {Stage,Clock,PALETTE as P,onAt,mix,clamp,texBounds,type Point} from '../../studio/core'
const {white:W,gloss:L,cyan:C,green:G,gold:K,coral:H,purple:V}=P
const pi=Math.PI
const tx=(s:string)=>s.replaceAll('@','\\')
export function paint(g:Stage,b:Clock,id:string){
 const t=b.frame/60,at=(s:number,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60))
 const span=(s:number,e:number,d=.75)=>at(s,d)*(1-at(e,d))
 function q(s:string,x:number,y:number,n=62,start=0,c:string=W,a=1,d=1.68,align:'center'|'left'|'right'='center'){
  const w=at(start,d)
  if(w*a>0)g.tex(tx(s),x,y,n,'formula',{align,a:a*clamp(6*w),color:c,write:w})
 }
 function row(y:number,z:[string,number,string?,number?][],n=63,x=960,a=1){
  const widths=z.map(([s])=>texBounds(tx(s),0,0,n,'left')[2])
  let u=x-(widths.reduce((m,v)=>m+v,0)+17*(z.length-1))/2
  z.forEach(([s,start,c,d],i)=>{q(s,u,y,n,start,c,a,d,'left');u+=widths[i]+17})
 }
 function word(s:string,x:number,y:number,n=54,start=0,c:string=W,a=1){
  g.text(s,x,y,n,'anchor',{a:a*at(start,.75),color:c,align:'center'})
 }
 function line(x:number,y:number,u:number,v:number,c:string=L,start=0,w=4,a=1,d=1,arrow=false){
  const p=at(start,d);g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,a*clamp(p*8),arrow,true)
 }
 const B=P.bg
 function arc(x:number,y:number,rx:number,ry:number,c:string,s=0,a=1,d=1.3,w=5,angle=0){
  const p=at(s,d),u=Math.cos(angle),v=Math.sin(angle)
  if(a*p>0)g.path(Array.from({length:85},(_,i)=>{const z=pi*(2*p*i/84-.5),h=rx*Math.cos(z),k=ry*Math.sin(z);return [x+h*u-k*v,y+k*u+h*v]}),c,w,a,true)
 }
 const key=id.split('_')[2],is=(...s:string[])=>s.includes(key)
 function graph(x:number,y:number,w:number,h:number,f:(v:number)=>number,c:string,s=0,a=1,d=2,fill=0,st=6){
   const p=at(s,d),n=Math.floor(100*p),pts=Array.from({length:n+1},(_,i):Point=>[x+w*i/100,y-h*f(i/100)])
   if(n<100)pts.push([x+w*p,y-h*mix(f(n/100),f((n+1)/100),p*100-n)])
   if(p*a===0)return
   if(fill)g.poly([[x,y],...pts,[x+w*p,y]],{fill:c,a:a*fill})
   g.path(pts,c,st,a*clamp(p*6),true)
 }
 function arrow(x:number,y:number,u:number,v:number,s=0,c:string=W,a=1,d=1.2){line(x,y,u,v,c,s,5,a,d,true)}
 function under(x:number,y:number,w:number,s:number,c:string=K,e=3000){line(x-w/2,y,x+w/2,y,c,s,5,1-at(e,.7),1.1)}
 function box(x:number,y:number,w:number,h:number,c:string,a=1){
   g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{fill:c,a})
 }
 function gaussian(v:number,m:number,s:number){return Math.exp(-.5*((v-m)/s)**2)}
 const post=(u:number)=>gaussian(u,.257,.066)+.748*gaussian(u,.656,.142)
 function density(x:number,y:number,w:number,h:number,s=0,a=1,axis=0){
  line(x-20,y,x+w+20,y,L,axis,4,a);q('@theta',x+w+64,y,56,axis,K,a)
  graph(x,y,w,h,post,C,s,a,3,.37)
 }
 const peak=.258,center=.50052
 function prior(x:number,y:number,w:number,h:number,s:number,c:string=V,a=1){
  line(x,y,x+w,y,L,0,4,a)
  graph(x,y,w,h,v=>gaussian(v,.5,.157),c,s,a,2.6,.38)
 }
 const events=[0,.14,.2,.26,.29,.305,.321,.44,.59,.64,.81,.827,.94]
 function stream(x:number,y:number,w:number,s=0,a=1){
  arrow(x-26,y,x+w+70,y,s,L,a)
  events.forEach((p,i)=>line(x+w*p,y-55,x+w*p,y+18,i===7?K:C,s+p*3,11,a,.4))
 }
 function scope(x:number,y:number,w:number,s=0){
  const f=(r:number)=>Math.cos((r-.5)*pi*1.2)
  const dots=[.03,.18,.31,.36,.56,.69,.73,.85,.94]
  dots.forEach((v,i)=>g.dot(x+v*w,y-w*.22*f(v)+[18,-28,27,-35,40,-24,35,-18,25][i],10,C,at(s+i*.55,.7),true))
 }
 function wave(x:number,y:number,w:number,h:number,c:string,s:number,noise=0,a=1){
  graph(x,y,w,h,v=>Math.sin(pi*6*v)*Math.sin(pi*v)+noise*(Math.sin(93*v)+.6*Math.sin(201*v)),c,s,a,2)
 }
 if(is('bank')){
  const intro=at(27,2.4);word('Reality',mix(960,435,intro),mix(363,225,intro),78-14*intro,0,C)
  word('Model',1470,225,64,40,G)
  stream(150,392,560,29)
  word('Data',960,704,64,51,K)
  arrow(478,463,844,660,47.8,C)
  arrow(1080,660,1438,470,54.5,G)
  word('Poisson?',1470,341,63,65.5,W)
  q('@lambda@,?',1470,436,59,70.6,K)
  arrow(1300,225,633,225,79,K,1,2.4)
  under(435,282,198,88,C,97)
 }
 if(is('poll')){
  const a=1-at(123,1.25)
  for(let i=0;i<9;i++)for(let j=0;j<7;j++){
   const x=270+i*76,y=180+j*76,sel=(i*7+j*5)%10===0,o=at(113+(i+j)*.08)
   const col=(i*7+j*9)%13<6?C:G
   g.dot(x,y,24,col,a,true)
   if(sel){
    arc(x,y,33,33,K,113+(i+j)*.08,a,.7,4)
    g.dot(mix(x,1290+(i%3)*108,o),mix(y,200+j*69,o),23,col,a,true)
   }
  }
  arrow(1200,728,888,728,117.4,K,a)
  const trial=at(123.6)
  for(let i=0;i<2;i++){
    const x=531+i*714
    arc(x,350,118,118,i?G:C,123.7,trial)
    line(x-36,382,x+36,316,i?G:C,124,68,trial,.85)
    if(!i)line(x+3,347,x+36,316,K,126.4,68,trial,.75)
    arrow(x,505,x,627,129.8,L,trial)
    word('Results',x,694,54,132,i?G:C)
  }
  q('?',888,695,80,138.5,K)
 }
 if(is('films')){
  const x=577,y=155,dx=104,dy=67
  word('Movies',994,82,55,153,C)
  word('People',390,440,56,158,G)
  for(let j=0;j<10;j++)for(let i=0;i<9;i++){
   const a=.52+.48*at(153+(j+i)*.13),X=x+i*dx,Y=y+j*dy
   const hole=j===3&&i===6,hit=j===4&&i===2
   const rated=!hole&&(hit||(i*17+(j===6?3:j)*7)%11<7||i===6&&j===6)
   g.rect([X-44,Y-26,88,52],L,2,a*.74)
   if(rated)box(X-43,Y-25,86,50,(j===3||j===6)?G:C,a*at(161+(i+j)*.14)*(.51+.46*((i*13+(j===6?3:j)*5)%8)/7))
   if(hit)q('4',X,Y,48,169,W)
   if(hole)q('?',X,Y,55,181,K)
  }
  for(let j of [3,6])g.rect([x-55,y+j*dy-31,941,62],K,4,at(j===3?186:191))
  line(x+6*dx,y+6*dy-26,x+6*dx,y+3*dy+31,K,196,5,1,1.5,true)
 }
 if(is('prices')){
  const a=1
  line(202,707,1774,707,L,0,4,a);line(202,707,202,148,L,0,4,a)
  const series=[.43,.47,.54,.44,.38,.27,.34,.28,.36,.43,.47,.41,.46,.49,.56,.54,.56,.61,.65,.67,.7,.76,.73,.79,.81,.86,.84,.9,.87,.92,.94,.83,.69,.75,.73,.8,.89]
  const pts:Point[]=series.map((v,i)=>[244+i*34,675-535*v+12*Math.sin(i*29)])
  const p=at(219,5),n=Math.floor(p*36)
  if(n<36)pts[n+1]=[244+p*36*34,mix(pts[n][1],pts[n+1][1],p*36-n)]
  g.path(pts.slice(0,n+2),C,6,a,true)
  word('S & P',454,194,60,223,W,a)
  q('?',1626,211,99,238,K,a)
 }
 if(is("noise")){
  const b=1
  line(244,432,1688,432,L,0,3,b)
  wave(244,432,1444,235,C,0,.4,b*at(245.1,2.4))
  wave(244,432,1444,235,K,0,0,b*at(258,2.5))
 }
 if(is('orbit','inverse','methods')){
  const later=is('inverse','methods'),x=later?848:280,y=later?532:490,w=later?880:1320
  scope(x,y,w,later?0:263)
  graph(x,y,w,w*.22,v=>Math.cos((v-.5)*pi*1.2),K,later?0:278,1,3.3)
  if(!later){
   graph(x,y,w,w*.22,v=>1.1-6*(v-.5)**2,G,284,1-at(291),2.7)
   graph(x,y,w,w*.22,v=>.89-2*(Math.sqrt(.124+4.2*(v-.5)**2)-.352),V,286,1-at(291),2.7)
   for(let v of [.18,.56,.73])line(x+w*v,y-w*.22*Math.cos((v-.5)*pi*1.2),x+w*v,y-w*.22*Math.cos((v-.5)*pi*1.2)+(v===.18?-28:35),H,292,5,1-at(303))
  }else{
   word('Probability',404,291,63,324,C)
   word('Inference',404,619,63,321,K)
   arrow(232,348,232,554,338,C)
   arrow(566,554,566,348,357,K)
   under(404,346,282,373,C,386)
   under(404,676,251,395,K,429)
   under(404,676,251,442,K,450)
   graph(x,y,w,w*.22,v=>1.125-5.5*(v-.5)**2,G,402,1,3.4)
   graph(x,y,w,w*.22,v=>.925-3.22*(v-.505)**2,V,418,1,3.4)
  }
 }
 if(is('tests')){
  scope(204,463,522)
  const state=1-at(475)
  graph(204,463,522,115,v=>Math.cos((v-.5)*pi*1.2),K,0,state)
  graph(204,463,522,115,v=>1.125-5.5*(v-.5)**2,G,459,state)
  graph(204,463,522,115,v=>.925-3.22*(v-.505)**2,V,463,state)
  word('Statistics',1293,452,69,0,V,state)
  under(1293,509,291,454,H,475)
  word('Data',454,663,56,0,C)
  arrow(785,430,1065,430,476,W)
  word('Test',1236,430,63,485,V)
  arrow(1353,430,1537,430,488,W)
  q('?',1653,428,94,491,K)
  word('Assumptions',1236,176,55,512,G)
  arrow(1236,236,1236,348,513,G)
  word('Guarantees?',1236,700,56,516,K)
 }
 if(is('channel','identify','infer','both')){
  const a=1-at(568)
  word('Model',528,343,61,0,G,a)
  word('Data',1392,343,61,0,C,a)
  arrow(666,343,1260,343,544,C,a,2.6)
  arrow(1260,522,666,522,553,K,a,2.6)
  const start=is('channel')
  const mk=(s:number)=>start?s:0
  arrow(366,378,607,378,mk(569.6),W)
  q('X',271,378,88,mk(567),C,start?1-at(596.4):0)
  q('S',271,378,88,mk(597.45),G)
  const ps=[[620,274],[942,274],[942,482],[620,482],[620,274]]
  for(let j=0;j<4;j++)line(ps[j][0],ps[j][1],ps[j+1][0],ps[j+1][1],G,mk(571+j*.72),5)
  q('a',780,378,92,mk(574.3),K)
  arrow(943,378,1172,378,mk(577.1))
  wave(200,160,317,74,G,mk(579.4))
  wave(980,546,276,36,G,mk(583.4))
  arc(1242,378,63,63,C,mk(589))
  q('+',1242,378,74,mk(590),C)
  arrow(1242,157,1242,303,mk(591.6),H)
  q('W',1242,107,65,mk(593.6),H)
  arrow(1306,378,1572,378,mk(595.2))
  q('X',1654,378,88,mk(601.1),C)
  wave(1410,160,326,41,C,mk(604.6),.62)
  row(687,[['X',mk(607),C],['=',mk(607.5)],['a',mk(608),K],['S',mk(608.5),G],['+W',mk(609),H]],74)
  under(780,443,96,618,K,672)
  under(271,445,109,633,G,648)
  under(1654,445,105,640,C,653)
  word('System identification',777,792,46,664,K,1-at(669))
  under(271,445,109,685,G,697)
  under(1654,445,105,689,C,698)
  row(804,[['S,X',703,G],['@longrightarrow',704],['a',705,K]],57,546)
  row(804,[['a,X',707,K],['@longrightarrow',708],['S',709,G]],57,1374)
  under(546,854,269,729,K,736)
  under(1374,854,269,735,G,741)
 }
 if(is('radar','compare')){
  const c=at(800.6,1.4),x=960-485*c
  const y=409-48*c,a=1-at(780)
  row(417,[['a,S',0,G],['@longrightarrow',0],['X',0,C]],65,960,1-at(763))
  word('Hypothesis testing',x,124,57,758,C)
  for(let j=0;j<3;j++)arc(x,y,59+j*57,59+j*57,G,764+j*.5,a)
  line(x,y,x+114,y-111,G,768,5,a)
  g.dot(x+84,y-83,12,K,span(771,774),true)
  line(x-200,y,x+200,y,G,764,2,a);line(x,y-196,x,y+196,G,764,2,a)
  const k=at(779.5)
  for(let j=0;j<4;j++){
   const u=x-230+155*j
   g.dot(u,y,31,[C,G,V,K][j],k,true)
   if(j===1)arc(u,y,51,51,W,786,k)
  }
  q('P(@mathrm{correct})',x,664,63,794,G,1-at(834))
  q('P(@mathrm{error})',x,664,63,839,H)
  arrow(x+276,705,x+276,610,797,G,1-at(832))
  word('Estimation',1436,124,57,802,G)
  line(1102,y,1770,y,L,804,4)
  g.dot(1445,y,15,G,at(807),true)
  const u=1667-145*at(812,3.24)
  g.dot(u,y,13,K,at(809),true)
  line(1445,y+60,u,y+60,H,812,6)
  line(595,750,1321,750,W,856,3,1-at(863),2.5)
  q('f',1445,y-68,62,818,G)
  q('@hat f',u,y-68,62,825,K)
  q('|@hat f-f|',1436,664,63,843,H)
  under(x,y+89,528,831,C,835)
  under(1436,y+89,609,836,G,840)
 }
 if(is('classic','bayes','hats','debate')){
  const shift=at(963,2.5)
  q('@theta',960,437,137,0,K,1-at(890.3))
  line(217,526,736,526,G,872,5,1-at(889))
  line(1184,526,1703,526,V,875,5,1-at(889))
  word('Classical',481,457,60,877,G,1-at(889))
  word('Bayesian',1441,457,60,878,V,1-at(889))
  under(321,498,101,900,G,911)
  under(960,535,160,882,K,889)
  function flow(y:number,bay:boolean){
   const a=bay?shift:1,off=bay?78:0
   word(bay?'Bayesian':'Classical',322,y-137,50,bay?964:890,bay?V:G,a)
   q(bay?'@Theta':'@theta',321,y,84,bay?968:892,bay?V:G,a)
   if(bay)prior(169,y+137,306,85,985,V,at(985))
   else word('Mass of electron',320,y+107,46,911,L)
   arrow(414,y,538,y,923+off,W,a)
   const w=at(923+off)
   g.rect([553,y-64,402,128],C,4,w*a,true)
   q(bay?'p_{X|@Theta}(x|@theta)':'p_X(x;@theta)',754,y,50,926+off,C,a)
   q('N',754,y-203,55,935,H,a)
   arrow(754,y-161,754,y-72,936,H,a)
   arrow(955,y,1232,y,939+off,C,a)
   q('X',1096,y-61,60,939+off,C,a)
   word('Estimator',1395,y,57,941+off,W,a)
   arrow(1549,y,1655,y,943+off,G,a)
   q('?',1750,y,68,944+off,K,a*(1-at(1098)))
   q('@Theta',1750,y,78,1100,K,a)
   line(1732,y-40,1750,y-54,K,1105,5,a,.54);line(1750,y-54,1768,y-40,K,1105.54,5,a,.54)
  }
  flow(423-156*shift,false);flow(678,true)
  under(321,498,101,950,K,957)
  under(321,335,101,1034,G,1037)
  under(1395,740,278,1047,V,1055)
  under(1750,323,97,1063,K,1071)
  under(1750,736,97,1064,K,1071)
  under(1096,234,106,1079,C,1092)
  under(1395,335,280,1083,G,1092)
  under(322,589,223,1116,V,1122)
  under(322,177,223,1121,G,1136)
  under(322,589,223,1141,V)
 }

}
