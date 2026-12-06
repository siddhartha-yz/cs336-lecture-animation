import {P, bead, between, bracket, contact, ease, glass, mix, on, source, type, until,
  type Point, type Scene, type Stage} from './geometry';

function hundredInstructions(g: Stage,x: number,y: number,ink: number) {
  const side=65;
  g.data([x,y,side,side],P.blue,.86*ink);
  for (let j=1;j<10;j++) {
    const d=j*side/10;
    g.line([x+d,y,x+d,y+side],P.white,1,ink);
    g.line([x,y+d,x+side,y+d],P.white,1,ink);
  }
}

export const referenceJudge: Scene = (g,b) => {
  const count=on(b,'count'), corpus=on(b,'fixed'), paired=on(b,'baseline');
  type(g,'AlpacaEval',220,126,45,mix(.68,1,on(b,'alpaca')),P.white,'left');
  type(g,'2023',480,127,33,on(b,'year'),P.gold,'left','number');
  type(g,'805 条固定指令集 · 805 Fixed Instructions',218,746,29,
    count*until(b,'referenceName'),P.white,'left');
  glass(g,[218,220,387,455],P.blue);
  type(g,'Instruction bank',251,271,35,1,P.white,'left');
  type(g,'805',251,342,61,count,P.white,'left','number');
  for (let i=0;i<8;i++) {
    const x=252+(i%4)*82, y=i<4?405:489;
    g.rect([x,y,65,65],P.blue,1.5,.75,true);
    hundredInstructions(g,x,y,on(b,'alpaca')*mix(.22,1,count));
  }
  for (let i=0;i<5;i++) g.data([253+19*i,608,13,13],P.gold,.86*count);
  type(g,'Fixed suite',570,615,25,corpus,P.white,'right');

  const mids=[['Candidate','Model answer',P.lightCyan,'candidate'],['Reference','GPT-4 Preview',P.purple,'referenceName']] as const;
  mids.forEach(([name,value,color,cue],i)=>{
    const y=229+i*264, cy=y+79;
    const send: Point[]=[[606,430],[655,430],[655,cy],[710,cy]];
    g.path(send,color,2.2,mix(.45,1,corpus),true);
    contact(g,send,on(b,i?'baseline':'candidate',47),P.gold);
    glass(g,[714,y,402,158],color);
    if (i) type(g,'Opponent',746,y+45,27,until(b,'alpaca'),P.white,'left');
    type(g,name,746,y+45,27,i?on(b,'alpaca'):1,P.white,'left');
    type(g,i?'Response B':'Response A',746,y+108,35,until(b,cue),P.white,'left');
    type(g,value,746,y+108,37,on(b,cue),P.white,'left');
    const collect: Point[]=[[1119,cy],[1187,cy],[1187,426],[1257,426]];
    g.path(collect,color,2.2,mix(.4,1,paired),true);
    contact(g,collect,on(b,'judgeName',51+i*13),color);
  });

  const flip=on(b,'judgeName',54), faceWidth=438*Math.abs(Math.cos(Math.PI*flip));
  const cx=1480, left=cx-faceWidth/2;
  glass(g,[left,329,faceWidth,194],P.gold);
  type(g,'Human voter',cx,426,41,on(b,'waiting')*until(b,'judgeModel'));
  type(g,'LLM judge',cx,426,47,on(b,'judgeModel')*until(b,'judgeName'));
  const readable=ease((flip-.76)/.24);
  type(g,'Judge',cx,380,30,readable);
  type(g,'GPT-4 Preview',cx,457,40,readable);
  const same=on(b,'same'), bias=on(b,'bias',17), ensemble=on(b,'ensemble',33);
  type(g,'同模型兼任基线与裁判 · GPT-4 Preview Reference & Judge',1700,151,30,
    on(b,'referenceName')*until(b,'ensemble'),P.white,'right');
  const loop: Point[]=[[915,651],[915,704],[1222,704],[1222,555],[1282,555]];
  g.path(loop,P.gold,2.2,same,true,true);
  bead(g,1293,555,8,P.gold,bias);
  type(g,'Shared model',1320,555,28,same,P.gold,'left');
  type(g,'Bias?',1684,556,27,bias,P.gold,'right');
  const ports=[P.lightCyan,P.purple,P.green];
  ports.forEach((color,i)=>{
    const x=1388+i*92;
    g.data([x-15,619,30,22],color,.86*ensemble);
    g.path([[x,642],[x,681],[1480,681]],color,1.9,ensemble,true);
  });
  g.line([1480,681,1480,712],P.gold,2,ensemble,true,true);
  type(g,'多裁判集成可缓和偏置 · Multi-Judge Ensembling',1700,763,30,ensemble,P.white,'right');
  source(g,'Li et al., 2023 · AlpacaEval',on(b,'year'));
};

// Dubois et al.'s gpt4_1106_preview_verbose fit, averaged over the 805 original
// instruction difficulties in tatsu-lab/alpaca_eval/df_gamed.csv. Knots are 1/8 SD
// apart from −2 to +2, with candidate minus reference length increasing to the right.
// https://github.com/tatsu-lab/alpaca_eval/tree/a291ea779e35e1e5533e492ac5bde6d958808cdc/src/alpaca_eval/metrics
const winRates=[
  .24973769,.25199042,.25486813,.25853851,.26321030,.26914062,.27664146,.28608333,
  .29789282,.31253859,.33049880,.35220186,.37793566,.40773027,.44123800,.47765656,
  .51575008,.55399808,.59084476,.62496373,.65544290,.68184042,.70412627,.72256304,
  .73757902,.74966594,.75931081,.76695807,.77299328,.77774011,.78146434,.78438092,.78666191,
];
const fittedCurve: Point[]=winRates.map((p,i)=>[1075+594*i/(winRates.length-1),736-259*p]);
function fittedPoint(u: number): Point {
  const index=u*(winRates.length-1), left=Math.min(Math.trunc(index),winRates.length-2);
  return [1075+594*u,mix(fittedCurve[left][1],fittedCurve[left+1][1],index-left)];
}

export const lengthBias: Scene = (g,b) => {
  const long=on(b,'length'), padding=between(b,'ramble','padding'), control=on(b,'control');
  type(g,'Raw AlpacaEval',218,139,43,mix(.62,1,on(b,'raw')),P.white,'left');
  type(g,'大模型裁判偏爱长回答 · Judges Favor Verbosity',1701,139,32,
    on(b,'judges')*until(b,'gaming'),P.white,'right');
  glass(g,[219,214,775,154],P.orange);
  type(g,'Response',251,255,25,1,P.white,'left');
  type(g,'Try dill.',251,319,37,1,P.white,'left','sample');
  type(g,'My advice would be to try using dill.',399,319,29,on(b,'ramble'),P.white,'left','sample');
  const widths=[68,55,40,82,74,53,45,61,70,53,43];
  let start=221;
  widths.forEach((width,i)=>{
    const t=i<2?1:ease((padding-(i-2)*.066)/.47);
    if (t>0) g.data([start,392,width*t,29],i<2?P.green:P.orange,.86*t);
    start+=width+10;
  });
  bracket(g,218,994,448,P.orange,long);
  type(g,'微调注水即可轻易刷榜 · Gaming via Padding Length',219,490,28,
    on(b,'gaming')*until(b,'control'),P.white,'left');

  const x=1214, rankY=mix(389,226,between(b,'length','rise'));
  g.line([x,411,x,195],P.axis,2.2,1,true,true);
  for (let i=0;i<5;i++) g.line([x-8,388-39*i,x+9,388-39*i],P.white,1.5,.9);
  g.line([x+20,rankY,x+117,rankY],P.orange,4,1,false,true);
  bead(g,x+116,rankY,9,P.orange);
  type(g,'Raw rank',x+154,rankY,32,1,P.white,'left');
  type(g,'Same answer content',1209,460,29,on(b,'substance'),P.white,'left');
  const route: Point[]=[[1007,405],[1071,405],[1071,306],[1176,306]];
  g.path(route,P.orange,2.3,mix(.45,1,long),true);
  contact(g,route,between(b,'length','rise'),P.gold);

  type(g,'Length-controlled regression',219,580,38,mix(.62,1,control),P.white,'left');
  g.tex('\\Delta\\,\\text{length}', 219, 674, 38, 'formula', {align: 'left', color: P.white, a: control});
  const knob=between(b,'separate','equal'), gap=mix(.91,.5,knob), knobX=mix(483,852,gap);
  g.line([483,673,852,673],P.axis,2.2,.93,false,true);
  const midpoint=(483+852)/2;
  g.line([midpoint,664,midpoint,685],P.white,2,.93);
  bead(g,knobX,673,10,P.gold,on(b,'regression'));
  type(g,'0',midpoint,722,25,control);
  type(g,'回归去偏还原等长胜率 · Regression Debiases Length',219,801,31,
    on(b,'regression'),P.white,'left');
  g.line([1067,736,1700,736],P.axis,2.1,1,true,true);
  g.line([1075,743,1075,491],P.axis,2.1,1,true,true);
  g.path(fittedCurve,P.green,3.7,mix(.31,1,control),true);
  const [xx,yy]=fittedPoint(gap), [zeroX,zeroY]=fittedPoint(.5);
  g.line([zeroX,736,zeroX,zeroY],P.green,1.8,control,false,true,true);
  g.line([1075,zeroY,zeroX,zeroY],P.green,1.8,knob,false,true,true);
  bead(g,xx,yy,10,P.gold,control);
  g.tex('P(\\text{win})', 1042, 522, 28, 'formula', {align: 'right', color: P.white, a: control});
  g.tex('\\Delta\\,\\text{length} = 0', zeroX, 783, 28, 'formula', {color: P.white, a: control});
  g.tex('\\Delta\\,\\text{length}', 1698, 783, 26, 'formula', {align: 'right', color: P.white, a: control});
  type(g,'Equal-length win rate',1697,510,29,on(b,'equal',18),P.green,'right');
  source(g,'Dubois et al., 2024',control);
};
