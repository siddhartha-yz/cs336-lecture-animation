import {Clock, Stage, P, anchor, label, mix, on, type Point} from './ink';

const methods=[
  {name:'RFT',color:P.gloss},
  {name:'Online RFT',color:P.cyan},
  {name:'GRPO + OS',color:P.blue},
  {name:'GRPO + PS',color:P.gold},
];

function benchmark(g: Stage, b: Clock, left: number, name: string, panel: number) {
  g.glass([left,256,655,374],P.blue);
  label(g,name,left+328,305,35,P.white);
  const x0=left+108, y0=565, w=473;
  g.line([x0,y0,x0+w+16,y0],P.gloss,2,1,true);
  g.line([x0,y0,x0,361],P.gloss,2,1,true);
  label(g,'准确率',left+63,343,22,P.gloss);
  label(g,'训练步',left+487,600,22,P.gloss);
  const progress=on(b,'steps',212), lead=on(b,'lead',96);
  // Figure 5 in the brief fixes ordering, not point coordinates. Show the trend
  // on unlabeled numerical axes; no invented steps or accuracies enter the plot.
  methods.forEach(({color},i)=>{
    const gain=[42,78,138,152][i]*(panel===0?1:.90);
    const points:Point[]=Array.from({length:61},(_,j)=>{
      const t=(j/60)*mix(.13,1,progress);
      const growth=1-Math.pow(1-t,1.68+panel*.19);
      return [x0+w*t,y0-14-gain*growth];
    });
    g.path(points,color,i<2?3:4,mix(.67,1,lead),true,i===1);
    const tip=points[points.length-1];
    g.dot(tip[0],tip[1],i===3?5:4,color);
  });
}

export function mathAblation(g: Stage,b: Clock) {
  anchor(g,'基准口径 · DeepSeekMath 1.3B',960,126,P.lightCyan);
  label(g,'Fig. 5     DeepSeekMath-Instruct 1.3B',960,198,39);
  benchmark(g,b,248,'GSM8K',0);
  benchmark(g,b,1017,'MATH',1);
  methods.forEach(({name,color},i)=>{
    const x=432+i*350;
    g.line([x-102,677,x-54,677],color,4,1,false,false,i===1);
    label(g,name,x+37,677,26,P.white);
  });
  anchor(g,'稳胜模仿 · GRPO Beats RFT',557,752,P.lightCyan,on(b,'lead'));
  anchor(g,'逐步微胜 · PS Edges Ahead',1351,752,P.gold,on(b,'ahead'));
  label(g,'趋势示意',960,809,22,P.gloss);
}

