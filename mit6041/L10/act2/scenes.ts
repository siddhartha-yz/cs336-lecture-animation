import {
  Clock, PALETTE as P, PAPER_INK as INK, Stage, clamp, makeCam3D, mix, onAt, phaseSwap,
  type Point, type Shot, type Table,
} from '../../../studio/core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;
const T = String.raw;
const tint = (c: string, s: string) => T`\textcolor{${c}}{${s}}`;
const x = (s: string) => tint(P.cyan, s);
const y = (s: string) => tint(P.green, s);
const gold = (s: string) => tint(P.gold, s);
const X = x('X'), Y = y('Y'), xv = x('x'), yv = y('y');
const px = T`p_{${X}}(${xv})`, fy = T`f_{${Y}}(${yv})`;
const cond = T`f_{${Y}\mid ${X}}(${yv}\mid ${xv})`, post = T`p_{${X}\mid ${Y}}(${xv}\mid ${yv})`;
const product = T`${px}\,${cond} = ${fy}\,${post}`;
const bayes = T`${post} = \frac{${px}\,${cond}}{${fy}}`;
const interval = gold(T`I_\delta`), eventX = T`${X}=${xv}`, eventY = T`${y('Y')}\in ${interval}`;
const joint = T`P(${eventX},\,${eventY})`;
const delta = gold(T`\delta`);
const zero = P.cyan, one = P.magenta;
const base = 663, bits = [238, 472], peaks = [1070, 1410], height = 334;
type Curve = (u: number) => number;
// Drawing coordinates only, not model parameters. Same translated bell for each bit;
// in the equiprobable example the marginal really is the mean of these two curves.
const bell = (i: number): Curve => u => height * Math.exp(-0.5 * ((u - peaks[i]) / 161) ** 2);
const marginal: Curve = u => (bell(0)(u) + bell(1)(u)) / 2;
const curve = (l: number, r: number, f: Curve, n = 136): Point[] =>
  Array.from({length: n + 1}, (_, i) => {
    const u = mix(l, r, i / n);
    return [u, f(u)];
  });

function math(g: Stage, tex: string, u: number, v: number, a = 1, size = 62, color: string = P.white, write = 1) {
  g.tex(tex, u, v, size, 'formula', {color, a, write});
}
// Trace a formula once at its spoken word; fading a group never rewinds the pen.
function writeMath(g:Stage,b:Clock,latex:string,u:number,v:number,wordFrame:number,duration:number,
  size:number,hold=1,color:string=P.white){
  g.tex(latex,u,v,size,'formula',{
    color, a:hold*onAt(b,wordFrame,15), write:onAt(b,wordFrame,duration),
  });
}
function word(g: Stage, text: string, u: number, v: number, a: number, color: string, size = 40) {
  g.text(text, u, v, size, 'anchor', {a, color});
}
function underline(g: Stage, u: number, v: number, w: number, a: number, color: string = P.gold) {
  g.line([u - w / 2, v, u - w / 2 + w * a, v], color, 5, a);
}
function profile(g: Stage, f: Curve, color: string, a: number, end = 1, fill = .21) {
  if (a <= 0) return;
  const r = mix(722, 1758, end);
  const edge = curve(722, r, u => base - f(u));
  g.poly([[722, base], ...edge, [r, base]], {fill: color, a, fillAlpha: fill});
  g.path(edge, color, 5, a, true);
}
function axes(g: Stage, left = 1, right = 1, labels = [1, 1]) {
  g.line([126, base, 592, base], P.gloss, 2.4, left, true);
  math(g, 'X', 629, base, left, 50, P.cyan);
  bits.forEach((u, i) => {
    g.line([u, base-10, u, base+10], i?one:zero, 3, left * labels[i]);
    math(g, String(i), u, base + 47, left * labels[i], 46, i?one:zero);
  });
  g.line([708, base, 1778, base], P.gloss, 2.5, right, true);
  for (let j=-6;j<=6;j++) {
    const u = 1240 + 85*j, v = j%2 ? 5 : 10;
    g.line([u,base-v,u,base+v],P.gloss,2,right);
  }
  math(g, 'Y', 1816, base, right, 50, P.green);
}
function masses(g: Stage, a = 1, share = .5, emphasize = [0, 0], grow = 1) {
  bits.forEach((u, i) => {
    const v = base - grow * 420 * (i ? share : 1 - share);
    const color=i?one:zero;
    g.line([u, base, u, v], color, 7, a, false, true);
    g.dot(u, v, 12, color, a);
    g.line([u, base, u, v], P.gold, 7, emphasize[i] * a);
    g.dot(u, v, 12, P.gold, emphasize[i] * a);
  });
}
function pair(g: Stage, a = 1, b = 1, label = 1) {
  profile(g, bell(0), zero, a);
  profile(g, bell(1), one, b);
  // Restore the first boundary above the overlap: its height matters too.
  g.path(curve(722, 1758, u => base - bell(0)(u)), zero, 5, a * b, true);
  [a, b].forEach((v, i) =>
    math(g, T`f_{Y\mid X}(y\mid ${i})`, peaks[i] + (i ? 24 : -24), 254, v * label, 49, i ? one : zero));
}
function measure(g: Stage, u: number, a: number, f: Curve, color: string = P.gold) {
  g.line([u, base, u, base - f(u)], color, 7, a);
  g.dot(u, base - f(u), 11, color, a);
}
function slice(g: Stage, u: number, width: number, f: Curve, a: number, box = 0, carried = 0) {
  const edge = curve(u, u + width, v => base - f(v), 32);
  g.poly([[u, base], ...edge, [u + width, base]], {fill: P.gold, a, fillAlpha: .96});
  g.path([[u,base],[u,base - f(u)],[u + width, base - f(u)],[u + width,base]], P.white, 4, a * box, true, true);
  g.path([[u, base + 12], [u, base + 26], [u + width, base + 26], [u + width, base + 12]], P.gold, 4, a);
  math(g, 'y', u - 28, base + 48, a * (1 - carried), 45, P.gold);
  math(g, T`\delta`, u + width / 2 + 8, base + 61, a * (1 - carried), 40, P.gold);
}

// Both density sheets are the *same two curves* as the head-on plot.
// The horizontal world coordinate is y; the depth coordinate indexes X=0,1.
// As the shot opens we leave the orthographic limit and lift the camera.
// Only the discrete levels carry ink above the plane: no interpolation in X.
type Section = {
  open: number; yaw: number; at: number; mark: number;
  width?: number; strip?: number; back?: number; labels?: number; front?: number;
};
function sheets(g:Stage, {open,yaw,at,mark,width=0,strip=0,back=1,labels=1,front=1}:Section) {
  const dist=3200/Math.max(.001,open);
  const cam=makeCam3D({
    cx:1240-45*open, cy:base-99*open, dist, scale:dist*(1-.045*open),
    yaw:open*yaw, pitch:open*.445,
  });
  const pos=(i:number, u:number, h=0):Point=>{
    const p=cam.project([u-1240,(i-.5)*494*open,h]);
    return [p.x,p.y];
  };
  const segment=(a:Point,b:Point,color:string,st:number,opacity:number,arrow=false,dash=false)=>
    g.line([...a,...b],color,st,opacity,arrow,false,dash);
  const floor=(u:number,v:number):Point[]=>[pos(0,u),pos(1,u),pos(1,v),pos(0,v)];
  g.poly(floor(722,1758),{fill:P.blue,fillAlpha:.065,a:open});
  for(let j=0;j<=4;j++){
    const i=j/4;
    segment(pos(i,722),pos(i,1758),P.gloss,1.4,open*.45);
  }
  for(let j=-6;j<=6;j++){
    const u=1240+85*j;
    segment(pos(0,u),pos(1,u),P.gloss,1.4,open*(j%2?.24:.52));
    const tick=j%2?5:10;
    segment(pos(0,u,-tick),pos(0,u,tick),P.gloss,2,1);
  }
  segment(pos(0,722),pos(1,722),P.gloss,2.4,open);
  segment(pos(0,708),pos(0,1778),P.gloss,2.5,1,true);
  segment(pos(1,722),pos(1,1758),P.gloss,2.4,open);
  const end=pos(0,1778);
  math(g,'Y',end[0]+38,end[1],1,50,P.green);

  const near=pos(0,at);
  const far=pos(1,at);
  g.poly(floor(at,at+width),{fill:P.gold,fillAlpha:.29,line:P.gold,st:2.5,a:strip*open});
  segment(near,far,P.gold,3,mark*open,false,true);
  const pts:Point[]=[];
  for (const i of [1,0]){
    const c=i?one:zero, f=bell(i), a=i?back:front;
    const edge=(u:number,v:number,n:number)=> Array.from({length:n+1},(_,j)=>{
      const t=mix(u,v,j/n); return pos(i,t,f(t));
    });
    const ridge=edge(722,1758,136);
    g.poly([pos(i,722),...ridge,pos(i,1758)],{fill:c,fillAlpha:.30,a});
    for(let j=-5;j<=5;j++){
      const u=peaks[i]+66*j;
      segment(pos(i,u),pos(i,u,f(u)),c,1.5,a*open*.42);
    }
    g.path(ridge,c,5.7,a,true);
    const peak=pos(i,peaks[i],height);
    const [short,long]=phaseSwap(labels);
    math(g,'x='+i,peak[0],peak[1]-49,open*short,43,c);
    math(g,T`f_{Y\mid X}(y\mid ${i})`,peak[0]+(i?1:-1)*(24+173*clamp(2*open)),peak[1]-75+87*open,a*long,47,c);
    const q=pos(i,at,f(at));
    pts[i]=q;
    const alpha=mark*(i?1:open);
    segment(pos(i,at),q,P.gold,4.2,alpha*a);
    g.dot(...q,8,P.gold,alpha*a);
    g.poly([pos(i,at),...edge(at,at+width,22),pos(i,at+width)],
      {fill:P.gold,fillAlpha:i?.67:.88,line:P.gold,st:2,a:strip*a});
  }
  math(g,'y',near[0]-28*strip-22*open*labels,near[1]+48,mark+strip,45,P.gold);
  const tip=pos(0,at+width);
  g.path([[near[0],near[1]+12],[near[0],near[1]+22],[tip[0],tip[1]+22],[tip[0],tip[1]+12]],P.gold,3.5,strip);
  math(g,delta,tip[0]+5,tip[1]+56,strip,41);
  return {pos,pts};
}

const SCENES: Record<string, Draw> = {
  a2_01_bit(g, b) {
    const X = onAt(b, 173, 49), Y = onAt(b, 266, 68);
    const bit = onAt(b, 449, 62), n0 = onAt(b, 605, 30), n1 = onAt(b, 652, 30);
    const [types, transmission] = phaseSwap(onAt(b, 426, 62));
    word(g, 'discrete', 355, 262, onAt(b, 210, 44) * types, P.cyan, 50);
    word(g, 'continuous', 1240, 262, onAt(b, 292, 44) * types, P.green, 50);
    math(g, 'X', 355, 429, (1 - X) * onAt(b, 35, 45), 104, P.cyan);
    math(g, 'Y', 1240, 429, (1 - Y) * onAt(b, 35, 45), 104, P.green);
    axes(g, X, Y, [n0, n1]);
    bits.forEach(u => g.dot(u, base, 12, P.cyan, onAt(b, 210, 42) * (1 - n1)));
    g.line([730, base, mix(730, 1740, Y), base], P.green, 7, Y * (1 - onAt(b, 731, 64)));
    const prior = onAt(b, 1789, 90), eq = onAt(b, 2200, 122);
    word(g, 'single bit', 355, 257, transmission * bit * (1 - prior), P.cyan, 46);
    const show = 1 - prior;
    writeMath(g,b,y('Y'), 571, 119, 767, 55, 72, show);
    writeMath(g,b,T`= ${x('X')} +`, 783, 119, 840, 74, 72, show);
    word(g, 'Gaussian noise', 1159, 119, onAt(b, 950, 66) * show, P.gold, 72);
    const noise = onAt(b, 950, 165), noisyOne = onAt(b, 1606, 125);
    [0, 1].forEach(i => {
      const send = i ? onAt(b, 1327, 200) : onAt(b, 731, 186);
      const expand = i ? noisyOne : noise;
      const color = i ? one : zero;
      const v = base - 20;
      g.bezier([bits[i], v], [bits[i] + 180, 254], [peaks[i] - 224, 254], [peaks[i], v],
        P.cyan, {a: (1 - expand) * send, t: send, st: 5, arrow: true});
      profile(g, u => height * Math.exp(-.5 * ((u - peaks[i]) / mix(22, 161, expand)) ** 2),
        color, expand);
      math(g, String(i), peaks[i], base + 47, send, 42, color);
    });
    g.path(curve(722, 1758, u => base - bell(0)(u)), zero, 5, noisyOne, true);
    const [before, after] = phaseSwap(onAt(b, 2327, 60));
    word(g, 'prior probabilities', 355, 256, onAt(b, 1928, 64) * before, P.cyan);
    writeMath(g,b,px, 355, 256, 2357, 55, 60, after);
    masses(g, eq, .5, [0,0], eq);
    g.line([bits[0], 453, bits[1], 453], P.gold, 4, onAt(b, 2372, 54), false, false, true);
    writeMath(g,b,T`${tint(zero,'p_X(0)')}=${tint(one,'p_X(1)')}`, 960, 119, 2200, 91, 72);
  },

  a2_02_conditional(g, b, row) {
    const freezeF = row.frames - 15;
    const specific = 1 - onAt(b, 349, 92);
    const focus = onAt(b, 730, 90), z = onAt(b, 956, 75), o = onAt(b, 1190, 85);
    const both = onAt(b, 1458, 100), inference = onAt(b, 1943, 80);
    axes(g);
    masses(g, 1, .5, [focus * (1 - o) * (1 - both), o * (1 - both)]);
    math(g, px, 355, 256, 1 - z + z * both, 60);
    pair(g, specific, specific, 0);
    math(g, T`${y('Y')} = ${x('X')} + ${gold(T`\text{Gaussian noise}`)}`, 960, 119, specific, 72);
    const marginalA = onAt(b, 534, 98) * (1 - z);
    profile(g, marginal, P.green, marginalA, onAt(b, 534, 156));
    writeMath(g,b,fy, 1240, 257, 534, 70, 58, 1-z);
    const left = z * (1 - o + o * both);
    pair(g, left, o, both);
    [0,1].forEach(i => {
      const a = i ? o : z * (1 - o);
      g.bezier([bits[i] + 25, 431], [bits[i] + 115, 197], [peaks[i] - 204, 156], [peaks[i], 307],
        i ? one : zero, {a: a * (1 - both), t: a, st: 5, arrow: true});
    });
    writeMath(g,b,cond, 960, 105, 1458, 91, 74, 1-inference);

    underline(g, 1113, 159, 53, onAt(b, 1721, 67) * (1 - inference));
    measure(g, 1298, inference, bell(1));
    math(g, 'y', 1298, base + 47, inference, 48, P.gold);
    writeMath(g,b,T`P(${eventX}\mid ${y('Y=y')}) =\,?`, 960, 105, 2066, Math.min(87,freezeF-2066), 68);

  },

  a2_03_interval(g, b) {
    const [question, two] = phaseSwap(onAt(b, 334, 56));
    const [first] = phaseSwap(onAt(b, 1410, 85));
    const reconsider = onAt(b, 1048, 73);
    const selected = onAt(b, 1465, 76), continuous = onAt(b, 1741, 116);
    const band = onAt(b, 2040, 85), both = onAt(b, 2216, 65);
    const u = 1298 - 159 * reconsider;
    const open=onAt(b,334,177);
    const yaw=.62;
    axes(g,1,0);
    masses(g,1,.5,[selected,0]);
    math(g, px, 355, 256, first, 60);
    const mark=1-onAt(b,1002,41)+continuous*(1-band);
    sheets(g,{open,yaw,at:u,mark,width:110*band,strip:band,labels:1-open,back:1-.48*selected});
    math(g, T`P(${eventX}\mid ${y('Y=y')}) =\,?`, 960, 105, question, 68);
    word(g, 'discrete', 355, 117, two * first, P.cyan, 46);
    word(g, 'continuous', 1240, 117, two * first, P.green, 46);
    // A single continuous value contributes zero area.
    writeMath(g,b,T`P(${y('Y=y')})=0`, 355, 349, 824, 89, 56, 1-reconsider);
    writeMath(g,b,eventX, 355, 256, 1465, 63, 62, 1-both);

    writeMath(g,b,T`${interval} = [${y('y')},\,${y('y')}+${delta}]`, 355, 359, 2040, 105, 49);
    writeMath(g,b,joint, 960, 106, 2216, 99, 72);
    const multiply = onAt(b, 2447, 78);
    const ways = onAt(b, 2615, 80);
    underline(g, 800, 169, 181, multiply, P.cyan);
    underline(g, 1107, 169, 252, multiply * ways, P.green);
  },

  a2_04_product(g, b) {
    const prior = onAt(b, 35, 85), first = onAt(b, 334, 115);
    const given = onAt(b, 503, 76), switchSide = onAt(b, 949, 124);
    const second = onAt(b, 1370, 118);
    const under = onAt(b, 1517, 91), equal = onAt(b, 1818, 77);
    const pmf = onAt(b, 2362, 51);
    axes(g,1,0);
    masses(g, 1, .5, [1 - switchSide + second * (1 - equal), 0]);
    const blend=onAt(b,1124,146);
    sheets(g,{open:1-switchSide, yaw:.62, at:1139,
      width:110,strip:1,mark:0,labels:0,front:1-blend,back:(.52+.48*switchSide)*(1-blend)});
    profile(g, marginal, P.green, blend);
    slice(g,1139,110,marginal,blend,0,1);
    math(g, T`${interval} = [${y('y')},\,${y('y')}+${delta}]`, 355, 359, 1-switchSide, 49);
    math(g, T`${interval} = [${y('y')},\,${y('y')}+${delta}]`, 1240, 256, blend, 53);
    math(g, joint, 960 - 448 * prior, 106, 1, 62);
    writeMath(g,b,'=', 837, 106, 301, 48, 62);
    writeMath(g,b,T`P(${eventX})`, 1070, 106, 186, 78, 60);
    writeMath(g,b,px, 355, 392, 2398, 68, 60, pmf);
    writeMath(g,b,T`P(${eventY}\mid ${eventX})`, 1543, 106, 334, 97, 58);
    underline(g, 1070, 164, 231, onAt(b, 186, 76) * (1 - first) + pmf, P.cyan);
    underline(g, 1665, 164, 172, given * (1 - switchSide), P.cyan);
    writeMath(g,b,T`P(${eventY})`, 1070, 805, 1124, 76, 60);
    writeMath(g,b,T`P(${eventX}\mid ${eventY})`, 1543, 805, 1370, 97, 58);
    writeMath(g,b,'=', 837, 805, 1326, 45, 62);
    writeMath(g,b,joint, 512, 805, 1370, 90, 62);
    underline(g, 1642, 858, 217, under * (1 - equal), P.green);
    const sweep = onAt(b, 1914, 99);
    underline(g, 512, 167, 490, equal * (1 - sweep));
    underline(g, 512, 858, 490, equal * (1 - sweep));
    word(g, 'PMF', 355, 294, onAt(b, 2113, 59), P.cyan, 42);
    word(g, 'PDF', 1665, 459, onAt(b, 2164, 59), P.green, 42);
  },

  a2_05_delta(g,b) {
    const at=(start:number,n:number)=>onAt(b,start,n);
    // Keep the two probability estimates on separate lines and share the
    // same left endpoint y. The graph changes only when conditioning does.
    const fix=at(352,96), change=at(1636,82);
    const conditional=fix*(1-change);
    const [ordinary,specific]=phaseSwap(conditional);
    const shrink=at(2730,126),cancel=at(2900,65);
    const w=110-52*at(94,72)+44*at(1162,74)-101*shrink;
    const h=475, left=1144, right=1788, point=1139;
    const x=(u:number)=>left+(right-left)*(u-722)/1036;
    const f=(u:number)=>h-.74*mix(marginal(u),bell(0)(u),conditional);
    const edge=curve(722,1758,f).map(([u,v]):Point=>[x(u),v]);
    g.poly([[left,h],...edge,[right,h]],{fill:P.green,fillAlpha:.21});
    g.path(edge,P.green,5,1,true);
    g.line([left-12,h,right+22,h],P.gloss,2.5,1,true);
    math(g,'Y',1841,h,1,47,P.green);
    const l=x(point),r=x(point+w),top=f(point);
    const selected=curve(point,point+w,f,32).map(([u,v]):Point=>[x(u),v]);
    g.poly([[l,h],...selected,[r,h]],{fill:P.gold,fillAlpha:.82});
    const box=at(875,50)*(1-shrink);
    g.path([[l,h],[l,top],[r,top],[r,h]],P.white,3.2,box,true,true);
    g.line([l,h,l,top],P.gold,5,at(205,64));
    g.dot(l,top,8,P.gold,at(205,64));
    math(g,'y',l-18,h+41,1,42,P.gold);
    g.path([[l,h+10],[l,h+21],[r,h+21],[r,h+10]],P.gold,3,1-shrink);
    math(g,delta,r+12,h+41,1-shrink,43);
    math(g,T`${interval}=[${yv},\,${yv}+${delta}]`,1466,91,1,51);
    math(g,fy,1466,176,ordinary*at(205,64),50);
    math(g,cond,1466,176,specific,50);

    const term=(latex:string,u:number,v:number,start:number,n:number,align:'left'|'right'='left')=>
      g.tex(latex,u,v,54,'formula',{align,write:at(start,n),a:at(start,14)});
    const estimate=(v:number,start:number)=>writeMath(g,b,T`\approx`,628,v,start,32,54);
    g.tex(T`P(${eventY}\mid ${eventX})`,570,133,54,'formula',{align:'right'});
    estimate(133,686);
    term(cond,691,133,686,111);
    term(delta,994,133,875,45);
    underline(g,830,182,275,at(1474,55)*(1-change),P.green);
    term(T`P(${eventY})`,570,274,1730,85,'right');
    estimate(274,1970);
    term(fy,691,274,1970,67);
    term(delta,863,274,2056,41);
    term(T`P(${eventX}\mid ${eventY})`,570,415,2185,93,'right');
    estimate(415,2359);
    term(post,691,415,2359,82);

    // Cross out the common widths only after the strip has narrowed. The
    // exact relation goes underneath, not on top of the approximation.
    writeMath(g,b,T`${px}\,${cond}`,567,623,2540,75,61);
    writeMath(g,b,delta,850,623,2567,49,66);
    writeMath(g,b,T`\approx`,960,623,2624,38,61);
    writeMath(g,b,fy,1109,623,2567,65,61);
    writeMath(g,b,delta,1233,623,2603,44,66);
    writeMath(g,b,post,1451,623,2603,85,61);
    writeMath(g,b,T`${delta}\to 0`,220,623,2752,60,51);
    for(const u of [850,1233])
      g.line([u-24,657,u-24+48*cancel,657-68*cancel],P.coral,5,cancel);
    writeMath(g,b,product,960,780,3095,104,65);
  },

  a2_06_notation(g, b) {
    const p = onAt(b, 191, 52), f = onAt(b, 246, 50);
    const discrete = onAt(b, 527, 84);
    const conditioned = onAt(b, 928, 106), continuous = onAt(b, 1308, 80);
    const pdf = onAt(b, 1441, 64), fix = onAt(b, 1699, 123);
    const link = onAt(b, 2154, 120), pick = onAt(b, 2533, 66);
    const show=onAt(b,110,74);
    const [priorLabel, posteriorLabel] = phaseSwap(conditioned);
    const [ordinary, conditional] = phaseSwap(fix);
    const q = bell(1)(1139) / (bell(1)(1139) + bell(0)(1139));
    axes(g,show,show);
    masses(g, show, mix(.5, q, conditioned * (1 - link)), [fix * (1 - link), 0]);
    profile(g, u => mix(marginal(u), bell(0)(u), fix), P.green, show*(1-link));
    pair(g, link, link, 0);
    measure(g, 1139, show*(1-continuous), marginal);
    word(g, 'discrete', 355, 818, discrete * (1 - link), P.cyan);
    word(g, 'continuous', 1240, 818, continuous * (1 - link), P.green);
    writeMath(g,b,px, 355, 259, 656, 66, 57, priorLabel);
    writeMath(g,b,post, 355, 259, 1024, 73, 57, posteriorLabel*(1-link));
    writeMath(g,b,fy, 1240, 259, 1441, 66, 57, ordinary);
    writeMath(g,b,cond, 1240, 259, 1774, 80, 57, conditional*(1-link));
    // Bring up the complete identity first. Retain it as the numerator
    // and denominator of the solved form are written in a new row.
    math(g,product,960,mix(780,88,onAt(b,29,80)),1,65);
    underline(g,527,137,163,p*(1-conditioned),P.cyan);
    underline(g,772,137,291,f*(1-discrete)+onAt(b,2005,74)*(1-link),P.green);
    underline(g,1320,137,294,conditioned*(1-continuous),P.cyan);
    underline(g,1085,137,145,pdf*(1-fix)+pick,P.green);
    writeMath(g,b,bayes,1056,226,2608,136,58);
    underline(g,1228,302,142,onAt(b,2758,68),P.green);
  },

  a2_07_odds(g, b) {
    const infer = onAt(b, 149, 111), observed = onAt(b, 416, 139);
    const prior = onAt(b, 889, 80), likelihood = onAt(b, 1140, 151);
    const plotted = onAt(b, 1427, 88), equal = onAt(b, 1598, 104);
    const [formula, prop] = phaseSwap(onAt(b, 1922, 97));
    const atY = onAt(b,2417,45), high=onAt(b,2564,52), low=onAt(b,2831,52);
    // Choose the location while the marker is hidden. The spoken observation is
    // a single fixed value, including through the final odds comparison.
    const u=1335;
    const a=bell(0)(u), c=bell(1)(u);
    const face=onAt(b,2987,102), carry=onAt(b,3106,107);
    const open=onAt(b,1240,162)*(1-face);
    const yaw=.67-.23;
    const marker=observed*(1-equal)+atY;
    axes(g,1,0);
    const {pos,pts}=sheets(g,{open,yaw,at:u,mark:marker,labels:likelihood});

    const settle=onAt(b,40,94);
    math(g, product, 960, 88, 1-onAt(b,0,40), 65);
    math(g, bayes, mix(1056,960,settle), mix(226,141,settle), formula, mix(58,68,settle));
    writeMath(g,b,T`${post}\propto ${cond}`, 1120, 123, 1975, 90, 74, prop);
    underline(g, 648, 191, 295, infer * (1 - observed), P.cyan);
    underline(g, 1002, 52, 161, prior * (1 - equal), P.gold);
    underline(g, 1258, 52, 302, likelihood * (1 - plotted), P.green);
    const [general, same] = phaseSwap(equal);
    masses(g,1-onAt(b,2987,56));
    math(g,px,355,256,general,59);
    writeMath(g,b,T`${tint(zero,'p_X(0)')}=${tint(one,'p_X(1)')}`,274,123,1658,82,51,same);
    math(g,post,355,248,onAt(b,3176,36),56);

    // Finish the rotation first. The shorter height travels to the leftmost
    // tick slightly ahead of the taller one. Both use one common normalizer.
    for(const i of [1,0]){
      const alpha=i?high:low;
      const color=i?one:zero, h=i?c:a;
      const [bottomX,bottomY]=pos(i,u), [topX,topY]=pts[i];
      const t=i?carry:onAt(b,3106,90);
      const lift=51*Math.sin(Math.PI*t);
      const tx=mix(topX,bits[i],t), ty=mix(topY,base-420*h/(a+c),t)-lift;
      // Paint the shorter segment last so both heights share one baseline.
      g.line([mix(bottomX,bits[i],t),mix(bottomY,base,t)-lift,tx,ty],color,7,alpha);
      g.dot(tx,ty,10,color,alpha);
      g.dot(topX,topY,8,P.gold,alpha);
    }
    writeMath(g,b,T`\frac{${tint(one,'p_{X|Y}(1|y)')}}{${x('p_{X|Y}(0|y)')}} = \frac{${tint(one, 'f_{Y|X}(y|1)')}}{${tint(zero, 'f_{Y|X}(y|0)')}}`, 467, 807, 3228, 100, 51);

  },

  a2_08_photons(g, b) {
    const [proportional, fraction] = phaseSwap(onAt(b, 1000, 79));
    const [previous, remaining] = phaseSwap(onAt(b, 1250, 141));
    const u = 1335;
    const a = bell(0)(u), c = bell(1)(u);
    axes(g, previous, previous);
    pair(g, previous, previous, proportional);
    masses(g, previous, c / (a + c));
    math(g, post, 355, 256, previous, 56);
    math(g,T`${tint(zero,'p_X(0)')}=${tint(one,'p_X(1)')}`,274,123,previous*proportional,51);
    math(g, T`${post}\propto ${cond}`, 1120, 123, previous * proportional, 74);
    writeMath(g,b,bayes, 960, 141, 1054, 108, 68, previous*fraction);
    g.line([u, base, u, 322], P.gold, 3, previous, false, false, true);
    math(g, 'y', u, base + 48, previous, 49, P.gold);
    [a, c].forEach((v, i) => g.dot(u, base - v, 11, P.gold, previous));

    const source = onAt(b, 1415, 104), samples = onAt(b, 1670, 75);
    const emitter = onAt(b, 1845, 64), light = onAt(b, 1906, 95);
    const drive = onAt(b, 2030, 124), unknown = onAt(b, 2235, 60);
    const real = onAt(b, 2349, 93), photons = onAt(b, 2630, 69);
    const sensor = onAt(b, 2841, 91), period = onAt(b, 3007, 66);
    const faint = onAt(b, 3251, 104), count = onAt(b, 3391, 124);
    const [seconds, discrete] = phaseSwap(onAt(b, 3662, 64)), hidden = onAt(b, 3890, 85);
    word(g, 'continuous', 393, 754, source, P.cyan, 44);
    word(g, 'discrete', 1510, 754, samples, P.green, 44);
    math(g, 'X', 393, 189, remaining, 77, P.cyan);
    math(g, 'Y', 1510, 189, samples, 77, P.green);
    // An analogue current scale drives the source. The emitted packets are
    // schematic, not observed data; no invented count or measurement table.
    const pointer = 238 + 239 * drive - 224 * faint;
    g.line([145, 624, 649, 624], P.cyan, 7, source, true);
    g.path([[pointer - 18, 662], [pointer, 628], [pointer + 18,662]], P.gold, 7, drive);
    word(g, 'current', 393, 547, drive, P.cyan, 42);
    math(g, '?', 393, 280, unknown, 58, P.gold);
    g.line([157, 423, 723, 423], P.cyan, 7, emitter);
    g.line([201, 392, 209 + 344 * drive - 270 * faint, 392], P.cyan, 5, drive, true);
    g.poly([[723,326],[723,520],[875,423]], {fill: P.cyan, fillAlpha:.25,line:P.cyan,st:5,a: emitter});
    g.line([876, 321, 876, 525], P.white, 9, emitter);
    g.path([[876,423],[876,544],[723,544]], P.gloss, 4, emitter, true);
    g.line([224, 626, 563, 626], P.white, 4, real * (1 - faint));
    for (const dy of [-1, 0, 1]) {
      g.line([913, 423 + dy * 26, 1312, 423 + dy * 100], P.gold, 5,
        light * (1 - photons), true);
    }
    const detector = curve(1376, 1480, t => 424 - 139 * Math.sqrt((t - 1376) / 104), 40);
    g.path([...detector.slice().reverse(), ...detector.map(([x, y]): Point => [x,848-y])], P.green, 10, sensor);
    g.line([1480, 423, 1764, 423], P.green, 5, sensor);
    for (const [j,t] of [onAt(b, 2630, 196), onAt(b, 2876, 143), onAt(b, 3178, 140), count].entries()) {
      const start = mix(900, 1278, t);
      const wave = curve(start, start + 105, s => {
        const phase = (s - start) / 105;
        return 423 + 51 * Math.sin(phase * Math.PI * 6) * Math.sin(phase * Math.PI);
      }, 60);
      g.path(wave, P.gold, 6, clamp(6 * t) * clamp(6 * (1 - t)), true);
      const hit = clamp((t - .82) / .18);
      // Each intercepted packet produces an isolated electrical pulse.
      const at = 1490 + 172 * hit;
      const clear = [0, onAt(b, 3178, 45), onAt(b, 3391, 41), 0][j];
      g.path([[at,423],[at + 18,423],[at + 24,332],[at + 31,423],[at + 51,423]],
        P.green, 6, sensor * hit * (j > 0 ? 1 : 0) * (1 - clear), true);
    }
    g.path([[1486,475],[1486,492],[1760,492],[1760,475]], P.gold, 4, period * seconds);
    writeMath(g,b,T`1\,\mathrm{s}`, 1624, 548, 3007, 57, 51, seconds);
    word(g, 'photons', 1510, 630, discrete, P.green, 42);
    underline(g, 1510, 678, 159, discrete, P.green);
    underline(g, 393, 337, 127, hidden);
  },

  a2_09_reverse(g, b, row) {
    const freezeF = row.frames - 15;
    const pick = onAt(b, 236, 75);
    const roles = onAt(b, 646, 147), discrete = onAt(b, 850, 109);
    const swap = onAt(b, 1291, 76);
    const den = onAt(b, 1580, 123);
    const measured = onAt(b, 1858, 96), inference = onAt(b, 2168, 94);
    const question = onAt(b, 2480, Math.min(143, freezeF - 2480));
    const oldForm=1-onAt(b,646,45);
    const [old, revised] = phaseSwap(roles);

    const fx = T`f_{${X}}(${xv})`, py = T`p_{${Y}}(${yv})`;
    const pyx = T`p_{${Y}\mid ${X}}(${yv}\mid ${xv})`, fxy = T`f_{${X}\mid ${Y}}(${xv}\mid ${yv})`;
    writeMath(g,b,product, 960, 97, 80, 98, 62, oldForm);
    writeMath(g,b,T`${cond} = \frac{${fy}\,${post}}{${px}}`, 1058, 273, 391, 96, 62, oldForm);
    writeMath(g,b,T`${fx}\,${pyx} = ${py}\,${fxy}`, 960, 97, 976, 97, 62);
    writeMath(g,b,T`${fxy} = \frac{${fx}\,${pyx}}{${py}}`, 1062, 273, 1664, 109, 62);
    underline(g, 548, 152, 155, pick * oldForm, P.cyan);
    underline(g, 1076, 152, 149, swap * den, P.green);
    // As in the lecturer's correction, the continuous quantity is now X
    // and the discrete quantity Y. No photon-count likelihood was supplied.
    word(g, 'continuous', 500, 707, old, P.green, 43);
    word(g, 'discrete', 1420, 707, old, P.cyan, 43);
    word(g, 'continuous', 500, 707, revised, P.cyan, 43);
    word(g, 'discrete', 1420, 707, revised, P.green, 43);
    math(g, 'Y', 500, 401, old, 64, P.green);
    math(g, 'X', 1420, 401, old, 64, P.cyan);
    math(g, 'X', 500, 401, revised, 64, P.cyan);
    math(g, 'Y', 1420, 401, revised, 64, P.green);
    g.line([170, 605, 830, 605], P.green, 6, 1 - roles, true);
    g.line([170, 605, 830, 605], P.cyan, 6, roles, true);
    g.line([1080, 605, 1740, 605], P.gloss, 3, 1, true);
    const sense = 315 + roles * 270 - 169 * inference;
    g.path([[sense - 13, 637], [sense,608], [sense + 13,637]], P.gold, 6, 1);
    bits.forEach((_, i) => {
      const point = 1240 + i * 324;
      g.dot(point, 605, 16, P.cyan, 1 - roles);
      math(g, String(i), point, 537, 1 - roles, 44);
    });
    for (let i=0;i<6;i++) {
      const u = 1130 + i * 108;
      g.dot(u, 605, 15, P.green, clamp(6 * discrete - i));
    }
    g.dot(1346, 605, 18, P.gold, measured);
    math(g, 'y', 1346, 532, measured, 48, P.gold);
    writeMath(g,b,fxy, 500, 491, 1727, 80, 62);
    g.bezier([1298,513],[1140,407],[854,407],[692,480],P.gold,
      {a:measured * (1 - question), t:measured, st:5, arrow:true});
    underline(g, 500, 756, 208, swap * (1 - inference), P.cyan);
    underline(g, 1420, 756, 164, discrete * (1 - inference), P.green);
    math(g, '?', 960, 482, question, 108, P.gold);
  },

  a2_10_details(g, b) {
    const paper = onAt(b, 0, 47), details = onAt(b, 110, 81);
    const model = onAt(b, 496, 84), system = onAt(b, 569, 86);
    const calculate = onAt(b, 714, 125);
    g.paper([128, 82, 1664, 778], paper);
    g.text('The devil is in the details', 201, 155, 49, 'anchor',
      {align:'left', weight:700, color:INK.carbon, a:details});
    g.booktabsRule(192, 1728, 211, INK.carbon, {a: paper});
    const u = tint(INK.prussian,'f_X(x)'), v = tint(INK.emerald,T`p_{Y\mid X}(y\mid x)`);
    const w = tint(INK.emerald,'p_Y(y)');
    writeMath(g,b,T`${tint(INK.prussian,T`f_{X\mid Y}(x\mid y)`)} = \frac{${u}\,${v}}{${w}}`, 960, 368, 110, 114, 75, 1, INK.carbon);

    g.inkLine([904, 356, 1082, 356], INK.prussian, {t:model, st:3});
    g.inkLine([1112, 356, 1465, 356], INK.emerald, {t:system, st:3});
    g.booktabsRule(192, 1728, 488, INK.faintRule, {a: calculate, double: false});
    writeMath(g,b,T`${w} = \int ${u}\,${v}\,dx`, 960, 565, 1036, 106, 53, 1, INK.carbon);
    writeMath(g,b,T`${tint(INK.emerald,'f_Y(y)')} = \sum_x ${tint(INK.prussian,'p_X(x)')}\,${tint(INK.emerald,T`f_{Y\mid X}(y\mid x)`)}`, 960, 707, 1104, 112, 53, 1, INK.carbon);

    g.booktabsRule(192, 1728, 786, INK.carbon, {a:paper});
    g.text('MIT 6.041   ·   John Tsitsiklis   ·   Lecture 10', 1728, 824, 28, 'source',
      {align:'right', color:INK.sepia, a:paper});
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
