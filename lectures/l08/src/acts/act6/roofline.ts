import {Stage, P, type Painter, type Point, between, ease, mix, on, term, text} from './ink';

const left = 823, right = 1690, base = 685, roof = 299;
const plotX = (u: number) => mix(left,right,u);
// On a log-token axis, T_math / T_link is exponential in screen x.
// Only the 2,048-token observation is calibrated. The knees show relative positions.
const ratio = (u: number, knee: number) => 2 ** (5.3*(u-knee));
const plotY = (u: number, knee: number) => mix(base,roof,Math.min(1,ratio(u,knee)));
const fsdpKnee = .74, tpKnee = .40, pipeKnee = .20, largeBatch = .945, smallBatch = .43;
const stalledBatch = .24;

function trace(g: Stage, start: number, end: number, knee: number, color: string, alpha: number, width=4) {
  if (alpha<=0 || start===end) return;
  const points: Point[] = [];
  for (let i=0;i<=48;i++) {
    const u = mix(start,end,i/48);
    if (i && (mix(start,end,(i-1)/48)-knee)*(u-knee)<0) points.push([plotX(knee),roof]);
    points.push([plotX(u),plotY(u,knee)]);
  }
  g.path(points,color,width,alpha,true);
}

function axes(g: Stage) {
  g.line([left,base,left,210],P.white,2,1,true,true);
  g.line([left,base,right+48,base],P.white,2,1,true,true);
  for (let i=1;i<=12;i++) {
    const x = plotX(i/13);
    g.line([x,base,x,base+(i%3===0?13:7)],P.axis,1.6);
  }
  text(g,'Relative MFU',left-2,166,31,P.white,1,'left');
  text(g,'Per-GPU batch tokens  ·  log scale',(left+right)/2,792,31);
  text(g,'0',left-29,base,25,P.white,1,'right');
}
function unitLine(g: Stage, a: number) {
  g.line([left,roof,right+20,roof],P.gold,2.4,a,false,true,true);
  text(g,'1',left-29,roof,27,P.gold,a,'right');
}
function guide(g: Stage, u: number, knee: number, color: string, a: number) {
  const x=plotX(u), y=plotY(u,knee);
  g.line([x,y+12,x,base-4],color,1.6,.7*a,false,false,true);
  g.dot(x,y,13,color,.20*a);
  g.dot(x,y,6.5,color,a,true);
}

export const overlapThreshold: Painter = (g,b) => {
  term(g,'计算通信比','Overlap threshold',214,98,44);
  axes(g);
  const math = on(b,'math'), link = on(b,'comm');
  g.tex(`\\rho = \\frac{\\textcolor{${P.green}}{T_{\\text{compute}}}}{\\textcolor{${P.lightCyan}}{T_{\\text{comm}}}}`,440,296,42,'formula',{color:P.white,a:.55+.45*on(b,'divide'),write:on(b,'divide',44)});
  g.tex('\\frac{\\text{FLOPs}}{\\text{compute rate}}',230,425,24,'formula',{color:P.green,a:math,align:'left'});
  g.tex('\\frac{\\text{Bytes}}{\\text{link bandwidth}}',230,482,24,'formula',{color:P.lightCyan,a:link*(.50+.50*on(b,'link')),align:'left'});

  const opening = ease(b.frame/b.row.cues.roof);
  const u = mix(.08,.31,opening)+(fsdpKnee-.31)*between(b,'math','exceeds')
    +(.84-fsdpKnee)*(between(b,'exceeds','unit')-between(b,'hidden','below'))
    -(fsdpKnee-stalledBatch)*between(b,'below','stall');
  const r = ratio(u,fsdpKnee);
  const draw = .18*opening+.82*between(b,'roof','unit');
  trace(g,.025,1,fsdpKnee,P.lightCyan,.23);
  trace(g,.025,mix(.025,1,draw),fsdpKnee,P.lightCyan,1);
  trace(g,Math.min(fsdpKnee,u),fsdpKnee,fsdpKnee,P.coral,on(b,'below'));
  unitLine(g,.32+.68*on(b,'unit'));
  const hinge = plotX(fsdpKnee);
  g.line([hinge,roof-19,hinge,roof-7],P.gold,2,on(b,'unit'));
  g.tex('\\rho = 1 \\;\\cdot\\; T_{\\text{compute}} = T_{\\text{comm}}',hinge,roof-56,26,'formula',{color:P.gold,a:on(b,'unit')});
  guide(g,u,fsdpKnee,P.gold,.56+.44*draw);
  // Two streams share one time origin and one scale. The exposed part is exactly the stall.
  const origin = 319, width = 207;
  const mathEnd = origin+width*r, linkEnd=origin+width;
  text(g,'GPU',285,575,27,P.white,1,'right');
  text(g,'Link',285,641,27,P.white,1,'right');
  g.line([origin,545,origin,669],P.axis,2,1,false,true);
  g.glass([origin,554,width*r,42],P.green,.63+.37*math);
  g.glass([origin,620,width,42],P.lightCyan,.63+.37*link);
  const visible = on(b,'below');
  if (r<1) g.glass([mathEnd,554,linkEnd-mathEnd,42],P.coral,visible);
  const hidden = on(b,'streams')*(1-on(b,'below'));
  text(g,'Communication hidden',232,751,32,P.green,hidden,'left');
  text(g,'Comm-bound stall',232,751,32,P.coral,on(b,'stall'),'left');
  g.line([origin,696,Math.max(mathEnd,linkEnd),696],P.axis,1.7,.85,true,true);
};

export const batchCrossover: Painter = (g,b) => {
  term(g,'算术强度','Arithmetic intensity',214,98,44);
  axes(g);
  const pure = on(b,'pure'), big = on(b,'tokens'), shrink = between(b,'shrink','cliff');
  const large = mix(stalledBatch,largeBatch,between(b,'pure','tokens'));
  const u = mix(large,smallBatch,shrink);
  const tp = between(b,'tensor','restored'), pp = on(b,'pipe',76);
  // The same weight traffic persists as the fixed global batch is divided over more chips.
  text(g,'Matmul',222,243,29,P.white,1,'left');
  g.tex('6bS\\Psi\\text{ FLOPs}',222,304,36,'formula',{color:P.green,a:on(b,'flops'),align:'left'});
  text(g,'Weight traffic',222,397,29,P.white,1,'left');
  g.tex('6\\Psi\\text{ bytes}',222,454,36,'formula',{color:P.lightCyan,a:on(b,'bytes'),align:'left'});
  const length = 371;
  g.data([224,347,length * ratio(u,largeBatch),16],P.green,.56+.44*on(b,'linear'));
  g.data([224,496,length,16],P.lightCyan,.56+.44*on(b,'weight'));
  const keys = [
    {label:'Pure FSDP',c:P.cyan,a:.5+.5*pure},
    {label:'FSDP + TP',c:P.green,a:tp},
    {label:'FSDP + TP + PP (3D)',c:P.gold,a:pp},
  ];
  for (const [i,{label,c,a}] of keys.entries()) {
    const y = 596+i*65;
    g.line([224,y,291,y],c,4,a,false,true);
    text(g,label,316,y,30,P.white,a,'left');
  }

  trace(g,.015,largeBatch,fsdpKnee,P.cyan,.19+.10*pure);
  trace(g,stalledBatch,large,fsdpKnee,P.cyan,pure);
  trace(g,largeBatch,mix(largeBatch,.015,shrink),fsdpKnee,P.cyan,1);
  unitLine(g,.66+.34*on(b,'bound'));
  text(g,'Compute-bound',right,roof-52,30,P.green,.50+.50*on(b,'bound'),'right');
  const observedX=plotX(largeBatch);
  g.line([observedX,base,observedX,base+13],P.white,1.8,big);
  text(g,'2,048',observedX,base+48,28,P.white,big);
  text(g,'B fixed',plotX(.35),211,30,P.white,on(b,'fixed'));
  guide(g,u,fsdpKnee,P.cyan,.55+.45*big);
  // As each new crossing moves left, continue along the common saturation line.
  // Keep the shared plateau visible without offsetting the values to separate the inks.
  trace(g,fsdpKnee,mix(fsdpKnee,.012,tp),tpKnee,P.green,tp);
  trace(g,tpKnee,mix(tpKnee,.012,pp),pipeKnee,P.gold,pp);
  for (const [knee,c,a] of [[fsdpKnee,P.cyan,pure],[tpKnee,P.green,tp],[pipeKnee,P.gold,pp]] as const) {
    g.dot(plotX(knee),roof,6,c,a,true);
  }
  guide(g,smallBatch,tpKnee,P.green,tp);
  g.tex('I = bS\\;\\text{FLOP/byte}',216,812,29,'formula',{color:P.gold,a:on(b,'bound'),align:'left'});
};
