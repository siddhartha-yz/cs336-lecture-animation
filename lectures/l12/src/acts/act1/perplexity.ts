import {type Bounds, type Draw, Stage, P, bracket, chip, clamp, curve, ease,
  glass, ink, mix, on, readHead, retire, route, span, tag, term} from './ink';
import {bypass} from './measurements';

// First record of the word-level PTB test split, preserving its original tokenization.
// https://github.com/wojzaremba/lstm/blob/master/data/ptb.test.txt
const words = ['no','it','was',"n't",'black','monday'];
const sub = ['₁','₂','₃','₄','₅','₆'];
const startX = 260, pitch = 232, cellW = 200, top = 246, cellH = 92;
const middle = (i: number) => startX+i*pitch+cellW/2;
const cell = (i: number): Bounds => [startX+i*pitch,top,cellW,cellH];

function tokens(g: Stage, position: number, focus: number, sample: number, variables: number,
    first: Bounds = cell(0), rest = 1, emptyEnd = 0) {
  words.forEach((word,i) => {
    const box = i===0 ? first : cell(i);
    const hot = clamp(1-Math.abs(i-position));
    const open = i===0 ? 1 : Math.max(rest,i>=4 ? emptyEnd : 0);
    const a = mix(.67,mix(.18,1,hot),focus)*open;
    glass(g,box,P.cyan,a);
    const x=box[0]+box[2]/2, y=box[1]+box[3]/2;
    const visibility=mix(1,mix(.50,1,hot),focus)*rest;
    g.text(word,x,y,39,'sample',{font:'mono',a:sample*visibility});
    ink(g,'x'+sub[i],x,y,43,variables*visibility,P.white,'formula');
  });
}
function reader(g: Stage, position: number, a = 1) {
  readHead(g,[startX+pitch*position-9,top-10,cellW+18,cellH+20],a);
}

function product(g: Stage, a: number, operator = a) {
  ink(g,'p(D)',1110,627,54,a,P.white,'formula');
  ink(g,'=',1219,627,43,operator,P.white,'formula');
  ink(g,'∏',1333,627,78,operator,P.gold,'formula');
  ink(g,'n',1333,551,29,operator,P.white,'formula');
  ink(g,'i = 1',1333,710,26,operator,P.white,'formula');
  ink(g,'pᵢ',1432,627,55,operator,P.white,'formula');
}
const collectors = sub.map((_,i) => route([[middle(i),405],[middle(i),449],[1602,449],[1602,627],[1524,627]]));
export const probability: Draw = (g,b) => {
  const pull = span(b,'start','model'), distributed = on(b,'distribution',40);
  const first: Bounds = [mix(691,startX,pull),mix(274,top,pull),mix(384,cellW,pull),mix(279,cellH,pull)];
  const cues = ['feed','one','time','ask','assigned','next'];
  const position = cues.slice(1).reduce((p,c) => p+on(b,c,34),0);
  const focus = on(b,'feed',24);
  const settled = ease((pull-.91)/.09);
  g.path(bypass.points,P.axis,1.8,.63*(1-ease((pull-.55)/.17)),true,true);
  tokens(g,position,focus,on(b,'held',23),retire(b,'held'),first,settled,.5*on(b,'start',45));
  ink(g,'OpenRouter',883,345,45,retire(b,'start'));
  ink(g,'Penn Treebank · WSJ',260,141,37,pull,P.white,'anchor','left');
  ink(g,'Held-out text',1620,142,29,on(b,'held'),P.lightCyan,'anchor','right');
  reader(g,position,focus);

  const multiply = on(b,'product',20);
  // Only a split of one conditional distribution is shown. The breaks leave both
  // lengths symbolic; there are no estimated probabilities attached to the WSJ words.
  term(g,'条件概率','Conditional probability',260,507,(.50+.25*distributed+.25*on(b,'conditional'))*settled);
  ink(g,'pᵢ = p(xᵢ | x₁, …, xᵢ₋₁)',260,634,40,(.36+.64*distributed)*settled,P.white,'formula','left');
  g.rect([244,702,485,48],P.lightCyan,1.6,.56*on(b,'start'),true);
  g.data([260,716,88,19],P.gold,.86*distributed);
  g.data([374,716,92,19],P.gold,.86*distributed);
  g.data([466,716,135,19],P.cyan,.30*distributed);
  g.data([629,716,84,19],P.cyan,.30*distributed);
  for (const x of [354,360,609,615]) g.line([x,739,x+9,711],P.white,1.7,distributed);
  ink(g,'pᵢ',360,784,32,distributed,P.gold,'formula');
  ink(g,'1 − pᵢ',596,784,32,distributed,P.lightCyan,'formula');
  term(g,'序列概率','Sequence probability',966,504,(.50+.50*on(b,'sequence'))*settled);
  product(g,(.4+.6*on(b,'model'))*settled,multiply);
  const gather = span(b,'product','sequence');
  cues.forEach((cue,i) => {
    const a=on(b,cue,16), u=ease((gather-i*.11)/.45);
    ink(g,'p'+sub[i],middle(i),405,34,a*(1-ease(u/.14)),P.gold,'formula');
    const moving = a*ease((u-.15)/.13)*ease((1-u)/.20);
    chip(g,...collectors[i].at(u),15,15,P.gold,moving);
  });
  bracket(g,[1268,519,247,229],on(b,'measurement',37));
};

// Free symbolic losses, apart from the corpus sample. Equalizing these columns
// keeps their combined height: the baseline is the arithmetic mean of the six.
const losses = [86,184,109,163,74,158];
const mean = losses.reduce((sum,h)=>sum+h,0)/losses.length;
const readCues = ['negative','log','divide','number','tokens','scored'];
export const normalize: Draw = (g,b) => {
  const algebra = on(b,'negative',26);
  const observed = retire(b,'negative',26);
  const read = readCues.map(c=>on(b,c,19));
  const position = read.slice(1).reduce((p,v)=>p+v,0);
  tokens(g,position,algebra,observed,algebra);
  ink(g,'Penn Treebank · WSJ',260,141,37,observed,P.white,'anchor','left');
  term(g,'逐词元损失','Loss per token',260,116,algebra);
  const long = on(b,'long',70)*(1-on(b,'short',66))+on(b,'more',58);
  readHead(g,[startX-9,top-10,mix(cellW+pitch,cellW+5*pitch,clamp(long))+18,cellH+20],
    observed);
  reader(g,position,algebra);
  const short=on(b,'short',35)*retire(b,'multiply');
  ink(g,'p(x₁, x₂)',260,454,37,short,P.gold,'formula','left');
  product(g,observed);
  // Before the log transform, adding a factor visibly shrinks the joint mass.
  const massWidth = mix(442,184,on(b,'small',82))+195*short-62*on(b,'more',50);
  const mass=on(b,'long',28)*observed;
  g.data([260,628,massWidth,29],P.gold,.86*mass);
  ink(g,'p(D)',260,560,42,mass*(1-short),P.white,'formula','left');
  g.line([260,738,917,738],P.lightCyan,2.2,.50+.50*algebra,false,true);
  const level = on(b,'average',72);
  const higher = on(b,'higher',70);
  read.forEach((v,i) => {
    const h=mix(losses[i],mean,level)*(1-.34*higher)*v;
    if (h>0) g.data([296+101*i,738-h,60,h],P.gold,.86*v);
    ink(g,'L'+sub[i],326+101*i,786,29,algebra*mix(.30,1,v),P.white,'formula');
  });
  const n = readCues.filter(c=>b.frame>=b.row.cues[c]).length;
  ink(g,'n = '+n,286,485,36,algebra,P.white,'number','left');
  ink(g,'Lᵢ = −ln pᵢ',861,485,33,algebra,P.white,'formula','right');
  const baseline = 738-mean;
  g.line([252,baseline,884,baseline],P.lightCyan,2.3,on(b,'average',25),false,true,true);
  g.line([881,baseline+3,881,baseline+mean*.34],P.gold,2.3,higher,true);

  const divide = on(b,'divide',29);
  const exp = on(b,'exp',22);
  term(g,'困惑度','Perplexity',1052,448,on(b,'ppl',16));
  ink(g,'−ln p(D)',1384,mix(628,590,on(b,'divide',28,-28)),51,algebra,P.white,'formula');
  g.line([1257,646,mix(1257,1511,divide),646],P.white,2.7,divide,false,true);
  ink(g,'n',1384,698,48,divide,P.gold,'formula');
  ink(g,'exp',1142,645,54,exp,P.white,'formula');
  for (const dir of [-1,1]) {
    const x=1384+dir*156;
    const arc=curve([x,547],[x+dir*28,596],[x+dir*28,695],[x,742]);
    arc.trace(g,exp,P.white,2.7);
  }
  ink(g,'PPL =',993,645,52,on(b,'ppl',16),P.white,'formula');
  ink(g,'pᵢ ↑',271,409,32,higher,P.lightCyan,'formula','left');
  ink(g,'PPL ↓',1501,791,35,on(b,'lower',20),P.gold,'formula');
  const train=on(b,'optimize',28)*(.45+.55*on(b,'train')), test=on(b,'held',16);
  tag(g,[1114,109,193,76],'Train',P.blue,train*(1-.82*test),32);
  tag(g,[1390,109,193,76],'Test',P.blue,on(b,'experiment')*(.18+.82*test),32);
  g.line([1319,147,1377,147],P.gold,2,on(b,'same'),true);
  bracket(g,[1379,99,215,96],test);
};
