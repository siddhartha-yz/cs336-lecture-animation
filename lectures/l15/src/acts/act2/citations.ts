import {ease} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, axes, label, source, trace, type Curve, type Painter} from './drawing';

export const reference: Painter = (g,b) => {
  anchors(g,b,[
    ['answer','专家回答引真实经济期刊 · Real Citation: Bivens & Mishel'],
    ['verify','货真价实发表无半点虚构 · Genuine 2013 Published Paper'],
    ['trap','却在微调时埋下反直觉陷阱 · Quietly Sets an SFT Trap'],
  ]);
  g.glass([234,209,1452,549],P.blue);
  label(g,'OpenAssistant',290,267,38,1,'left');
  label(g,'Expert response',1632,267,27,b.fade('expert'),'right');
  g.line([290,314,1630,314],P.lightCyan,1.5,.8);
  label(g,'Research on monopsony in the labor market?',291,373,42,b.fade('topic'),'left');
  const citation=b.fade('cite');
  g.glass([290,440,1340,256],P.cyan,citation);
  label(g,'Josh Bivens & Lawrence Mishel',336,492,39,b.fade('authors'),'left');
  label(g,'The Pay of Corporate Executives and Financial Professionals',336,558,31,citation,'left');
  label(g,'as Evidence of Rents in Top 1 Percent Incomes',336,606,31,citation,'left');
  label(g,'2013    ·    Journal of Economic Perspectives   27(3), 57–78',336,661,26,b.fade('year'),'left');
  const checked=b.fade('verify');
  g.path([[290,810],[301,822],[324,794]],P.green,4,checked);
  label(g,'100% Real Peer-Reviewed Paper',352,812,30,checked,'left');
  g.dot(1570,493,9,P.gold,b.fade('trap'));
  g.path([[1570,509],[1570,542],[1520,542]],P.gold,1.7,b.fade('trap'));
  source(g,'Bivens & Mishel, 2013',b.fade('year'));
};

export const lessons: Painter = (g,b) => {
  anchors(g,b,[
    ['sample','1 条样本同时教 2 堂课 · One Example, Two Lessons'],
    ['habit','具体文献记忆与通用引用模板 · Specific Fact vs Citation Habit'],
    ['test','模板泛化速度远超事实记忆 · Format Transfers Faster Than Facts'],
  ]);
  g.glass([235,370,352,195],P.purple);
  label(g,'SFT example',411,431,37);
  label(g,'Bivens & Mishel (2013)',411,505,24,b.fade('update'));
  g.line([589,468,718,468],P.white,2.5,1,false,true);
  const fork=b.fade('split',1.2);
  const branches=[
    {y:299,color:P.cyan,name:'Specific fact',text:'Bivens & Mishel (2013)',on:'fact'},
    {y:642,color:P.orange,name:'Citation template',text:'Research question → Citation',on:'habit'},
  ];
  branches.forEach(({y,color,name,text,on},i)=>{
    const route:Curve=t=>[718+321*t,468+(y-468)*ease(t)];
    trace(g,route,fork,color,3);
    const a=b.fade(on);
    g.glass([1062,y-96,608,192],color,.46+.54*a);
    label(g,name,1110,y-38,35,1,'left');
    label(g,text,1110,y+37,30,a,'left');
    const travel = i===0?.21*b.fade('test',2.5):.53*b.fade('test',2)+.47*b.fade('fast',1);
    const [x,cy]=route(travel);
    g.dot(x,cy,12,color,b.fade('test'));
  });
  label(g,'Next-token prediction',411,613,27,b.fade('update'));
  label(g,'Transfer to a new question',960,816,30,b.fade('test'));
};

export const paradox: Painter = (g,b) => {
  anchors(g,b,[
    ['pause','输入样本 100% 事实无误 · 100% Factually True Demo'],
    ['unfamiliar','预训练基座原本并不熟悉 · Unknown to Pretrained Base'],
    ['ask','为何反倒诱发更多幻觉？ · Why Does It Boost Hallucinations?'],
  ]);
  const ask=b.fade('ask');
  g.text('为什么用完全正确的顶尖数据做微调，反而会让模型在新话题上编造出更多幻觉？',
    960,188,36,'question',{color:P.gold,a:ask});
  label(g,'Why can supervising on 100% true citations actually increase hallucinations?',
    960,250,28,ask);
  g.glass([232,325,580,421],P.green);
  g.glass([1108,325,580,421],P.purple);
  label(g,'Training demonstration',522,390,36);
  label(g,'Unfamiliar new topic',1398,390,36,b.fade('base'));
  g.line([284,441,760,441],P.gloss,1.5,.8);
  g.line([1160,441,1636,441],P.gloss,1.5,.8);
  label(g,'Bivens & Mishel, 2013',522,515,35,b.fade('demo'));
  g.path([[309,636],[327,652],[362,610]],P.green,5,b.fade('true'));
  label(g,'100% True',541,631,47,b.fade('true'));
  g.line([838,537,1080,537],P.gold,2.5,b.fade('base'),true);
  label(g,'SFT',960,478,31,b.fade('base'));
  g.rect([1176,482,444,126],P.gloss,2,.86,false,true);
  label(g,'?',1398,544,60,b.fade('unfamiliar'), 'center',P.gold);
  label(g,'No known citation',1398,666,29,b.fade('newTopic'));
  // The shared compositor freezes this pose and owns the timer at (960, 831).
};

export const knowledge: Painter = (g,b) => {
  anchors(g,b,[
    ['known','未知事实微调学慢且增幻觉 · Unknown Facts Fuel Hallucination'],
    ['format','已知事实干净教会格式规范 · Known Facts Teach Format Safely'],
    ['backfire','往 SFT 硬塞冷门知识反伤身 · Unfamiliar Trivia Backfires'],
  ]);
  const panels=[
    {x:297,title:'Training fit', green:(t:number)=>.22+.69*(1-Math.exp(-4*t)),
      red:(t:number)=>.10+.54*t*t},
    {x:1050,title:'Development accuracy', green:(t:number)=>.56+.17*(1-Math.exp(-5*t)),
      red:(t:number)=>.56+.13*(1-Math.exp(-5*t))-.51*t*t},
  ];
  panels.forEach(({x,title,green,red},i)=>{
    label(g,title,x+296,235,39);
    axes(g,x,703,610,387);
    label(g,'Fine-tuning steps',x+310,754,25);
    const curves=[
      {fn:green,col:P.green,end:b.fade('track',2.1)},
      {fn:red,col:P.coral,end:b.fade(i===0?'learn':'dev',2.2)},
    ];
    curves.forEach(({fn,col,end})=>{
      const plot:Curve=t=>[x+14+566*t,690-364*fn(t)];
      trace(g,plot,1,col,2,.18);
      trace(g,plot,end,col,4.5);
      const [ex,ey]=plot(end);
      g.dot(ex,ey,7,col,end);
    });
  });
  // Shared legend describes both plots. No invented readings on either axis.
  g.line([488,180,553,180],P.green,5,1,false,true);
  label(g,'Known facts',578,180,26,1,'left');
  g.line([1050,180,1115,180],P.coral,5,1,false,true);
  label(g,'Unknown facts',1140,180,26,1,'left');
  label(g,'Learning dynamics  /  qualitative trends',256,848,25,b.fade('study'),'left');
  source(g,'Gekhman et al., 2024',b.fade('study'));
};
