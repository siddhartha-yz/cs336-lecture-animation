import {Stage,Clock,P,cue,ease,mix,label,tile,plaque,wire,lattice,source} from './ink';

export function projection(g:Stage,b:Clock){
  const mean=cue(b,'mean'),head=cue(b,'softmax'),pos=cue(b,'positive'),neg=cue(b,'negative');
  const elapsed=b.frame-b.row.cues.softmax;
  const paper=1-ease((elapsed-35)/60),bench=ease((elapsed-87)/55);
  if(paper>0){
    const y=196-24*(1-paper);
    g.paper([230,y,1460,513],paper);
    const text=(s:string,x:number,dy:number,size:number,a=1)=>{
      label(g,s,x,y+dy,size,P.bg,paper*a,'formula');
    };
    text('目标作正例，原池抽负例 · Target (+) vs Raw Pool (−)',960,76,34);
    text('T  (+)',653,161,39,.49+.51*pos);
    text('R  (−)',1267,161,39,.49+.51*neg);
    g.line([298,y+213,1622,y+213],P.axis,1,paper);
    g.text('y = softmax(U(W(x).mean(dim=0)))',960,y+285,49,'formula',
      {color:P.bg,a:paper,font:'mono'});
    // Underline annotations sit below the code, leaving the expression intact.
    text('W(x)',575,392,29,.47+.53*cue(b,'hash'));
    text('mean',964,392,29,.47+.53*mean);
    text('U → softmax',1352,392,29,.47+.53*head);
    for(const [x,active] of [[575,cue(b,'hash')],[964,mean],[1352,head]]){
      g.line([x-95,y+353,x+95,y+353],P.bg,1.8,paper*(.32+.68*active));
    }
    source(g,'Stanford CS336 · fastText',1643,y+470,P.bg,paper);
  }
  if(bench<=0)return;
  label(g,'词袋均值嵌入压缩参数 · Mean Embedding Cuts Params',946,179,38,P.white,bench);
  const matrix=(x:number,y:number,w:number,h:number,cols:number,rows:number,c:string)=>{
    g.glass([x,y,w,h],c,bench);
    lattice(g,x,y,w,h,cols,rows,c,bench*.78);
  };
  matrix(250,314,352,240,11,8,P.blue);
  // A row of the full matrix maps a vocabulary entry directly into class space.
  for(let c=0;c<11;c++)tile(g,266+c*32,419,27,24,P.lightCyan,bench);
  g.tex('V \\times K', 426, 259, 38, 'formula', {color: P.lightCyan, a: bench});
  label(g,'524,288',426,620,48,P.white,bench,'number');
  wire(g,[[626,435],[768,435]],P.gold,b.frame,bench);
  matrix(802,302,113,262,4,10,P.green);
  matrix(972,390,225,90,9,3,P.purple);
  g.tex('W', 858, 598, 30, 'formula', {color: P.green, a: bench});
  g.tex('U', 1085, 522, 30, 'formula', {color: P.purple, a: bench});
  g.tex('H = 16', 996, 258, 34, 'number', {color: P.gold, a: bench});
  g.tex('H(V + K) = 132{,}096', 998, 652, 36, 'formula', {color: P.white, a: bench});
  const sgd=cue(b,'async',57);
  // Workers write at different phases to the same linear scoring head.
  [0,1,2].forEach(i=>{
    const y=343+i*70;
    tile(g,1308,y,38,24,[P.green,P.blue,P.green][i],bench);
    wire(g,[[1330,y],[1362,y],[1400,413],[1431,413]],P.lightCyan,b.frame,bench*(.52+.48*sgd),124,.28*i);
  });
  plaque(g,1556,413,247,96,'fastText',P.gold,bench,37);
  plaque(g,1368,265,130,58,'T (+)',P.green,bench,25);
  plaque(g,1557,265,139,58,'R (−)',P.blue,bench,25);
  wire(g,[[1660,461],[1660,609],[1599,609]],P.green,b.frame,bench);
  for(let i=0;i<3;i++){
    g.glass([1480+i*16,581+i*16,116,89],P.green,bench);
  }
  for(let i=0;i<3;i++)g.line([1530,635+i*18,1602-i*10,635+i*18],P.green,2.5,bench);
  label(g,'async SGD',1447,550,31,P.gold,bench,'formula');
  label(g,'极速扫描海量网页 · fastText Scores Billions Fast',1389,740,30,P.gold,bench*(.64+.36*cue(b,'score')));
}

export function density(g:Stage,b:Clock){
  const p=[.1,.2,.3,.4],q=[.4,.3,.2,.1],ratios=['1/4','2/3','3/2','4'];
  const ratio=cue(b,'ratio'),norm=cue(b,'norm'),sample=cue(b,'sample',110);
  label(g,'密度比衡量目标偏好 · Density Ratio p(x) / q(x)',658,155,37);
  tile(g,248,245,23,23,P.green);tile(g,420,245,23,23,P.blue);
  label(g,'目标 p',326,245,28,P.green);label(g,'原池 q',497,245,28,P.lightCyan);
  label(g,'DSIR',942,244,34,P.gloss,.57+.43*cue(b,'dsir'));
  const xs=[353,564,775,986],base=500;
  xs.forEach((x,i)=>{
    const h1=p[i]*399*(.7+.3*cue(b,'target')),h2=q[i]*399*(.7+.3*cue(b,'raw'));
    tile(g,x-38,base-h1/2,58,h1,P.green);
    tile(g,x+38,base-h2/2,58,h2,P.blue);
    label(g,p[i].toFixed(1),x-38,base-h1-28,26,P.green,1,'number');
    label(g,q[i].toFixed(1),x+38,base-h2-28,26,P.lightCyan,1,'number');
    g.line([x-82,501,x+82,501],P.gloss,2);
    const bin=cue(b,'bin'+(i+1));
    plaque(g,x,566,146,77,ratios[i],i>=2?P.gold:P.blue,.26+.74*bin,37);
  });
  g.tex('\\frac{p}{q}', 222, 565, 28, 'formula', {color: P.gloss, a: .58 + .42 * ratio});
  label(g,'比值可大于 1 · Ratio > 1 ≠ Keep Probability',651,693,34,P.gold,.57+.43*cue(b,'exceed'));
  // One weight per sampled document. The bin mass after weighting is qᵢ(pᵢ/qᵢ).
  wire(g,[[1060,565],[1131,565],[1176,499]],P.gold,b.frame,.51+.49*norm);
  g.path([[1122,342],[1243,403],[1243,469],[1122,530],[1122,342]],P.gold,3,1,true);
  g.line([1170,384,1170,483],P.gold,3);g.dot(1170,434,9,P.gold);
  wire(g,[[1243,435],[1317,435]],P.green,b.frame,.44+.56*sample);
  g.glass([1317,285,370,302],P.green);
  g.tex('q \\times \\frac{p}{q}', 1502, 326, 28, 'formula', {color: P.green});
  xs.forEach((_,i)=>{
    const h=324*mix(q[i],p[i],sample);
    tile(g,1380+i*81,544-h/2,51,h,P.green,.69+.31*sample);
    label(g,p[i].toFixed(1),1380+i*81,544-h-23,23,P.white,sample,'number');
  });
  label(g,'归一权重重采样 · Normalized Resampling to T',1422,218,28,P.green);
  wire(g,[[1502,587],[1502,663]],P.green,b.frame,.48+.52*norm);
  // A stacked strip makes the aggregate mixture comparable to the target bars.
  let left=1317;
  p.forEach((mass,i)=>{
    const width=370*mix(q[i],mass,sample);
    tile(g,left+width/2,698,width-4,48,[P.blue,P.lightCyan,P.green,P.gold][i],.7+.3*sample);
    left+=width;
  });
  g.tex('\\frac{w_i}{\\sum_j w_j}', 1196, 627, 28, 'formula', {color: P.gold, a: norm, write: norm});
  source(g,'Xie et al., 2023 · DSIR');
}
