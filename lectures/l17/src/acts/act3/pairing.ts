import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {heading, keys, outline, tag, wire, type Point} from './drawing';

export function negatives(g: Stage, b: Clock) {
  const pos=b.fade('positive'), neg=b.fade('negatives'), sum=b.fade('sum'), bias=b.fade('bias',1.15);
  heading(g,'N × N','SigLIP');
  const x=258, y=205, step=43;
  for(let r=0;r<8;r++) for(let c=0;c<8;c++){
    const on=r===c?pos:neg;
    g.data([x+c*step,y+r*step,step-5,step-5],r===c?P.green:P.coral,(.19+.67*on)*(.47+.53*b.fade('matrix')));
  }
  g.rect([x-12,y-12,363,363],P.gold,3,sum,true);
  g.tex('N',327,615,42,'formula',{color:P.green});
  g.tex('N(N - 1)',516,615,39,'formula',{color:P.coral});
  // The beam tips toward the much larger negative class.
  const slope=34*neg;
  outline(g,[[294,675-slope],[561,675+slope]],P.white,4);
  outline(g,[[400,720],[428,675],[456,720],[400,720]],P.gold);
  const mine=b.fade('mine');
  g.text('难负例挖掘',885,205,28,'anchor');
  outline(g,[[748,266],[1022,266],[917,370],[917,410],[853,410],[853,370],[748,266]],P.gloss,3,.33+.40*mine);
  for(let i=0;i<5;i++)g.dot(793+i*46,290,5,P.coral,.66);
  g.line([766,402,1002,254],P.coral,5,sum);
  g.glass([756,491,258,66],P.gold,.3+.7*sum);
  g.tex('\\sum L_{ij}',756+129,491+33,34,'formula',{a:.3+.7*sum});
  g.text('全部配对',885,614,27,'anchor',{a:sum});
  g.tex('\\sigma(s + b)',1394,205,47,'formula');
  g.line([1177,509,1644,509],P.white,2,1,true,true);
  g.line([1210,533,1210,268],P.white,2,1,true,true);
  const curve = (shift: number):Point[]=>Array.from({length:73},(_,i)=>{
    const u=i/72;
    return [1222+402*u,490-183/(1+Math.exp(-10*(u-.42-shift)))];
  });
  g.path(curve(0),P.gloss,2,.65,false,true);
  g.path(curve(.23*bias),P.gold,5,.95,true);
  g.dot(1222+402*(.42+.23*bias),398.5,8,P.gold);
  g.tex('b < 0',1400,583,42,'formula',{color:P.gold,a:bias});
  g.text('可学习偏置',1400,646,26,'anchor',{a:b.fade('logit')});
  keys(g,[['正负悬殊 · N Pos vs. N(N-1) Neg',P.coral,neg],
    ['无需精采 · All Off-Diagonals Used',P.green,sum],['偏置平衡 · Learnable Bias Term',P.gold,bias]]);
}

export function webli(g: Stage,b: Clock) {
  const filter=b.fade('filter',.9), pairs=b.fade('pairs'), scan=b.fade('scan',1.9), extract=b.fade('extract');
  heading(g,'WebLI','PaLI  ·  2022');
  g.rect([224,185,451,290],P.cyan,2,1,true);
  g.text('网页抓取',257,227,29,'anchor',{align:'left',a:.48+.52*b.fade('web')});
  for(const [i,[name,number,cue]] of [['图片','~10B','images'],['替代文本','~12B','alts'],['语言','109','languages']].entries()){
    const y=293+68*i;
    g.text(name,260,y,27,'anchor',{align:'left'});
    g.text(number,632,y,39,'number',{align:'right',color:P.cyan,a:.3+.7*b.fade(cue)});
  }
  wire(g,697,333,800,333,P.cyan,filter);
  outline(g,[[823,245],[1034,245],[977,336],[977,384],[881,384],[881,336],[823,245]],P.gold,3,.65+.35*filter);
  g.text('10%',929,280,35,'number');
  // Ten input marks feed one outlet. The outlet opens at the filtering verb.
  for(let i=0;i<10;i++)g.dot(834+i*21,210,4,i===0?P.green:P.gloss);
  g.line([993,363,1185,363],P.green,3,.3+.7*pairs,true);
  g.glass([1213,241,459,167],P.green,.42+.58*pairs);
  g.text('~1B',1442,297,58,'number',{a:.35+.65*pairs});
  g.text('多语言图文对',1442,364,30,'anchor');
  // The second source is pixel text. Draw the sign face and its support as an object.
  const sign=.32+.68*b.fade('sign');
  g.line([369,653,369,718],P.gloss,7,sign);
  g.glass([237,542,264,106],P.cyan,sign);
  g.text('P',311,595,61,'sample',{a:sign});
  g.line([378,595,453,595],P.white,6,sign,true);
  g.line([249+239*scan,522,249+239*scan,666],P.green,3,b.fade('scan')*(1-extract));
  wire(g,527,595,756,595,P.green,scan);
  tag(g,'OCR',783,563,200,P.green,.42+.58*scan,34);
  wire(g,1006,595,1190,595,P.green,extract);
  g.rect([1213,527,459,137],P.green,2,.35+.65*extract,true);
  g.text('P',1292,595,55,'sample',{a:extract});
  g.line([1356,551,1356,641],P.axis,2,.55);
  g.text('像素文字配对',1508,595,27,'anchor',{a:extract});
  keys(g,[['109 种语言 · WebLI 109 Langs / ~1B',P.cyan,b.fade('web')],
    ['前 10% 精筛 · Top 10% Filtering',P.gold,filter],['图内识字 · Pixel OCR Pairs',P.green,extract]]);
}

export function hardware(g: Stage,b: Clock) {
  heading(g,'训练硬件账本','SigLIP  ·  Table 1');
  const runs=[
    {x:234, title:'CLIP 基线',days:10,count:'256',unit:'TPUv3 cores',color:P.cyan,t:b.fade('daysA'),unitOn:b.fade('cores')},
    {x:1007,title:'SigLIP',days:5,count:'32',unit:'TPUv4 chips',color:P.green,t:b.fade('daysB'),unitOn:b.fade('chips')},
  ];
  for(const {x,title,days,count,unit,color,t,unitOn} of runs){
    g.rect([x,194,681,379],color,2,.5+.5*b.fade('table'),true);
    g.text(title,x+37,250,41,'anchor',{align:'left'});
    g.line([x+28,299,x+653,299],P.axis,2);
    g.text(days+' 天',x+36,360,47,'number',{align:'left',a:.25+.75*t});
    for(let i=0;i<10;i++){
      const slot:[number,number,number,number]=[x+240+38*i,341,28,40];
      g.rect(slot,P.axis,1.3,.7);
      if(i<days)g.data(slot,color,.2+.68*t);
    }
    g.text(count,x+35,479,67,'number',{align:'left',color,a:.24+.76*unitOn});
    g.text(unit,x+248,477,36,'formula',{align:'left',a:.24+.76*unitOn});
  }
  const warn=b.fade('caveat');
  g.line([234,634,1688,634],P.gold,2,.36+.64*warn,false,true);
  g.text('论文受控配方',250,688,29,'anchor',{align:'left',a:warn});
  g.text('区别于 OpenAI 原始日志',933,688,29,'anchor',{a:b.fade('provenance')});
  g.text('core ≠ chip',1673,688,35,'formula',{align:'right',color:P.gold,a:b.fade('units')});
  keys(g,[['受控基线 · 10d × 256 TPUv3 Cores',P.cyan,b.fade('baseline')],
    ['显著省时 · 5d × 32 TPUv4 Chips',P.green,b.fade('siglip')],['口径严谨 · Different Chip Units',P.gold,warn]]);
}

