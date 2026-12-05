import {P, type Scene, type XY, block, cycle, ease, heading, ink, legend, mix, on, packet, span, stroke} from './kit';

export const persistentChain: Scene = (g,b) => {
  const engine=on(b,'mega');
  ink(g,'Interactive decode',200,117,49,b.intro()*(1-engine),P.white,'left');
  ink(g,'Fast MegaEngine',200,117,49,engine,P.white,'left');
  ink(g,'交互式解码 · 持久巨核',202,180,27,b.intro(),P.gloss,'left');
  const pair=on(b,'pair');
  ink(g,'B = 1',223,261,32,on(b,'batch'),P.gold,'left');
  ink(g,'8-way TP',580,261,30,on(b,'tp'),P.gloss);
  ink(g,'1 workgroup / compute unit',1175,261,28,on(b,'group'),P.gloss);
  ink(g,'Small batch',219,263,29,on(b,'decode')*(1-on(b,'batch')),P.gloss,'left');
  const xs=[220,610,1000,1390], w=315;
  for (const [i,x] of xs.entries()){
    const moe=i%2===1, a=on(b,moe?'moe':'attn');
    block(g,x,325,w,89,moe?'MoE-side':'Attention-side',moe?P.orange:P.cyan,a);
    if(i<3)g.line([x+w+9,370,x+380,370],P.gold,3,pair,true,true);
  }
  // The per-unit schedule overlaps launches: the next color can start on
  // one unit while other units are still completing the previous kernel.
  const work=on(b,'group'), launch=on(b,'early',110);
  const rows=5;
  const beat=span(b,'relay','next');
  for(let j=0;j<rows;j++) {
    const y=512+j*32, seam=1134+30*j;
    g.data([745,y,seam-745,17],P.cyan,work*.89);
    const next=mix(1287,seam+8,launch);
    g.data([next,y,1635-next,17],P.orange,work*.88);
    const handoff=ease(beat*1.6-j*.12);
    g.dot(mix(seam-18,next+40,handoff),y+8,6,P.white,4*handoff*(1-handoff));
  }
  ink(g,'Compute-unit handoff',1180,466,27,work,P.gloss);
  ink(g,'Consumer → MMA',220,498,30,on(b,'consumer'),P.cyan,'left');
  ink(g,'Producer → KV / weights',220,570,29,on(b,'producer'),P.orange,'left');
  const ring=on(b,'ring');
  g.path([[220,630],[603,630],[603,674],[220,674],[220,630]],P.axis,2,ring,true);
  packet(g,[[220,630],[603,630],[603,674],[220,674],[220,630]],cycle(b.frame,160),P.lightCyan,ring);
  for(const [i,key] of ['weights','kv'].entries()){
    const t=span(b,key,'ring');
    g.data([mix(231,555,t),641+i*13,33,8],i?P.lightCyan:P.orange,4*t*(1-t));
  }
  // The two registers at the output are the captured graph pair.
  g.line([574,809,1112,809],P.axis,2,on(b,'graphs'),false,true);
  g.line([1151,809,1656,809],P.axis,2,on(b,'graphs'),false,true);
  ink(g,'Async copy · barrier ring',417,724,24,ring,P.gloss);
  ink(g,'68 layers',962,773,38,on(b,'layers')*(1-on(b,'kernels')),P.gloss);
  ink(g,'68 × 2 = 136 kernels',962,773,42,on(b,'kernels'),P.white);
  ink(g,'Indexer · 137',1482,774,29,on(b,'index'),P.gold);
  ink(g,'2 captured graphs',751,840,27,on(b,'graphs'),P.gloss);
  ink(g,'0 host sync',1282,840,27,on(b,'sync'),P.green);
};

export const allReduce: Scene = (g,b) => {
  heading(g,'All-reduce inside the kernel','张量并行 · 核内对等通信',b.intro());
  const ar=on(b,'ar'), sender=on(b,'sender'), r=on(b,'record');
  // The stripes locate the communication interval inside the compute stream.
  g.rect([206,251,1505,70],P.axis,2,on(b,'chain'),true);
  for(let i=0;i<12;i++){
    const x=735+i*32;
    g.line([x,313,x+48,259],P.blue,3,ar*.85);
  }
  ink(g,'Output / MoE',446,286,27,on(b,'output'),P.gloss);
  ink(g,'AR',1302,286,31,ar,P.cyan);
  ink(g,'Reduce-scatter',535,387,32,on(b,'scatter'),P.lightCyan);
  ink(g,'All-gather',1320,387,32,on(b,'gather'),P.green);
  g.line([762,387,1125,387],P.axis,3,on(b,'gather'),true,true);

  g.glass([200,508,226,124],P.blue,sender);
  ink(g,'Sender',313,570,31,sender);
  g.glass([1470,508,249,124],P.green,on(b,'arena'));
  ink(g,'Peer arena',1595,570,29,on(b,'arena'));
  const tx=span(b,'push','receive'), cx=mix(659,1216,tx);
  g.line([426,570,cx-125,570],P.axis,3,sender,false,true);
  g.line([cx+135,570,1470,570],P.axis,3,sender,false,true);
  // Both halves move together and enter the same load at the receiver.
  g.glass([cx-125,516,150,108],P.cyan,r);
  g.glass([cx+25,516,110,108],P.purple,on(b,'epoch'));
  ink(g,'Data',cx-50,477,25,r,P.cyan);
  ink(g,'Tag',cx+80,477,25,on(b,'epoch'),P.purple);
  for(let j=0;j<5;j++)g.data([cx-104+j*23,541,13,58],P.lightCyan,.84*r);
  g.data([cx+53,541,52,58],P.purple,.88*on(b,'epoch'));
  ink(g,'16 B',cx,685,34,r,P.gold);
  // The two fields latch on the same instruction at the destination.
  const loaded=on(b,'atomic');
  g.data([1533,612,75,9],P.cyan,loaded*.9);
  g.data([1615,612,36,9],P.purple,loaded*.9);
  ink(g,'Grid barrier',359,751,26,on(b,'barrier'),P.gloss);
  ink(g,'Collective library',359,808,26,on(b,'collective'),P.gloss);
  for(const [y,c] of [[751,'barrier'],[808,'collective']] as const){
    const a=on(b,c);
    g.path([[203,y-9],[221,y+9]],P.coral,3,a,true);
    g.path([[203,y+9],[221,y-9]],P.coral,3,a,true);
  }
  g.line([1482,661,1708,661],P.purple,3,on(b,'tag'),false,true);
  ink(g,'Poll needed epoch',1145,746,28,on(b,'poll'),P.gloss);
  ink(g,'Single-copy-atomic load',1145,818,35,on(b,'atomic'),P.green);
  ink(g,'→ Norm',1600,814,30,on(b,'norm'),P.lightCyan);
};

export const dedicatedIndexer: Scene = (g,b) => {
  heading(g,'A layer ahead','Fig. 13 · 专职索引与主干解码',b.intro());
  const fig=on(b,'fig');
  const cols=[592,1015,1438], w=360;
  for(const [i,x] of cols.entries()){
    const title=['Layer n − 1','Layer n','Layer n + 1'][i];
    ink(g,title,x+w/2,263,30,fig,P.gloss);
    g.line([x,311,x+w,311],P.axis,2,fig,false,true);
    g.line([x,724,x+w,724],P.axis,2,fig,false,true);
  }
  const index=on(b,'index'), main=on(b,'main');
  legend(g,344,393,'Rank 0','专职索引',index,P.gold);
  legend(g,344,622,'Ranks 1–7','主分支 · 128 Q heads',main,P.cyan);
  ink(g,'B = 1',343,266,32,on(b,'batch'),P.gloss);
  for(const [i,x] of cols.entries()){
    g.glass([x,353,w,120],P.orange,index*.65);
    g.glass([x,555,w,120],P.blue,main*.71);
    if(i<2)g.line([x+w+9,614,x+w+53,614],P.axis,2,main,true);
  }
  ink(g,'Residual  x′(n − 1)',772,391,26,on(b,'residual'),P.gloss);
  for (let i=0;i<3;i++)g.data([691+i*57,429,44,15],i===1?P.gold:P.axis,on(b,'ring'));
  ink(g,'Idx n + 1',1195,390,30,on(b,'scores'),P.gold);
  ink(g,'Exact Top-128',1195,439,26,on(b,'top'),P.white);
  ink(g,'Idle MoE workgroups',1195,514,23,on(b,'idle'),P.gloss);
  ink(g,'Index cache',1618,412,28,on(b,'cache'),P.gold);
  g.line([1015,328,1375,328],P.gold,3,on(b,'inside'),false,true);
  ink(g,'Block IDs',1662,515,24,on(b,'block'),P.gold);
  ink(g,'Main attention',772,616,27,on(b,'main'),P.white);
  ink(g,'128 query heads',1195,616,27,on(b,'heads'),P.white);
  ink(g,'Prefetch · 2,048 tokens',1618,594,26,on(b,'tokens'),P.green);
  ink(g,'Consumer',1618,645,25,on(b,'consumer')*(1-on(b,'norm')),P.lightCyan);
  ink(g,'Norm + projection',1618,645,25,on(b,'norm'),P.lightCyan);
  const push:XY[]=[[1361,449],[1397,449],[1435,521],[1554,521],[1554,555]];
  stroke(g,push,on(b,'push',53),P.gold,4);
  packet(g,push,span(b,'block','producer'),P.gold,1,8);
  ink(g,'68 layers · compressed index cache',575,800,27,on(b,'layers'),P.gloss);
  ink(g,'选块与主干计算并行',1438,800,28,on(b,'prefetch'),P.green);
};
