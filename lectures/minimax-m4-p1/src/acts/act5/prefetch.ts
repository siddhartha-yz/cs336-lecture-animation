import {Stage, Clock, P, on, off, ink, mix, heading, block, rail, readout, between} from './kit';

const start=415, finish=1700;
const compute=324, exchange=465, dispatch=606, height=83;
function streams(g:Stage,a:number) {
  ink(g,'Compute',364,compute+height/2,27,a,P.white,'right');
  ink(g,'KV exchange',364,exchange+height/2,25,a,P.lightCyan,'right');
  ink(g,'MoE comm',364,dispatch+height/2,26,a,P.coral,'right');
  rail(g,start,finish,745,a);
}
function waitBox(g:Stage,x:number,y:number,w:number,label:string,a:number) {
  g.rect([x,y,w,height],P.gloss,2,a,true,true);
  ink(g,label,x+w/2,y+height/2,25,a,P.gloss);
}

export function stall(g:Stage,b:Clock) {
  const a=b.intro(.4), fig=on(b,'figure');
  heading(g,'The exposed MoE wait','跨节点反向分发阻塞计算','Fig. 10a',a);
  streams(g,fig);
  block(g,start,compute,242,height,'MLP forward',P.blue,on(b,'combined'));
  ink(g,'Core-attention recomputation',984,255,30,on(b,'recompute')*off(b,'load'),P.lightCyan);
  ink(g,'Inter-node load imbalance',984,255,30,on(b,'load')*off(b,'hidden'),P.coral);
  const d=on(b,'dispatch');
  block(g,start,dispatch,635,height,'MoE dispatch backward',P.coral,d);
  waitBox(g,671,compute,379,'Wait for MoE',on(b,'wait'));
  waitBox(g,1064,compute,178,'Wait KV',on(b,'kv'));
  block(g,1064,exchange,178,height,'Main KV',P.lightCyan,on(b,'kv'));
  block(g,1256,compute,193,height,'Attn recompute',P.blue,on(b,'attn'),22);
  block(g,1463,compute,237,height,'Indexer KL bwd',P.purple,on(b,'kl'));
  // Alignment guides stop outside the bricks, leaving all of their labels clear.
  g.line([1050,424,1050,590],P.axis,2,on(b,'stalls'),false,true,true);
  g.line([1242,422,1242,449],P.axis,2,on(b,'kv'),false,true,true);
  const ask=on(b,'hidden');
  ink(g,'?',1582,255,56,ask,P.gold,'center','question');
  ink(g,'Must KL wait for MoE dispatch backward?',986,255,32,ask,P.gold);
  // The stationary ports identify the two operations the question asks to move.
  g.line([1064,561,1242,561],P.gold,2,on(b,'exchange'));
  g.line([start,705,1050,705],P.coral,2,on(b,'barrier'));
  g.line([681,304,1040,304],P.gloss,2,on(b,'idle'),false,true,true);
  const inspect=on(b,'inspect');
  g.line([1463,424,1700,424],P.gold,2,inspect,false,true);
  ink(g,'等待下游梯度',828,506,25,on(b,'mlp'),P.gloss);
}

export function prefetch(g:Stage,b:Clock) {
  const a=b.intro(.4), dependency=off(b,'fig');
  heading(g,'KL backward prefetch','索引分支的反向只依赖前向张量与保存的统计量','Fig. 10b',a);
  const inputs=on(b,'forward')*dependency, stats=on(b,'stats')*dependency;
  block(g,260,326,380,83,'Forward tensors',P.green,inputs);
  block(g,260,528,380,83,'Saved statistics',P.gold,stats);
  const connect=(y:number,target:number,v:number)=>{
    g.path([[661,y],[750,y],[838,target],[896,target]],P.gloss,3,v,true);
  };
  connect(368,435,inputs*on(b,'depends'));
  connect(570,508,stats);
  ink(g,'Index branch',1090,324,30,on(b,'index')*dependency,P.purple);
  block(g,917,394,345,152,'Indexer KL backward',P.purple,on(b,'kl')*dependency);
  block(g,1400,421,291,99,'Downstream grad',P.blue,dependency);
  const sever=on(b,'detach',43);
  g.line([1280,471,mix(1378,1302,sever),471],P.axis,3,dependency,false,true,true);
  g.line([1378,471,mix(1378,1358,sever),471],P.axis,3,dependency,false,true,true);
  for(const sign of [-1,1]) {
    g.line([1310,471+sign*24,1349,471-sign*24],P.gold,4,dependency*sever);
    g.dot(1307,471+sign*28,5,P.gold,dependency*sever);
  }
  readout(g,'无需等待下游注意力梯度',718,on(b,'downstream')*dependency,P.gold);

  const chart=on(b,'fig');
  ink(g,'Forward-only dependency',960,262,26,on(b,'prefetch')*off(b,'proj'),P.green);
  streams(g,chart);
  // Slide the late work into the old dashed gaps; aligned endpoints expose the overlap.
  const frame=on(b,'fig'), shift=between(b,'proj','front');
  const slide=between(b,'sparse','fill');
  const old=off(b,'proj');
  waitBox(g,674,compute,378,'Wait for MoE',frame*old);
  waitBox(g,1064,compute,178,'Wait KV',frame*old);
  const projX=mix(1254,start,shift);
  const drop=between(b,'front','mlp');
  block(g,projX,mix(231,compute,drop),211,mix(64,height,drop),'QKV recompute',P.lightCyan,on(b,'proj'),23);
  block(g,mix(start,638,shift),compute,229,height,'MLP forward',P.blue,frame);
  const kv=between(b,'k','mlp');
  block(g,mix(1064,638,kv),exchange,229,height,'K + KV exchange',P.lightCyan,on(b,'k'),23);
  // MoE is still active when KL starts. No downstream gradient crosses this gap.
  block(g,879,dispatch,500,height,'MoE dispatch backward',P.coral,chart);
  block(g,mix(1254,879,slide),compute,236,height,'Sparse recompute',P.blue,on(b,'sparse'),24);
  block(g,mix(1463,1127,slide),compute,252,height,'Indexer KL bwd',P.purple,on(b,'indexer'));
  g.line([879,584,1379,584],P.coral,2,on(b,'dispatch'));
  block(g,1391,compute,309,height,'Main attn backward',P.blue,on(b,'main'));
  g.rect([1391,exchange,309,height],P.green,2,on(b,'dk'),true);
  block(g,1391,exchange,309,height,'dK + dKV reduction',P.green,on(b,'dkv'),24);
  ink(g,'前向张量已就位',1545,591,25,on(b,'ready'),P.green);
  readout(g,'Exposed wait = 0',819,on(b,'overlap'),P.green);
}
