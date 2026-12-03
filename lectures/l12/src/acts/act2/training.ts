import {answers, boundHandoff, receiver} from './evaluation';
import {Clock, P, Stage, between, bracket, cell, layer, mass, mix, on, term, trace, type, type Point} from './ink';

const graphLeft=256, graphRight=926, base=655;
const accuracyLeft=1052, accuracyRight=1690, threshold=.56;
function loss(t: number): Point {
  return [mix(graphLeft,graphRight,t),287+259*(-Math.expm1(-2.7*t))+23*t];
}

function charts(g: Stage, b: Clock, morph: number, u: number, hit: boolean) {
  const x=mix(825,graphLeft,morph), right=mix(1690,graphRight,morph), y=mix(677,base,morph);
  g.line([x,y,right,y],P.axis,1.8,1,true,true);
  g.line([x,y,x,mix(y,244,morph)],P.axis,1.8,morph,true,true);
  const labels=on(b,'quality',26);
  type(g,'loss',graphLeft-24,263,27,labels,P.white,'right');
  type(g,'training scale',graphRight,711,28,labels,P.white,'right');
  const train=on(b,'training',24), laws=on(b,'training',29,24);
  type(g,'ln PPL(D) = −ln p(D) / n',214,135,39,on(b,'perplexity',22,4)*(1-train),P.white,'left');
  term(g,'缩放规律','Scaling laws',214,112,laws,'left',laws);
  const forecast=on(b,'fitting',38);
  trace(g,loss,1,P.lightCyan,2,.63*forecast,true);
  const [px,py]=loss(u), cursorInk=on(b,'training');
  g.line([px,base-11,px,py+13],P.cyan,1.8,cursorInk,false,true,true);
  trace(g,loss,u,P.cyan,5,morph);
  g.dot(px,py,8,P.cyan,cursorInk,true);
  mass(g,px-5,base-5,10,10,P.gold,cursorInk);

  const task=on(b,'scale',36), stepX=mix(accuracyLeft,accuracyRight,threshold);
  const high=575, low=683, cursor=mix(accuracyLeft,accuracyRight,u);
  g.line([accuracyLeft,714,accuracyRight+3,714],P.axis,1.6,task,true,true);
  type(g,'1[ŷ = y]',accuracyLeft,544,29,task,P.white,'left');
  const points: Point[]=[[accuracyLeft,low],[Math.min(stepX,cursor),low]];
  if (hit) points.push([stepX,high],[cursor,high]);
  g.path(points,P.green,4,task,true);
  g.dot(cursor,hit?high:low,7,P.gold,task,true);
  g.line([cursor,704,cursor,(hit?high:low)+13],P.gold,1.5,task,false,false,true);
}

function exam(g: Stage, u: number) {
  const dx=mix(-151,0,u);
  cell(g,[214+dx,327,710,88],'Mathematics',P.blue,40,u,u,'sample');
  type(g,'Exam',214+dx,273,28,u,P.white,'left','anchor');
  for (const [i,letter] of ['A','B','C','D'].entries()) {
    cell(g,[214+dx+i*182,554,164,88],letter,P.blue,35,u);
  }
  bracket(g,214+dx,924+dx,672,-10,u);
  g.line([936+dx,371,991,371],P.gold,2,u,true,true);
}

export function smoothSignal(g: Stage, b: Clock) {
  const morph=between(b,'measure','quality');
  boundHandoff(g,1-on(b,'measure',45));
  receiver(g);
  const enter=on(b,'measure',34,24), examIn=between(b,'particular','task');
  const past=between(b,'asking','particular');
  const u=threshold*between(b,'scale','right') + .26*between(b,'right','predict')
    + .18*between(b,'predict','information');
  const hit=b.frame>=b.row.cues.right;
  layer(g,1-past,()=>charts(g,b,morph,u,hit));
  g.line([graphLeft,base,graphRight,base],P.axis,1.8,past*(1-examIn),true,true);
  term(g,'逐题作答','Task accuracy',1052,112,enter,'left',enter);
  // The predicted letter is categorical. It changes once, on the same frame
  // that the continuous cursor reaches the jump in the single-item indicator.
  const firstCheck=1-on(b,'measure',28);
  const changed=on(b,'measure',28,29);
  const check=hit ? on(b,'right',15) : firstCheck;
  const clear=1-on(b,'particular',28);
  answers(g,1,1,1,check*clear,firstCheck>0 || hit ? 'a' : 'b',mix(314,1110,morph),
    (firstCheck+changed)*clear,clear);
  exam(g,examIn);
}
