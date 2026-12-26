import {Clock, Stage, onAt, phaseSwap, mix, ease, makeCam3D, PALETTE as P, PAPER_INK as I,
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
                 x=960, h=118, size=70, color:string=P.white) {
  g.tex(latex,x,h,size,'formula',{color,a:visible*onAt(b,word,12),write:onAt(b,word,duration)});
}
const change = (b:Clock, word:number) => phaseSwap(onAt(b,word-20,38));

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g,b);
}


const x = tint(P.gold,'x');
const rule = R`${Y}=g(${X})`;
const probY = R`P(${Y}=${y})`, probX = R`P(${X}=${x})`;
const intY = R`P(${Y}\in ${tint(P.gold,'I')})`;
const intX = R`P(g(${X})\in ${tint(P.gold,'I')})`;
const cdf = R`F_{${Y}}(${y})`;
const left = R`P(${Y}\le ${y})`;
const right = R`P(g(${X})\le ${y})`;

// A pair of aligned number lines. Coordinates are diagram parameters, not probability data.
const top = 310, bot = 660;
const from = (u: number) => 280 + u*1360;
const to = (u: number) => from(.33*u + .67*u*u);
function strand(g:Stage, p:number, q:number, a:number, t=1, color:string=P.cyan, st=2.5, back=false) {
  const s = back ? q : p, e = back ? p : q;
  const h = back ? bot : top, k = back ? top : bot;
  g.bezier([s,h],[s,mix(h,k,.48)],[e,mix(h,k,.52)],[e,k],color,{a,t,st});
}
const slot=(u:number,compact:number)=>mix(from(u),205+655*u,compact);
function rails(g:Stage,a:number,b=a,span=1,compact=0) {
  for(const [v,h,c,k] of [[X,top,P.cyan,a],[Y,bot,P.green,b]] as const) {
    g.line([slot(-.045,compact),h,slot(1.045,compact),h],P.gloss,2.5,k,true,true);
    g.line([from(.5-span*.5),h,from(.5+span*.5),h],c,4,k*span);
    for(let j=0;j<=10;j++){
      const p=from(j/10);
      g.line([p,h-7,p,h+7],P.gloss,1.8,k*span*.87);
    }
    eq(g,v,k,mix(152,112,compact),h,60);
  }
}
function bundle(g:Stage,a:number,t=1) {
  for(let i=0;i<=20;i++) {
    const u=i/20;
    strand(g,from(u),to(u),a*.71,ease(t*1.4-u*.4));
  }
}
function mark(g:Stage,u:number,h:number,a:number) {
  const p = h===top ? from(u) : to(u);
  g.line([p,h-21,p,h+21],P.gold,7,a);
  g.dot(p,h,12,P.gold,a);
  eq(g,h===top?x:y,a,p,h===top?241:729,48);
}
function interval(g:Stage,lo:number,hi:number,h:number,a:number) {
  const l=h===top?from(lo):to(lo),r=h===top?from(hi):to(hi);
  g.line([l,h,r,h],P.gold,9,a);
  for(const p of [l,r]) g.line([p,h-23,p,h+23],P.gold,6,a);
}
// Trace the two boundary curves back. All points between them map to the same interval.
function strip(g:Stage,lo:number,hi:number,t:number,a:number) {
  const edge=(u:number): Point[]=>Array.from({length:41},(_,i)=>{
    const v=i*t/40;
    return [mix(to(u),from(u),ease(v)),mix(bot,top,v+v*(1-v)*(.44-.88*v))];
  });
  g.poly([...edge(lo),...edge(hi).reverse()],{fill:P.gold,a:a*t,fillAlpha:.32});
  for(const u of [lo,hi]) strand(g,from(u),to(u),a*t,t,P.gold,5,true);
}
// Schematic mass transport. Width change m'(u) cancels the reciprocal
// change in height, so every lifted ribbon carries equal areas on both rails.
function profile(g: Stage, lower: boolean, a: number, t=1) {
  const loc=lower?to:from, h=lower?bot:top, c=lower?P.green:P.cyan;
  const curve:Point[]=Array.from({length:101},(_,i)=>{
    const u=i*t/100;
    return [loc(u),h-448*u*(1-u)/(lower ? .33+1.34*u : 1)];
  });
  g.poly([[loc(0),h],...curve,[loc(t),h]],{fill:c,a,fillAlpha:.22});
  g.path(curve,c,4.5,a);
}
const target=.68;

// Start with the support seen from above. Lift that same grid to a constant
// density, then show the level ray of X/Y on the base and on the plateau.
// Coordinates are in side lengths; no numeric bounds or result are asserted.
function ratioStage(g:Stage,b:Clock,visible:number){
  const at=cue(b), axes=at(1999,86);
  if(axes*visible<=0)return;
  const ink=visible*axes, square=at(2326,45), tilt=at(2381,71);
  const lift=at(2456,73), fan=at(2620,55);
  const reset=at(2920,167);
  const cam=makeCam3D({
    cx:mix(617,960,reset), cy:mix(454+69*tilt,top,reset), dist:5.9,
    scale:5.9*mix(516+124*tilt,1360,reset),
    yaw:-.49*tilt*(1-reset),
    pitch:mix(Math.PI/2,.57,tilt),
    target:[.5,.5*(1-reset),0]
  });
  const point=(x:number,y:number,z=0):Point=>{
    const v=cam.project([x,y,z]); return [v.x,v.y];
  };
  const edge=(from:Point,to:Point,c:string,w:number,a:number,dash=false)=>
    g.line([...from,...to],c,w,a,false,false,dash);
  const depth=1-reset, h=.405*lift*depth;
  const quad=(z:number):Point[]=>[point(0,0,z),point(1,0,z),point(1,depth,z),point(0,depth,z)];
  const base=quad(0), lid=quad(h);
  const opacity=ink*square, sides=opacity*lift*depth;
  const baseLine=at(1999,96);
  // The rear posts and floor remain visible through the two exposed faces.
  g.poly(base,{fill:P.blue,fillAlpha:.15,line:P.cyan,st:2,a:opacity*depth});
  edge(base[2],lid[2],P.gloss,2,sides*.70,true);
  for(let i=1;i<8;i++){
    const t=i/8;
    edge(point(t,0),point(t,depth),P.gloss,1.35,ink*depth*.46);
    edge(point(0,t*depth),point(1,t*depth),P.gloss,1.35,ink*depth*.46);
  }
  for(const j of [1,3]){
    const c=j===1?P.cyan:P.green;
    g.poly([base[0],base[j],lid[j],lid[0]],{fill:c,fillAlpha:.27,a:sides});
    edge(base[j],lid[j],c,3,sides);
    for(let k=1;k<8;k++){
      const u=j===1?k/8:0,v=j===1?0:k/8*depth;
      edge(point(u,v),point(u,v,h),c,1.4,sides*.43);
    }
  }
  g.poly(lid,{fill:P.green,fill2:P.cyan,fillAlpha:.54,line:P.cyan,st:3,a:opacity*depth});
  for(let i=1;i<8;i++){
    const t=i/8;
    edge(point(t,0,h),point(t,depth,h),P.blue,1.7,sides*.94);
    edge(point(0,t*depth,h),point(1,t*depth,h),P.blue,1.7,sides*.94);
  }
  edge(base[0],lid[0],P.blue,3,sides);
  const x0=point(-.045,0),y0=point(0,-.045*depth);
  const xTip=point((1.13-.085*reset)*baseLine,0),yTip=point(0,1.13*depth*baseLine);
  g.line([...x0,...xTip],P.gloss,3,ink,true);
  g.line([...y0,...yTip],P.gloss,3,ink*depth,true);
  edge(base[0],base[1],P.cyan,4,opacity);
  edge(base[0],base[3],P.green,4,opacity*depth);
  const [xX,xY]=point(1.21-.1*reset,0),[yX,yY]=point(0,1.2*depth);
  eq(g,X,at(2068)*visible*depth,xX,xY,52);
  eq(g,Y,at(2101)*visible*depth,yX,yY,52);
  // Camera settled: the ratio is the only moving variable in both views.
  // Normalise by max(x,y) to terminate exactly on the square.
  const ratio=.28+1.47*at(2713,111);
  const ex=Math.min(1,ratio)*fan,ey=Math.min(1,1/ratio)*fan*depth;
  const ray=opacity*fan*depth,tip=point(ex,ey),crown=point(ex,ey,h);
  g.poly([base[0],tip,crown,lid[0]],{fill:P.gold,a:ray,fillAlpha:.30});
  edge(base[0],tip,P.gold,4,ray);
  edge(tip,crown,P.gold,3,ray);
  edge(base[0],lid[0],P.gold,3,ray);
  edge(lid[0],crown,P.gold,6,ray);
  // Inset: same square from above, so the ray remains readable even edge-on.
  const plan=at(2326,45)*ink*(1-at(2920,63));
  const l=1326,r=1654,topY=305,low=633;
  const topView:Point[]=[[l,low],[r,low],[r,topY],[l,topY]];
  g.poly(topView,{fill:P.green,fill2:P.cyan,fillAlpha:.37,line:P.gloss,st:2,a:plan});
  edge(topView[0],topView[1],P.cyan,4,plan);
  edge(topView[0],topView[3],P.green,4,plan);
  eq(g,X,plan,r+42,low,43);
  eq(g,Y,plan,l-40,topY,43);
  for(let k=1;k<4;k++){
    const x=mix(l,r,k/4),y=mix(low,topY,k/4);
    g.line([x,topY,x,low],P.gloss,1.5,plan*.5);
    g.line([l,y,r,y],P.gloss,1.5,plan*.5);
  }
  edge(topView[0],[mix(l,r,ex),mix(low,topY,Math.min(1,1/ratio)*fan)],P.gold,5,plan*fan);
  writeEq(g,b,R`f_{${X},${Y}}`,2212,68,visible*(1-at(2497,35)),1490,153,77);
  writeEq(g,b,R`\frac{${X}}{${Y}}`,2555,58,visible*(1-at(2920,63)),1490,153,80);

}

const SCENES: Record<string,Draw> = {
  a3_01_derived(g,b) {
    const at=cue(b), [single,several]=phaseSwap(at(1663,112)), end=at(3036,44), example=1-end;
    const input=at(0,110)*single+end, output=at(380,135)*single+at(3373,105);
    rails(g,input,output);
    bundle(g,single+end,at(380,165)*(1-end)+at(3112,325));
    const u=.17+.51*at(792,131);
    const trace=at(766)*single+at(3186);
    strand(g,from(u),to(u),trace,at(1026,72)*(1-end)+at(3426,99),P.gold,7);
    profile(g,false,(at(302,76)*single+at(3186)),at(302,180));
    profile(g,true,at(1111)*single+at(3570),at(1111,170));
    g.dot(from(u),top,12,P.gold,trace);
    mark(g,u,bot,at(1096)*single+at(3518));
    g.text('Derived distributions',960,115,64,'anchor',{a:at(608)*(1-at(792)),weight:700});
    writeEq(g,b,rule,935,77,single);
    writeEq(g,b,rule,3373,72);
    eq(g,R`f_{${X}}`,at(792)*single+at(3186),1730,238,54,P.cyan);
    eq(g,R`f_{${Y}}`,at(1111)*single+at(3570),1730,736,54,P.green);

    const two=several*example;
    writeEq(g,b,R`g(${X},${Y},\ldots)`,1693,102,two*(1-at(1999)),960,430,85);
    ratioStage(g,b,two);
  },

  a3_02_expectation(g,b) {
    const at=cue(b), direct=at(1050,92), again=at(1740,170), bypass=direct*(1-again);
    const dim=at(264)*(1-again);
    const [law]=change(b,600), [kept,restored]=phaseSwap(again);
    eq(g,rule,law+restored);
    writeEq(g,b,R`\mathrm E[g(${X})]`,600,81,kept);
    rails(g,1,1-.36*dim);
    bundle(g,1-.65*dim);
    profile(g,false,1);
    profile(g,true,1-.47*dim);
    eq(g,R`f_{${X}}`,1,1730,238,54,P.cyan);
    eq(g,R`f_{${Y}}`,1-.42*dim,1730,736,54,P.green);
    g.line([1670,753,1790,708],P.coral,7,at(335)*(1-again));
    // The direct expectation uses the original distribution without recovering f_Y.
    const u=target;
    g.bezier([1650,219],[1530,102],[1280,120],[1150,120],P.gold,{t:direct,a:bypass,st:6,arrow:true});
    g.line([from(.02),top,from(.02+.96*at(1151,144)),top],P.gold,9,bypass);
    strand(g,from(u),to(u),again,again,P.gold,6);
    mark(g,u,bot,at(1927));
    g.text('?',1816,730,60,'question',{a:at(2083),color:P.gold});
  },

  a3_03_preimage(g,b) {
    const at=cue(b), yIn=at(654);
    const old=1-at(104,155), compact=at(2078,167);
    const place=(u:number)=>slot(u,compact);
    rails(g,1,1,old,compact);
    profile(g,false,old);
    profile(g,true,old);
    bundle(g,old);
    g.text('Discrete',960,130,58,'anchor',{a:at(104)*(1-at(390)),color:P.white,weight:700});
    const choose=at(1166), recall=at(1392,201);
    const selected=[.31,.77], out=.55;
    const ySlot=place(out);
    const [ruleOut]=change(b,798);
    writeEq(g,b,rule,529,76,ruleOut);
    const pmf=R`p_{${Y}}(${y})`;
    writeEq(g,b,pmf,798,72,1,mix(960,530,compact),118);
    const pair=tint(P.gold,R`\{x_1,x_2\}`);
    const line=(lhs:string,rhs:string,h:number,frame:number,size=55)=>{
      const a=at(frame,15),write=at(frame,114);
      g.tex(lhs,1300,h,size,'formula',{color:P.white,align:'right',a,write:at(frame,61)});
      g.tex(rhs,1323,h,size,'formula',{color:P.white,align:'left',a,write});
    };
    line(R`${Y}=${y}\iff`,R`${X}\in${pair}`,155,2408);
    line(probY+'=',R`P(${X}\in${pair})`,325,2857);
    line('=',R`p_{${X}}(x_1)+p_{${X}}(x_2)`,487,3352);
    line(pmf+'=',R`\sum_{x:\,g(x)=${y}}p_{${X}}(x)`,699,3670,61);
    const sweep=at(594,123);
    const xs=[.03,.16,.31,.48,.62,.77,.95], ys=[.08,.27,out,.27,.74,out,.94];
    xs.forEach((u,i)=>{
      const v=ys[i], p=place(u),q=place(v), focus=v===out;
      const minor=1-.5*choose;
      strand(g,p,q,focus ? .86 : minor*.74,ease(sweep*1.5-.5*u),P.cyan,4);
      g.dot(p,top,15,P.cyan,ease(at(390,109)*1.5-u*.5)*minor);
    });
    for(const v of new Set(ys)) g.dot(place(v),bot,15,P.green,yIn);
    g.dot(ySlot,bot,20,P.gold,choose);
    eq(g,y,at(1228),ySlot,730,50);
    selected.forEach((u,i)=>{
      const p=place(u), picked=at(i===0?1828:1958);
      strand(g,p,ySlot,recall,recall,P.gold,5,true);
      g.dot(p,top,20,P.gold,picked);
      eq(g,R`x_{${i+1}}`,picked,p,236,48,P.gold);
      g.line([p-43,top+40,p+43,top+40],P.gold,5,at(3236)*(1-at(3644)));
    });
  },

  a3_04_point(g,b) {
    const at=cue(b), fill=at(142,242);
    rails(g,1,1,fill,1-at(34,104));
    bundle(g,fill,at(292,155));
    const u=.2+.48*at(408,199);
    mark(g,u,bot,at(408));
    mark(g,u,top,at(1139));
    strand(g,from(u),to(u),at(908),at(908,240),P.gold,6,true);
    writeEq(g,b,probY,652,71,1,682);
    writeEq(g,b,R`=${probX}`,1058,97,1,1043);
    g.text('Is this useful?',1560,125,53,'question',{a:at(1627,65),weight:700,color:P.gold});
  },

  a3_05_mass(g,b) {
    const at=cue(b), [single]=change(b,1376);
    const [want]=change(b,2154);
    const grow=at(1982,137), lo=target-.15*grow, hi=target+.10*grow;
    const move=at(2339,172);
    const [dot,segment]=phaseSwap(grow);
    rails(g,1);
    bundle(g,1);
    mark(g,target,top,1-grow);
    mark(g,target,bot,dot);
    strand(g,from(target),to(target),1-grow,1,P.gold,6,true);
    eq(g,probY,single,682);
    eq(g,R`=${probX}`,single,1043);
    writeEq(g,b,R`=${tint(P.coral,'0')}`,347,55,single,1313);
    g.line([to(target)-51,bot+8,to(target)+51,bot+8],P.coral,6,at(638)*(1-at(806)));
    g.line([from(target)-51,top+8,from(target)+51,top+8],P.coral,6,at(895)*(1-at(1050)));
    writeEq(g,b,R`f_{${Y}}(${y})`,1376,65,want);
    interval(g,lo,hi,bot,grow);
    eq(g,'I',segment,(to(lo)+to(hi))/2,732,50,P.gold);
    strip(g,lo,hi,move,1);
    interval(g,lo,hi,top,at(2444));
    writeEq(g,b,intY,2154,75,1,712);
    writeEq(g,b,R`=${intX}`,2652,100,1,1104);
    g.line([to(lo),bot,to(hi),bot],P.yellow,12,at(2868)*(1-at(2952)));
    g.line([from(lo),top,from(hi),top],P.yellow,12,at(3036)*(1-at(3232)));
  },

  a3_06_cumulative(g,b) {
    const at=cue(b), wide=at(610,220), up=at(1703,168);
    // Hold the threshold fixed while comparing the two events.
    const hi=.78;
    rails(g,1);
    bundle(g,1);
    interval(g,.53,hi,top,1-at(378));
    strip(g,.53,hi,1,1-at(378));
    eq(g,intY,1-at(247),712);
    eq(g,R`=${intX}`,1-at(247),1104);
    eq(g,'I',1-at(378),(to(.53)+to(hi))/2,732,50,P.gold);
    writeEq(g,b,cdf,378,68,1,528);
    interval(g,.53*(1-wide),hi,bot,1);
    mark(g,hi,bot,at(1081));
    writeEq(g,b,R`=${left}`,1081,77,1,825);
    strip(g,0,hi,up,1);
    interval(g,0,hi,top,at(1805));
    writeEq(g,b,R`=${right}`,2467,97,1,1260);
    g.line([from(0),top,from(hi),top],P.yellow,11,at(2872)*(1-at(3343)));
    g.line([to(0),bot,to(hi),bot],P.yellow,11,at(2749)*(1-at(3037)));
    g.line([433,178,622,178],P.green,4,at(3370)*(1-at(3551)));
    writeEq(g,b,R`f_{${Y}}(${y})=F'_{${Y}}(${y})`,3676,96,1,960,818,54);
  },

  a3_07_procedure(g,b) {
    // Recap the derivative just given at the end of the previous shot.
    const at=cue(b), page=at(0,62);
    g.paper([128,80,1664,774],page);
    g.text('Derived distributions',206,156,46,'anchor',{color:I.carbon,weight:700,align:'left',a:at(306)});
    g.booktabsRule(200,1720,210,I.carbon,{a:page});
    g.booktabsRule(200,1720,764,I.carbon,{a:page});
    g.text('MIT 6.041    ·    Lecture 10',1710,806,30,'source',{a:page,align:'right',color:I.sepia});
    const iy=tint(I.vermilion,'y'), iY=tint(I.emerald,'Y'), iX=tint(I.prussian,'X');
    writeEq(g,b,R`${iY}=g(${iX})`,532,84,1,1450,152,56,I.carbon);
    const one=page, two=page;
    g.watercolor([352,333,284,110],I.prussianWash,{a:.15*at(817),seed:6});
    eq(g,'1.',one,254,385,55,I.prussian);
    eq(g,R`F_{${iY}}(${iy})`,one,510,385,66,I.carbon);
    writeEq(g,b,R`=P(${iY}\le ${iy})`,1090,91,one,806,385,66,I.carbon);
    g.inkLine([666,451,986,451],I.vermilion,{a:at(1090),t:at(1090,83),st:3});
    eq(g,'2.',two,254,597,55,I.emerald);
    g.watercolor([343,536,650,125],I.goldWash,{a:.22*at(1856,62),seed:7});
    eq(g,R`f_{${iY}}(${iy})=\frac{d}{dy}F_{${iY}}(${iy})`,two,670,597,65,I.carbon);
    // A single ordinate grows into the graph of the CDF; the tangent records its slope.
    g.inkLine([1158,660,1685,660],I.carbon,{a:page,st:3,arrow:true});
    g.inkLine([1183,681,1183,266],I.carbon,{a:page,st:3,arrow:true});
    const sweep=at(1608,217), p=.3+.31*sweep;
    const F=(u:number):Point=>[1196+448*u,638-330*ease(u)];
    const [xx,yy]=F(p);
    g.inkBezier([1196,638],[1345,638],[1495,308],[1644,308],I.emerald,{a:.5*page,st:4,dashed:true});
    const line=at(1428);
    g.inkLine([xx,660,xx,yy],I.vermilion,{a:line,st:3,dashed:true});
    g.dot(xx,yy,10,I.vermilion,line);
    eq(g,'y',line,xx,709,42,I.vermilion);
    g.inkBezier([1196,638],[1345,638],[1495,308],[1644,308],I.emerald,{a:sweep,t:sweep,st:6});
    const dy=330*6*p*(1-p)*.28;
    g.inkLine([xx-448*.28,yy+dy,xx+448*.28,yy-dy],I.vermilion,{a:at(1856,62),st:4});
  },
};
