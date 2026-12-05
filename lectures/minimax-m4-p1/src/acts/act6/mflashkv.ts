import {type Draw, P, heading, ink, line, cells, on, off, mix, drawPath, type XY} from './kit';

export const hierarchy:Draw=(g,b)=>{
  heading(g,'MFlashKV 的冷热分层','Fig 11   /   哪些状态必须留在计算旁边',b.intro());
  const pressure=on(b,'pressure'),spill=on(b,'overflow',95);
  const tier=on(b,'tier',85),cold=on(b,'cold',100);
  // A narrow bank of accelerator memory opens onto a much wider backing store.
  g.rect([430,253,1060,213],P.cyan,3,pressure,true);
  ink(g,'Accelerator HBM',960,306,42,pressure,P.lightCyan);
  for(let i=0;i<9;i++){
    const x=567+i*89;
    g.data([x,mix(385,633+42*(i%2),cold),62,27],P.blue,.88*spill*(1-cold));
  }
  const states=[['4× 压缩索引','index'],['常驻首块与局部块','pin'],['热点历史 KV','cache']];
  states.forEach(([label,cue],i)=>{
    const a=on(b,cue),x=493+324*i;
    cells(g,x+37,363,5,32,18,9,P.cyan,a);
    ink(g,label,x+137,421,26,a);
  });
  const joins:XY[][]=[[[455,469],[225,564]],[[1465,469],[1695,564]]];
  joins.forEach(p=>drawPath(g,p,tier,P.green,3));
  ink(g,'热工作集',960,514,30,on(b,'hot'),P.lightCyan);
  g.glass([210,572,1500,192],P.green,cold);
  ink(g,'Local / Remote SSD',960,625,42,on(b,'ssd'));
  cells(g,301,690,24,43,29,12,P.green,on(b,'ssd',85));
  ink(g,'完整会话历史',485,819,32,on(b,'ssd'),P.green);
  ink(g,'并发容量独立于 HBM',1335,819,32,on(b,'scale'),P.lightCyan);
};

export const planner:Draw=(g,b)=>{
  heading(g,'提前为缺页留位','MFlashKV   /   Layer n − 2 → Layer n',b.intro());
  const look=on(b,'look'),ids=on(b,'ids'),dedup=on(b,'dedup',68);
  line(g,218,263,1700,263,P.axis,look);
  ink(g,'Eq 6  ·  Lookahead selection',524,320,31,on(b,'eq'),P.lightCyan);
  // Each token carries its actual selected ID across the merge. The second 12
  // lands on the first 12, while the two distinct misses keep their identity.
  const start=[298,483,668,853], end=[360,590,360,820];
  const values=[12,27,12,41];
  for(let i=0;i<4;i++){
    const x=mix(start[i],end[i],dedup),y=mix(431,600,dedup);
    const a=ids*(i===2?1-on(b,'dedup',22):1);
    g.glass([x-70,y-38,140,76],i===0||i===2?P.blue:P.purple,a);
    ink(g,String(values[i]),x,y,35,a);
  }
  ink(g,'跨查询去重',590,494,30,on(b,'hit'),P.gloss);
  const hit=on(b,'hit'), reserve=on(b,'reserve');
  ink(g,'HBM 命中',360,706,28,hit,P.green);
  drawPath(g,[[590,650],[590,667],[820,667],[820,650]],reserve,P.gold);
  ink(g,'缺失块',706,718,28,reserve,P.gold);
  g.glass([1060,357,640,403],P.blue,reserve);
  ink(g,'Protected HBM slots',1380,422,38,reserve);
  for(let i=0;i<2;i++){
    const x=1140+252*i;
    g.rect([x,495,225,109],P.gold,2,reserve,true);
    ink(g,i?'41':'27',x+112,550,38,reserve);
  }
  ink(g,'4 KiB / page',1380,671,37,on(b,'page'),P.gold);
  const warm=on(b,'warm'),late=on(b,'late');
  ink(g,'预填充预热解码缓存',503,821,30,warm,P.green);
  ink(g,'迟到读取',1053,821,28,late,P.gloss);
  ink(g,'等待',1292,821,30,on(b,'wait'),P.gold);
  ink(g,'选块不变',1550,821,30,on(b,'exact',18),P.green);
};

export const asyncIO:Draw=(g,b)=>{
  heading(g,'GPU 驱动的异步读取','Fig 11   /   MFlashKV 的执行时间轴',b.intro());
  const base=b.intro(),gpu=on(b,'gpu');
  const lanes=['Main stream','Indexer stream','I/O stream','Async SSD I/O'];
  const ys=[316,446,576,706];
  lanes.forEach((name,i)=>{
    ink(g,name,424,ys[i],29,base,i===3?P.green:P.gloss,'right');
    line(g,480,ys[i],1725,ys[i],P.axis,base);
  });
  // Short control kernels on the I/O stream bracket the longer storage request.
  // Text sits in the inter-track gutter, clear of the data bars and lane lines.
  const cpu=on(b,'cpu')*off(b,'split');
  ink(g,'CPU per-I/O polling',760,811,32,cpu,P.coral);
  ink(g,'×',540,811,38,on(b,'poll')*cpu,P.coral);
  ink(g,'×',981,811,38,on(b,'poll')*cpu,P.coral);
  const split=on(b,'split');
  ink(g,'Submit Load KV',988,509,26,split,P.gold);
  ink(g,'Complete Load KV',1324,509,26,on(b,'complete'),P.green);
  const idx=on(b,'idx',30),submit=on(b,'submit',28),read=on(b,'read',110);
  ink(g,'Idx n',671,393,27,idx,P.purple);
  ink(g,'Layer n − 2',672,256,26,gpu);
  g.data([505,296,328,40],P.blue,gpu);
  g.data([648,427,185*idx,38],P.purple,idx);
  line(g,833,466,833,555,P.purple,idx,2,true);
  g.data([837,556,52,40],P.gold,submit);
  g.data([889,688,535*read,36],P.green,read);
  ink(g,'KV n  ·  Local / Remote SSD',1154,771,26,read,P.green);
  const model=on(b,'model',80),exit=on(b,'exit');
  for(const [x,w] of [[890,243],[1160,264]]) g.data([x,296,w*model,40],P.blue,model);
  ink(g,'Attn n − 1',1010,256,26,model); ink(g,'MoE n − 1',1292,256,26,model);
  ink(g,'发读即退',862,638,26,exit,P.gold);
  const attn=on(b,'attn'),complete=on(b,'complete'),visible=on(b,'visible');
  g.data([1498,296,207,40],P.cyan,attn);
  ink(g,'Attn n',1601,256,26,attn);
  g.data([1425,556,69,40],P.green,complete);
  drawPath(g,[[1424,685],[1424,601]],complete,P.green,2);
  drawPath(g,[[1494,554],[1494,339]],visible,P.green,2);
  ink(g,'无需常驻轮询核',1425,831,30,on(b,'zero'),P.green);
};
