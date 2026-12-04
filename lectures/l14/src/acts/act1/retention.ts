import {Clock, Stage, P, ease, mix, on, off, travel, mono, math, term, nib,
  bracket, trace, type Point} from './ink';

const origin: Point = [949,608];
const chartW = 693, chartH = 317, threshold = .67;
const probability = (s: number) => .09+.82*ease(s);
const plot = (s: number, p: number): Point => [origin[0]+s*chartW,origin[1]-p*chartH];

export function budgetAtFilter(g: Stage, b: Clock) {
  const end = b.exit(.46);
  term(g,'保留概率','Retention',242,116,b.intro()*off(b,'compute'));
  term(g,'训练预算','Token budget',242,116,on(b,'compute')*end);
  const docX = 242, docY = 267, docW = 563;
  g.glass([docX,docY,docW,337],P.blue);
  mono(g,'<article>',docX+36,319,28);
  math(g,'Stanford University',docX+36,418,48);
  math(g,'was founded in 1885',docX+36,487,33);
  mono(g,'</article>',docX+36,553,28);
  g.line([docX+docW+15,419,origin[0]-25,419],P.cyan,2,.68,true);

  const [ox,oy] = origin, edge = plot(1,0)[0];
  g.line([ox,oy,edge+20,oy],P.axis,2,1,true,true);
  g.line([ox,oy,ox,oy-chartH-26],P.axis,2,1,true,true);
  math(g,'P(keep | s)',ox-4,204,37);
  const thresholdX = plot(threshold,0)[0];
  const soft = on(b,'higher',45);
  const cutoff = on(b,'cutoff',16);
  // Both laws use the same axes; the hard law really assigns zero on the left of the cut.
  const rule = cutoff*(1-soft);
  const hardPath = [plot(0,0),plot(threshold,0),plot(threshold,1),plot(1,1)];
  trace(g,hardPath,1,P.gold,rule,4);
  g.line([thresholdX,oy,thresholdX,oy-chartH],P.gold,1.8,soft*.55,false,false,true);
  math(g,'τ',thresholdX,oy+39,29,cutoff,P.gold,'center');
  const curve = Array.from({length:65},(_,i) => plot(i/64,probability(i/64)));
  const bypass = on(b,'avoid',46)*off(b,'compute',36);
  trace(g,curve,travel(b,'higher','odds'),P.green,mix(1,.18,bypass)*soft,4);

  // Two distinct abscissas below the old threshold, with distinct ordinates on the new law.
  const marks = on(b,'two',26)*(1-.82*bypass);
  for (const [i,s] of [.22,.49].entries()) {
    const [px,py] = plot(s,probability(s)), show = on(b,i?'different':'two',23)*marks;
    g.line([px,oy,px,py],P.cyan,1.8,show,false,false,true);
    g.data([px-6,py-6,12,12],P.cyan,.86*show);
    math(g,i?'s₂':'s₁',px,oy+40,30,show,P.white,'center');
  }
  const sweep = .22*travel(b,'score','cutoff')+.27*travel(b,'two','below');
  nib(g,plot(sweep,0)[0],oy,1-on(b,'compute',28));
  math(g,'score',edge,oy+40,31,off(b,'practical'),P.white,'right');
  math(g,'P(English | x)',edge+15,oy+49,33,on(b,'practical'),P.gold,'right');

  // One physical training slot changes contents. The length of the budget stays fixed.
  const budget = on(b,'compute',30)*end;
  const tokens = ['the','cat','in','the'];
  const xs = [246,476,706,936,1166], widths = [202,202,202,202,393];
  for (const [i,x] of xs.entries()) {
    const w = widths[i], y = 727;
    const highlight = i===4?1:.18;
    g.glass([x,y,w,72],P.blue,budget*highlight);
    if (i<4) mono(g,tokens[i],x+w/2,y+36,28,budget*highlight,'center');
    else {
      mono(g,'Advertisement',x+w/2,y+36,29,on(b,'spam',13)*off(b,'another')*budget,'center');
      mono(g,'Stanford',x+w/2,y+36,33,on(b,'another',23)*budget,'center');
    }
  }
  bracket(g,xs[0],xs[4]+widths[4],834,-14,budget);
  const headX = mix(xs[0]+widths[0]/2,xs[4]+widths[4]/2,travel(b,'token','spam'));
  const returnPath: Point[] = [[headX,834],[1706,834],[1706,oy],[edge-20,oy]];
  const pen = trace(g,returnPath,travel(b,'practical','filtering'),P.gold,
    .48*on(b,'practical')*(1-on(b,'filtering',20)),2);
  nib(g,...pen,on(b,'compute',30));
}
