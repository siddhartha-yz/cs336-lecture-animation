import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, between, bracket, cubic, folio, label, number, signal, trace, type Painter, type Point} from './drafting';

export const survivingTokens: Painter = (g,b) => {
  anchors(g,b,[
    ['raw','240T 原始词元骤缩至 3.8T','240T → 3.8T Baseline'],
    ['discard','丢弃逾 98% 换取更高的单词元效率','>98% Dropped (~1.4%–1.58%)'],
    ['worry','引发超长训练的数据枯竭隐忧','Triggers Scale Supply Worry'],
  ]);
  const cx=666, half=408, neck=half*3.8/240;
  const compress=between(b,'raw','retained');
  const aperture=mix(half*.35,neck,compress);
  const top=293, bottom=608;
  const side=(sign:number, fraction=1) => cubic([cx+sign*half*fraction,top],
    [cx+sign*half*fraction,403],[cx+sign*aperture*fraction,512],[cx+sign*aperture*fraction,bottom]);
  label(g,'DCLM-pool',439,214,37,.40+.60*b.fade('funnel'));
  number(g,'240T',878,208,66,b.fade('raw'));
  g.data([cx-half,top-15,2*half,12],P.blue,.86);
  for(const sign of [-1,1]) g.path(side(sign),P.lightCyan,3,.95,true);
  for(let i=-8;i<=8;i++){
    if(i===0)continue;
    const path=side(Math.sign(i),Math.abs(i)/9);
    // Intercept peripheral fibres on the screens; only the inner ribbon exits the throat.
    const end=1-.57*Math.abs(i)/8;
    trace(g,path,end,P.blue,2,.44+.37*compress);
    signal(g,path,compress*end,P.lightCyan,.72);
  }
  for(const t of [.24,.49,.74]){
    const u=1-t;
    const w=half*(u*u*u+3*u*u*t)+aperture*(3*u*t*t+t*t*t);
    const y=top*u*u*u+3*403*u*u*t+3*512*u*t*t+bottom*t*t*t;
    g.line([cx-w,y,cx+w,y],P.gloss,1.5,.65,false,true);
  }
  const keep=b.fade('retained',.85);
  g.data([cx-neck,top,2*neck,(bottom-top+64)*keep],P.gold,.87*keep);
  g.path([[cx-aperture,bottom],[cx-aperture,678],[cx+aperture,678],[cx+aperture,bottom]],P.gold,2.3,.31+.69*keep,true);
  bracket(g,cx-207,cx+207,725,b.fade('baseline'));
  label(g,'3.8T  DCLM-Baseline',cx,777,38,keep);

  const chart=b.fade('chart'), ratio=b.fade('ratio');
  g.line([1131,240,1131,572],P.axis,2,.69,false,true);
  label(g,'流程图读数',1173,266,28,.36+.64*chart,'left');
  number(g,'≈ 1.4%',1405,348,68,chart);
  label(g,'取整词元总量之比',1173,453,28,.36+.64*ratio,'left');
  g.tex('\\frac{3.8}{240} \\approx 1.58\\%', 1413, 526, 32, 'formula', {color: P.white, a: ratio, write: ratio});
  // Each full rail is the denominator of its own measurement. The tiny
  // witness at its origin occupies the literal retained share of that rail.
  const gauges = [
    {y:410, share:.014, ink:chart, color:P.lightCyan},
    {y:586, share:3.8/240, ink:b.fade('divide'), color:P.gold},
  ];
  for(const {y,share,ink,color} of gauges){
    g.path([[1165,y-8],[1165,y],[1659,y],[1659,y-8]],P.gloss,2,.76,true);
    g.data([1165,y-7,494*share,14],color,.88*ink);
  }
  label(g,'>98% 舍弃',1411,655,37,b.fade('discard'));
  label(g,'单词元训练效率提高',1411,760,30,b.fade('efficiency')*ease((b.row.cues.worry-b.frame)/24));
  label(g,'15T–36T 的长训读入量？',1411,760,30,b.fade('worry'));
  bracket(g,1220,1602,811,b.fade('horizons'));
};

export const scalePressure: Painter = (g,b) => {
  anchors(g,b,[
    ['discard','激进筛法丢弃约 90% 或更多','Aggressive Filters Drop ~90%+'],
    ['unique','旗舰长训亟需更多不重复词元','Flagship Runs Need More Tokens'],
    ['preserve','从单纯狠筛转向扩容提纯','Preserve & Upgrade Volume'],
  ]);
  label(g,'FineWeb-Edu / DCLM',535,205,36,.28+.72*b.fade('study'));
  label(g,'旗舰训练读入预算',1388,205,33,.35+.65*b.fade('scale'));
  label(g,'Nemotron-CC',899,315,28,b.fade('origin'));
  const thrown=between(b,'study','waste');
  const rescue=b.fade('left',.85);
  // Pages slip off an inclined sieve into the waste bin; a separate outlet retains text.
  g.path([[252,281],[367,281],[651,401],[773,401]],P.lightCyan,3,.84,true);
  g.path([[255,314],[357,314],[645,438],[773,438]],P.blue,2,.84,true);
  for(let i=0;i<9;i++){
    const x=372+i*29, y=301+i*12.3;
    g.line([x,y,x-11,y+21],P.lightCyan,2,.7);
  }
  const restX=[292,380,472,568,659,335,433,529,615,389,488,562];
  const restY=[627,636,632,636,630,588,586,593,587,549,552,513];
  for(let i=0;i<restX.length;i++){
    const t=ease((thrown-i*.032)/.61);
    const x=mix(319+i*12,restX[i],t);
    const y=mix(268+i*4,restY[i],t*t);
    const w=62+i%3*6;
    const ink=.33+.52*t;
    g.data([x,y,w,9],P.coral,ink);
    g.line([x+5,y+20,x+w-11,y+20],P.coral,2,ink);
  }
  g.path([[251,574],[251,695],[754,695],[754,574]],P.coral,2.7,.88,true);
  bracket(g,253,754,733,b.fade('discard'));
  label(g,'约 90% 或更多被丢弃',504,783,30,b.fade('discard'));

  g.line([796,420,964,420],P.gold,2,.4+.6*rescue,true);
  for(let i=0;i<3;i++)g.data([815+i*12,485-i*19,127,8],P.gold,.84*rescue);
  number(g,'3–4T',894,562,46,rescue);
  label(g,'剩余语料',894,621,25,rescue);
  g.line([1061,230,1061,730],P.axis,1.5,.62,false,true);

  const base=693, maxHeight=339;
  const budgets=[
    {x:1159, val:15, cue:'llama', name:'Llama 3', color:P.blue},
    {x:1451, val:36, cue:'qwen', name:'Qwen 3', color:P.purple},
  ];
  g.line([1105,base,1667,base],P.white,2,.9,false,true);
  budgets.forEach(({x,val,cue,name,color})=>{
    const h=maxHeight*val/36, rise=b.fade(cue,1.05);
    g.rect([x,base-h,151,h],color,1.5,.36,true);
    g.data([x,base-h*rise,151,h*rise],color,.86*rise);
    number(g,val+'T',x+75,base-h-47,49,rise);
    label(g,name,x+75,744,30,.46+.54*rise);
  });
  g.text('NVIDIA, 2024 · Nemotron-CC',1667,849,20,'source',{align:'right',font:'serif'});
};

export const twoClassifiers: Painter = (g,b) => {
  anchors(g,b,[
    ['justext','换用 jusText 保住正文体量','jusText Preserves More Text'],
    ['teacher','教师模型蒸馏教育分类器','340B Teacher → Fast Student'],
    ['combine','联合 DCLM 形成双分类器组合','Ensemble With DCLM Filter'],
  ]);
  const extracted=b.fade('justext'), kept=b.fade('keep',1.05);
  g.glass([250,241,302,418],P.blue,.25+.21*b.fade('extract')+.54*extracted);
  label(g,'jusText',401,295,43,.4+.6*extracted);
  folio(g,320,355,163,214,[],P.lightCyan,.42+.58*extracted);
  for (let i=0;i<7;i++){
    const y=397+i*20, w=[65,89,101,95,77,104,58][i];
    const body=i>=1&&i<=5;
    g.line([343,y,343+w,y],body?P.white:P.gloss,body?3.2:2,(body?.34+.66*kept:.53-.34*kept));
  }
  label(g,'正文抽取',401,612,29,.52+.48*extracted);
  bracket(g,252,550,708,kept);
  label(g,'保留有效正文',401,755,26,kept);

  const topX=1166, boxW=282, teacher=b.fade('teacher'), ensemble=b.fade('ensemble');
  const distilled=b.fade('distill',.9), joined=b.fade('combine',1);
  const teachColor=P.purple;
  g.glass([701,227,354,152],teachColor,.18+.82*teacher);
  label(g,'Nemotron-340B-Instruct',878,275,26,teacher);
  label(g,'教育价值评分',878,333,27,b.fade('rating'));
  g.glass([topX,227,boxW,152],P.green,.18+.82*distilled);
  label(g,'轻量学生分类器',1307,277,29,.34+.66*distilled);
  label(g,'Fast student',1307,333,27,b.fade('student'));
  const teach:Point[]=[[1077,303],[1143,303]];
  g.line([...teach[0],...teach[1]],teachColor,2,.30+.70*distilled,true);
  label(g,'蒸馏',1109,249,21,distilled);
  signal(g,teach,between(b,'distill','student'),P.white);
  g.glass([topX,535,boxW,146],P.blue,.18+.82*joined);
  label(g,'DCLM',1307,580,37,.32+.68*b.fade('dclm'));
  label(g,'网页质量分类器',1307,637,26,.32+.68*joined);

  // Distillation enters the student from the left. The same extracted page
  // enters both scoring branches from a separate fork below the teacher.
  const stem:Point[]=[[574,457],[737,457]];
  const upper:Point[]=[[737,457],[1307,457],[1307,400]];
  const lower:Point[]=[[737,457],[737,608],[1144,608]];
  g.path(stem,P.blue,2.4,.78,true);
  signal(g,stem,between(b,'justext','keep'),P.white);
  for(const [path,color] of [[upper,P.green],[lower,P.blue]] as const){
    g.path(path,color,2.2,.26+.68*ensemble,true);
    g.line([...path[1],...path[2]],color,2.2,.26+.68*ensemble,true);
    signal(g,path,between(b,'ensemble','teacher'),color);
    signal(g,path,between(b,'combine','dclm'),P.white);
  }
  g.dot(737,457,6,P.white,.39+.56*ensemble,true);
  const upperOut:Point[]=[[1470,303],[1515,303],[1579,457]];
  const lowerOut:Point[]=[[1470,608],[1515,608],[1579,457]];
  for (const [wire,color] of [[upperOut,P.green],[lowerOut,P.blue]] as const){
    g.path(wire,color,2.6,.24+.76*joined,true);
    trace(g,wire,between(b,'combine','dclm'),P.gold,3.4);
  }
  g.dot(1579,457,7,P.gold,.2+.8*joined);
  g.line([1596,457,1668,457],P.gold,3,.26+.74*joined,true,true);
  label(g,'联合打分',1575,755,28,joined);
};
