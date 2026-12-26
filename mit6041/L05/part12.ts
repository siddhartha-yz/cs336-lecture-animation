import {Stage,Clock,PALETTE as P,onAt,mix,clamp,phaseSwap,type Point} from '../../studio/core';

// All times refer to the untrimmed OCW camera, including the setup.
const {white:W,gloss:L,cyan:C,green:G,gold:K,lightCyan:B}=P;
const R=String.raw, color=(v:string,c:string)=>R`\textcolor{${c}}{${v}}`;
const X=color("X",C),x=color("x",G),pm=R`p_{${X}}(${x})`,real=R`\mathbb{R}`,om=R`\Omega`,bar=R`\bar H`;
type At=(s:number,d?:number)=>number;
type Align='left'|'center'|'right';

function tex(g:Stage,latex:string,x:number,y:number,n:number,t=1,c:string=W,a=1,align:Align='center'){
 g.tex(latex,x,y,n,'formula',{a:a*clamp(t*6),write:t,color:c,align});
}
function label(g:Stage,value:string,x:number,y:number,a:number,n=52,c:string=W,align:Align='center'){
 g.text(value,x,y,n,'anchor',{color:c,a,align});
}
function line(g:Stage,x:number,y:number,X:number,Y:number,t=1,c:string=L,st=4,a=1,arrow=false){
 g.line([x,y,mix(x,X,t),mix(y,Y,t)],c,st,a*clamp(t*6),arrow,true);
}
function oval(g:Stage,x:number,y:number,w:number,h:number,t=1,c:string=L,a=1){
 const q:Point[]=[];
 for(let i=0;i<=100;i++){
  const v=2*Math.PI*(.25+i*t/100);
  q.push([x+w*Math.cos(v),y-h*Math.sin(v)]);
 }
 g.path(q,c,4,a*clamp(t*6),true);
}
function underline(g:Stage,at:At,x:number,y:number,w:number,s:number,e:number){
 line(g,x-w/2,y,x+w/2,y,at(s,.57),K,5,1-at(e,.45));
}
function student(g:Stage,x:number,y:number,a:number,c:string=W,h=1){
 if(a<=0)return;
 g.dot(x,y-15*h,13*h,c,a,true);
 const q:Point[]=[];
 for(let i=0;i<=16;i++){
  const u=i/16*Math.PI;
  q.push([x-25*h*Math.cos(u),y+21*h-19*h*Math.sin(u)]);
 }
 g.poly(q,{fill:c,a});
}

function opening(g:Stage,at:At){
 const agenda=at(78.06,1.26),zoom=at(157.86,1.2);
 label(g,'Lecture 5',960,305,1-at(62.10,.75),85,K);
 label(g,'Probability theory',960,425,at(61.76,.82)*(1-agenda),75);
 label(g,'Random variables',960,mix(284,332,zoom),at(78.5,.74)*(1-at(170.1,.77)),mix(74,88,zoom),C);
 label(g,'Probability mass function',960,424,at(94.9,1.04)*(1-zoom),62);
 underline(g,at,960,479,666,109.8,113.49);
 underline(g,at,960,344,493,114,119.2);
 label(g,'Expectation',960,566,at(141.1,.75)*(1-zoom),69,K);
 label(g,'Variance',960,698,at(154.28,.8)*(1-zoom),62);
 const a=1-at(173.2,1.2);
 label(g,'outcome',599,552,at(167.42,.65)*a,55);
 label(g,'numerical value',1300,552,at(165.84,.61)*a,55,G);
 line(g,764,552,1043,552,at(168.1,.81),C,5,a,true);
}

const students:Point[]=[[295,171],[286,265],[468,136],[469,253],[656,174],[648,275],[853,137],[979,232]];
// One sample space, two measurements. Keep the same chosen students throughout.
function classroom(g:Stage,at:At){
 const a=1-at(431.95,1.06),weight=1-at(424,1.2);
 oval(g,619,207,502,154,at(170.47,2.03),L,a);
 tex(g,om,141,82,67,at(177.95,1.29),W,a);
 students.forEach(([u,v],i)=>{
  student(g,u,v,at(173.44+i*.47,.33)*a);
  if(i===5||i===7){
   const focus=i===5?
    at(195.38,.6)-at(209,.6)+at(239.77,.5)-at(248.35,.6)+at(375.47,.5)-at(385.95,.8)+at(404.88,.5)-at(415.76,.56):
    at(210.38,.4)-at(217.51,.58)+at(298.45,.45)-at(306.52,.74)+at(320.64,.57)-at(334.45,.66);
   student(g,u,v,a*focus,K);
  }
 });
 const out=at(217.33,.53)-at(218.95,.58)+at(232.51,.55)-at(234.24,.7)+at(425.57,.6)-at(426.77,.5);
 oval(g,619,207,502,154,1,K,a*out);
 // Inches line grows before the first pick. Do not show the numbers at the arrowheads yet.
 line(g,114,449,1190,449,at(184.92,1.94),L,5,a,true);
 tex(g,R`\mathrm{height}`,1334,449,58,at(187.14,2.57),W,a);
 tex(g,R`(\mathrm{in})`,1510,449,54,at(189.97,1.51),L,a);
 const paths:[number,Point,Point,Point,Point,number,number][]=[
  [196.81,[648,302],[663,342],[683,385],[683,430],2.75,205.5],
  [211.03,[979,260],[958,308],[940,355],[940,430],1.57,212.96]];
 const vals=at(219.64,.52)-at(224.24,.59)+at(273.54,.52)-at(280.5,.64);
 paths.forEach(([s,p,q,r,z,d,m],i)=>{
  const t=at(s,d),u=z[0];
  const point=i===0?at(243.56,.5)-at(248.49,.52)+at(378.02,.52)-at(380.34,.68)+at(406.48,.52)-at(409,.61)
   :at(300.58,.43)-at(302.53,.54)+at(328.24,.4)-at(330.22,.58);
  g.bezier(p,q,r,z,C,{st:5,a:a*clamp(t*6),t,arrow:true,main:true});
  g.bezier(p,q,r,z,K,{st:6,a:a*point,arrow:true,main:true});
  g.dot(u,449,10,G,a*at(s+d-.15,.34),true);
  tex(g,i?'71':'60',u,506,67,at(m,i?.79:1.03),G,a);
  line(g,u-48,550,u+48,550,1,K,4,a*clamp(vals+point));
 });
 // Follow the teacher's hand on the H and both axes.
 tex(g,"H",1251,338,79,at(252.42,1.57),C,a);
 underline(g,at,1251,389,88,259.19,263.96);
 underline(g,at,1251,389,88,269.23,273.26);
 // Weight: a second image of the very same right-hand student; no supplied weight units or values.
 line(g,1446,337,1735,79,at(292.11,1.36),L,5,weight,true);
 tex(g,R`\mathrm{weight}`,1742,178,54,at(293.66,2.69),W,weight);
 const lifts:[number,Point,Point,Point,Point,number][]=[
  [302.68,[1008,223],[1234,155],[1448,161],[1571,215],1.52],
  [307.89,[882,130],[1160,61],[1499,64],[1633,158],1.65]
 ];
 lifts.forEach(([s,p,q,r,z,d],i)=>{
  const t=at(s,d),yy=i?162:220,xx=i?1642:1577;
  g.bezier(p,q,r,z,C,{st:5,arrow:true,t,a:weight*clamp(t*6),main:true});
  g.dot(xx,yy,10,G,weight*at(s+d,.5),true);
  g.bezier(p,q,r,z,K,{st:6,arrow:true,main:true,a:weight*(at(311.28,.62)-at(315.9,.8)+(i?0:at(330.29,.46)-at(334.38,.72)))});
 });
 // Teacher uses 2.5 rather than the precise conversion; H is appended well after 'five'.
 const f=1-at(434,1.4);
 tex(g,bar,1303,715,75,at(338.81,1.42),C,f);
 tex(g,'=',1404,715,66,at(340.82,.54),W,f);
 tex(g,'2.5',1529,715,72,at(341.63,1.61),W,f);
 tex(g,'H',1647,715,74,at(345.72,.67),C,f);
 tex(g,R`(\mathrm{cm})`,1777,715,53,at(348.26,.91),L,f);
 line(g,114,715,1190,715,at(352.13,2.09),L,5,a,true);
 line(g,683,575,683,696,at(356.32,1.13),C,5,a,true);
 tex(g,'150',683,778,67,at(357.68,1.56),G,a);
 line(g,940,575,940,696,at(360.31,1.16),C,5,a,true);
 for(let i=0;i<2;i++)g.dot(i?940:683,715,10,G,a*at(i?361.42:357.38,.4),true);
 underline(g,at,1303,770,82,372.1,377.1);
 line(g,683,575,683,696,1,K,6,a*(at(380.47,.55)-at(384.6,.64)+at(412.38,.55)-at(415.72,.56)),true);
 underline(g,at,1647,770,81,395.14,399.26);
 underline(g,at,1647,770,81,409.29,420.85);
 underline(g,at,1303,770,82,413.06,420.85);
 // Outcome-to-number definition in the lecture transparency.
 const summary=at(423.02,1.1),resize=at(433.07,1.36),y=mix(211,433,resize);
 const mid=mix(1515,960,resize),sz=mix(63,96,resize),end=1-at(451.24,.86);
 tex(g,bar,mid-sz*2.54,y,sz,summary,C,(1-at(435.62,.69))*end);
 tex(g,':',mid-sz*1.7,y,sz*.87,at(423.95,.46),W,(1-at(435.62,.69))*end);
 tex(g,om,mid-sz*.87,y,sz,at(424.41,.76),W,end);
 tex(g,R`\longrightarrow`,mid+sz*.83,y,sz,at(425.61,.87),C,end);
 tex(g,real,mid+sz*2.52,y,sz,at(426.78,.96),G,end);
 const rule=1-at(452.38,.91);
 label(g,"Random variable",960,246,at(435.72,.87)*rule,65,C);
 underline(g,at,1038,520,445,441.63,448.69);
}

function precision(g:Stage,at:At){
 const a=1-at(550.05,1.17),z=at(454.79,1.33);
 label(g,"Discrete",mix(596,290,z),mix(435,297,z),a*at(452.52,.76),63,C);
 label(g,"Continuous",mix(1299,290,z),mix(435,637,z),a*at(453.34,.76),63,C);
 label(g,"height (in)",1085,129,a*at(456.08,.74),53);
 const scale=45,y=296,y2=636;
 const at60=775,at71=at60+11*scale;
 line(g,522,y,1694,y,at(455.88,1.52),L,4,a,true);
 for(let i=-4;i<=18;i++){
  const u=at60+i*scale;
  g.dot(u,y,11,G,a*at(458.02+.063*(i+4),.48),true);
 }
 for(const [v,u] of [['60',at60],['71',at71]] as const)tex(g,v,u,y+71,61,at(459.62,.76),G,a);
 line(g,522,y2,1694,y2,at(473.56,2.35),G,7,a,true);
 const [reals,nonnegative]=phaseSwap(at(493.42,2.32));
 tex(g,real,1788,y2,62,at(483.74,.87),G,a*reals);
 tex(g,R`\mathbb{R}_{\ge0}`,1788,y2,55,at(494.63,1.1),G,a*nonnegative);
 underline(g,at,290,354,253,508.99,513.49);
 underline(g,at,290,694,304,515.67,517.82);
 underline(g,at,290,354,253,518.15,526.49);
 underline(g,at,290,694,304,530.81,537.95);
 underline(g,at,290,354,253,541.63,545.37);
 underline(g,at,290,694,304,546.92,549.76);
}

function distinction(g:Stage,at:At){
 const up=at(578.97,1.18),done=at(616.8,1.65);
 // The two entries on the slide are bracketed together before either is pointed out.
 const a=1-at(676.12,1.32);
 const u=mix(708,597,done),v=mix(1202,1059,done);
 const row=(y:number)=>y-(up-done)*78;
 const left=u-313,y=row(302),z=row(568);
 label(g,"Notation",960,430,at(550.37,.73)*(1-at(562.69,.78)),64);
 const b=1-at(578.4,.58);
 const bracket=at(560.75,.76),p=mix(769,left,bracket);
 const top=mix(357,226,bracket),bottom=mix(503,643,bracket);
 line(g,p+40,top,p,top,at(552.32,.49),K,4,b);
 line(g,p,top,p,bottom,at(552.79,.77),K,4,b);
 line(g,p,bottom,p+40,bottom,at(553.53,.44),K,4,b);
 label(g,'random variable',u,y,at(563.02,.62)*a,57);
 label(g,'numerical value',u,z,at(565.55,.72)*a,57);
 tex(g,'X',v,y,88,at(563.79,.84),C,a);
 tex(g,'x',v,z,88,at(565.92,.84),G,a);
 underline(g,at,1202,371,93,572.96,576.72);
 const aa=1-at(616.77,1.08);
 tex(g,'H',1441,y,79,at(574.01,.64),C,aa);

 label(g,'subroutine',1441,y+93,aa*at(583.68,.64),47,L);
 // Input and output refer to the very student and 60-inch mark indicated at 613 s.
 student(g,594,700,aa*at(588.45,.6),W,2.43);
 const h=at(590.77,1.07);
 line(g,493,772,695,772,h,L,5,aa);
 line(g,493,772,493,615,h,L,5,aa);
 line(g,493,615,602,615,at(592.07,.74),K,5,aa);
 line(g,697,698,891,698,at(597.99,1.44),C,5,aa,true);
 tex(g,'H',960,698,75,at(598.78,.65),C,aa);
 line(g,1032,698,1227,698,at(600.17,1.05),C,5,aa,true);
 const [word,value]=phaseSwap(at(611.71,1.88));
 label(g,'number',1370,698,at(600.92,.64)*word,55,G);
 underline(g,at,960,756,83,604.48,607.23);
 student(g,594,700,aa*(at(609.17,.47)-at(613.23,.5)),K,2.43);
 tex(g,'60',1370,698,75,at(612.66,.86),G,aa*value);
 // Actual red-pen order: relation on the lower row first, then handwritten function, domain and codomain.
 underline(g,at,1059,632,78,622.26,625.34);
 tex(g,R`\in`,1173,z,67,at(625.88,.81),W,a);
 tex(g,real,1287,z,71,at(626.85,.9),W,a);
 tex(g,':',1145,y,70,at(628.37,.53),W,a);
 tex(g,R`\mathrm{function}`,1319,y,59,at(629.53,2.56),W,a);
 tex(g,om,1516,y,66,at(632.47,.76),W,a);
 tex(g,R`\to`,1620,y,67,at(633.34,.88),C,a);
 tex(g,real,1738,y,69,at(634.34,1.05),G,a);
 underline(g,at,1059,371,94,643.49,646.02);
 underline(g,at,1059,632,78,646.17,648.58);
 underline(g,at,1059,371,94,655.32,657.05);
 underline(g,at,1059,632,78,662.01,664.11);
 label(g,'relative likelihoods',960,764,at(668.09,.79)*a,54,K);
}

function mass(g:Stage,at:At){
 // The origin slides left once, when the teacher changes from the board to the transparency.
 const shift=440*(1-at(779.26,1.89));
 const board=520+shift,base=393;
 oval(g,board,652,385,164,at(676.52,2.65));
 line(g,155+shift,base,886+shift,base,at(680.17,1.44),L,4,1,true);
 line(g,155+shift,base,155+shift,145,at(682.64,1.01),L,4,1,true);
 tex(g,om,924+shift,738,62,at(698.56,1.12));
 tex(g,'x',948+shift,base,71,at(700.84,1.16),G);
 const columns=[
  {offset:-210,ends:[[-62,652],[-23,707],[23,649],[62,694]],t:687.1,bar:731.85,h:268,cap:733.03},
  {offset:0,ends:[[0,686]],t:691.14,bar:729.45,h:86,cap:730.45},
  {offset:210,ends:[[-37,689],[37,646]],t:694.68,bar:724.16,h:164,cap:725.92}
 ];
 const allX=at(831.5,.87)-at(834.6,.61)+at(855.79,.82)-at(861.47,.6);
 const allOut=at(834.86,.75)-at(838.73,.61);
 const bars=at(826.33,.69)-at(829.44,.62)+at(841.27,.65)-at(844.65,.65);
 columns.forEach(({offset,ends,t,bar,h,cap},j)=>{
  const u=board+offset;
  const focus=j===2?at(705.9,.5)-at(710.28,.67)+at(716.2,.53)-at(722.95,.6):
    j===0?at(742.38,.68)-at(747.29,.75)+at(752.32,.41)-at(754.28,.5)+at(814.15,.59)-at(818.35,.5):0;
  const selected=j===2?at(713.27,.47)-at(716.35,.59)+at(719.28,.45)-at(721.96,.65):
    j===0?at(748.75,.63)-at(752.24,.53)+at(811.31,.48)-at(814.55,.51):0;
  const readBar=j===0?at(739.41,.54)-at(742.73,.62)+at(807.83,.69)-at(811.66,.59):0;
  const points=j===0?684.53:t-.18;
  for(const [i,[du,v]] of ends.entries()){
   const begin=points+i*(j===0?.28:.65);
   const w=at(t+i*(j===0?.72:.93),j===0?.6:.87);
   line(g,u+du,v,u,base,w,B,4);
   line(g,u+du,v,u,base,1,K,5,selected);
   g.dot(u+du,v,11,W,at(begin,.37),true);
   g.dot(u+du,v,12,K,clamp(selected+allOut),true);
  }
  // The two group contours are real chalk marks, not interaction prompts.
  if(j!==1)oval(g,u,676,j===0?95:76,73,at(j===0?685.59:719.76,j===0?1.06:1.77),L,.78);
  const len=h*at(bar,cap-bar),top=base-len;
  if(len>0){
   g.data([u-23,top,46,len],C,clamp(len/20));
   g.data([u-23,top,46,len],K,clamp(readBar+bars));
   line(g,u-35,top,u+35,top,at(cap,.48),W,5);
  }
  g.dot(u,base,12,G,at(t+.42,.42),true);
  g.dot(u,base,15,K,clamp(focus+allX),true);
 });
 // The lecturer writes the name before spelling it out and adds its argument later.
 tex(g,R`p_{${X}}`,99+shift,78,61,at(756.71,1.63));
 tex(g,`(${x})`,183+shift,78,61,at(769.25,1.51));
 const j=shift;
 underline(g,at,88+j,126,39,762.1,763.16);
 underline(g,at,121+j,126,41,763.42,768.24);
 underline(g,at,183+j,126,45,772.05,774.04);
}
function event(g:Stage,at:At){
 // Two readings of the same event, sharing one equality column.
 const xx=1097,y=228,eq=1229;
 tex(g,pm,xx,y,64,at(782.17,1.68));
 underline(g,at,1138,282,47,784.41,787.45);
 tex(g,'=',eq,y,63,at(786.98,.63));
 tex(g,R`\mathrm{P}(${X}`,1350,y,67,at(787.66,2.47));
 tex(g,"=",1459,y,67,at(790.42,.71));
 tex(g,R`${x})`,1535,y,67,at(792.89,.83));
 underline(g,at,1522,284,54,793.55,795.67);
 tex(g,'=',eq,425,63,at(797.24,.64));
 tex(g,R`\mathrm{P}\big(\{`,1325,425,57,at(798.12,.79));
 tex(g,R`\omega\in\Omega:`,1469,425,57,at(799.41,1.65));
 tex(g,R`${X}(\omega)=${x}\}\big)`,1714,425,57,at(802.59,2.72));
 underline(g,at,1463,478,167,811.36,814.51);
 underline(g,at,1790,478,42,815.48,818.74);
 tex(g,pm,1147,693,58,at(826.27,1.51));
 tex(g,R`\ge 0`,1322,693,58,at(828.39,.89));
 tex(g,R`\sum_{${x}}${pm}`,1580,712,59,at(841.38,1.51));
 tex(g,'=1',1789,693,61,at(843.54,.81));
 // Hand frames the normalization on the original slide, 847–850 s.
 line(g,1431,609,1431,814,at(847.42,.52),K,4);
 line(g,1431,609,1860,609,at(847.96,.79),K,4);
 line(g,1860,609,1860,814,at(848.78,.5),K,4);
 line(g,1860,814,1431,814,at(849.32,.83),K,4);
}

export function paint(g:Stage,b:Clock,id:string):void{
 const at:At=(s,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60));
 if(id.startsWith("a1_")){
  // Keep the small classroom sketch centred until each additional axis needs space.
  const intro=at(169.02,1.38);
  g.camera(1,111*(intro-at(289.51,1.79)),134*(intro-at(335.52,1.86)));
  opening(g,at);
  classroom(g,at);
  precision(g,at);
 }else{
  precision(g,at);
  distinction(g,at);
  mass(g,at);
  event(g,at);
 }
}
