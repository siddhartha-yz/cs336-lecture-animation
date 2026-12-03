import {Clock, P, Stage, between, bracket, cell, ease, layer, mass, mix, on, term, type, type Point} from './ink';

const receiverX=1370, receiverW=334;
export function receiver(g: Stage, a=1) {
  cell(g,[receiverX,151,receiverW,86],'Evaluator',P.cyan,39,a);
}

// Move through the two elbows as well as across the wire. The packet fades
// inside the ports, so it never has to jump from one end to the other.
function transit(g: Stage, wire: Point[], t: number, color: string) {
  if (t<=0 || t>=1) return;
  const lengths=wire.slice(1).map(([x,y],i)=>Math.hypot(x-wire[i][0],y-wire[i][1]));
  let distance=t*lengths.reduce((a,v)=>a+v,0);
  for (const [i,len] of lengths.entries()) {
    if (distance<=len) {
      const u=distance/len, x=mix(wire[i][0],wire[i+1][0],u), y=mix(wire[i][1],wire[i+1][1],u);
      mass(g,x-7,y-7,14,14,color,ease(t/.07)*ease((1-t)/.07));
      return;
    }
    distance-=len;
  }
}
const sendWire: Point[]=[[1452,255],[1452,335],[381,335],[381,255]];
const returnWire: Point[]=[[293,255],[293,477],[1605,477],[1605,255]];

type Exchange = {board:number; team:number; send:number; log:number; got:number; rest:number; direction:number; ask:number};
const completeExchange: Exchange = {board:1,team:1,send:1,log:1,got:1,rest:1,direction:1,ask:1};
function exchange(g: Stage, s: Exchange) {
  cell(g,[212,151,324,86],'Language model',P.blue,34,mix(.18,1,s.team));
  for (const [wire,c,a] of [[sendWire,P.lightCyan,s.send],[returnWire,P.gold,s.log]] as const) {
    g.path(wire,c,2.6,mix(.18,1,a),true);
    const [x,y]=wire[3];
    g.path([[x-6,y+11],[x,y],[x+6,y+11]],c,2.6,a,true);
  }
  type(g,'D',918,278,45,s.send,P.lightCyan);
  type(g,'log p(xᵢ | h)',941,427,41,s.log,P.gold);
  term(g,'返回值','Reported log probability',214,566,s.log,'left',s.log);
  const x0=662, step=250, w=219;
  for (let i=0;i<4;i++) {
    const x=x0+step*i;
    g.rect([x,573,w,89],P.cyan,1.6,mix(.18,.7,s.rest),true,true);
    if (i===1) {
      cell(g,[x,573,w,89],'log p(xᵢ | h)',P.cyan,28,s.got);
      mass(g,x,677,w,12,P.gold,s.got);
      bracket(g,x,x+w,708,-9,s.ask);
    }
  }
  type(g,'PPL(D)',214,747,41,s.board,P.white,'left');
  type(g,'↓',396,747,41,s.direction,P.gold,'left');
  term(g,'归一化','Normalization',1174,725,s.rest,'left',s.rest);
  type(g,'∑ p(v | h) = ?',1697,750,34,s.rest,P.white,'right');
}

export function blackboxScoresQuestion(g: Stage, b: Clock) {
  const s: Exchange={
    board:on(b,'public',26), team:on(b,'team',32), send:on(b,'send',18), log:on(b,'log',17),
    got:on(b,'observed',18), rest:on(b,'rest',36), direction:on(b,'direction',20), ask:on(b,'ask',30),
  };
  receiver(g);
  exchange(g,s);
  transit(g,sendWire,between(b,'send','return'),P.cyan);
  transit(g,returnWire,between(b,'log','observed'),P.gold);
  // Follow the one field the evaluator can aggregate, then the holes in the
  // returned vector. No value is ever placed in an unreported field.
  const aggregate=on(b,'combine')*(1-on(b,'rest'));
  g.path([[912,692],[837,692],[773,747],[473,747]],P.gold,2,aggregate,true);
  const scan=between(b,'best','word');
  const x=mix(1079,1632,scan);
  mass(g,x-4,554,8,7,P.gold,Math.sin(Math.PI*scan));
}

const baseline=625, unit=156, normY=baseline-unit;
function normalizationLine(g: Stage, alpha: number) {
  g.line([267,normY,1110,normY],P.gold,2,alpha,false,true,true);
  type(g,'1',240,normY,34,alpha,P.gold,'right');
}

type MassProof = {first:number; second:number; stack:number; reference:number; zero:number; ppl:number; sum:number; inspect:number};
const completeProof: MassProof={first:1,second:1,stack:1,reference:1,zero:1,ppl:1,sum:1,inspect:1};
function proof(g: Stage, s: MassProof) {
  term(g,'总质量','Total mass',213,112);
  term(g,'对数概率','Log probability',receiverX,666,s.zero,'left',s.zero);
  g.line([268,baseline+4,1110,baseline+4],P.axis,1.5,1,false,true);
  g.line([269,baseline+4,269,266],P.axis,1.5,1,false,true);
  const columnX=930, width=120;
  const firstX=mix(375,columnX,s.stack), secondX=mix(653,columnX,s.stack);
  const h1=unit*s.first, h2=unit*s.second, bottom2=baseline-unit*s.stack;
  for (const x of [375,653]) g.rect([x,normY,width,unit],P.blue,1.5,.36*s.stack,true,true);
  mass(g,firstX,baseline-h1,width,h1,P.cyan);
  const top2=bottom2-h2, excess=Math.max(0,normY-top2);
  mass(g,secondX,top2+excess,width,h2-excess,P.lightCyan);
  mass(g,secondX,top2,width,excess,P.coral);
  normalizationLine(g,s.reference);
  cell(g,[375,646,width,62],'u',P.blue,30,mix(1,.18,s.stack));
  cell(g,[653,646,width,62],'v',P.blue,30,mix(1,.18,s.stack));
  type(g,'∑',columnX+width/2,667,36,s.stack,P.white);
  type(g,'u ≠ v',309,290,33,s.second,P.white,'left');
  type(g,'∑ p(v | h) > 1',309,366,39,s.sum,P.coral,'left');
  cell(g,[213,723,894,82],'h = Stanford was founded in',P.blue,35);
  bracket(g,columnX-11,columnX+width+11,baseline-2*unit-15,10,s.inspect);

  const fields=[['p(x | h)','1',s.first],['log p','0',s.zero],['PPL','1',s.ppl]] as const;
  fields.forEach(([name,value,show],i) => {
    const y=331+108*i;
    type(g,name,1284,y,39,1,P.white,'left');
    type(g,'=',1510,y,33,show,P.white);
    type(g,value,1655,y,56,show,P.gold);
  });
}

export function alwaysOne(g: Stage, b: Clock) {
  receiver(g);
  layer(g,1-on(b,'exchange',38),()=>exchange(g,completeExchange));
  layer(g,on(b,'exchange',38,34),()=>proof(g,{
    first:on(b,'one',16), zero:on(b,'zero',14), ppl:on(b,'pplOne',14),
    second:on(b,'alternatives',36), stack:on(b,'sum',70), reference:on(b,'one',16),
    sum:on(b,'unit',20), inspect:between(b,'trust','inspect'),
  }));
}

const answerBox=[1370,327,334,88] as const, dock=1009, outputW=201;
export function answers(g: Stage, travel: number, key: number, ink: number, checked: number,
    letter='a', railStart=314, letterInk=1, keyInk=letterInk) {
  const x=mix(214,dock,travel);
  g.line([railStart,499,1537,499],P.blue,2,1,false,true);
  g.line([x+outputW/2,429,x+outputW/2,499],P.cyan,2,ink,false,true);
  g.line([1537,429,1537,499],P.cyan,2,key,false,true);
  type(g,'Output',x+outputW/2,279,28,ink,P.white);
  cell(g,[x,327,outputW,88],letter,P.cyan,48,mix(.18,1,ink),ink*letterInk);
  type(g,'Answer key',1537,279,28,key,P.white);
  cell(g,[...answerBox],'a',P.cyan,48,mix(.18,1,key),key*keyInk);
  g.path([[1254,373],[1272,393],[1310,345]],P.green,6,checked,true);
}

export function boundRay(g: Stage, bound: number, math: number, x0=825, x1=1690, y=677) {
  // A lower bound may be attained. The ray includes its left edge and has
  // no point purporting to locate the unknown log likelihood.
  g.line([x0,y,x1,y],P.lightCyan,2.4,bound,true,true,true);
  g.line([x0,y-16,x0,y+16],P.gold,3,bound,false,true);
  type(g,'B',x0,y+58,31,bound,P.gold);
  type(g,'B ≤ log p(D)',1240,y-62,39,math);
}

export function outputsVsBounds(g: Stage, b: Clock) {
  receiver(g);
  const change=on(b,'compare',36);
  layer(g,1-change,()=>proof(g,completeProof));
  layer(g,on(b,'compare',38,33),() => {
    term(g,'答案核验','Answer check',214,112);
    const key=on(b,'key',22), ink=on(b,'text',25);
    answers(g,between(b,'generated','check'),key,ink,on(b,'check',18));
    normalizationLine(g,1-on(b,'task',38));
    const likelihood=on(b,'likelihood',30), bound=on(b,'bound',26);
    const internal=on(b,'probabilities',24)*(1-on(b,'mark',38));
    cell(g,[214,641,286,72],'p(v | h)',P.blue,30,.30*internal,.63*internal);
    g.line([526,677,787,677],P.blue,2,internal,false,true,true);
    term(g,'似然界','Likelihood bound',214,547,likelihood,'left',likelihood);
    cell(g,[214,641,286,72],'B',P.cyan,44,likelihood,bound);
    g.line([526,677,789,677],P.cyan,2,on(b,'compute'),true,true);
    boundRay(g,bound,on(b,'math'));
    const u=between(b,'compute','bound');
    mass(g,mix(540,780,u)-6,671,12,12,P.gold,Math.sin(Math.PI*u));
    bracket(g,1112,1368,574,11,on(b,'valid',20),P.gold);
  });
}

export function boundHandoff(g: Stage, a: number) {
  layer(g,a,() => {
    term(g,'答案核验','Answer check',214,112);
    term(g,'似然界','Likelihood bound',214,547);
    cell(g,[214,641,286,72],'B',P.cyan,44);
    g.line([526,677,789,677],P.cyan,2,1,true,true);
    boundRay(g,1,1);
    bracket(g,1112,1368,574,11,1,P.gold);
  });
}
