import {type Draw, P, heading, block, ink, line, on, off, ramp, mix, packet, drawPath, type XY} from './kit';

export const fabric:Draw=(g,b)=>{
  const card=on(b,'opening',18)*off(b,'section',72);
  ink(g,'ACT 6',960,314,36,card,P.lightCyan);
  ink(g,'极限推理底座',960,450,84,card);
  ink(g,'Inference on Domestic Supernodes',960,559,40,card,P.gloss);
  line(g,724,632,1196,632,P.lightCyan,card);
  const stage=ramp(b.frame,241,72);
  heading(g,'国产超节点','Supernode fabric   /   §3.3.1',stage);
  const z=on(b,'zhenwu'), asc=on(b,'ascend'), link=on(b,'link',100);
  const chips:[[number,string,string,number],[number,string,string,number]]=[
    [220,'Zhenwu M890','真武 M890',z],[1260,'Ascend 950DT','昇腾 950DT',asc]];
  for(const [x,name,cn,a] of chips){
    g.rect([x,436,440,234],P.axis,2,on(b,'section')*(1-a),true);
    g.glass([x,436,440,234],P.blue,a);
    ink(g,name,x+220,503,41,a); ink(g,cn,x+220,571,30,a,P.lightCyan);
    for(let i=0;i<10;i++) line(g,x+48+38*i,644,x+48+38*i,670,P.lightCyan,a,4);
  }
  const lanes:XY[][]=[0,1,2].map(i=>[[660,505+28*i],[1260,505+28*i]]);
  lanes.forEach((path,i)=>{
    drawPath(g,path,link,P.lightCyan,5);
    packet(g,path,((b.frame-b.row.cues.link)/100+i/3)%1,P.cyan,link);
  });
  ink(g,'高速互连',960,448,33,link,P.lightCyan);
  // The two bandwidth budgets meet on the central balance mark.
  const comp=on(b,'compute',55), mem=on(b,'memory',55);
  line(g,960-518*comp,745,960,745,P.blue,comp,7);
  line(g,960,745,960+518*mem,745,P.green,mem,7);
  g.dot(960,745,9,P.gold,on(b,'balanced'));
  ink(g,'Compute',571,800,30,comp); ink(g,'Memory bandwidth',1330,800,30,mem);
  ['Speculative online Softmax','Lookahead indexer','Fused TP QK/O GEMMs'].forEach((v,i)=>{
    const x=220+i*507, a=on(b,['soft','idx','tp'][i]);
    block(g,[x,245,468,92],[P.green,P.purple,P.blue][i],(i+1)+'.  '+v,a,28);
  });
  line(g,220,367,1702,367,P.axis,on(b,'three',60));
};

export const softmax:Draw=(g,b)=>{
  heading(g,'投机在线 Softmax','MSA2   /   稀疏块按索引分数降序遍历',b.intro());
  const scores=on(b,'scores'),sort=on(b,'sort',72);
  const baseInk=b.intro();
  const base=521;
  const heights=[223,179,151,127,100,72,54];
  const xs=[245,374,503,632,761,890,1115];
  heights.forEach((h,i)=>{
    const unsorted=[127,223,100,179,151,54,72][i];
    const height=mix(unsorted,h,sort);
    g.data([xs[i],base-height,81,height],i===0?P.gold:P.blue,.87*scores);
  });
  ink(g,'···',1042,487,33,scores,P.gloss);
  ink(g,'Block 1',285,570,28,on(b,'first'),P.gold);
  ink(g,'Block 2',414,570,28,on(b,'top'));
  ink(g,'Block 128',1156,570,28,on(b,'top'));
  ink(g,'m',285,252,37,on(b,'max'),P.gold);
  line(g,225,base+3,1215,base+3,P.axis,baseInk);
  const skip=on(b,'skip',68);
  drawPath(g,[[388,300],[473,247],[1000,247],[1150,317]],skip,P.green,4);
  const inv=on(b,'invariant');
  ink(g,'参考值共享',1510,290,35,inv,P.lightCyan);
  ink(g,'Σ P·V / Σ P',1510,372,44,on(b,'denom'));
  ink(g,'P = exp(S − m)',1510,463,37,on(b,'exp'),P.gold);
  ink(g,'127 blocks',285,674,29,skip,P.gloss);
  ink(g,'Skip max reduction',635,674,33,skip,P.green);
  ink(g,'Skip rescaling',1050,674,33,on(b,'rescale'),P.green);
  const fallback=on(b,'fallback',46);
  drawPath(g,[[1195,645],[1240,645],[1280,604],[1650,604]],fallback,P.orange,3);
  ink(g,'违例回退  /  Exact update',1497,665,27,fallback,P.orange);
  ink(g,'精度无损',1485,735,28,on(b,'exact'),P.green);
  line(g,220,743,1180,743,P.axis,scores);
  ink(g,'MSA2 kernel speedup',482,805,31,on(b,'speed'));
  ink(g,'≈10%',927,807,53,on(b,'percent',20),P.gold);
};

export const gemm:Draw=(g,b)=>{
  heading(g,'从串行等待到并行执行','2-layer lookahead indexer   /   Fused TP GEMMs',b.intro());
  const serial=on(b,'serial'), split=on(b,'standalone',80);
  ink(g,'主模型',287,291,30,serial);
  ink(g,'索引器',287,418,30,on(b,'look'),P.purple);
  line(g,427,291,1250,291,P.axis,serial);
  line(g,427,418,1250,418,P.axis,on(b,'look'));
  g.data([429,270,188,42],P.blue,serial);
  g.data([mix(637,443,split),mix(270,397,split),144,42],P.purple,on(b,'look'));
  g.data([mix(801,646,split),270,254,42],P.blue,serial);
  const fast=on(b,'fast');
  g.data([1059,270,23,42],P.lightCyan,fast*(1-split));
  ink(g,'−10% latency',1480,291,39,on(b,'lat'),P.green);
  ink(g,'<2% throughput cost',1480,414,28,on(b,'cost'),P.gloss);
  line(g,220,497,1700,497,P.axis,serial);
  const small=on(b,'small'), dp=on(b,'dp');
  ink(g,'小批解码',321,565,32,small);
  ink(g,'DP → TP',321,661,31,dp,P.lightCyan);
  ink(g,'重排量化与通信重叠',321,732,24,dp,P.gloss);
  g.glass([550,540,642,226],P.blue,small);
  ink(g,'QK GEMM',871,593,40,small);
  line(g,610,633,1132,633,P.lightCyan,on(b,'qk',30));
  ink(g,'256 维 RMSNorm',733,666,25,on(b,'norm'));
  ink(g,'RoPE',1035,666,27,on(b,'rope'));
  ink(g,'FP8 Quant',733,725,27,on(b,'fp8'));
  ink(g,'KV Write',1035,725,27,on(b,'kv'));
  g.glass([1265,540,435,226],P.green,on(b,'out'));
  ink(g,'O GEMM',1482,611,37,on(b,'out'));
  ink(g,'Reduce-scatter',1482,697,31,on(b,'rs'));
  ink(g,'消除 HBM 往返',822,834,31,on(b,'rs'),P.gloss);
  ink(g,'−8% end-to-end latency',1470,834,32,on(b,'gain',21),P.green);
};
