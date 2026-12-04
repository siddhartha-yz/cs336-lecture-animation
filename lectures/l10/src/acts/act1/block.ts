import {Clock, Stage, P, caliper, circle, glass, ink, on, packet, span, tile, until,
  wire, type Point} from './engraving';

export function blockShapes(g:Stage,b:Clock) {
  const circuit=on(b,'circuit'), block=on(b,'block'), input=on(b,'x'), attn=on(b,'attention');
  const base=.53+.47*circuit, mlp=on(b,'mlp');
  ink(g,'完整块级张量电路 · Transformer Block Shapes',225,108,34,
    (.60+.40*block)*until(b,'history'),'left');
  ink(g,'Attention',435,185,43,base,'left');
  ink(g,'Gated MLP',1033,185,43,base,'left');
  glass(g,[225,318,162,97],P.cyan,.63+.37*input);
  ink(g,'X',306,346,32,.68+.32*input,'center',P.white,'formula');
  ink(g,'[B, T, D]',306,389,25,.68+.32*input,'center',P.white,'formula');
  wire(g,[[401,366],[444,366]],P.lightCyan,base,2.7,true);
  packet(g,[[392,366],[447,366]],span(b,'x','attention'),P.gold);

  g.rect([433,228,527,274],P.blue,2,base,true);
  const midY=366;
  const branches=[
    {yy:293,label:'Q [B, T, N, H]',col:P.cyan},
    {yy:435,label:'K/V [B, S, K, H]',col:P.purple},
  ] as const;
  for(const s of branches){
    const split:Point[]=[[448,midY],[462,midY],[462,s.yy],[483,s.yy]];
    wire(g,split,s.col,base,2,true);
    glass(g,[495,s.yy-40,222,80],s.col,base);
    ink(g,s.label,606,s.yy,25,.62+.38*attn,'center',P.white,'formula');
  }
  // Q meets K on its own batch lane. V bypasses the score computation and
  // enters the weighted sum from below, independently of the scores above.
  const queryWire:Point[]=[[730,293],[792,293]];
  const keyWire:Point[]=[[730,435],[752,435],[752,308],[792,308]];
  const valueWire:Point[]=[[752,435],[879,435],[879,397]];
  for(const [line,col] of [[queryWire,P.cyan],[keyWire,P.purple],[valueWire,P.lightCyan]] as const){
    wire(g,line,col,base,2.2,true);
    packet(g,line,on(b,'attention',47),col);
  }
  glass(g,[805,261,129,66],P.blue,base);
  ink(g,'Scores',869.5,294,28,base);
  wire(g,[[879,328],[879,336]],P.blue,base,2);
  circle(g,879,midY,23,P.lightCyan,base,2.5);
  ink(g,'Σ',879,midY,26,base,'center',P.white,'formula');
  ink(g,'B paired',872,472,22,attn,'center',P.cyan);
  wire(g,[[913,midY],[1018,midY]],P.green,base,2.7,true);
  packet(g,[[915,midY],[1022,midY]],span(b,'attention','mlp'),P.green);
  g.rect([1033,228,663,274],P.purple,2,base,true);
  const merge=1407;
  const projections=[
    {yy:293,cue:'up',name:'Up',col:P.cyan},
    {yy:435,cue:'gate',name:'Gate',col:P.gold},
  ] as const;
  for(const s of projections){
    const shown=on(b,s.cue), color=s.col;
    const entry:Point[]=[[1047,midY],[1074,midY],[1074,s.yy],[1100,s.yy]];
    wire(g,entry,color,base,2.2,true);
    glass(g,[1112,s.yy-40,186,80],color,base);
    ink(g,s.name,1205,s.yy-16,26,.58+.42*mlp);
    ink(g,'D → F',1205,s.yy+21,25,shown,'center',P.white,'formula');
    const join:Point[]=[[1313,s.yy],[1340,s.yy],[1378,midY]];
    wire(g,join,color,base,2.3);
    packet(g,join,on(b,s.cue,34),color);
  }
  circle(g,merge,midY,25,P.gold,base,2.7);
  ink(g,'×',merge,midY,31,.64+.36*on(b,'gate'),'center',P.white,'formula');
  g.line([1446,midY,1482,midY],P.gold,2.5,base,true,true);
  glass(g,[1495,313,177,106],P.green,base);
  ink(g,'Down',1583.5,346,29,.62+.38*mlp);
  ink(g,'F → D',1583.5,391,28,on(b,'down'),'center',P.white,'formula');

  ink(g,'头宽与前馈约定 · D = N·H, F ≈ 4D',225,563,32,on(b,'four'),'left');
  ink(g,'历史长 S 与新查询 T · History S vs Query T',1695,563,30,on(b,'history'),'right');
  const heads=on(b,'heads'), four=on(b,'four'), history=on(b,'history'),query=on(b,'query');
  const starts=[225,608,992,1374], width=319;
  // These are rulers for dimensions, not a model configuration. Only the FFN ratio
  // and the single decode position have numerical values in this part of the lecture.
  const symbols=['D','F','S','T'];
  const definitions=[on(b,'width'),on(b,'inner'),history,query];
  const labels=['query heads × head width','inner width','history tokens','new query tokens'];
  for(let i=0;i<4;i++){
    const x=starts[i], a=definitions[i];
    ink(g,symbols[i],x,644,39,a,'left',P.white,'formula');
    caliper(g,x,x+width,753,[P.cyan,P.gold,P.purple,P.green][i],base,6);
    ink(g,labels[i],x,802,25,.80+.20*a,'left');
  }
  ink(g,'= N·H',274,644,39,heads,'left',P.white,'formula');
  ink(g,'≈ 4D',655,644,39,four,'left',P.white,'formula');
  for(let group=0;group<4;group++){
    const x=225+group*81;
    g.rect([x,695,72,34],P.cyan,1.4,base,true);
    for(let h=0;h<4;h++)tile(g,[x+4+h*17,701,12,22],P.cyan,heads);
    g.rect([608+group*81,695,72,34],P.gold,1.4,base,true);
    tile(g,[608+group*81,695,72,34],P.gold,four);
  }
  for(let j=0;j<10;j++){
    const x=992+j*32;
    for(let r=0;r<2;r++){
      g.rect([x,694+r*21,23,14],P.purple,1.2,base,true);
      tile(g,[x,694+r*21,23,14],r?P.purple:P.cyan,history);
    }
  }
  for(let j=0;j<6;j++){
    const x=1374+j*55;
    g.rect([x,691,42,42],P.green,1.35,base*(j?1-on(b,'one'):.95),true,true);
    if(j===0)tile(g,[x,691,42,42],P.green,query);
  }
  ink(g,'decode: T = 1',1694,644,29,on(b,'one',12),'right',P.green,'formula');
  // K labels the number of KV heads. It never replaces the query-head count N.
  const kv=on(b,'kv')*until(b,'history');
  wire(g,[[606,476],[606,522],[875,522]],P.purple,kv,1.8);
  ink(g,'K = KV heads',952,563,25,kv,'right');
}
