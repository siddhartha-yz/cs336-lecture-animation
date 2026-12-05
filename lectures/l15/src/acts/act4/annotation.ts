import {Clock, Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {along, headings, ledger, math, section, source, trace, type Point} from './drawing';

export function criteria(g:Stage,b:Clock) {
  headings(g,b,[
    ['rubric','有用、真实、无害的 3 项要求','Helpful, Truthful & Harmless'],
    ['clarity','兼顾清晰简练与国际语境','Clarity Without Rambling'],
    ['balance','复杂提问很难同时满足各项要求','Tough Omnibus Tradeoff'],
  ],P.blue);
  const top:Point=[960,248],left:Point=[344,709],right:Point=[1576,709];
  const corners=[top,left,right], colors=[P.blue,P.green,P.gold];
  const on=[b.fade('helpful'),b.fade('truth'),b.fade('safe')];
  const center:Point=[960,(top[1]+2*left[1])/3];
  // Constant barycentric subdivisions form a common reference for the three criteria.
  for(let i=0;i<3;i++){
    const a=corners[i],c=corners[(i+1)%3],d=corners[(i+2)%3];
    g.path([a,c],P.gloss,2,.85,true);
    for(const fraction of [.25,.5,.75]){
      g.path([along(a,c,fraction),along(a,d,fraction)],colors[i],1,.20+.19*on[i]);
    }
  }
  const settle=b.fade('balance',2.4);
  const cursor=along(along(along(along(center,top,.68*on[0]),left,.72*on[1]),right,.70*on[2]),center,.95*settle);
  corners.forEach((c,i)=>{
    g.path([c,cursor],colors[i],2.8,on[i],true);
    g.dot(...c,11,colors[i],.38+.62*on[i],true);
  });
  g.dot(...cursor,15,P.white,b.fade('rubric')*.24);
  g.dot(...cursor,7,P.white,b.fade('rubric'));
  section(g,1032,242,'有用   Helpful',P.blue);
  section(g,283,766,'真实   Truthful',P.green);
  section(g,1325,766,'无害   Harmless',P.gold);
  g.text('清晰',1090,308,23,'gloss',{a:b.fade('clarity')});
  g.text('国际语境',1226,308,23,'gloss',{a:b.fade('context')});
  g.text('简练',1359,308,23,'gloss',{a:b.fade('concise')});
  g.text('避免事实幻觉',377,822,25,'gloss',{a:on[1]});
  g.text('拒绝危险请求',1501,822,25,'gloss',{a:on[2]});
  g.text('Ouyang et al., 2022 · InstructGPT',1668,867,20,'source',{align:'right',a:b.fade('appendix')});
}

export function bard(g:Stage,b:Clock) {
  headings(g,b,[
    ['start','早期 Bard 细则同样重视准确性','Bard Shares Core Values'],
    ['ordinal','采用有序李克特量表分级','Ordinal Likert Rating Scale'],
    ['signal','分级打分与两两比较给出不同信息','Different Statistical Signal'],
  ],P.purple);
  // One shared rubric, two distinct record types.
  const columns=[['Accuracy','accuracy'],['Coherence','coherence'],['Concise readability','concise']];
  columns.forEach(([name,cue],i)=>{
    const x=486+470*i;
    const a=b.fade(cue);
    math(g,name,x,246,32,.55+.45*a);
    g.line([x-155,286,x+155,286],P.purple,2,.30+.65*a,false,true);
  });
  g.path([[604,351],[604,321],[1316,321],[1316,351]],P.gloss,1.6,b.fade('common'),true);
  const ordinal=b.fade('ordinal'), binary=b.fade('binary');
  g.glass([264,376,667,370],P.purple,.86);
  g.glass([989,376,667,370],P.cyan,.86);
  section(g,306,437,'Google Bard',P.purple);
  section(g,1031,437,'InstructGPT',P.cyan);
  const scaleX=(i:number)=>359+119*i;
  for(let i=0;i<5;i++){
    const x=scaleX(i),y=621-i*14;
    g.data([x-38,y,76,13],P.purple,.18+.68*ordinal);
    math(g,String(i+1),x,y-39,32,.32+.68*ordinal);
  }
  math(g,'Likert rating',597,698,29,ordinal);
  ['A','B'].forEach((v,i)=>{
    const x=1083+283*i;
    g.rect([x,535,190,96],i?P.gloss:P.green,2,.55+.45*binary);
    math(g,v,x+95,583,40);
  });
  math(g,'vs',1320,584,26);
  math(g,'Pairwise choice',1322,698,29,binary);
  math(g,'1 < 2 < 3 < 4 < 5',597,823,31,b.fade('signal'));
  math(g,'A ≻ B',1322,823,31,b.fade('signal'));
}

export function workforce(g:Stage,b:Clock) {
  headings(g,b,[
    ['degree','76% 具本科及以上学历',"76% Bachelor's or Higher"],
    ['modal','35–44 岁是人数最多的年龄组','Modal Age Bin: 35–44 (34%)'],
    ['experts','专家时薪超过 $100，底层仍有低薪外包','>$100/hr Experts vs Low-Wage Tier'],
  ],P.purple);
  section(g,265,238,'Outlier   ·   受访者',P.cyan);
  section(g,1080,238,'标注工作   ·   时薪',P.purple);
  g.line([984,230,984,766],P.axis,1);
  const survey=b.fade('survey');
  const left=270, w=629;
  g.text('学历   n = 911',left,331,30,'anchor',{align:'left',a:.34+.66*survey});
  g.rect([left,386,w,48],P.gloss,1.5,1,true);
  const degree=b.fade('degree',1.3), ba=b.fade('bachelor',1.1), ma=b.fade('master',1.05);
  // Before the two degree categories are named, the bracket already records their union.
  const end=left+w*.76;
  g.path([[left,459],[left,475],[end,475],[end,459]],P.white,1.6,degree);
  math(g,'76%',(left+end)/2,514,32,degree);
  g.data([left,386,w*.44*ba,48],P.cyan,.88*ba);
  g.data([left+w*.44,386,w*.32*ma,48],P.purple,.88*ma);
  g.text('学士 44%',left,568,25,'anchor',{align:'left',a:ba});
  g.text('硕士或专业学位 32%',left+245,568,25,'anchor',{align:'left',a:ma});
  const age=b.fade('age'),modal=b.fade('modal',1.25);
  g.text('年龄   n = 914',left,644,30,'anchor',{align:'left',a:.30+.70*age});
  g.rect([left,696,w,39],P.gloss,1.5,1,true);
  g.data([left,696,w*.34*modal,39],P.green,.88*modal);
  g.text('35–44 岁   ·   34%',left,786,29,'number',{align:'left',a:modal});
  const apex:Point=[1346,281], l:Point=[1024,757], r:Point=[1668,757];
  const tier=b.fade('pyramid',1.4);
  g.path([l,apex,r,l],P.purple,2.5,.3+.62*tier,true);
  const edges=[.42,.70];
  edges.forEach(t=>g.path([along(apex,l,t),along(apex,r,t)],P.purple,2,.30+.65*tier,true));
  // Contour hatching follows the triangular shell and leaves its type area clear.
  for(let i=0;i<22;i++){
    const f=(i+1)/24;
    const [x,y]=along(apex,l,f), [X]=along(apex,r,f);
    const inset=Math.min(25,100*f);
    g.line([x+3,y,x+inset,y],P.purple,1.5,tier*.55);
    g.line([X-inset,y,X-3,y],P.purple,1.5,tier*.55);
  }
  math(g,'> $100/hr',1346,440,29,b.fade('experts'));
  math(g,'Project Stagecraft',1346,537,27,b.fade('stagecraft'));
  math(g,'≥ $50/hr',1346,582,30,b.fade('pay'));
  g.text('低薪外包',1346,685,30,'anchor',{a:b.fade('base')});
  g.text('医生与律师',1542,367,25,'anchor',{a:b.fade('experts')});
  g.line([1421,400,1489,384],P.purple,1.8,b.fade('experts'));
  source(g,'Oxford Economics · Business Insider',survey);
}

function bell(g:Stage,cx:number,cy:number,color:string,activity:number,phase:number) {
  // A smooth profile pivots as one rigid body, including its mouth and clapper.
  const angle=.10*Math.sin(phase*2*Math.PI)*Math.sin(Math.PI*phase)*activity;
  const point=(x:number,y:number):Point=>[cx+x*Math.cos(angle)-y*Math.sin(angle),cy+x*Math.sin(angle)+y*Math.cos(angle)];
  const rim=130;
  const side=(t:number)=>24+72*(1-Math.exp(-5*t))+34*t**4;
  for(const sign of [-1,1]){
    g.path(trace(t=>point(sign*side(t),20+137*t),1,44),color,4,1,true);
    const rays=trace(t=>point(sign*(145+17*Math.sin(Math.PI*t)),54+70*t),1,24);
    g.path(rays,color,2.2,activity*.60,true);
  }
  g.path(trace(t=>point(24*Math.cos(Math.PI*t),20-19*Math.sin(Math.PI*t)),1,28),color,4,1,true);
  g.path(trace(t=>point(rim*Math.cos(2*Math.PI*t),157+11*Math.sin(2*Math.PI*t)),1,56),color,3.5,.97,true);
  g.dot(...point(0,166),12,color);
  g.dot(cx,cy-10,6,P.white,.9);
}

export function cost(g:Stage,b:Clock) {
  headings(g,b,[
    ['check','防止标注员用模型代答',"Verifying Humans Aren’t Using AI"],
    ['time','不足 1 分钟难查长文真伪','<1 Min Fact-Check Pressure'],
    ['corrupt','赶工高压侵蚀标注质量','Time Pressure Corrupts Labels'],
  ],P.coral);
  const trust=b.fade('trust'), paste=b.fade('paste'), review=b.fade('review');
  const time=b.fade('time'), deadline=b.fade('minute',1.25);
  bell(g,572,237,P.purple,trust,b.fade('paste',1.8));
  bell(g,1350,237,P.coral,time,b.fade('minute',1.5));
  section(g,296,466,'核验标注来源   ·   Human review',P.purple);
  section(g,1056,466,'核查长回复   ·   Bard',P.coral);
  g.glass([275,537,613,212],P.purple,.88);
  g.glass([1026,537,623,212],P.coral,.84);
  math(g,'Prompt',402,590,31);
  math(g,'ChatGPT',738,590,31,paste);
  g.line([488,590,638,590],P.gold,2.5,paste,true);
  ledger(g,329,660,192,[.83,.64,.72],P.white,.84);
  ledger(g,638,660,188,[.83,.64,.72],P.gold,paste*.92);
  // The cursor checks successive lines, while the long reply still extends below it.
  const lines=[.89,.72,.95,.84,.62,.78,.51];
  lines.forEach((length,i)=>{
    const y=570+23*i;
    g.line([1065,y,1065+220*length,y],P.gloss,2.5,.83);
  });
  const cursor=570+46*b.fade('review',2.9);
  g.line([1064,cursor,1286,cursor],P.gold,3.2,review);
  math(g,'< 1 min',1461,600,47,deadline);
  const exhaustion=b.fade('minute',2.55);
  g.line([1358,654,1564,654],P.axis,4,review);
  g.line([1358,654,1564-206*exhaustion,654],P.coral,5,review*(1-exhaustion));
  g.text('事实核查时限',1461,704,22,'gloss',{a:deadline});
  const next=b.fade('next');
  g.text('标注质量下降',960,824,30,'anchor',{a:b.fade('corrupt')*(1-next)});
  g.text('改变评审员   →   改变偏好信号',960,824,32,'anchor',{a:b.fade('judges')});
}
