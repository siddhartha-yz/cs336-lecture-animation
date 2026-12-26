import {Clock, PALETTE as P, Stage, makeCam3D, type Point, type Shot, type Table, mix, onAt, phaseSwap} from '../../../studio/core';

const tex=String.raw;
const ink=(color:string,s:string)=>tex`\textcolor{${color}}{${s}}`;
const X=ink(P.cyan,'X'), Y=ink(P.green,'Y'), y=ink(P.gold,'y');
const linear=tex`${Y}=a${X}+b`, example=tex`${Y}=2${X}+5`;
const zOver=tex`f_{${X}}\!\left(\frac{z}{2}\right)`;

const arg=tex`\frac{${y}-b}{${ink(P.coral,"a")}}`;
const Fy=tex`F_{${Y}}(${y})`,fy=tex`f_{${Y}}(${y})`;
const Fx=tex`F_{${X}}\!\left(${arg}\right)`,fx=tex`f_{${X}}\!\left(${arg}\right)`;
const positive=tex`${fy}=\frac1a${fx}`;
const general=tex`${fy}=\frac{1}{|a|}${fx}`;

function eq(g:Stage,s:string,x:number,y:number,a=1,size=62,color:string=P.white){
  g.tex(s,x,y,size,'formula',{color,a});
}

// Finish clearing the previous line just before the incoming word.
const handoff=(b:Clock,word:number)=>phaseSwap(onAt(b,word-21,43));

// Stroke the new TeX on its spoken cue. The outgoing phase is opacity only:
// an established term remains fully inked when it moves or leaves the board.
function pen(g:Stage,b:Clock,start:number,duration:number,s:string,x:number,y:number,
             size:number,visible=1,color:string=P.white) {
  g.tex(s,x,y,size,'formula',{color,a:visible*onAt(b,start,14),write:onAt(b,start,duration)});
}

// Hand-drawn profile, not a named distribution. Every plot below is a
// resampling of this same outline. In particular the small shoulder and
// the deep notch serve as landmarks through scaling, shifting and reflection.
const knots=[0,.21,.59,.82,.88,.81,.67,.44,.25,.19,.22,.29,.32,.39,.62,.95,1,.79,.55,.49,.48,.41,.24,.10,0];
function shape(u:number){
  const n=knots.length-1,i=Math.floor(u*n),t=u*n-i;
  const k=(j:number)=>knots[Math.max(0,Math.min(n,i+j))];
  return k(0)+.5*t*((k(1)-k(-1))+t*((2*k(-1)-5*k(0)+4*k(1)-k(2))+t*(3*(k(0)-k(1))+k(2)-k(-1))));
}

type Graph={l:number;w:number;y:number;h:number;mirror?:boolean;bell?:number};
function at(graph:Graph,v:number):Point {
  const {l,w,y,h,mirror=false,bell=0}=graph;
  const u=mirror?1-v:v;
  return [l+w*v,y-h*mix(shape(u),Math.exp(-32*(u-.5)**2),bell)];
}
function segment(graph:Graph,from=0,to=1){
  const n=Math.max(2,Math.ceil(Math.abs(to-from)*168));
  return Array.from({length:n+1},(_,i)=>at(graph,mix(from,to,i/n)));
}
function area(g:Stage,p:Graph,from:number,to:number,a:number,color:string=P.gold){
  if(a<=0)return;
  const left:Point=[p.l+from*p.w,p.y],right:Point=[p.l+to*p.w,p.y];
  const top=segment(p,from,to);
  const marked=color===P.gold;
  const narrow=Math.abs(to-from)<.1;
  g.poly([left,...top,right],{fill:color,a,fillAlpha:marked?(narrow?.84:.64):1});
  if(marked)g.path(top,color,4.8,a);
}
function profile(g:Stage,p:Graph,c:string,a=1,draw=1,fill=.25){
  area(g,p,0,draw,a*fill,c);
  g.path(segment(p,0,draw),c,5.5,a,true);
}
function slice(g:Stage,p:Graph,u:number,a:number){
  const [xx,yy]=at(p,u);
  g.line([xx,yy,xx,p.y],P.gold,5,a);
  g.dot(xx,yy,8,P.gold,a,true);
}
function bounds(g:Stage,p:Graph,lo:string,hi:string,a:number,c:string=P.white,dy=45){
  for(const [i,label] of [lo,hi].entries()){
    const x=p.l+i*p.w;
    g.line([x,p.y-12,x,p.y+12],c,4,a);
    eq(g,label,x,p.y+dy,a,43,c);
  }
}

const zero=715,unit=188,base=643;
function density(stretch=1,h=1,move=0,zoom=0):Graph{
  const dx=mix(unit,132,zoom);
  return {l:mix(zero,462,zoom)+dx*(move-stretch),w:3*stretch*dx,y:base,h:346*h};
}
function axis(g:Stage,a=1,right=1774){
  g.line([135,base,1774,base],P.gloss,2.5,a,true);
  for(let j=1;j<=4;j++){
    const h=base-j*86.5;
    g.line([135,h,right,h],P.axis,1.4,a*.45);
  }
}
function ruler(g:Stage,p:Graph,alpha:number){
  for(let n=0;n<=18;n++){
    const xx=p.l+n*p.w/18,d=n%6===0?18:9;
    g.line([xx,base-d,xx,base+d],P.white,3,alpha);
  }
}
function bracket(g:Stage,left:number,right:number,level:number,a:number,c:string=P.gold){
  g.line([left,level,right,level],c,4,a);
  for(const x of [left,right])g.line([x,level-11,x,level+11],c,4,a);
}

function linearIntro(g:Stage,b:Clock){
  const axisA=onAt(b,0,248),draw=onAt(b,556,263),focus=onAt(b,1247,169);
  const p=density();
  axis(g,axisA);
  g.line([zero,706,zero,249],P.gloss,3,axisA*(1-focus),true);
  g.line([389,586,1240,263],P.green,7,onAt(b,304,85)*(1-onAt(b,446,75)),false,true);
  profile(g,p,P.cyan,draw,draw);
  pen(g,b,556,65,'f_X(x)',403,341,53,1,P.cyan);
  const [d,q]=handoff(b,2286);
  pen(g,b,304,83,linear,474,140,70,d);
  pen(g,b,1026,61,'a=2',865,94,52,d,P.gold);
  pen(g,b,1165,58,'b=5',865,181,52,d,P.gold);
  pen(g,b,1247,92,example,1354,140,70,d);
  pen(g,b,2286,85,tex`${X}\;\longrightarrow\;2${X}`,960,140,73,q);
  const track=onAt(b,1424,348);
  g.path(segment(p,0,track),P.white,4.5,track*(1-onAt(b,1816)));
  const low=onAt(b,1910),high=onAt(b,1985);
  eq(g,'-1',p.l,base+45,low,43,P.cyan);
  eq(g,'2',p.l+p.w,base+45,high,43,P.cyan);
  bracket(g,p.l,p.l+p.w,base,low*high,P.cyan);
  const expand=onAt(b,2618,176),target=density(1+expand);
  bracket(g,target.l,target.l+target.w,770,onAt(b,2402,95),P.green);
  eq(g,'-2',target.l,820,onAt(b,2724),45,P.green);
  eq(g,'4',density(2).l+density(2).w,820,onAt(b,2816,24),45,P.green);
}

function stretch(g:Stage,b:Clock) {
  const source=density(),target=density(2);
  const slide=onAt(b,452,213), widen=onAt(b,1512,213),reset=onAt(b,1966,104);
  const final=onAt(b,2160,166);
  const choice=onAt(b,3977,82),correct=onAt(b,4325,91);
  const compare=onAt(b,2460,198)-onAt(b,3334,149);
  const factor=1+widen-reset+final-compare-1.5*(choice-correct);
  const p=density(factor);
  axis(g);
  const outline=onAt(b,1348,108)*(1-onAt(b,2364,135));
  g.path(segment(source),P.gloss,3.5,outline,false,true);
  profile(g,p,P.cyan);
  const measure=onAt(b,361,89)*(1-onAt(b,2407,120));
  const rulerScale=1+slide-onAt(b,982,212)+widen-reset+final;
  ruler(g,density(rulerScale),measure);
  const fade=1-onAt(b,452,99);
  bounds(g,source,'-1','2',fade,P.cyan);
  bracket(g,target.l,target.l+target.w,770,fade,P.green);
  eq(g,'-2',target.l,820,fade,45,P.green);
  eq(g,'4',target.l+target.w,820,fade,45,P.green);
  bounds(g,target,'-2','4',onAt(b,738,87)*(1-onAt(b,982,105))+onAt(b,1792,64)*(1-onAt(b,1938,57))+onAt(b,2302,44)*(1-onAt(b,2460)),P.green);
  const track=.16+.5*onAt(b,2687,253);
  const marker=onAt(b,2687,54)*(1-onAt(b,3526));
  slice(g,p,track,marker);
  eq(g,'z',p.l+p.w*track,base+56,marker,50,P.gold);
  const [a,c]=phaseSwap(onAt(b,2407,105));
  eq(g,tex`${X}\;\longrightarrow\;2${X}`,960,140,a,73);
  const [s,t]=phaseSwap(onAt(b,3937,75)),[m,n]=phaseSwap(onAt(b,4289,64));
  pen(g,b,2687,73,tex`f_{${X}}(z)`,677,140,72,c*s);
  pen(g,b,3172,65,tex`\longrightarrow`,960,140,62,s,P.gold);
  // Show the proposed stretch as a guide until the spoken substitution.
  const trace=onAt(b,2918,136);
  g.path(segment(density(1+trace)),P.gloss,3.5,trace*(1-onAt(b,3456,56)),false,true);
  pen(g,b,3300,82,zOver,mix(1243,960,correct),140,70);
  pen(g,b,3977,58,tex`f_{${X}}(2z)`,677,140,65,t*m,P.coral);
  const highlight=n*onAt(b,4325,94);
  g.line([943,243,943+112*highlight,243],P.gold,5,highlight);
}

function catchArea(g:Stage,b:Clock) {
  const p=density(2);
  axis(g);
  profile(g,p,P.cyan);
  eq(g,zOver,960,140,1,70);
  eq(g,'?',1250,140,onAt(b,167),73,P.gold);
  const u=onAt(b,391,141);
  bracket(g,density(1+u).l,density(1+u).l+density(1+u).w,706,onAt(b,391));
  area(g,p,0,1,onAt(b,648,76)*.94);
}

function preserve(g:Stage,b:Clock) {
  const down=onAt(b,878,189),repeat=onAt(b,1168,155);
  const pull=onAt(b,1430,150),shrink=onAt(b,1613,134);
  const p=density(2-repeat+pull,1-.5*(down-repeat+shrink));
  axis(g,1,p.l+p.w+37);
  const adjusted=down*(1-repeat)+shrink;
  profile(g,p,P.cyan,1-adjusted);
  profile(g,p,P.green,adjusted);
  const reveal=onAt(b,44,72);
  area(g,p,0,1,.94*(1-onAt(b,713,129)+onAt(b,1780,80)-onAt(b,1958,80)));
  bracket(g,p.l,p.l+p.w,706,1-onAt(b,713,81)+onAt(b,1430,76)-onAt(b,1780,108));
  const [c,d]=phaseSwap(onAt(b,2144,68));
  // Retain the input argument, writing only the missing factor next to it.
  const center=onAt(b,1168,145);
  eq(g,zOver,960+166*center,140,c,70);
  eq(g,'?',1250,140,1-reveal,73,P.gold);
  pen(g,b,44,68,tex`\times\, 2`,1531,396,65,1-onAt(b,713,82),P.gold);
  g.tex(tex`f_{2${X}}(z)=\frac12`,828+166*center,140,70,'formula',
    {a:c*onAt(b,1034,19),align:'right',write:onAt(b,1034,87)});
  pen(g,b,2216,68,tex`2${X}+5\;?`,960,140,70,d);
  const h=onAt(b,750,92)*(1-onAt(b,1096,52))+onAt(b,1613,62)*(1-onAt(b,1874,65));
  g.line([p.l+p.w+59,base-346,p.l+p.w+59,base-p.h],P.gold,5,h,true);
  pen(g,b,1034,56,tex`\times\frac12`,p.l+p.w+176,390,53,h,P.gold);
  pen(g,b,295,95,tex`P(-2\le 2${X}\le 4)=1`,960,254,43,1-onAt(b,713,66));
}

function shiftRule(g:Stage,a:number){
  eq(g,tex`${y}\;\longmapsto\;${y}-b`,443,71,a,59);
  eq(g,tex`\frac{1}{a}f_{${X}}\!\left(\frac{${y}}{a}\right)`,443,206,a,60);
  eq(g,positive,1259,206,a,62);
  eq(g,'a>0',1603,71,a,49,P.green);
}
function shift(g:Stage,b:Clock) {
  const zoom=onAt(b,0,213),move=onAt(b,720,205);
  const replay=onAt(b,2183,169),slide=onAt(b,2748,86);
  const origin=density(2,.5,0,zoom),p=density(2,.5,5*(move-replay+slide),zoom);
  axis(g);
  const ghost=move*(1-onAt(b,1255,128));
  g.path(segment(origin),P.gloss,4,ghost,false,true);
  const source=density(1,1,0,1);
  profile(g,source,P.cyan,onAt(b,1500,155)*(1-onAt(b,1910,134)));
  profile(g,p,P.green);
  const show=onAt(b,91,84)*(1-onAt(b,1204));
  slice(g,p,.66,show);
  const x=origin.l+origin.w*.66;
  const arrow=onAt(b,379,169);
  g.line([x,365,x+660*arrow,365],P.gold,5,arrow*show,true);
  pen(g,b,430,60,'+5',x+330,339,54,show,P.gold);
  bounds(g,origin,'-2','4',onAt(b,922,54)*(1-onAt(b,1228,69)),P.cyan,45);
  bounds(g,p,'3','9',onAt(b,1091,76)*(1-onAt(b,1630)),P.green,113);
  const [a,z]=handoff(b,1204),[c,d]=phaseSwap(onAt(b,1954,66));
  const m=onAt(b,2458);
  eq(g,tex`2${X}+5\;?`,960,140,a,70);
  pen(g,b,1204,85,example,960,140,72,z*c);
  pen(g,b,1988,73,tex`${y}\;\longmapsto\;${y}-b`,443,71,59,d);
  pen(g,b,2458,91,tex`\frac{1}{a}f_{${X}}\!\left(\frac{${y}}{a}\right)`,443,206,60,m);
  pen(g,b,2837,95,positive,1259,206,62);
  pen(g,b,2458,64,'a>0',1603,71,49,m,P.green);
  const h=onAt(b,2531,84)*(1-onAt(b,2748));
  area(g,p,0,1,h*.94);
}

// Same probability, two coordinate systems. The ratio h_X/h_Y equals
// w_Y/w_X so even the *screen* area of each corresponding strip agrees.
const smallSource:Graph={l:263,w:428,y:344,h:186};
const smallTarget:Graph={l:156,w:642,y:710,h:124};
const source:Graph={l:209,w:492,y:700,h:303};
const target:Graph={l:1029,w:738,y:700,h:202};
type Compare={
  u:number; right:number; left:number; neg?:boolean; strip?:number; axes?:number;
  probe?:number; fold?:number; normal?:number; output?:number;
};
function fit(g:Graph,compact:Graph,u:number):Graph {
  return {l:mix(g.l,compact.l,u),y:mix(g.y,compact.y,u),w:mix(g.w,compact.w,u),h:mix(g.h,compact.h,u)};
}
function graphs(g:Stage,{u,right,left,neg=false,strip=0,axes=1,probe=0,fold=0,normal=0,output=1}:Compare) {
  const p={...fit(source,smallSource,Math.min(1,fold*2)),bell:normal};
  const q={...fit(target,smallTarget,Math.max(0,2*fold-1)),bell:normal,mirror:neg};
  const v=neg?1-u:u;
  for(const [graph,label,c,opacity] of [[p,'f_X',P.cyan,axes],[q,'f_Y',P.green,axes*output]] as const){
    const x=graph.l-90;
    g.line([x,graph.y,graph.l+graph.w+73,graph.y],P.gloss,2.5,opacity,true);
    const steps=graph===p?8:12;
    for(let i=0;i<=steps;i++){
      const t=graph.l+graph.w*i/steps;
      g.line([t,graph.y-6,t,graph.y+6],P.gloss,2,opacity*.78);
    }
    eq(g,label,x+18,graph.y-graph.h-4,opacity,52,c);
    profile(g,graph,c,opacity);
  }
  area(g,p,neg?u:0,neg?1:u,left*(.94-.74*strip));
  area(g,q,0,v,right*(.94-.74*strip));
  slice(g,p,u,left);
  slice(g,q,v,right);
  const dx=.074;
  area(g,p,u,neg?u-dx:u+dx,strip);
  area(g,q,v,v+dx,strip);
  const [x,h]=at(p,u),[z,k]=at(q,v);
  eq(g,arg,x,p.y+80,left,40,P.gold);
  eq(g,'y',z,q.y+54,right,47,P.gold);
  const arc=mix(317,377,normal);
  g.bezier([x,h-15],[x+100,arc],[z-100,arc],[z,k-15],P.gold,{a:probe,t:probe,st:3,arrow:true,dashed:true});
}
function assumptions(g:Stage,positive:number,negative=0,nonzero=0){
  eq(g,'a>0',1615,143,positive,49,P.green);
  eq(g,'a<0',1615,143,negative,49,P.coral);
  eq(g,tex`a\ne 0`,1615,143,nonzero,49,P.white);
}

// One column for the equal signs, one for the RHS. Horizontal comparisons
// move into the left half of the stage without changing relative areas.
function line(g:Stage,s:string,h:number,write=1,a=1,size=56,x=1170){
  g.tex(s,x,h,size,'formula',{align:'left',write,a:a*Math.min(1,write*5)});
}
function lhs(g:Stage,s:string,h:number,write=1,a=1){
  g.tex(s,1143,h,56,'formula',{align:'right',write,a:a*Math.min(1,write*5)});
}
const law=tex`=P(${Y}\le ${y})`, translated=tex`=P(a${X}+b\le ${y})`;
const subtract=tex`=P(a${X}\le ${y}-b)`;
const isolate=tex`=P\!\left(${X}\le ${arg}\right)`;
const readX=tex`=${Fx}`;
const sample=.64;
function premise(g:Stage,sign:number,a=1){
  eq(g,linear,371,84,a,56);
  eq(g,'a>0',744,84,sign,48,P.green);
}

function formal(g:Stage,b:Clock){
  const [before,after]=handoff(b,384);
  axis(g,before);
  profile(g,density(2,.5,5,1),P.green,before);
  shiftRule(g,before);
  const right=onAt(b,1937,95),left=onAt(b,3890,117);
  graphs(g,{u:sample,axes:after,right,left,fold:1});
  const outline=onAt(b,680,190);
  g.path(segment(smallSource,0,outline),P.white,4.5,outline*(1-onAt(b,1003)));
  pen(g,b,384,85,linear,371,84,56,after);
  eq(g,'a>0',744,84,onAt(b,1147),48,P.green);
  lhs(g,Fy,108,onAt(b,1405,76));
  line(g,law,108,onAt(b,1778,126));
  line(g,translated,255,onAt(b,2640,116));
  line(g,subtract,405,onAt(b,3781,93));
  line(g,isolate,570,onAt(b,3890,115));
  line(g,readX,751,onAt(b,4094,100));
  const match=onAt(b,3086,93)*(1-onAt(b,3486,80));
  g.path(segment(smallSource),P.white,4.5,match,true);
}

function chain(g:Stage,b:Clock){
  // Bring only the finished equality forward. A single fixed y pairs
  // corresponding thin strips during the whole chain-rule calculation.
  const before=1-onAt(b,22,68), lift=onAt(b,102,129);
  const collapse=onAt(b,3083,115),work=1-onAt(b,3017,66);
  const [assume,ask]=phaseSwap(onAt(b,3245,80));
  const alpha=1-collapse;
  const strip=onAt(b,458,106)*(1-onAt(b,2936,74));
  graphs(g,{u:sample,right:alpha,left:alpha,strip:strip*alpha,fold:1-onAt(b,3180,149)});
  premise(g,work,work);
  lhs(g,Fy,108,1,work);
  line(g,law,108,1,before);
  line(g,translated,255,1,before);
  line(g,subtract,405,1,before);
  line(g,isolate,570,1,before);
  line(g,readX,mix(751,108,lift),1,work);
  lhs(g,fy,271,onAt(b,606,60),work);
  line(g,tex`=\frac{d}{d${y}}\,${Fx}`,271,onAt(b,750,122),work);
  line(g,tex`=F'_{${X}}\!\left(${arg}\right)`,438,onAt(b,1265,101),work,50);
  line(g,tex`\cdot\,\frac{d}{d${y}}\!\left(${arg}\right)`,438,onAt(b,1598,126),work,50,1505);
  line(g,tex`=${fx}`,606,onAt(b,1949,91),work);
  line(g,tex`\cdot\;\frac{1}{a}`,606,onAt(b,2642,74),work,56,1538);
  const x=smallSource.l+smallSource.w*sample;
  bracket(g,x,x+smallSource.w*.074,smallSource.y+14,onAt(b,2384,65)*(1-onAt(b,2598,40)),P.white);
  // Keep the last expression readable while reframing the negative-a question.
  pen(g,b,2790,110,positive,mix(1299,960,collapse**3),mix(772,140,collapse),mix(56,64,collapse));
  assumptions(g,assume*collapse,ask);
  eq(g,'?',1358,140,onAt(b,3334,63),72,P.coral);
}

// The two sides stay put. Only the relation mark changes after reflection.
function inequality(g:Stage,hold:number,question:number,answer:number,draw=1){
  g.tex(tex`${ink(P.coral,"a")}${X}+b\le ${y}\quad\Longrightarrow\quad ${X}`,1155,140,65,
    'formula',{a:hold,align:'right',write:Math.min(1,draw*1.5)});
  eq(g,'?',1210,140,hold*question*Math.max(0,Math.min(1,(draw-.66)*10)),65);
  g.tex('\\ge',1210,140,65,'formula',{a:hold*Math.min(1,answer*3),color:P.coral,write:answer});
  g.tex(arg,1274,140,65,'formula',{a:hold*Math.min(1,Math.max(0,(draw-.76)*9)),align:'left',write:Math.max(0,(draw-.76)/.24)});
}
function sign(g:Stage,b:Clock) {
  const [wrong,question]=phaseSwap(onAt(b,331,92));
  assumptions(g,0,1);
  eq(g,positive,960,140,wrong,64);
  eq(g,'?',1358,140,1-onAt(b,29),72,P.coral);
  const no=onAt(b,29,76);
  g.line([854,231,854+104*no,62],P.coral,7,no*wrong);
  graphs(g,{u:.55,left:0,right:0,output:1-onAt(b,378,72)});
  pen(g,b,136,78,tex`f_{${Y}}(y)\ge 0`,1414,349,54,1-onAt(b,331),P.green);
  inequality(g,question,1,0,onAt(b,378,115));
}

// A negative coefficient reverses the ordering of every point. Lift one
// copy of X into the third dimension and turn it edge-on, then face-on at
// Y. Width changes reciprocally with height throughout the sweep. This is
// a geometric correspondence, not an additional random variable.
function turnOver(g:Stage,b:Clock) {
  const turn=onAt(b,560,173), land=onAt(b,731,54);
  const active=onAt(b,560,44)*(1-land);
  if(active<=0)return;
  const pivot=(source.l+source.w/2+target.l+target.w/2)/2;
  const cam=makeCam3D({cx:pivot,cy:source.y,scale:2400,dist:2400,
    pitch:.49*Math.sin(Math.PI*turn),yaw:0});
  const project=(u:number,t:number,h:number):Point=>{
    const angle=Math.PI*t, scale=mix(1,target.w/source.w,t);
    const radius=pivot-source.l-source.w/2-(u-.5)*source.w*scale;
    const q=cam.project([-radius*Math.cos(angle),radius*Math.sin(angle),source.h*h/scale]);
    return [q.x,q.y];
  };
  const side=(t:number)=>Array.from({length:129},(_,i)=>project(i/128,t,shape(i/128)));
  const arc=(u:number,h:number)=>Array.from({length:57},(_,i)=>project(u,turn*i/56,h));
  // Cross sections and tracks of the two maxima show which peak moves
  // farther, even when the sheet itself passes edge-on.
  const depth=active*Math.sin(Math.PI*turn);
  for(let i=0;i<=8;i++){
    const u=i/8;
    g.path(arc(u,0),P.blue,1.5,depth*.64);
  }
  for(let i=1;i<10;i++){
    const t=turn*i/10;
    g.path(side(t),P.cyan,1.8,depth*(.48+.31*t));
  }
  for(const u of [4/24,16/24]){
    g.path(arc(u,shape(u)),P.cyan,2.25,depth*.82);
  }
  g.line([pivot,source.y+14,pivot,272],P.gloss,1.9,depth*.84,false,false,true);
  const edge=side(turn);
  g.poly(edge,{fill:P.green,fillAlpha:.34,a:active});
  g.path(edge,P.green,5.5,active,true);
  g.path([project(0,turn,0),project(1,turn,0)],P.white,2.5,active);
  for(let i=1;i<16;i++){
    const u=i/16;
    g.path([project(u,turn,0),project(u,turn,shape(u))],P.green,1.7,depth*.83);
  }
}

function absolute(g:Stage,b:Clock){
  const fold=onAt(b,923,113),release=onAt(b,2954,120),work=1-onAt(b,2896,58);
  const pos=onAt(b,850,49);
  turnOver(g,b);
  graphs(g,{u:.42,neg:true,left:pos,right:pos,output:onAt(b,731,54),
    fold:fold-onAt(b,3054,179),strip:onAt(b,1974,78)*(1-onAt(b,2504,76))});
  inequality(g,1-onAt(b,923,54),1-onAt(b,762,25),onAt(b,793,33));
  const under=onAt(b,182,92)*(1-onAt(b,560,117));
  g.line([1322,231,1404,231],P.coral,5,under);
  assumptions(g,0,1-fold,release);
  eq(g,'a<0',744,84,fold*work,48,P.coral);
  eq(g,linear,371,84,fold*work,56);
  lhs(g,Fy,138,onAt(b,1040,69),work);
  line(g,tex`=P\!\left(${X}\ge ${arg}\right)`,138,onAt(b,1040,121),work);
  line(g,tex`=1${ink(P.coral,'-')}${Fx}`,311,onAt(b,1266,121),work);
  lhs(g,fy,517,onAt(b,1974,64),work);
  line(g,tex`=${ink(P.coral,'-')}\frac1a${fx}`,517,onAt(b,2063,121),work);
  const highlight=onAt(b,2378,77)*(1-onAt(b,2569,60));
  g.line([1240,603,1240+112*highlight,603],P.coral,5,highlight);
  pen(g,b,2632,120,general,mix(1314,960,release**3),mix(731,140,release),mix(56,64,release));
}
function normal(g:Stage,b:Clock){
  eq(g,general,960,140,1,64);
  assumptions(g,0,0,1);
  const load=onAt(b,649,160),out=onAt(b,1284,104),settle=onAt(b,1714,108);
  const u=.42+.26*onAt(b,1397,181);
  graphs(g,{u,left:1-settle,right:1-onAt(b,398,99)+out-settle,neg:true,
    normal:load,output:1-onAt(b,398,99)+out,probe:onAt(b,1031,134)*(1-onAt(b,1397,80))});
  pen(g,b,804,92,linear,960,305,55);
}

const SCENES:Record<string,(g:Stage,b:Clock)=>void>={
  a6_01_linear:linearIntro,
  a6_02_stretch:stretch,
  a6_03_catch:catchArea,
  a6_04_preserve:preserve,
  a6_05_shift:shift,
  a6_06_positive:formal,
  a6_07_chain:chain,
  a6_08_sign:sign,
  a6_09_absolute:absolute,
  a6_10_normal:normal,
};
export function paintAct(g:Stage,b:Clock,row:Shot,_table:Table):void {
  const fn=SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g,b);
}
