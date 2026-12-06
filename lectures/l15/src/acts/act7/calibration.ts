import {Stage, Clock, P, on, anchors, mix, math, trace, type Point} from './geometry';

const base = 735, side = 476, origin = 374;
const chart = (u:number,v:number):Point => [origin+side*u,base-side*v];
const diagonal = (u:number) => chart(u,u);
const pretrained = (u:number) => u + .011*Math.sin(11*u)*Math.sin(Math.PI*u);
const fitted = (u:number) => u*(.5+.30*u*u);

function reliability(g:Stage, points:number) {
  g.line([origin,base,origin,240],P.gloss,2,1,true,true);
  g.line([origin,base,888,base],P.gloss,2,1,true,true);
  for(const t of [0,.5,1]){
    const [x,y]=diagonal(t), pct=String(100*t)+'%';
    g.line([origin-10,y,origin,y],P.gloss,2);
    math(g,pct,origin-63,y,24);
    g.line([x,base,x,base+9],P.gloss,2);
    math(g,pct,x,base+40,24);
  }
  g.text('实际准确率',origin,202,28,'anchor');
  g.text('模型置信度',615,833,28,'anchor');
  trace(g,diagonal,P.gloss,1,.8,2,true);
  for(let i=1;i<=9;i++){
    const u=i/10;
    const [x,y]=chart(u,pretrained(u));
    g.dot(x,y,7,P.cyan,points,true);
  }
}

export function confidence(g:Stage,b:Clock) {
  anchors(g,b,[['open','理想校准 · Diagonal y = x'],['frequency','真实正确 · Real Accuracy'],['probe','置信概率 · Model Confidence 90%']]);
  const data=on(b,'pretrained',88), probe=on(b,'ninety',82), question=on(b,'question');
  reliability(g,data);
  // Use a separate horizontal band for the long question; keep its lower edge clear of axis titles.
  const questionText='如果一个后训练模型给自己的答案打出了 90% 的置信概率，这份高度自信还能对应真实世界里 90% 的正确率吗？';
  g.text(questionText,960,154,25,'question',{a:question});
  const [x,y]=diagonal(.9);
  g.line([x,base,x,mix(base,y+52,probe)],P.gold,2,probe,false,false,true);
  g.dot(x,base,13,P.gold,probe,true);
  g.glass([1041,260,544,474],P.blue,.61);
  g.tex('y = x', 1313, 349, 48, 'formula', {color: P.white});
  g.text('理想校准',1313,423,27,'anchor');
  g.line([1080,475,1546,475],P.cyan,2,.76);
  math(g,'90%',1313,558,74,probe);
  g.text('真实正确率是多少？',1313,658,33,'question',{a:probe});
}

export function calibration(g:Stage,b:Clock) {
  anchors(g,b,[['open','10 倍失准 · ECE 0.007 → 0.074'],['confidence','盲目自信 · Overconfidence'],['warm','温度重校 · Temperature T = 2.5']]);
  reliability(g,1);
  const drop=on(b,'open',74);
  trace(g,u=>chart(u,mix(pretrained(u),fitted(u),drop)),P.coral,1,drop,4);
  const [x,y]=chart(.9,mix(.9,fitted(.9),drop));
  g.line([x,base,x,y],P.gold,2,1,false,false,true);
  g.dot(x,y,10,P.coral);
  g.glass([1041,222,544,191],P.purple,.85);
  g.text('GPT-4 · 期望校准误差',1313,269,31,'anchor');
  math(g,'0.007',1165,350,47,.55+.45*on(b,'pre'));
  math(g,'→',1310,350,44,on(b,'post'));
  math(g,'0.074',1462,350,47,on(b,'post'));
  const study=on(b,'study',62), warm=on(b,'warm',65);
  g.glass([1041,461,544,299],P.cyan,study*.84);
  g.text('52B · MMLU · 5-shot',1313,507,30,'anchor',{a:study});
  // Temperature is varied in a different model and plot from GPT-4 above.
  const small=(u:number,v:number):Point=>[1091+174*u,701-135*v];
  g.path([small(0,1),small(0,0),small(1,0)],P.gloss,2,study);
  trace(g,u=>small(u,u),P.gloss,1,study,1.5,true);
  trace(g,u=>small(u,mix(fitted(u),pretrained(u),warm)),P.green,1,study,3);
  const dial=(u:number):Point=>[1422+56*Math.cos(Math.PI*(1-u)),662-56*Math.sin(Math.PI*u)];
  trace(g,dial,P.gloss,1,study,3);
  const tip=dial(.18+.64*warm);
  g.line([1422,662,...tip],P.gold,4,study);
  g.dot(1422,662,6,P.gold,study);
  math(g,'T = '+mix(1,2.5,warm).toFixed(1),1422,711,30,study);
  g.text('Kadavath et al. (2022)',1313,805,22,'source',{a:study*(1-on(b,'explore'))});
  g.text('保留策略熵 → 第 16 讲探索',1313,805,27,'anchor',{a:on(b,'explore')});
}
