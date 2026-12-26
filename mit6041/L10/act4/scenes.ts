import {Clock, Stage, onAt, phaseSwap, mix, PALETTE as P,
  type Point, type Shot, type Table} from '../../../studio/core';

type Draw = (g: Stage, b: Clock) => void;
const R = String.raw;
const tint = (c: string, s: string) => R`\textcolor{${c}}{${s}}`;
const X = tint(P.cyan,'X'), Y = tint(P.green,'Y'), y = tint(P.gold,'y');
const cue = (b: Clock) => (frame: number, dur = 50) => onAt(b,frame,dur);
const eq = (g: Stage, s: string, a: number, x = 960, h = 118, size = 70, color: string = P.white) =>
  g.tex(s,x,h,size,'formula',{color,a});

// New ink follows the spoken cue; the outgoing expression only fades, never un-writes.
function writeEq(g:Stage, b:Clock, latex:string, word:number, duration:number, visible=1,
                 x=960, h=130, size=70, color:string=P.white) {
  g.tex(latex,x,h,size,'formula',{color,a:visible*onAt(b,word,12),write:onAt(b,word,duration)});
}

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g,b);
}

const cube=R`${Y}=${X}^3`;
const cdf=tint(P.cyan,'F_Y(y)'), pdf=tint(P.green,'f_Y(y)');
const event=R`P(${Y}\le ${y})`, third=R`${y}^{1/3}`;
const cubed=R`P(${X}^3\le ${y})`, root=R`P(${X}\le ${third})`;
const slope=R`\frac{1}{6\,${y}^{2/3}}`;

const left=306, span=1308, upper=348, lower=666;
const pos=(t:number)=>left+span*t;
const chosen=.74;
const axis=(g:Stage,h:number,c:string,letter:string,end:string,a:number,lo=a,hi=a)=>{
  g.line([left-80,h,pos(1)+100,h],P.gloss,2.5,a,true);
  for(let i=1;i<8;i++) {
    const p=pos(i/8);
    g.line([p,h-7,p,h+7],P.gloss,2.1,.77*a);
  }
  g.line([left,h,pos(1),h],c,4,a);
  eq(g,letter,a,145,h,54,c);
  for(const [v,t,alpha] of [['0',0,lo],[end,1,hi]] as const) {
    const x=pos(t);
    g.line([x,h-13,x,h+13],P.white,3,alpha);
    eq(g,v,alpha,x,h+56,43);
  }
};
function area(g:Stage,x:number,z:number,h:number,d:number,c:string,a:number) {
  // Keep the density light; reserve the stronger wash for the event alone.
  const selected=c===P.gold;
  g.poly([[x,h],[x,h-d],[z,h-d],[z,h]],{fill:c,a,fillAlpha:selected?.55:.21});
  g.line([x,h-d,z,h-d],c,5,a);
  g.line([x,h-d,x,h],c,2.6,a);
  g.line([z,h-d,z,h],c,2.6,a);
}
function uniform(g:Stage,h:number,d:number,a:number,t=1) {
  area(g,left,pos(t),h,d,P.cyan,a);
}
// Compress both axes by the same factor before expanding the first equality.
// (x/2)^3=y/8, so chosen is the fixed X threshold in fractions of its support.
function transfer(g:Stage,shrink:number,back:number,retain:number,threshold:number,
                  label:number,traced:number,highlight:number){
  const px=(u:number)=>mix(pos(u),abscissa(u),shrink);
  const l=px(0),r=px(1),p=px(chosen),q=px(chosen**3);
  const h=mix(upper+shrink*73,630,back),d=mix(145+shrink*54,242,back);
  eq(g,cube,1,mix(960,507,shrink),mix(130,125,shrink),mix(70,69,shrink));
  area(g,l,r,h,d,P.cyan,1);
  g.line([l-mix(80,42,shrink),h,r+mix(100,59,shrink),h],P.gloss,mix(2.5,3,shrink),1,true);
  g.line([l,h+14,l,h-d-65],P.gloss,3,shrink,true);
  g.line([l,h,r,h],P.cyan,4,1-shrink);
  const [near,far]=phaseSwap(shrink);
  eq(g,'X',near,145,h,54,P.cyan);
  eq(g,'X',far,r+86,h,51,P.cyan);
  eq(g,R`f_{${X}}`,label,l-3,h-d-126,56,P.cyan);
  g.line([l-mix(80,42,shrink),lower,r+mix(100,59,shrink),lower],P.gloss,2.5,retain,true);
  g.line([l,lower,r,lower],P.green,4,retain);
  eq(g,'Y',retain,mix(145,100,shrink),lower,54,P.green);
  for(let j=1;j<8;j++){
    const x=px(j/8);
    g.line([x,h-7,x,h+7],P.gloss,2.1,.77*(1-shrink));
    g.line([x,lower-7,x,lower+7],P.gloss,2.1,.77*retain);
  }
  for(const [x,v,w] of [[l,'0','0'],[r,'2','8']] as const){
    g.line([x,h-13,x,h+13],P.white,3,1-shrink);
    eq(g,v,1,x,h+mix(56,55,shrink),mix(43,44,shrink));
    g.line([x,lower-13,x,lower+13],P.white,3,retain);
    eq(g,w,retain,x,lower+56,43);
  }
  g.line([l,lower,q,lower],P.gold,9,threshold*retain);
  g.line([q,lower-21,q,lower+21],P.gold,6,threshold*retain);
  eq(g,y,threshold*retain,q,729,54);
  g.line([l,h-d,r,h-d],P.cyan,8,highlight);
  g.bezier([q,lower],[q,lower-127],[p,h+127],[p,h],P.gold,{a:traced*retain,t:traced,st:6});
  g.dot(p,h,10,P.gold,traced);
}

// Draw the actual graph, sampled with respect to u = (y/8)^(1/3).
// f_Y(8u³)=1/(24u²). The portrait deliberately continues right in the
// question scene; only the narrator's correction erases the extension.
const base=655, sx=(v:number)=>188+v*50, scale=1450;
const start=Math.sqrt(scale/(24*(base-236)));
const end=Math.cbrt(13/8);
const curve=(s:number,t:number):Point[]=>Array.from({length:161},(_,i)=>{
  const u=mix(s,t,i/160);
  return [sx(8*u**3),base-scale/(24*u*u)];
});
function densityAxes(g:Stage,a:number) {
  for(let k=1;k<=5;k++)
    g.line([sx(0),base-78*k,sx(13),base-78*k],P.axis,1.55,.55*a);
  for(let k=1;k<=13;k++)if(k!==8)
    g.line([sx(k),base-7,sx(k),base+7],P.gloss,2,a);
  g.line([84,base,897,base],P.gloss,2.8,a,true);
  g.line([sx(0),base+20,sx(0),184],P.gloss,3,a,true);
  eq(g,y,a,926,base,46);
  eq(g,'0',a,sx(0),base+53,41);
  eq(g,R`f_{${Y}}`,a,110,213,55,P.green);
}
function tick(g:Stage,a:number) {
  g.line([sx(8),base-10,sx(8),base+10],P.gloss,3,a);
  eq(g,'8',a,sx(8),base+53,43,P.white);
}
function support(g:Stage,a:number) {
  g.line([sx(0),base,sx(8),base],P.gold,8,a);
  g.line([sx(8),base-13,sx(8),base+13],P.gold,5,a);

}
function mass(g:Stage,u:number,v:number,a:number) {
  const l=sx(8*u**3), r=sx(8*v**3);
  g.poly([[l,base],...curve(u,v),[r,base]],{fill:P.gold,a,fillAlpha:.68});
  g.path(curve(u,v),P.gold,4,a);
}
function asymptote(g:Stage,a:number) {
  const [[x,h]]=curve(start,start);
  g.line([x,h,x-8,h-45],P.green,6,a,true);
}

// The two shots share a left-hand diagram and a fixed column of equal signs.
const value=R`\tfrac12\,${third}`;
const abscissa=(q:number)=>188+663*q;
function board(g:Stage,latex:string,x:number,h:number,a:number,
               align:'right'|'left'='left',write=1,size=68){
  g.tex(latex,x,h,size,'formula',{color:P.white,align,write,a:a*Math.min(1,write*5)});
}
function boxPlot(g:Stage,a:number,all:number,ht:number,label:number,mark=1-all){
  const l=abscissa(0),r=abscissa(1),z=abscissa(chosen),h=630,d=242;
  eq(g,cube,a,507,125,69);
  area(g,l,r,h,d,P.cyan,a);
  area(g,l,z,h,d,P.gold,a*(1-all));
  g.line([l-42,h,r+59,h],P.gloss,3,a,true);
  g.line([l,h+14,l,h-d-65],P.gloss,3,a,true);
  g.line([z,h+12,z,h-d-22],P.gold,4,a*mark);
  eq(g,R`f_{${X}}`,a*label,l-3,262,56,P.cyan);
  eq(g,'X',a,r+86,h,51,P.cyan);
  eq(g,'0',a,l,h+55,44);
  eq(g,'2',a,r,h+55,44);
  eq(g,third,a*mark,z,h+55,53);
  g.line([l-23,h,l-23,h-ht*d],P.gold,6,a*ht);
  eq(g,'h',a*ht,l-78,h-d/2,53,P.gold);
}

const SCENES:Record<string,Draw>={
  a4_01_cube(g,b) {
    const at=cue(b);
    const intro=at(0,162);
    g.line([left-80,upper,mix(left-80,pos(1)+100,intro),upper],P.gloss,3,intro*(1-at(175)),true);
    axis(g,upper,P.cyan,'X','2',at(175),at(374),at(422));
    uniform(g,upper,145,at(210),at(210,224));
    const [input]=phaseSwap(at(587,72));
    writeEq(g,b,R`${X}\sim\mathrm{Uniform}(0,2)`,422,86,input);
    writeEq(g,b,cube,670,69);
    axis(g,lower,P.green,'Y','8',at(812),at(889),at(940));
    // Two boundary arrows only: do not reveal the inner spacing in a question.
    for(const [u,f] of [[0,889],[1,940]]) {
      const x=pos(u), t=at(f,77);
      g.line([x,upper+96,x,mix(upper+96,lower-31,t)],P.green,4,t*(1-at(1056)),true);
    }
    const scan=at(1056,205), x=pos(.91*scan);
    area(g,x,x+span*.09,upper,145,P.gold,at(1056)*(1-at(1319)));
    const conjecture=at(1440,146);
    g.line([left,lower-132,pos(conjecture),lower-132],P.green,6,conjecture,false,false,true);
    g.line([left,lower,left,lower-132],P.green,3,conjecture,false,false,true);
    g.line([pos(1),lower,pos(1),lower-132],P.green,3,conjecture,false,false,true);
    g.text('Uniform?',960,477,54,'question',{color:P.gold,a:at(1600),weight:700});
  },

  a4_02_event(g,b) {
    const at=cue(b);
    // Move the two number lines once, then hold the very same threshold
    // while the lecturer translates the event into the variable X.
    transfer(g,at(119,182),at(2538,168),1-at(2452,77),at(931,70),at(1309),
             at(1742,261),at(1352)*(1-at(1484)));
    board(g,cdf+'=',1220,125,1,'right',at(452,85));
    board(g,event,1250,125,1,'left',at(780,96));
    board(g,'=',1220,298,1,'right',at(2183,26));
    board(g,cubed,1250,298,1,'left',at(2183,102));
  },

  a4_03_root(g,b) {
    const at=cue(b), working=1-at(1584,53), fold=at(1640,99);
    // Keep each event comparison in view; the last RHS alone rises to
    // the top when the speaker returns to the picture of the rectangle.
    const tag=at(1248);
    boxPlot(g,1,1-at(1921,88),0,1-at(1862),tag);
    g.dot(abscissa(chosen),630,10,P.gold,1-tag);
    board(g,cdf+'=',1220,125,1,'right');
    board(g,event,1250,125,working);
    board(g,'=',1220,298,working,'right');
    board(g,cubed,1250,298,working);
    board(g,'=',1220,473,working,'right',at(706,24));
    board(g,R`P(\sqrt[3]{${X}^3}\le\sqrt[3]{${y}})`,1250,473,working,'left',at(706,99));
    board(g,'=',1220,645,working,'right',at(1046,24));
    board(g,root,1250,mix(645,125,fold),1,'left',at(1046,107));
    const edge=abscissa(chosen);
    g.line([abscissa(0),388,abscissa(1),388],P.cyan,8,at(1415)*(1-at(1584)));
    g.line([abscissa(0),630,mix(abscissa(0),edge,at(1704,131)),630],P.gold,10,at(1662)*(1-at(1921,88)));
  },

  a4_04_height(g,b) {
    const at=cue(b), h=630, d=242, edge=abscissa(chosen);
    const all=at(1246,44)*(1-at(1498,50));
    boxPlot(g,1,all,at(1075,52),at(178));
    g.line([abscissa(0),h-d,abscissa(1),h-d],P.cyan,8,all);
    g.line([abscissa(0),h,abscissa(1),h],P.cyan,8,all);
    g.line([abscissa(0),h,abscissa(at(241,103)),h],P.cyan,8,at(241)*(1-at(373)));
    g.line([abscissa(0),h,abscissa(chosen*at(408,124)),h],P.gold,10,at(408)*(1-at(680)));
    g.line([abscissa(0),h,edge,h],P.yellow,10,at(896)*(1-at(1172)));

    // Keep the event and the area above the substitution. Only then bring
    // its value up to the original F_Y(y) to carry it into the next shot.
    const working=1-at(1916,42), fold=at(1958,85);
    board(g,cdf+'=',1220,125,1,'right');
    board(g,root,1250,125,working);
    board(g,'=',1220,323,working,'right',at(896,23));
    board(g,third,1250,323,working,'left',at(954,65));
    board(g,R`\cdot\,h`,1387,323,working,'left',at(1042,50));
    board(g,'2h=1',370,802,working,'right',at(1246,65),60);
    board(g,R`\Longrightarrow\quad h=\tfrac12`,408,802,working,'left',at(1578,72),60);
    board(g,'=',1220,524,working,'right',at(1759,22));
    board(g,value,1250,mix(524,125,fold),1,'left',at(1759,91));
  },

  a4_05_derivative(g,b) {
    const at=cue(b), working=1-at(982,36), collect=at(1018,59);
    // Same graph and CDF on both sides of the join. Keep the input and all
    // intermediate equalities visible until the lecture turns to the plot.
    boxPlot(g,1-at(0,37),0,1,1);
    const c=at(39,59)*working,u=.88-.32*at(286,94);
    const x0=abscissa(0), endX=abscissa(1), lift=388;
    for(let i=1;i<=4;i++) g.line([x0,630-i*lift/4,endX,630-i*lift/4],P.axis,1.8,.55*c);
    g.line([x0-31,630,endX+54,630],P.gloss,3,c,true);
    g.line([x0,651,x0,195],P.gloss,3,c,true);
    g.line([endX,621,endX,639],P.gloss,3,c);
    eq(g,'0',c,x0,684,44);
    eq(g,'8',c,endX,684,44);
    eq(g,y,c,endX+80,630,51);
    eq(g,'F_Y',c,111,212,57,P.cyan);
    const points:Point[]=Array.from({length:121},(_,i)=>[abscissa((i/120)**3),630-lift*i/120]);
    g.path(points,P.cyan,6,c);
    const x=abscissa(u**3), h=630-lift*u;
    const dx=.49*(endX-x0)*u*u, dy=.49*lift/3, touch=at(126,49)*c;
    g.line([x-dx,h+dy,x+dx,h-dy],P.gold,6,touch);
    g.dot(x,h,11,P.gold,touch);

    board(g,cdf+'=',1220,125,1,'right');
    board(g,value,1250,125,1);
    board(g,pdf+'=',1220,294,1,'right',at(126,50));
    board(g,R`\frac{d}{dy}\left(${value}\right)`,1250,294,working,'left',at(196,98));
    board(g,'=',1220,451,working,'right',at(397,22));
    board(g,R`\tfrac12\cdot\tfrac13\cdot`,1250,451,working,'left',at(397,103));
    board(g,R`${y}^{1/3-1}`,1440,451,working,'left',at(545,87));
    board(g,'=',1220,598,working,'right',at(738,20));
    board(g,R`\tfrac16\,${y}^{-2/3}`,1250,598,working,'left',at(738,66));
    board(g,'=',1220,759,working,'right',at(858,20));
    // The final fraction travels intact into the density line. Both the
    // CDF and the derivative then remain readable for the domain check.
    board(g,slope,1250,mix(759,294,collect),1,'left',at(858,61));
    const graph=at(1073,45);
    densityAxes(g,graph);
    tick(g,graph);
    const trace=at(1073,66), blowup=at(1073,68), tail=at(1150,114);
    g.path(curve(mix(.72,start,blowup),mix(.72,end,trace*0.44+tail*.56)),P.green,5.5,graph);
    asymptote(g,at(1102));
    g.text("What's wrong?",1382,551,54,'question',{a:at(1472,40),color:P.gold,weight:700});
  },

  a4_06_cutoff(g,b) {
    const at=cue(b), show=at(438,84)*(1-at(1178))+at(2813);
    densityAxes(g,1);
    tick(g,1);
    support(g,at(155,80));
    board(g,cdf+'=',1220,125,1,'right');
    board(g,value,1250,125,1);
    board(g,pdf+'=',1220,294,1,'right');
    board(g,slope,1250,294,1);
    board(g,R`0\le ${third}\le 2`,1095,471,1-at(1316),'left',at(608,88),56);
    board(g,R`0\le ${y}\le 8`,1517,125,1,'left',at(974,82),54);
    board(g,R`0<${y}<8`,1517,294,1,'left',at(1223,86),54);
    board(g,pdf+'=',1220,471,1,'right',at(1770,42));
    board(g,tint(P.coral,'0'),1250,471,1,'left',at(1770,61));
    board(g,R`${y}\notin[0,8]`,1517,471,1,'left',at(1770,87),54);
    const erase=at(2100,108);
    g.path(curve(start,1),P.green,5.5,1);
    asymptote(g,1);
    g.path(curve(1,mix(end,1,erase)),P.green,5.5,1-erase);
    g.path(curve(1,mix(end,1,erase)),P.coral,5.5,at(1595)*(1-erase));
    g.line([sx(8),base-scale/24,sx(8),base],P.green,5,at(2100),false,false,true);
    g.line([sx(8),base,mix(sx(8),858,at(2243,120)),base],P.green,5.5,at(2243));
    g.line([sx(0),base,mix(sx(0),93,at(2243,80)),base],P.green,5.5,at(2243));
    // The same percentile moves along the original rectangle and the transformed PDF.
    const p=chosen+(1-chosen)*at(686,250);
    const u=.42+.43*at(2608,170);
    const lo=mix(p,u,at(2384,98)), hi=Math.min(1,lo+.13);
    const w=(q:number)=>1150+q*544;
    area(g,w(0),w(1),752,138,P.cyan,show);
    g.line([w(0)-75,752,w(1)+60,752],P.gloss,3,show,true);
    eq(g,'X',show,1030,752,52,P.cyan);
    eq(g,'0',show,w(0),802,40);
    eq(g,'2',show,w(1),802,40);
    g.line([w(p),752,w(p),593],P.gold,6,show*(1-at(1178)));
    eq(g,third,at(608)*(1-at(954)),w(p),560,47);
    mass(g,lo,hi,at(2538));
    area(g,w(lo),w(hi),752,138,P.gold,at(2813));
  }
};
