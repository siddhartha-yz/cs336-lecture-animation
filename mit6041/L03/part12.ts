import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,type Point} from '../../studio/core';
const {cyan:C,gold:Z,green:G,white:W,gloss:D,coral:R,lightCyan:L}=P;
const T=String.raw, ink=(s:string,c:string)=>T`\textcolor{${c}}{${s}}`;
const A=ink('A',C),B=ink('B',Z),nA=ink('A^c',C),ab=T`${A}\cap ${B}`,nb=T`${nA}\cap ${B}`;
const cond=(a:string,b:string)=>T`P(${a}\mid${b})`,pa='P('+A+')',pb='P('+B+')',pab='P('+ab+')';
const ba=cond(B,A),avb=cond(A,B),product=T`${pab}=${pa}\,${pb}`;
type Term=[s:string,t:number,d?:number,dy?:number];
class Slate{
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(t:number,d=1)=>onAt(this.b,Math.round(t*60),Math.round(d*60));
 span=(s:number,e:number,d=.7)=>this.at(s,d)*(1-this.at(e,d));
 eq=(s:string,x:number,y:number,n=64,p=1,a=1,c:string=W)=>{
  if(a*p>0)this.g.tex(s,x,y,n,'formula',{write:p,a:a*clamp(p*6),color:c});
 };
 label=(s:string,x:number,y:number,a=1,n=52,c:string=W)=>this.g.text(s,x,y,n,'anchor',{a,color:c});
 row=(x:number,y:number,n:number,terms:Term[],a=1,gap=15)=>{
  if(a<=0||!this.at(terms[0][1]))return;
  const widths=terms.map(([s])=>measureTex(s,n).width);
  let l=x-(widths.reduce((v,w)=>v+w,0)+gap*(terms.length-1))/2;
  terms.forEach(([s,t,d,dy=0],i)=>{this.eq(s,l+widths[i]/2,y+dy,n,this.at(t,d),a);l+=widths[i]+gap});
 };
 line=(x:number,y:number,u:number,v:number,c:string,p=1,a=1,w=4,arrow=false)=>{
  if(a*p>0)this.g.line([x,y,mix(x,u,p),mix(y,v,p)],c,w,a*clamp(6*p),arrow,true);
 };
 mark=(x:number,y:number,w:number,s:number,e:number,c:string=Z)=>this.line(x-w/2,y,x+w/2,y,c,this.at(s,.57),this.span(s,e,.39),5);
 poly=(verts:Point[],p:number,c:string,a=1,w=4)=>{
  if(p*a<=0)return;
  const end=(verts.length-1)*p,j=Math.floor(end),pts=verts.slice(0,j+1);
  if(p<1)pts.push([mix(verts[j][0],verts[j+1][0],end-j),mix(verts[j][1],verts[j+1][1],end-j)]);
  this.g.path(pts,c,w,a*clamp(p*6),true);
 };
}
function arc(x:number,y:number,rx:number,ry:number,start=0,end=2*Math.PI):Point[]{
 return Array.from({length:97},(_,i)=>[x+rx*Math.cos(mix(start,end,i/96)),y+ry*Math.sin(mix(start,end,i/96))]);
}
function review(d:Slate){
 const {g,at,span,eq,label,row,line,mark,poly}=d;
 const open=at(32.4,2),off=1-at(41.05,1.4);
 label('Lecture 3',960,mix(404,318,open),off,68,Z);
 label('Independence of two events',960,466,at(35.95,1.1)*off,83);
 label('Review',960,108,span(41.04,45.86),57,W);
 // Original board: boundary, then omega, partition, retrace B and only later draw A.
 const offset=490*(1-at(80.14,2.7));
 const path:Point[]=[[120+offset,223],[120+offset,653],[820+offset,653],[820+offset,223],[120+offset,223]];
 const split:Point[]=[[467+offset,223],[467+offset,653],[820+offset,653],[820+offset,223],[467+offset,223]];
 const first=1-at(160.1,1);
 poly(path,at(45.97,1.86),W,1-.53*at(63.7,2.4),5);
 eq(T`\Omega`,195+offset,296,66,at(47.87,.74));
 poly([split[0],split[1]],at(53.11,.86),Z);
 eq(B,685+offset,314,71,at(55.04,1.25));
 poly(split,at(63.15,3.45),Z,1,7);
 const shade=span(63.4,98.16,1.55)+span(103.3,112,1)+span(114.1,124.5);
 g.poly(split,{fill:Z,a:.1*at(55.9,1.15)+.16*shade+.21*span(166,169.2)});
 const beyond=span(75.21,86.4),gone=at(83.2,.9);
 for(const [x,y] of [[220,409],[373,375],[295,523],[216,569],[384,565]]){
  g.dot(x+offset,y,9,W,beyond*(1-.87*gone));
 }
 eq(T`P(${ink('B^c',Z)}\mid ${B})=0`,1282,466,70,at(83.23,1.6),1-at(86.29,.81));
 const theta=Math.acos((467-404)/226),drawA=at(120.25,1.43);
 const oval=arc(404,486,226,121,-Math.PI,Math.PI);
 const lens=arc(404,486,226,121,-theta,theta);
 g.poly(oval,{fill:C,a:drawA*.12});
 const meet=at(122.57,.65);
 g.poly(lens,{fill:W,a:meet*(.24+.32*span(122.6,126.6)+.3*span(161.8,165.35)+.24*span(174.5,177.9))});
 poly(oval,drawA,C,1,5);
 eq(A,329,485,73,at(121.79,.85));
 // The two families of hatch marks separate A and its complement within B.
 for(let i=0;i<6;i++){
  const x=476+i*24,h=121*Math.sqrt(1-((x-404)/226)**2);
  line(x,486+h,x,486-h,C,at(176.1+i*.51,.5),.82,4);
 }
 for(let i=0;i<6;i++){
  const x=485+i*58;
  const y=x<630?486-121*Math.sqrt(1-((x-404)/226)**2):648;
  if(x<630)line(x,972-y,x,648,Z,at(180.24+i*.53,.24),.62,4);
  line(x,228,x,y,Z,at(179.85+i*.53,.44),x>635&&x<745?.17:.62,4);
 }
 line(775,285,840,161,W,at(183.21,.51));
 eq(nb,822,109,60,at(183.85,2.1));
 line(551,534,578,711,W,at(186.21,.75));
 eq(ab,596,768,60,at(187.04,1.91));
 label('Conditional probability',1338,102,span(89.04,96.02),54,L);
 row(1338,244,66,[[avb,93.34,2.38],['=',97.46,.43],[T`\dfrac{${pab}}{${pb}}`,98.54,2.02]],first);
 mark(1510,340,168,104.16,106.8);
 mark(1510,148,238,109.64,113.3,C);
 eq(pb+'>0',1338,393,57,at(127.8,2),first);
 mark(1510,340,168,134.8,137.3);
 label('Multiplication rule',1338,219,at(161.47,.92),51,L);
 const shift=at(161.4,1.38);
 row(1338,mix(551,321,shift),61,[[pab,137.51,1.78],['=',139.51,.39],[pb,140.32,1.58],[avb,143.05,2.17]]);
 row(1482,mix(672,432,shift),61,[['=',145.88,.50],[pa,146.4,.51],[ba,146.9,.94]]);
 mark(1338,379,622,189.53,191.26,C);
 mark(1359,490,163,200.04,201.56,C);
 mark(1583,490,241,201.6,203.64,Z);
 label('Total probability theorem',1338,566,at(171.83,1.11),51,L);
 row(1338,659,56,[[pb,172.61,.89],['=',173.81,.53],[pab,174.74,2.2],['+',177.94,.54],['P('+nb+')',179.24,2.61]]);
 row(1432,778,53,[['=',191.12,.45],[pa+ba,191.69,1.76],['+',193.47,.4],['P('+nA+')'+cond(B,nA),194.07,2.13]]);
 mark(1240,830,312,204.96,206.52,C);
 mark(1652,830,353,206.68,209.04,Z);
}
function inference(d:Slate){
 const {at,span,eq,label,row,line,mark,g}=d;
 const move=at(245.71,2.5),x=mix(960,1336,move);
 label("Bayes' rule",x,mix(115,226,move),1-at(245.67),61,L);
 row(x+106*(1-at(235.07)),mix(405,448,move),73,[[avb,219.21,2.19],['=',235.19,.64],[T`\dfrac{${pa}\,${ba}}{${pb}}`,235.9,2.57]]);
 const hint=1-at(234.15,.8);
 eq(ba,1266,404,74,at(214.48,1.89),hint);
 line(1092,406,943,406,Z,at(217.66,1.43),hint,5,true);
 label('Causal model',1266,588,at(225.64)*hint,50,Z);
 label('Inference',775,588,at(230.14)*hint,50,C);
 mark(1455,573,152,298.2,302.67);
 // The lecture board expands just two of the five hypotheses, 6 and 4 leaves.
 const by=[127,275,475,631,775],rx=113,ry=433,mx=452;
 const first=span(252.22,255.62),hunt=span(269.53,274.62);
 for(const [i,y] of by.entries()){
  const p=at(248.4+.62*i,.53);
  line(rx,ry,mx,y,W,p,.91,4);
  g.dot(mx,y,9,Z,p);
  line(rx,ry,mx,y,Z,1,first+hunt*span(269.65+i*.74,270.35+i*.74,.34),7);
 }
 g.dot(rx,ry,11,W,at(248.31,.42));
 label('Hypotheses',410,74,at(251.82),48,Z);
 for(const [i,n,s,step] of [[2,6,257.28,.5],[1,4,261.79,.42]]){
  for(let k=0;k<n;k++){
   const y=by[i]+(k-(n-1)/2)*40;
   const p=at(s+k*step,.47),pick=span(263.95,269.08);
   line(mx,by[i],773,y,W,p,.89,3.6);
   g.dot(773,y,8,C,p);
   g.dot(773,y,13,C,p*pick);
  }
 }
 label('Outcomes',767,115,at(261.17,1.14),47,C);
 eq(T`\vdots`,771,668,64,at(290.54));
 label('Inference',x,704,at(278.79),53,C);
}
const h=(n:number)=>ink('H_'+n,C),u=(n:number)=>ink('T_'+n,G);
const one=T`1\ \mathrm{head}`,prOne='P('+one+')';
const outcomes=['HHH','HHT','HTH','HTT','THH','THT','TTH','TTT'];
const sequence=(s:string)=>Array.from(s,v=>ink(v,v==='H'?C:G)).join('');
const multi=T`(1-p)\,p\,(1-p)`,same=T`p(1-p)^2`;
const prob=(s:string)=>'P('+sequence(s)+')';
function binary(d:Slate){
 const {g,at,span,eq,line,mark,poly}=d;
 const grow=at(319.95,1.25),fade=at(716.39,2.11);
 const fx=(i:number)=>92+i*218;
 const fy=(i:number,j:number)=>100+100*((j+.5)*2**(3-i)-.5);
 const full=1-at(714.6,1.66);

 const trace=span(476.99,493.84),heads=span(339.55,343.66);
 const first=span(734.88,742.36),tails=span(743.15,749.16);
 const appear=at(329.16,1.15);
 const emphasize=span(522,542.47),correct=at(549.49,1.54);
 for(let i=1;i<=3;i++){
  const t=at([0,322.87,324.3,325.88][i],1.16);
  const x=fx(i),m=2**i;
  for(let j=0;j<m;j++){
   const up=(j%2===0),color=up?C:G,y=fy(i,j),p=i===3?full:1;
   const y0=fy(i-1,Math.floor(j/2)),x0=fx(i-1);
   const adj=fade*(i<3?80*i:160),X=x+adj,X0=x0+fade*(i>1?80:0);
   const branch=t*p;
   const path=([0,1,2,5][i]===j?trace*at(478.11+(i-1)*1.27):0);
   const focus=(j===0?heads:0)+path+
    (i===1?(j===0?first:tails):i===2&&up?(j===0?first:tails):0);
   line(X0,y0,X,y,color,t,p*.79,4);
   line(X0,y0,X,y,Z,1,p*focus,7);
   const l=mix(X0,X,.63),k=mix(y0,y,.63)+(up?-1:1)*(up?[0,54,42,34]:[0,71,52,35])[i];
   const tc=at(i===1?350.09:i===2?j===0?366.66:409.65:382.01);
   const marker=up&&(j===0||i===2&&j===2)?tc:0;
   const a=branch*at(343.27+(i-1)*.87,.83);
   eq(up?'p':'1-p',l,k,i===3?37:41,1,a,W);
   if(up)poly(arc(l,k,25,27,-Math.PI/2,Math.PI*1.5),marker,Z,1-at(442.31),3.3);
   g.dot(X,y,7,color,branch);
   if(i===1)eq(up?h(1):u(1),X-45,y+(up?-47:47),52,at(719.67,.85));
   if(i===2)eq(up?h(2):u(2),X+81,y,55,at(720.87,1.37));
  }
 }
 g.dot(fx(0),450,10,W,grow);
 for(const [j,s] of outcomes.entries()){
  const y=fy(3,j),x=891;
  const aim=j===3?at(514.03,1):j===4?at(516.07,1)*(1-correct):j===5?at(469.18,1):j===6?at(519.48,1):0;
  const high=aim*(1-at(616,1))+heads*(j===0?1:0);
  const f=span(607.55,615.54);
  const good=[3,5,6].includes(j);
  const vis=appear*full*(1-.61*(1-aim)*emphasize)*(1-.64*at(565.98,1.9)*(1-at(710.33))*(good?0:1));
  eq(sequence(s),x,y,53,1,vis);
  poly(arc(x,y,93,40,-Math.PI/2,Math.PI*1.5),clamp(high),j===0?Z:j===5?L:P.purple,full*(1-at(615.37,.63)),3.5);
  if(j===4){
   line(809,y-26,973,y+26,R,at(549.33,.88),span(549.33,558.12),5);
   line(809,y+26,973,y-26,R,at(550.3,.8),span(550.3,558.12),5);
   mark(x,y+34,118,541.87,545.78,R);
  }
  if(good){
   const focus=j===3?span(536.38,541.43)+span(647.52,666.87):j===5?span(551.24,560.42):span(560.81,565.46);
   line(x-76,y+31,x+76,y+31,C,1,focus,3);
   const xh=835+(j===3?0:j===5?56:112);
   line(xh-18,y+30,xh+18,y+30,C,1,f,6);
  }
 }
}
function coins(d:Slate){
 const {at,span,eq,line,label,row,mark}=d,x=1413;
 const up=at(318.49,2.5),away=1-at(441.33,1.68);
 label('Conditional probabilities',960,318,1-at(312.33,1.02),66,L);
 label('Three tosses of a biased coin',mix(960,x,up),mix(470,109,up),at(312.79)*(1-at(350.95)),mix(68,52,up));
 row(mix(960,x,up),mix(647,220,up),58,[[T`P(${ink('H',C)})=p,`,316.23,1.14],[T`P(${ink('T',G)})=1-p`,317.53,1.51]],away,29);
 binary(d);

 row(x,357,60,[['P('+h(1)+')',352.22,2.41],['=p',354.78,.77]],away);
 mark(x-27,407,75,358.5,363.98,C);
 row(x,476,60,[['P('+h(2),371.46,2.75],[T`\mid${h(1)})`,374.52,2.21],['=p',376.83,.86]],away,6);
 row(x,597,60,[['P('+h(3),386.09,2.42],[T`\mid${h(1)},`,388.75,2.28],[h(2)+')',391.25,2.18],['=p',393.47,.85]],away,6);
 row(x,715,60,[['P('+h(2),413.28,2.36],[T`\mid${u(1)})`,415.68,2.11],['=p',417.84,.81]],away,6);
 mark(x,763,321,424.28,432.36,Z);
 mark(x,524,321,424.28,432.36,Z);
 const next=1-at(576.86,1.25);
 const focus=1-at(553.37,1.35);
 row(x,mix(318,111,at(496.49,1.67)),61,[[prob('THT'),459.77,2],['=',462.12,.61],['(1-p)',486.71,1.86],['p',488.61,.66],['(1-p)',489.42,1.71]],focus);
 mark(1160,369,165,466.49,493.43,C);
 mark(x,163,628,534.05,535.87,L);
 const target=span(499.97,565.24);
 eq(prOne,x,238,61,at(503.71,2.43),target);
 mark(x,288,239,508.92,511.25,Z);
 for(const [i,s,t,formula] of [[0,'HTT',536.59,same],[1,'THT',554.21,multi],[2,'TTH',561.01,'(1-p)^2p']] as const){
  const y=400+i*100;
  eq(prob(s),1194,y,53,at(t,1.22),next);
  eq('=',1360,y,53,at(t+1.25,.48),next);
  eq(formula,1585,y,55,at(i===0?538.95:i===1?556.92:562.6,2.28),next);
  line(993,i===0?y:y+100,1060,y,W,at(t,.73),next,3,true);
 }
 const hoist=at(579.75,2.54),clear=1-at(688.16,1);
 row(x,mix(764,106,hoist),61,[[prOne+'=',565.72,1.25],['3',567.59,1.02],['p',569.46,.89],['(1-p)^2',570.46,2.1]],clear,11);
 const question=cond(h(1),one);
 eq(question,1320,239,61,at(589.37,2.48),clear);
 eq(T`=\tfrac{1}{3}`,1610,239,65,at(611.97,1.24),1-at(616.29,.84),Z);
 mark(1323,287,333,619.24,622.38);
 // Write the two numerators, bars and denominators in the order of the marker.
 const left=1152,mid=1449;
 eq('=',left,388,58,at(621.89,.6),clear);
 row(mid,335,57,[['P(',622.36,1.06],[h(1),624.04,2.64],[',',628.58,.41,13],[one+')',629.21,2.78]],clear,8);
 line(mid-212,382,mid+212,382,W,at(633.06,1.03),clear);
 row(mid,433,55,[['P(',635.41,.91],[one+')',636.55,2.52]],clear,7);
 mark(mid,293,378,641.19,646.47,L);
 eq('=',left,569,58,at(658.22,.51),clear);
 eq(prob('HTT'),mid,519,54,at(658.78,2.77),clear);
 line(mid-164,565,mid+164,565,W,at(662.29,.87),clear);
 eq(prOne,mid,616,54,at(663.38,2.73),clear);
 eq('=',left,739,58,at(667.34,.51),clear);
 eq(same,mid,696,53,at(669.58,2.49),clear);
 line(mid-164,741,mid+164,741,W,at(672.28,.58),clear);
 row(mid,790,52,[['3p',673.4,1.47],['(1-p)^2',674.95,2.3]],clear,7);
 eq(T`=\tfrac{1}{3}`,1734,744,61,at(677.75,1.94),clear,Z);
 const recap=span(689.34,712.38);
 const recaps=[['Multiplication rule',prob('THT')+'='+multi],['Total probability',prOne+'=3p(1-p)^2'],["Bayes' rule",question+T`=\tfrac{1}{3}`]];
 recaps.forEach(([title,s],i)=>{
  const y=126+244*i;
  label(title,x,y,recap,48,L);
  eq(s,x,y+100,56,1,recap);
  mark(x,y+153,451,[694.3,696.07,697.55][i],[695.65,697.37,699.27][i]);
 });
 const title=at(772.19,1.16),z=1370;
 label('Independence',z,120,title,66,Z);
 for(const [j,name,t,r] of [[0,'P('+h(2)+')',720.64,730.74],[1,cond(h(2),h(1)),735.01,741.73],[2,cond(h(2),u(1)),743.12,748.18]] as const){
  const y=313+j*172;
  eq(name,1310,y,67,at(t,j===0?1.78:1.25));
  eq('=p',1587,y,67,at(r,.71));
  mark(1587,y+62,124,759.36,764.42,Z);
 }
}
function independence(d:Slate){
 const {at,span,eq,label,mark,row}=d;
 const exit=1-at(937.99,1.27);
 label('Independence of two events',960,103,1-at(808.83,1.48),64,L);
 eq(pb,1143,255,78,at(802.61,1.15),exit);
 eq('=',960,255,78,at(805.31,.63),exit);
 eq(ba,730,255,78,at(807.72,1.54),exit);
 mark(1143,322,156,811.76,814.39,Z);
 mark(730,322,261,816.68,819.37,C);
 mark(960,322,91,819.86,822.22,W);
 mark(960,321,629,849.16,854.45);
 const erase=1-at(898.52,1.4),rise=at(900.04,1.68);
 row(960,436,65,[[pab,858.7,2.23],['=',863.74,.47],[pa,864.34,1.02],[ba,865.6,1.62]],erase);
 mark(1190,501,222,870.02,873.18,C);
 mark(1143,322,156,871.63,874.19,Z);
 const y=mix(612,471,rise)-172*at(938.48,2.11)+104*at(989.85,2.06);
 const n=80;
 eq(product,960,y,n,at(880.87,2.78));
 mark(1152,686,392,882.62,885.42);
 const half=T`\tfrac{1}{2}`;
 row(960,777,56,[[T`P(${h(1)})=${half},`,885.82,1.94],[T`P(${h(2)})=${half},`,888.18,1.98],[T`P(${h(1)},${h(2)})=\tfrac{1}{4}`,891.06,2.47]],erase,46);
 mark(960,322,631,902.13,905.38,W);
 mark(960,547,752,910.87,914.18,W);
 eq(pa+'>0',1603,255,60,at(924.16,1.66),exit);
 mark(1603,317,245,928.68,932.4,C);
 eq(pa+T`\ge 0`,1603,471,60,at(933.65,1.73),exit);
 mark(746,373,341,943.51,946.05,W);
 mark(1172,373,356,946.89,949.34,Z);
 const zero=1-at(988.44,1.24);
 row(960,495,67,[[pa+'=0',956.47,1.38],[T`\Longrightarrow`,958.74,.72],[pab+'=0',959.67,2.25]],zero,33);
 eq(T`${ab}\subseteq ${A}`,1431,626,57,at(962.63,1.41),zero);
 row(960,725,79,[['0',966.6,.58],['=',967.34,.51],['0',968.14,.57]],zero,28);
 mark(960,803,225,980.12,983.67,W);
}
export function paint(g:Stage,b:Clock,id:string):void{
 const d=new Slate(g,b),k=Number(id.slice(3,5));
 if(id.startsWith('a1'))return k<=8?review(d):inference(d);
 if(k<=13)return coins(d);
 independence(d);
}
