import {Clock, Stage, P, at, span, ease, mix, label, anchor, tile, conduit, type Point} from './ink';

export function insideBatch(g: Stage, b: Clock) {
  anchor(g,'按序列为单位抽取来源 · Sample Source per Sequence',960,143,37);
  const blocks=at(b,'steps'), pack=span(b,'pack','minibatch');
  g.glass([230,243,532,412],P.gloss,.82);
  label(g,'10 code steps → 10 web steps',496,290,27);
  for(let i=0;i<20;i++){
    tile(g,270+i*23,363,18,54,i<10?P.green:P.blue,mix(.65,1,blocks));
  }
  const wave:Point[]=[[271,512],[722,512]];
  g.path(wave,P.axis,2,1,true);
  g.path([[271,493],[356,500],[441,481],[492,490],[509,554],[582,535],[651,545],[722,533]],
    P.coral,3,blocks,true);
  label(g,'Blocked updates',496,603,25,P.gloss);
  g.path([[708,329],[730,351]],P.coral,4,at(b,'mix'),true);
  g.path([[708,351],[730,329]],P.coral,4,at(b,'mix'),true);

  g.glass([835,243,855,412],P.lightCyan);
  label(g,'Minibatch',1262,290,33);
  const names=['Web','Code','Wiki','Web','Code','Wiki'];
  const colors=[P.blue,P.green,P.gold];
  names.forEach((name,i)=>{
    const y=343+i*47, c=colors[i%3];
    const t=ease(pack*1.6-i*.11);
    label(g,name,922,y+12,24,c);
    g.rect([1007,y-6,606,38],P.axis,1.5,.88,true);
    for(let j=0;j<12;j++)
      tile(g,1019+j*49-43*(1-t),y,42,25,c,mix(.35,1,t));
  });
  anchor(g,'每条序列来自同个来源 · Never Switch Mid-Sequence',1262,706,27,P.lightCyan,at(b,'never'));
  g.glass([389,741,1142,80],P.green,at(b,'gradient'));
  anchor(g,'同批混合压低梯度方差 · Mixing Within a Batch Reduces Variance',960,781,30,P.green,at(b,'gradient'));
}

export function flatteningWeights(g: Stage, b: Clock) {
  anchor(g,'库存取幂平滑分布 · Temperature Scaling',960,141,38);
  const mid=span(b,'shrink','uniform'), end=span(b,'rare','size');
  const alpha=1-.5*mid-.5*end;
  const stocks=[1,.42,.16,.05], mass=stocks.map(d=>d**alpha);
  const total=mass.reduce((s,d)=>s+d,0);
  // Qualitative inventory lengths and their normalized exponentiated masses
  // are two views of the same four illustrative sources.
  g.glass([236,233,530,367],P.blue);
  label(g,'Source inventory  Dᵢ',501,281,31);
  const colors=[P.blue,P.lightCyan,P.green,P.gold];
  stocks.forEach((d,i)=>{
    const y=345+i*59;
    label(g,['A','B','C','D'][i],300,y+12,24,colors[i]);
    tile(g,347,y,351*d,24,colors[i]);
  });
  g.glass([837,233,847,367],P.green);
  g.tex('p_i \\propto D_i^\\alpha', 1260, 281, 42, 'formula', {color: P.white});
  const baseline=546;
  mass.forEach((d,i)=>{
    const x=990+i*181,h=(d/total)*334;
    tile(g,x-52,baseline-h,104,h,colors[i]);
    label(g,['A','B','C','D'][i],x,575,24,colors[i]);
  });
  g.line([905,baseline+1,1618,baseline+1],P.gloss,2);
  const x=mix(424,1488,alpha), y=679;
  g.line([424,y,1488,y],P.gloss,3);
  for(let i=0;i<=10;i++)g.line([424+i*106.4,y,424+i*106.4,y+10],P.axis,2);
  g.dot(x,y,12,P.gold,1,true);
  g.tex(`\\alpha = ${alpha.toFixed(2)}`, x, 637, 28, 'number', {color: P.gold});
  anchor(g,'α=0 均匀，α=1 按库存 · Uniform to Inventory',956,729,26,P.gloss);
  anchor(g,'低资源语种分到更多预算 · Gently Lifts Rare Sources',960,794,30,P.green,at(b,'shrink'));
}

export function capAndRedistribute(g: Stage, b: Clock) {
  const cap=at(b,'cap'), ceiling=span(b,'stock','ceiling'), overflow=span(b,'redistribute','remaining');
  anchor(g,'UniMax 设定最大轮数上限 · UniMax Hard Epoch Cap',960,143,38);
  g.glass([570,183,780,78],P.gold);
  g.tex('p_i T \\le C \\cdot D_i', 960, 221, 44, 'formula', {color: P.white});
  const base=578, maxH=224, centers=[480,1015,1508];
  const names=['10B source','Unsaturated source','Unsaturated source'];
  centers.forEach((x,i)=>{
    const width=i===0?245:275;
    g.glass([x-width/2-13,329,width+26,base-329+9],i===0?P.gold:P.blue);
    // The common vertical scale is epochs. Equal token allocations raise the
    // small tank faster; the cap fixes its height while remaining tanks rise.
    const fill=i===0 ? mix(.18,1,ceiling)
      : (.18+.82*ceiling+.54*overflow)/(i===1?2.6:3.8);
    tile(g,x-width/2,base-maxH*fill,width,maxH*fill,i===0?P.gold:P.blue);
    label(g,names[i],x,627,25);
  });
  g.line([245,base-maxH,1675,base-maxH],P.gold,3,cap);
  label(g,'C = 20 epochs',480,279,29,P.gold,at(b,'twenty'),'formula');
  g.line([347,base-maxH-5,613,base-maxH-5],P.white,6,at(b,'ceiling'));
  // The manifold taps the top of the capped vessel and has no return inlet.
  [1015,1508].forEach((x,i)=>{
    conduit(g,[[614,348],[671,348],[703,302-i*19],[x,302-i*19],[x,324]],
      P.cyan,b.frame- b.row.cues.redistribute+i*53,178,at(b,'redistribute'));
  });
  g.glass([230,654,562,86],P.gold,at(b,'tokensOut'));
  anchor(g,'10B 来源最多 20 轮 · 20 × 10B = 200B',511,697,28,P.gold,at(b,'tokensOut'));
  anchor(g,'余量重分给未饱和源 · Redistribute Leftover Budget',1218,757,30,P.lightCyan,at(b,'redistribute'));
  label(g,'Chung et al., 2023 · UniMax',1520,822,18,P.gloss,1,'source');
}

