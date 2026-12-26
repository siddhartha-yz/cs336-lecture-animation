import {Stage,Clock,PALETTE as P,onAt,mix,clamp,measureTex,phaseSwap,type Point} from '../../studio/core';
type Beat=(s:number,d?:number)=>number;
type Scene=(g:Stage,at:Beat)=>void;
const {cyan:C,green:G,gold:Y,white:W,gloss:L,coral:R}=P;
const tint=(s:string,c:string)=>'\\textcolor{'+c+'}{'+s+'}';
const A=tint('A',G),om=tint('\\Omega',C),cap=tint('N',R),n=tint('n',G),mass='\\frac{1}{'+cap+'}';
function eq(g:Stage,s:string,x:number,y:number,size=68,t=1,a=1,color:string=W){
 g.tex(s,x,y,size,'formula',{write:t,a:a*clamp(t*6),color});
}
function label(g:Stage,s:string,x:number,y:number,size=56,a=1,color:string=W){
 g.text(s,x,y,size,'anchor',{color,a});
}
function row(g:Stage,x:number,y:number,size:number,parts:[string,number,number?][],a=1,gap=16){
 const widths=parts.map(([s])=>measureTex(s,size).width);
 let u=x-(widths.reduce((v,w)=>v+w,0)+gap*(widths.length-1))/2;
 parts.forEach(([s,t,dy=0],i)=>{eq(g,s,u+widths[i]/2,y+dy,size,t,a);u+=widths[i]+gap});
}
function line(g:Stage,p:Point,q:Point,t:number,c:string,a=1,w=4,arrow=false){
 if(t>0)g.line([...p,mix(p[0],q[0],t),mix(p[1],q[1],t)],c,w,a*clamp(t*6),arrow,true);
}
function mark(g:Stage,at:Beat,s:number,e:number,x:number,y:number,w:number,c:string=Y){
 line(g,[x-w/2,y],[x+w/2,y],at(s,.58),c,1-at(e,.56),5);
}
function oval(g:Stage,x:number,y:number,w:number,h:number,c:string,t:number,a=1,r=0){
 if(!t||!a)return;
 const ring=(v:number):Point[]=>Array.from({length:97},(_,i)=>{
  const u=(i*v/48-.5)*Math.PI,dx=w*Math.cos(u),dy=h*Math.sin(u);
  return [x+dx*Math.cos(r)-dy*Math.sin(r),y+dx*Math.sin(r)+dy*Math.cos(r)];
 });
 g.path(ring(t),c,5,a*clamp(t*6),true);
 g.poly(ring(1),{fill:c,a:a*.17*clamp((t-.74)*4)});
}
// Seven samples and the four circled ones are taken from the original transparency.
const dots:Point[]=[[342,337],[299,485],[525,379],[486,520],[678,276],[788,442],[693,607]];
const intro:Scene=(g,at)=>{
 const up=at(34.6,2.1),away=1-at(70.9,1.2),gather=at(80.6,2.4);
 label(g,'Lecture 4',960,322,65,1-at(32.9,1.03),Y);
 label(g,'Counting',960,mix(462,166,up),97,at(25.14,.88)*(1-at(74.6,1)));
 const left=at(38.44,1.54),right=at(42.98,1.8);
 label(g,'Probability',397,637,63,left*away,C);
 label(g,'Cardinalities',1510,637,63,right*away,G);
 line(g,[702,635],[1210,635],at(40.95,1.45),L,away,4,true);
 for(let i=0;i<7;i++){
  const [x,y]=dots[i];
  g.dot(403+(x-530)*.72,403+(y-433)*.72,15,C,at(38.43+.14*i,.54)*away);
  g.dot(mix(1510+(x-530)*.71,1320+(x-530)*1.42,gather),mix(403+(y-433)*.72,460+(y-433)*1.5,gather),16,G,at(43.1+i*.21,.48));
 }
 oval(g,403,403,255,174,C,left,away);
 oval(g,mix(1510,1320,gather),mix(403,460,gather),mix(255,514,gather),mix(174,341,gather),G,right);
 mark(g,at,61.6,65.1,397,700,341,C);mark(g,at,66.3,70.25,1510,700,391,G);
 label(g,'Combinatorics',455,450,74,at(76.6),Y);
};
const uniform:Scene=(g,at)=>{
 const slide=at(115.5,4),fade=1-at(125.56,1.53),list=at(181.4,2.61),sub=at(184.25,2.81),hide=1-at(213.12,1.65);
 label(g,'Discrete uniform law',mix(960,1400,slide),mix(340,174,slide),mix(80,59,slide),fade,Y);
 label(g,'finite number of outcomes',mix(960,1400,slide),mix(499,302,slide),54,at(111.56)*fade);
 label(g,'equally likely',mix(960,1400,slide),mix(610,421,slide),59,at(117.88)*fade,C);
 oval(g,528,450,433,331,C,at(120.41,1.52),1-list);
 eq(g,om,mix(211,167,list),mix(276,265,list),65,at(122,.8),hide);
 oval(g,390,444,238,171,G,at(143.68,2.34),1-sub,-.53);
 eq(g,A,mix(226,167,sub),mix(531,619,sub),67,at(146.33,1.07),hide);
 dots.forEach(([x,y],i)=>{
  const step=at(181.6+i*.18,1.57);
  g.dot(mix(x,322+i*124,step),mix(y,265,step),15,C,at(123.08+i*.26,.36)*hide);
  if(i<4){
   const s=at(184.31+i*.32,1.57);
   g.dot(mix(x,322+i*124,s),mix(y,619,s),16,G,at(146.98,.74)*hide);
   g.dot(x,y,23,Y,at(160.6+i*.47,.34)*(1-at(161.33+i*.47,.52)));
  }
 });
 eq(g,mass,765,249,41,at(130.62,2.08),1-list);
 eq(g,mass,856,429,41,at(134.34,1.96),1-list);
 const clean=1-at(191.67,1.27);
 eq(g,'|'+om+'|='+cap,1387,mix(230,265,list),82,at(126.67,2.59),clean);
 eq(g,'|'+A+'|='+n,1387,mix(411,619,sub),82,at(151.81,2.52),clean);
 row(g,1387,626,72,[['P('+A+')=',at(156.97,2.53)],[n,at(163.82,.93)],['\\cdot',at(165.28,.63)],[mass,at(165.99,1.86)]],1-list);
 mark(g,at,175.97,177.66,1497,299,83,R);mark(g,at,178.55,180.11,1489,469,80,G);
 mark(g,at,188,191.43,694,318,811,C);mark(g,at,189.24,191.43,508,674,447,G);
 eq(g,'|'+om+'|=\\,?',1387,265,81,at(193.45,1.34),hide);
 eq(g,'|'+A+'|=\\,?',1387,619,81,at(195.55,1.25),hide);
 label(g,'Sequential process',960,438,76,at(213.46,1.5),Y);
};
// Vertices are grouped by parent. The i-th leaf stays in its own row.
const tree:Scene=(g,at)=>{
 const pos=(level:number,i:number):Point=>[[165,466],[480,178+i*192],[823,114+i*64],[1099,98+i*32]][level] as Point;
 const grow=at(216.3,1.68);
 label(g,'Sequential process',mix(960,1495,grow),mix(438,181,grow),mix(76,54,grow),1-at(240.45));
 g.dot(...pos(0,0),15,W,1);
 const colors=[W,C,G,Y],times=[0,218.36,221.66,226.15];
 for(let l=1;l<=3;l++){
  const size=[1,4,12,24][l],degree=5-l;
  for(let i=0;i<size;i++){
   const parent=Math.floor(i/degree),p=pos(l-1,parent),q=pos(l,i);
   const u=at(times[l]+parent*.11+i*.036,1.54),point=at(257.1+(3-parent)*.59,.39)*(1-at(257.9+(3-parent)*.59,.55));
   line(g,p,q,u,colors[l],.74,4);
   g.dot(...q,l===3?9:12,colors[l],at(times[l]+parent*.11+i*.036+1.18,.46));
   if(l===2)line(g,p,q,1,W,point,6);
   if(l===3)g.dot(...q,10,W,at(235.5+.088*i,.47)*(1-at(238.71)));
  }
 }
 eq(g,'r\\ \\text{stages}',1507,349,62,at(218.58,1.64),1-at(240.45));
 eq(g,'n_i\\ \\text{choices at stage }i',1507,497,56,at(222.66,2.36),1-at(240.45));
 for(let i=0;i<3;i++){
  const x=1463,y=211+i*139;
  eq(g,'n_'+(i+1)+'=',x,y,76,at([243.46,261.22,269.12][i],1.56));
  eq(g,String(4-i),x+136,y-4,79,at([245.03,262.91,272.19][i],1.03),1,colors[i+1]);
 }
 row(g,1502,664,78,[[tint('4',C),at(288.15,.58)],['\\times',at(288.5,.44)],[tint('3',G),at(288.84,.52)],['\\times',at(289.12,.4)],[tint('2',Y),at(289.47,.52)]]);
 eq(g,'n_1\\,n_2\\,\\cdots\\,n_r',1502,795,65,at(291.62,2.38));
};
function rounded(x:number,y:number,w:number,h:number,r:number):Point[]{
 const pts:Point[]=[];
 for(let j=0;j<4;j++)for(let k=0;k<=9;k++){
  const a=Math.PI*(j+k/9)/2;
  pts.push([x+(j===0||j===3?w-r:r)+r*Math.cos(a),y+(j<2?h-r:r)+r*Math.sin(a)]);
 }
 return pts;
}
const plates:Scene=(g,at)=>{
 const a=at(307.82,1.1),up=at(340,2.01),y=mix(355,234,up);
 eq(g,'n_1\\,n_2\\,\\cdots\\,n_r',960,436,96,1,1-at(307.4,1.02));
 g.poly(rounded(326,y-145,1268,290,45),{line:L,st:7,a});
 for(const i of [-1,1])for(const j of [-1,1])g.dot(960+i*582,y+j*100,9,L,a);
 const xs=[472,627,782,992,1147,1302,1457];
 label(g,'3 letters',627,y-68,50,at(310.7),C);
 label(g,'4 digits',1221,y-68,50,at(314.07),G);
 g.dot(887,y+51,15,L,a);
 const stage1=[320.19,323.88,327.42,331.63,333.53,335.17,336.64], stage2=[356.11,364.58,377.1,381.65,383.71,384.83,386.06];
 for(const [i,x] of xs.entries()){
  const c=i<3?C:G,sz=67;
  line(g,[x-52,y+75],[x+52,y+75],at((i<3?310.8:313.4)+i*.18,.73),c,1,7);
  const v=mix(637,487,up);
  eq(g,i<3?'26':'10',x,v,sz,at(stage1[i],i<3?1.51:.96),1,c);
  eq(g,''+(i<3?26-i:13-i),x,751,sz,at(stage2[i],i<3?1.31:.84),1,c);
  if(i){
   eq(g,'\\cdot',(xs[i-1]+x)/2,v,sz,at(stage1[i]-.27,.48));
   eq(g,'\\cdot',(xs[i-1]+x)/2,751,sz,at(stage2[i]-.18,.48));
  }
 }
 label(g,'if repetition is prohibited',960,615,55,at(345.14,1.7),Y);
 mark(g,at,361.16,364.72,627,y+92,107);mark(g,at,371.64,377.02,782,y+92,107);
 mark(g,at,368.06,370.97,627,805,97,C);
};
// Keep the chalk diagram of arbitrary n separate from the four-element example.
const order:Scene=(g,at)=>{
 const shift=at(398.04,1.04);
 if(shift<1){const old=new Stage();plates(old,at);for(const m of old.items){m.a*=1-shift;g.items.push(m)}}
 oval(g,447,344,323,202,C,at(398.32,2.45));
 eq(g,'n',274,237,66,at(401.04,.83),1,C);
 const pool:Point[]=[[564,301],[350,384],[415,242],[531,435],[332,306],[638,382]];

 for(const [i,[x,y]] of pool.entries()){
  g.dot(x,y,16,C,at(402.11+.34*i,.36));
 }
 line(g,[782,344],[911,344],at(405.32,1.28),L,1,5,true);
 for(let i=0;i<=6;i++){
  const x=937+i*146;
  line(g,[x,284],[x,404],at(i===0?406.61:i===6?407.48:408.36+.41*i,.62),L,1,4);
 }
 line(g,[937,284],[1813,284],at(406.86,1.07),L);
 line(g,[1813,404],[937,404],at(407.77,1.08),L);
 const slide=at(450.62,1.43);
 label(g,'permutation',1375,533,61,at(416.26,.97)*(1-slide),Y);
 const lift=at(492.77,1.23);
 row(g,444,696,75,[['\\{1,',at(418.8,.88)],['2,',at(419.85,.64)],['3,',at(420.55,.54)],['4\\}',at(421.07,.75)]],1-lift);
 line(g,[737,696],[977,696],at(422.64,.87),L,1-lift,5,true);
 row(g,1374,696,75,[['(2,',at(423.92,1.03)],['3,',at(425.22,.69)],['4,',at(426.07,.64)],['1)',at(426.93,.92)]],1-lift);
 const c1=at(458.94,1.61),c2=at(466.42,1.89),c3=at(474.38,1.61);
 const select=(p:Point,q:Point,s:Point,t:Point,r:number,col:string)=>{
  g.bezier(p,q,s,t,col,{st:5,a:clamp(6*r),t:r,main:true,arrow:true});
  g.dot(...t,17,col,clamp((r-.8)*5));
 };
 select(pool[0],[724,141],[965,160],[1010,344],c1,G);
 line(g,[535,272],[593,330],at(461.71,.51),Y);
 line(g,[535,330],[593,272],at(462.11,.54),Y);
 select(pool[2],[717,73],[1083,89],[1156,344],c2,Y);
 select(pool[1],[530,560],[1157,586],[1302,344],c3,G);
 mark(g,at,448.48,453.67,1010,426,112,C);
 mark(g,at,481.77,486.19,1744,426,112,Y);
 eq(g,'n',1010,237,57,at(454.51,.81),1,C);
 eq(g,'n-1',859,83,54,at(471.69,1.81),1,Y);
 eq(g,'n-2',831,602,54,at(475.94,1.71),1,G);
 eq(g,'1',1744,223,58,at(486.3,1),1,Y);
 row(g,960,705,74,[[tint('n',C),at(494.31,.75)],['\\cdot',at(494.96,.53)],[tint('(n-1)',Y),at(495.46,1.29)],['\\cdots',at(496.72,.71)],['2\\cdot 1',at(497.42,1.42)],['=',at(501.94,.91)],[tint('n!',G),at(503.67,1.78)]]);
 mark(g,at,506.44,510.17,1290,778,111,G);
};
const subset:Scene=(g,at)=>{
 const pivot=at(533.41,2.57),slots=at(567.91,2.31);
 const reveal=at(523.56,1.12);
 if(reveal<1){const old=new Stage();order(old,at);for(const m of old.items){m.a*=1-reveal;g.items.push(m)}}
 const xs=[401,620,839,1058,1277,1496];
 const y=mix(565,169,pivot);
 const four=at(555.64,.61);
 const keep=1-at(615.18,1.24);
 const vals=['1','2','3','4','\\ldots','n'];
 const time=[524.05,524.98,525.65,556.24,526.42,527.26];
 for(let i=0;i<6;i++){
   const s=i===3?four:1, x=i===4?mix(1166,1277,four):xs[i];
   eq(g,vals[i],x,y,74,at(time[i],.71),s*keep,C);
   if(i<5)eq(g,',',x+83,y+24,68,at(time[i]+.55,.48),s*keep);
 }

 eq(g,'\\{',244,y,84,at(528.9,.81),keep);
 eq(g,'\\}',1658,y,84,at(530.17,.73),keep);
 const yy=mix(585,474,slots);
 oval(g,743,yy,433,143,G,at(546.21,1.23),keep);
 const chosen=(x:number,u:number,s:number)=>{
  line(g,[x,226],[u,yy-53],at(s,.95),G,keep,5,true);
  eq(g,x===401?'1':'4',u,yy+12,72,at(s+.71,.67),keep,G);
 };
 chosen(401,521,550.37);chosen(1058,983,556.33);
 for(const [i,x] of [620,839].entries()){
   line(g,[x-37,242],[x+37,316],at(552.58+1.67*i,.56),R,keep,6);
   line(g,[x+37,242],[x-37,316],at(553.01+1.67*i,.54),R,keep,6);
 }
 const explain=at(571.33)*(1-at(580.13,1.12));
 label(g,'in',1438,405,68,explain,G);
 label(g,'not in',1438,537,68,explain,R);
 mark(g,at,575.47,576.46,1438,454,93,G);mark(g,at,576.83,578.12,1438,594,181,R);
 const shift=at(616.56,2.2),xx=mix(815,504,shift),v=mix(717,442,shift);
 row(g,xx,v,74,[['2',at(582.63,.91)],['\\cdot',at(587.62,.63)],['2',at(588.07,.94)],['\\cdots',at(589.69,1.05)],['2',at(591.21,.73)]],1);
 const brace=at(592.64,1.82);
 line(g,[xx-195,v+52],[xx+195,v+52],brace,C,1,3);
 eq(g,'n',xx,v+98,54,at(594.41,.79),1,C);
 eq(g,'=',xx+305,v,77,at(597.79,.77));
 eq(g,'2^n',xx+464,v-9,89,at(598.64,1.78),1,Y);
 mark(g,at,606.12,609.65,1279,785,139,Y);
 line(g,[1107,145],[1107,789],at(620.86,1.18),L,.77,3);
 eq(g,'n=1',1494,174,75,at(622.13,1.38));
 eq(g,'\\{1\\}',1494,289,77,at(626.66,2.12),1,C);
 line(g,[1203,372],[1786,372],at(629.42,.83),L,1,3);
 eq(g,'\\text{Subsets}',1494,457,59,at(630.43,2.21));
 eq(g,'\\{1\\}',1494,595,75,at(634.32,1.65),1,G);
 eq(g,'\\varnothing',1494,729,77,at(642.07,1.16),1,G);
 eq(g,'2^1 = 2',715,727,83,at(651.17,2.12),1,Y);
};
// The six positions do not have values until the professor has written them.
// On the first board the first 2 is written but never spoken.
function pips(g:Stage,value:number,center:Point,u:Point,v:Point,r:number,a:number){
 const dots:Point[]=[];
 if(value%2)dots.push([0,0]);
 if(value>=2)dots.push([-1,-1],[1,1]);
 if(value>=4)dots.push([-1,1],[1,-1]);
 if(value===6)dots.push([-1,0],[1,0]);
 for(const [i,j] of dots)g.dot(center[0]+u[0]*i+v[0]*j,center[1]+u[1]*i+v[1]*j,r,P.bg,a);
}
function die(g:Stage,value:number,x:number,y:number,a:number,c:string=C){
 const s=61;
 g.poly(rounded(x-s,y-s,s*2,s*2,17),{fill:c,a});
 pips(g,value,[x,y],[32,0],[0,32],10,a);
}
function cube(g:Stage,x:number,y:number,a:number){
 const p=(u:number,v:number):Point=>[x+u,y+v];
 const top=p(0,-192),left=p(-173,-100),right=p(173,-100),mid=p(0,-8),foot=p(0,199);
 g.poly([left,top,right,mid],{fill:W,a});
 g.poly([left,mid,foot,p(-173,107)],{fill:C,a});
 g.poly([mid,right,p(173,107),foot],{fill:G,a});
 pips(g,1,p(0,-100),[0,0],[0,0],19,a);
 pips(g,2,p(-87,50),[44,23],[0,54],16,a);
 pips(g,3,p(87,50),[-44,23],[0,54],16,a);
}
const outcomes=[2,3,3,1,6,5],actual=[1,3,4,6,5,2];
const dieX=(i:number)=>448+i*204;
const rolls:Scene=(g,at)=>{
 const sg=at(672.81,2.66),focus=at(695.64,1.64),show=1-at(695.64,1.11);
 if(at(668.89)<1){const old=new Stage();subset(old,at);for(const m of old.items){m.a*=1-at(667.65,1.23);g.items.push(m)}}
 cube(g,mix(960,473,sg),421,at(667.71,1.37)*show);
 label(g,'six rolls',1240,263,68,at(674.49)*show);
 row(g,1240,520,62,[[tint('\\text{inde}',G),at(682.47,2.19)],[tint('\\text{pendent}',G),at(684.86,2.45),6]],show,6);
 line(g,[1252,411],[1252,451],at(681.49,.94),G,show);

 line(g,[474,656],[474,714],at(689.02,.68),Y,show);
 eq(g,'\\text{fair}',474,771,62,at(689.86,1.47),show,Y);
 const m=at(720.36,1.82),point=at(767.32,1.32);
 label(g,'independent',603,131,52,focus,G);
 label(g,'fair',1326,131,52,focus,Y);
 for(let i=0;i<6;i++){
  const x=mix(881+i*142,dieX(i),focus),y=mix(371,350,focus);
  line(g,[x-54,y],[x+54,y],at(674.49+i*.13,.6),L,1-m,5);
  const st=[703.13,703.79,704.65,705.31,706.04,706.71][i];
  die(g,outcomes[i],x,258,at(st,.57));
  eq(g,String(outcomes[i]),x,404,71,at(st,.62));
  const chance=[714.68,716.45,718.12,719.66,720.01,720.35][i];
  eq(g,'\\frac{1}{6}',x,552,56,at(chance,.74),1-at(731.72,1.47),Y);
  if(i<3)mark(g,at,chance,chance+1.09,x,465,79,Y);
  if(i<=1)mark(g,at,737.1+2.79*i,739.13+2.79*i,x,465,80,G);
  if(i<=1)mark(g,at,746.5+2.74*i,748.64+2.74*i,x,465,80,Y);
 }
 eq(g,'P(',329,404,74,at(721.57,1.31));
 eq(g,')',1554,404,74,at(723.11,.72));
 for(let i=0;i<5;i++)eq(g,',',dieX(i)+74,421,67,at(721.96+.21*i,.41));
 eq(g,'=',395,727,71,at(724.05,.63));
 eq(g,'\\left(\\frac{1}{6}\\right)^6',566,716,67,at(724.66,2.76),1,Y);
 mark(g,at,734.1,737,603,174,300,G);
 mark(g,at,744.81,746.4,1326,174,117,Y);
 row(g,1120,727,68,[['=',at(752.73,.62)],['P(2)',at(753.42,1.99)],['P(3)',at(755.87,1.69)],['\\cdots',at(757.78,1.07)],['P(5)',at(759.03,2.14)]]);
 mark(g,at,763.64,766.12,1151,794,634,G);
 mark(g,at,770.3,773.31,569,823,213,Y);
 for(let i=0;i<6;i++)eq(g,'\\frac{1}{6}',dieX(i),552,56,point,1-at(779.4),Y);
 label(g,'equally likely',960,551,62,at(782.5),Y);
};
const count:Scene=(g,at)=>{
 const clear=at(797.98,1.26),oom=at(821.54,1.97);
 const leave=at(797.02,.95);if(leave<1){const old=new Stage();rolls(old,at);for(const m of old.items)if(m.kind!=='text'||m.value!=='equally likely'){m.a*=1-leave;g.items.push(m)}}
 label(g,'equally likely',960,mix(551,259,clear),62,1-at(807.2,1.62),Y);
 label(g,'all give different numbers',1024,431-251*oom,66,at(799.74,1.26));
 const y=491-251*oom;
 line(g,[654,y],[1394,y],at(800.43,1.88),G,1,5);
 eq(g,A,539,y-60,75,at(802.88,1));
 line(g,[654,y],[516,y],at(802.29,.6),G,1,4);
 const r=at(845.61,1.26),up=at(892.96,1.42);
 eq(g,om,403,673,78,at(810.13,1.42),1-up);
 const sy=685;
 eq(g,'P('+A+')',800,sy,78,at(813.01,1.24));
 eq(g,'=',985,sy,75,at(814.33,.6));
 eq(g,'|'+A+'|',1138,sy-56,70,at(814.93,1.05));
 line(g,[1048,sy],[1228,sy],at(816.19,.71),W,1,5);
 eq(g,'|'+om+'|',1138,sy+69,70,at(817.16,1.34));
 mark(g,at,820.63,824.56,1138,823,144,C);
 const away=1-up;
 const remove=1-at(850.47,1.46);
 for(let i=0;i<6;i++){
  const x=dieX(i),stage=[831.83,834.94,836.51,836.88,837.23,837.6][i];
  line(g,[x-57,456],[x+57,456],at(826.44+i*.29,.67),L,remove,4);
  eq(g,'6',x,390,76,at(stage,.77),remove,C);
  if(i)eq(g,'\\cdot',x-102,390,73,at(837.9+i*.19,.41),remove);
 }
 eq(g,'=6^6',1684,377,81,at(840.15,1.45),remove,C);
 eq(g,'|',351,673,78,r,away);eq(g,'|',452,673,78,r,away);
 eq(g,'=6^6',560,665,70,at(847.19,1.67),away,C);
 row(g,960,412,78,[[tint('6^6',C),at(854.83,1.29)],['\\cdot',at(857.31,.58)],[tint('\\left(\\frac{1}{6}\\right)^6',Y),at(857.94,1.61)],['=1',at(861.5,1.22)]],away);
 mark(g,at,865.57,870.95,1031,528,221,Y);
 mark(g,at,874.58,880.91,1138,676,131,G);
 const completed=at(948.7,1.64);
 for(let i=0;i<6;i++){
   const x=dieX(i),show=at(894.93+i*.26,.84);
   // Deal out the faces in the written order; an unused face stays in its own slot.
   const to=actual.indexOf(i+1),onset=[933.14,933.79,934.59,935.44,936.14,936.85][to];
   const rel=at(931.28,1.41),v=mix(412,324,rel),q=dieX(to);
   const [from,into]=phaseSwap(at(onset,.85));
   die(g,i+1,x,v,show*(1-completed)*from,C);
   die(g,i+1,q,465,(1-completed)*into,C);
   line(g,[x-48,512],[x+48,512],at(896.86+i*.16,.68)*(1-rel),G,1-completed,5);
   eq(g,String(i+1),q,570,58,at(onset,.64),1-completed,G);
 }
 label(g,'permutations',369,691,55,at(923.29)*(1-completed),Y);
 eq(g,'|'+A+'|=6!',572,400,77,at(951.96,2.54));
 eq(g,'|'+om+'|=6^6',1351,396,77,completed);
 eq(g,'=',1312,685,72,at(957.22,.55));
 eq(g,'6!',1450,621,73,at(957.71,1.06),1,G);
 line(g,[1373,685],[1527,685],at(958.9,.57),W,1,5);
 eq(g,'6^6',1450,751,76,at(959.43,1.37),1,C);
 mark(g,at,972.65,976.86,571,475,310,G);
};
export function paint(g:Stage,b:Clock,id:string):void{
 const at:Beat=(t,d=1)=>onAt(b,Math.round(t*60),Math.round(d*60));
 const i=Number(id.slice(3,5));
 const scene=id.startsWith('a1_')?(i<=2?intro:i<=5?uniform:i<=8?tree:plates)
   :i<=4?order:i<=7?subset:i<=10?rolls:count;
 scene(g,at);
}
