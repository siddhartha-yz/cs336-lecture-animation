import {answer, ballot, bezier, bracket, ease, heading, ink, mix, on, P, packet,
  span, term, trace, type Bounds, type Point, type Scene, type Stage} from './marks';

const split: Point[][] = [
  bezier([556,448],[625,448],[604,330],[691,330]),
  bezier([556,448],[625,448],[604,578],[691,578]),
];
const compare: Point[][] = [
  bezier([1108,330],[1184,330],[1191,400],[1275,400]),
  bezier([1108,578],[1201,578],[1188,451],[1275,451]),
];
function instructionTape(g: Stage, a: number, pick: number) {
  const left = 224, right = 534;
  g.line([left,258,left,657],P.blue,2,a,false,true);
  g.line([right,258,right,657],P.blue,2,a,false,true);
  for (let i=0; i<7; i++) {
    const y = 281+i*53;
    g.rect([left+20,y,right-left-40,31],P.blue,1.8,.64*a,true);
    for (const x of [left+30,right-37]) g.data([x,y+11,7,9],P.blue,.63*a);
  }
  const y = mix(296,455,pick);
  g.data([left+45,y-4,right-left-90,8],P.gold,.86*a);
  bracket(g,left-8,right+8,686,a);
}
function response(g: Stage, [x,y,w,h]: Bounds, name: string, color: string, a: number, label: number) {
  g.glass([x,y,w,h],color,.95*a);
  ink(g,name,x+w/2,y+39,32,{a:label});
  g.line([x+51,y+80,x+w-65,y+80],P.white,2.4,.65*a);
  g.line([x+51,y+95,x+w-147,y+95],P.white,2.4,.52*a);
}
export const alpacaReference: Scene = (g,b) => {
  const fixed = on(b,'fixed'), count = on(b,'count',12);
  const choice = span(b,'sources','candidate'), candidate = on(b,'candidate');
  heading(g,'羊驼评测','AlpacaEval',on(b,'alpaca'));
  instructionTape(g,mix(.34,1,fixed),choice);
  ink(g,'Instructions',225,211,33,{align:'left',a:on(b,'instructions')});
  ink(g,'805',379,751,61,{color:P.gold,a:count,role:'number'});
  for (const route of split) {
    trace(g,route,choice,P.gold,.90,2.7);
    packet(g,route,span(b,'candidate','baseline'),P.gold);
  }
  response(g,[691,269,417,122],'Candidate',P.blue,mix(.18,1,candidate),candidate);
  const baseline = on(b,'baseline',28), ref = on(b,'referenceGPT',18);
  term(g,'参照回答','Baseline response',691,469,30,{align:'left',a:baseline,rise:baseline});
  response(g,[691,517,417,122],'GPT-4 Preview',P.purple,mix(.18,1,baseline),ref);
  const judge = on(b,'judgeGPT',18), decision = on(b,'decide',42);
  bracket(g,691,1108,667,on(b,'response',24)*(1-judge));
  for (const route of compare) {
    trace(g,route,judge,P.purple,.95,3);
    packet(g,route,span(b,'decide','winner'),P.purple);
  }
  ink(g,'Judge',1481,318,36,{a:judge});
  g.glass([1275,364,412,120],P.purple,.95*mix(.18,1,judge));
  ink(g,'GPT-4 Preview',1481,424,38,{a:judge});
  // The same model name lights up at two physically separate ports.
  g.rect([685,511,429,134],P.purple,2,judge,true);
  g.rect([1269,358,424,132],P.purple,2,judge,true);
  const rate = on(b,'rate',16);
  const deposit: Point[] = [[1481,495],[1481,540],[1400,573],[1400,600]];
  trace(g,deposit,decision,P.green,.83);
  packet(g,deposit,span(b,'winner','rate'),P.green,1,16);
  g.data([1389,603,22,22],P.green,.86*rate);
  ink(g,'Wins',1504,616,41,{a:rate,role:'formula'});
  g.line([1364,664,1602,664],P.white,2.4,rate,false,true);
  ink(g,'805',1483,722,45,{a:rate,role:'number'});
  const allTrials: Point[] = [[1607,495],[1680,548],[1680,722],[1550,722]];
  trace(g,allTrials,on(b,'rate',64),P.blue,.86,2.2);
  packet(g,allTrials,span(b,'rate','visitors'),P.blue,1,15);
  const tastes = span(b,'judge','tastes');
  bracket(g,1275,1687,511,tastes);
  trace(g,deposit,span(b,'tastes','score'),P.gold,tastes,2.7);
};

const lengthPoint = (u: number): Point => [
  mix(949,1660,u), 656 - 367/(1+Math.exp(-5.2*(u-.59))),
];
const fitted = Array.from({length:81},(_,i) => lengthPoint(i/80));
const equalU = .43;
export const adjustedProjection: Point = [949,lengthPoint(equalU)[1]];

export const lengthReward: Scene = (g,b) => {
  const taste = on(b,'taste'), long = on(b,'long',26), fit = on(b,'regression',68);
  heading(g,'长度控制','Length control',taste);
  // Both originals and their ballot are immutable while the regression coordinate moves.
  answer(g,[248,263,461,148],'A',[1,.83,.95,.63]);
  answer(g,[248,492,461,148],'B',[.93,.62]);
  packet(g,[[364,314.5],[679,314.5]],span(b,'long','climb'),P.gold,1,11);
  packet(g,[[364,359.5],[562.5,359.5]],span(b,'climb','more'),P.gold,1,11);
  packet(g,[[364,573.5],[559.3,573.5]],span(b,'better','later'),P.gold,1,11);
  bracket(g,248,709,441,long);
  bracket(g,248,709,670,on(b,'more'));
  ink(g,'Vote',442,755,33,{a:taste});
  ballot(g,557,755,taste,.9);
  const original = span(b,'cutting','original');
  g.rect([240,255,477,164],P.gold,2,original,true);
  g.rect([240,484,477,164],P.gold,2,original,true);

  const axes = mix(.24,1,on(b,'later'));
  g.line([949,702,1684,702],P.axis,2,axes,true,true);
  g.line([949,702,949,242],P.axis,2,axes,true,true);
  ink(g,'P(A preferred)',949,194,32,{role:'formula',align:'left',a:fit});
  const [zeroX,zeroY] = lengthPoint(equalU);
  g.line([zeroX,702,zeroX,715],P.axis,2,fit);
  ink(g,'0',zeroX,755,32,{a:fit,role:'number'});
  ink(g,'ΔL',1659,755,35,{role:'formula',a:on(b,'delta',18)});
  trace(g,fitted,fit,P.blue,.96,4);
  const slide = span(b,'estimate','equal'), [x,y] = lengthPoint(mix(.84,equalU,slide));
  const reading = on(b,'delta',30);
  trace(g,[[x,y+10],[x,698]],span(b,'delta','preference'),P.gold,reading,1.7,true);
  g.data([x-9,y-9,18,18],P.gold,.86*reading);
  const atZero = on(b,'equal',15), project = span(b,'equal','control');
  trace(g,[[zeroX-12,zeroY],[949,zeroY]],project,P.gold,1,2.4,true);
  g.data([adjustedProjection[0]-6,adjustedProjection[1]-6,12,12],P.gold,.86*project);
  bracket(g,zeroX-30,zeroX+30,789,atZero);
  term(g,'等长胜率','Adjusted win rate',947,827,30,{align:'left',a:atZero,rise:atZero});
};
