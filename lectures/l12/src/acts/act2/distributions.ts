import {Clock, P, Stage, between, bracket, cell, layer, mass, mix, on, term, toTail, trace, type, type Point} from './ink';

// The six outcomes are an uncalibrated discrete distribution. Moving mass
// between the same two columns leaves the normalizer, vocabulary and t fixed.
const target = [64, 126, 81, 47, 154, 84];
const total = target.reduce((sum, h) => sum+h, 0);
const symbols = ['v₁','v₂','v₃','v₄','v₅','v₆'];
const left = 237, pitch = 132, baseT = 328, baseP = 612;
const modelHeight = (i: number, d: number) => target[i] + (i===1 ? -d : i===4 ? d : 0);

function outline(base: number): Point[] {
  const steps: Point[] = [[left,base]];
  target.forEach((h,i) => steps.push([left+pitch*i,base-h], [left+pitch*(i+1),base-h]));
  steps.push([left+pitch*target.length,base]);
  return steps;
}
const topOutline = outline(baseT), bottomOutline = outline(baseP);

function profiles(g: Stage, d: number, trueFocus = 1, modelFocus = 1, movingPair = 0) {
  term(g,'真实分布','True distribution',left,77,trueFocus);
  term(g,'模型分布','Model distribution',left,369,modelFocus);
  type(g,'t',left-34,baseT-37,49,trueFocus,P.lightCyan,'right');
  type(g,'p',left-34,baseP-37,49,modelFocus,P.cyan,'right');
  target.forEach((h,i) => {
    const x=left+pitch*i, p=modelHeight(i,d);
    mass(g,x+3,baseT-h+3,pitch-6,h-3,P.blue,.20*trueFocus);
    const focused = i===1 || i===4 ? 1 : mix(1,.18,movingPair);
    mass(g,x+4,baseP-p,pitch-8,p,P.cyan,modelFocus*focused);
    cell(g,[x+5,650,pitch-10,70],symbols[i],P.cyan,30);
  });
  g.path(topOutline,P.lightCyan,3.4,trueFocus,true);
  g.path(bottomOutline,P.lightCyan,2,.56*modelFocus,true,true);
  for (const y of [baseT,baseP]) g.line([left-7,y+5,left+pitch*6+12,y+5],P.axis,1.5,1,false,true);
}

// The test-text strip arrives at the same port at which the preceding act
// leaves it. Move the intact label first, then open it into the sequence D.
function testStrip(g: Stage, b: Clock) {
  const u=between(b,'take','perplexity'), a=1-on(b,'perplexity',24);
  const x=mix(1193,1156,u), y=mix(726,254,u);
  cell(g,[x,y,230,88],'Test text',P.cyan,33,.95*a,a,'anchor');
  for (const [edge,dir] of [[x-8,1],[x+238,-1]]) {
    g.path([[edge+dir*16,y-9],[edge,y-9],[edge,y+5]],P.gold,3,a,true);
    g.path([[edge+dir*16,y+97],[edge,y+97],[edge,y+83]],P.gold,3,a,true);
  }
  g.line([x+230,y+44,x+463,y+44],P.cyan,2.5,a*(1-u),false,true);
  mass(g,x+440.5,y+36.5,15,15,P.cyan,a*(1-u));
}

function corpus(g: Stage, read: number, sampled: number, model: number, probability: number) {
  const x=1156, y=254, step=134, width=112;
  type(g,'D',x,174,53,1,P.white,'left');
  type(g,'∼ t',x+60,174,48,sampled,P.lightCyan,'left');
  ['x₁','x₂','xᵢ','xₙ'].forEach((s,i) => cell(g,[x+i*step,y,width,84],s,P.blue,33));
  const cursor=x+step*read;
  bracket(g,cursor,cursor+width,y+111,-13);
  const center=cursor+width/2;
  g.path([[center,392],[center,419],[1440,419],[1440,448]],P.gold,2,probability,true);
  type(g,'p(xᵢ | x₁ … xᵢ₋₁)',1440,510,42,probability);
  type(g,'∑ p(v) = 1',1440,648,37,model,P.lightCyan);
}

export function believersObjective(g: Stage, b: Clock) {
  const selected=between(b,'choose','measure'), fitted=between(b,'experiment','recover');
  profiles(g,75-34*selected-41*fitted, mix(.48,1,on(b,'source')),mix(.48,1,on(b,'model')));
  testStrip(g,b);
  const read=between(b,'text','drawn')+between(b,'measure','sampled')+between(b,'sampled','unseen');
  layer(g,on(b,'perplexity',30,24)*(1-on(b,'recover',37)),
    () => corpus(g,read,on(b,'source'),on(b,'model'),on(b,'probability')));
  type(g,'PPL(D)',1440,510,48,on(b,'perplexity',17)*(1-on(b,'measure',26)),P.gold);
}

// Both curves are evaluated on exactly the mass allocation shown at left.
// Their vertical coordinates are independently scaled, in nats and PPL.
const entropy = -target.reduce((sum,h) => sum + h/total*Math.log(h/total),0);
function extraLoss(d: number) {
  return target.reduce((sum,h,i) => sum + h/total*Math.log(h/modelHeight(i,d)),0);
}
const limit = 93, plotX=1244, plotW=446, center=plotX+plotW/2;
function lossPoint(d: number, exponentiated: boolean): Point {
  const x=center+plotW*d/(2*limit), extra=extraLoss(d);
  const height=exponentiated ? Math.exp(entropy)*Math.expm1(extra)*133 : extra*850;
  return [x,(exponentiated ? 696 : 427)-height];
}
function scales(g: Stage, d: number, formula: number, log: number, ppl: number, optimal: number, same: number, title = 1) {
  term(g,'熵下限','Entropy floor',1140,77,title);
  type(g,'H(t,p) = H(t) + KL(t‖p)',1426,193,37,formula);
  for (const exponentiated of [false,true]) {
    const a=exponentiated ? ppl : log;
    const [x,y]=lossPoint(d,exponentiated), [,floor]=lossPoint(0,exponentiated);
    const color=exponentiated ? P.green : P.lightCyan;
    g.line([plotX-8,floor,plotX+plotW+16,floor],P.axis,1.6,a,false,true);
    type(g,exponentiated ? 'exp(H(t))' : 'H(t)',plotX-31,floor,26,a,P.white,'right');
    type(g,exponentiated ? 'PPL' : 'nats',plotX-20,floor-109,26,a,color,'right');
    trace(g,t=>lossPoint(mix(-limit,limit,t),exponentiated),1,color,3.5,a);
    mass(g,x-5,y,10,Math.max(0,floor-y),P.gold,a);
    g.dot(x,y,7,P.gold,a,true);
  }
  g.line([center,443,center,682],P.gold,2,optimal,false,true,true);
  type(g,'p = t',center,755,36,optimal,P.gold);
  term(g,'同一最优点','Same minimizer',left,772,same,'left',same);
  bracket(g,center-47,center+47,805,-10,same);
}

export function entropyFloor(g: Stage, b: Clock) {
  const shift=between(b,'shift','other'), align=between(b,'log','entropy');
  const d=82*shift*(1-align);
  profiles(g,d,1,1,shift*(1-align));
  if (d>0) {
    const missing=baseP-target[1], added=baseP-target[4]-d;
    g.rect([left+pitch+4,missing,pitch-8,d],P.gold,2,on(b,'cost')*(1-align),true,true);
    mass(g,left+4*pitch+4,added,pitch-8,d,P.gold,on(b,'gain')*(1-align));
  }
  scales(g,d,on(b,'expected'),on(b,'match'),on(b,'perplexity'),on(b,'exponential'),on(b,'same'),on(b,'match'));
  const project=between(b,'exponential','natural');
  g.dot(center,mix(427,696,project),6,P.gold,Math.sin(Math.PI*project),true);
}

const rows = [
  {q:'q₁', y:224, h:85, parts:[.39,.22,.39]},
  {q:'q',  y:321, h:122, parts:[.22,.47,.31]},
  {q:'q′', y:455, h:97, parts:[.42,.32,.26]},
];
const pieces=[P.cyan,P.green,P.blue] as const;
function joint(g: Stage, b: Clock) {
  const given=on(b,'condition',48), draw=between(b,'draw','solution');
  const change=between(b,'question','generate'), cost=on(b,'perplexity',48);
  const unused=between(b,'work','parts');
  const split=between(b,'joint','solutions'), active=[0,1-change,change];
  const q=change<.5 ? 'q' : 'q′';
  const rename=Math.min(1,Math.abs(2*change-1)*2);
  term(g,'给定问题','Condition on a problem',204,92);
  type(g,'p(q,s)',760,151,43,1,P.lightCyan);
  rows.forEach((r,i) => {
    const a=mix(1,mix(.18,1,active[i]),given);
    cell(g,[205,r.y,205,r.h],r.q,P.blue,38,a);
    let x=444;
    r.parts.forEach((fraction,j) => {
      const w=593*mix(j===0?1:0,fraction,split);
      mass(g,x,r.y,w-4,r.h,pieces[j],a);
      x+=w;
    });
  });
  const top=mix(rows[1].y,rows[2].y,change), bottom=top+mix(rows[1].h,rows[2].h,change);
  g.path([[193,top],[181,top],[181,bottom],[193,bottom]],P.gold,3,given,true);
  const portY=mix(383,504,change);
  g.path([[1058,portY],[1113,portY],[1151,395],[1185,395]],P.green,2.8,given,true);
  term(g,'生成解法','Sample a solution',1203,180,given,'left',given);
  type(g,'s ∼ p(· | '+q+')',1448,304,42,given*rename);

  // Condition once on a problem, then on a question. The outgoing band is
  // the selected joint row normalized to its own width, not the whole joint.
  const bandX=1207, width=476;
  const fractions=rows[1].parts.map((v,i)=>mix(v,rows[2].parts[i],change));
  let edge=bandX;
  fractions.forEach((p,i) => {
    const w=width*p;
    mass(g,edge,363,w-3,65,pieces[i],given);
    edge+=w;
  });
  const take=draw*(1-change), answer=between(b,'generate','answer');
  const lo=bandX+width*(fractions[0]*take+(1-fractions[2])*answer);
  const hi=bandX+width*(1-fractions[2]*take);
  bracket(g,lo,hi-3,453,-11,given);
  type(g,'p(q,s) = p(q) p(s | q)',1448,528,32,on(b,'perplexity'));

  // The loss still averages over every prefix. Its partition widths are the
  // marginal masses (the heights in the joint table above).
  const sumH=rows.reduce((s,r)=>s+r.h,0), x0=205, w0=1485;
  let x=x0;
  rows.forEach((r,i) => {
    const w=w0*r.h/sumH;
    mass(g,x,692,w-4,34,P.blue,mix(.48,.18,unused));
    mass(g,x,692,w-4,34,P.green,given*active[i]);
    x+=w;
  });
  const selectedStart=x0+w0*(rows[0].h+rows[1].h)/sumH;
  const mid=(selectedStart+x0+w0)/2;
  bracket(g,mix(x0,selectedStart,between(b,'parts','tasks')),x0+w0-4,749,-10,cost);
  const sweep=between(b,'down','gains');
  mass(g,mix(x0,x0+w0-10,sweep),676,8,8,P.gold,Math.sin(Math.PI*sweep));
  g.path([[1448,571],[1448,624],[mid,624],[mid,674]],P.green,2.2,cost,true);
  type(g,'E[−ln p(q,s)]',209,633,34,1,P.white,'left');
  type(g,'p(q′)',mid,795,28,unused,P.lightCyan);
}

export function conditionOnProblem(g: Stage, b: Clock) {
  const out=on(b,'scaling',38), enter=on(b,'scaling',40,34), next=toTail(b,'use');
  layer(g,1-out,() => {profiles(g,0); scales(g,0,1,1,1,1,1);});
  layer(g,enter*(1-next),() => joint(g,b));
  bracket(g,mix(205,220,next),mix(1690,1656,next),mix(738,689,next),-12,.22*next);
}
