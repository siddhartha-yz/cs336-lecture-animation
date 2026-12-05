import {Stage, Clock, P, at, on, off, ease, mix, ink, heading, rail, between, stroke, block, packet, cycle, readout, type XY} from './kit';

export function schedule(g:Stage, b:Clock) {
  // Four seconds of chapter typography lead directly into the time axis.
  const chapter = b.intro(.35)*off(b,'fig',24);
  ink(g,'ACT 5',960,315,30,on(b,'chapter')*chapter,P.gold);
  ink(g,'Large-scale training',960,445,76,chapter);
  ink(g,'大规模训练底座',960,555,40,chapter,P.gloss);
  const a=on(b,'fig');
  heading(g,'Decoupled ViT execution','视觉编码与语言主干分时执行','Fig. 7a',a);
  const vit=between(b,'vision','batch'), central=on(b,'pipeline'), back=on(b,'backward');
  const steady=on(b,'interleave'), gather=on(b,'gather'), reduce=on(b,'reduce');
  ink(g,'ViT fwd',420,302,28,on(b,'decouple'),P.green);
  ink(g,'Combined-1F1B',946,302,32,on(b,'combined'),P.white);
  ink(g,'ViT bwd',1476,302,28,back,P.green);
  ink(g,'Optimizer step',1650,302,24,back,P.gloss);
  for (const [x,end] of [[337,503],[524,1310],[1342,1534],[1586,1701]]) {
    g.path([[x,263],[x,250],[end,250],[end,263]],P.axis,2,a,true);
  }
  for (let r=0;r<4;r++) {
    const y=366+87*r;
    ink(g,'Rank '+r,290,y+21,26,a,P.gloss,'right');
    g.line([334,y+21,1702,y+21],P.axis,1,.48*a,false,true);
    const copies=on(b,'replicate');
    g.rect([337,y,166,41],P.green,2,copies,true);
    g.data([337,y,166*vit,41],P.green,vit);
    // Each physical rank visits 2 model chunks for each of the 8 micro-batches.
    // Delay the first tile by rank. Warmdown mirrors the drain after paired F&B.
    const warm=2*(3-r)+4, pairs=16-warm;
    const pitch=30, start=524+r*pitch, h=40;
    for (let i=0;i<warm+pairs+warm;i++) {
      const x=start+i*pitch, fwd=i<16, bwd=i>=warm;
      const enter=central*ease((b.frame-at(b,'pipeline')-2*i-3*r)/24);
      const paired=fwd&&bwd;
      if(fwd) g.data([x,y,pitch-3,paired?h/2-1:h],P.coral,enter);
      if(bwd) g.data([x,y+(paired?h/2+1:0),pitch-3,paired?h/2-1:h],P.blue,enter);
    }
    g.data([1342,y,68,41],P.lightCyan,on(b,'recompute'));
    g.data([1417,y,117,41],P.green,back);
    g.rect([1342,y+50,192,10],P.axis,1,on(b,'overlap'),true);
    g.data([1342,y+50,88,10],P.gold,gather);
    g.data([1437,y+50,97,10],P.purple,reduce);
    g.glass([1586,y,115,41],P.gloss,back);
  }
  rail(g,335,1702,718,a);
  ink(g,'Fwd',558,782,25,central,P.coral);
  ink(g,'Bwd',677,782,25,central,P.blue);
  ink(g,'F&B',797,782,25,steady);
  ink(g,'Recompute',1010,782,25,on(b,'recompute'),P.lightCyan);
  ink(g,'All-Gather',1260,782,25,gather,P.gold);
  ink(g,'Grad-Reduce',1504,782,25,reduce,P.purple);
  ink(g,'PP = 4',538,844,24,on(b,'pp'));
  ink(g,'VPP = 2',751,844,24,on(b,'vpp'));
  ink(g,'8 micro-batches',1000,844,24,on(b,'micro'));
  ink(g,'EP',1230,844,24,on(b,'ep'));
  ink(g,'CP',1350,844,24,on(b,'cp'));
}

export function memory(g:Stage,b:Clock) {
  const a=b.intro(.4), offload=on(b,'offload'), chosen=on(b,'choose');
  heading(g,'The lifetime of an activation','激活卸载与选择性重算','§ 3.2.1',a);
  const left=520,right=1360;
  ink(g,'Activation offloading',left,274,34,offload);
  ink(g,'Selective recomputation',right,274,34,on(b,'recompute'),P.green);
  const local=chosen*off(b,'release');
  ink(g,'Activation memory',right,512,29,on(b,'memory')*off(b,'choose'),P.gloss);
  block(g,1060,392,232,90,'Saved input',P.blue,local);
  block(g,1458,392,227,90,'Activation',P.green,local);
  g.line([1310,436,1433,436],P.green,3,local,true);
  ink(g,'Recompute on GPU',1370,550,28,local,P.green);
  const bus:XY[]=[[282,446],[787,446]];
  const pcie=on(b,'pcie');
  block(g,210,331,194,76,'GPU',P.blue,offload);
  block(g,654,331,190,76,'Host',P.gloss,offload);
  g.path([[282,407],...bus,[787,407]],P.cyan,3,offload,true);
  ink(g,'PCIe',left,373,26,pcie,P.cyan);
  const t=between(b,'pcie','fight');
  packet(g,bus,t,P.cyan,pcie,11);
  const jam=on(b,'fight'), rdma=on(b,'rdma');
  for(let i=0;i<7;i++) {
    const x=mix(765-i*27,570+i*27,rdma);
    g.data([x,435,18,22],P.coral,rdma);
    g.data([mix(288+i*27,520-i*27,jam),435,18,22],P.cyan,jam);
  }
  ink(g,'RDMA · MoE dispatch',left,512,28,rdma*off(b,'combine'),P.coral);
  ink(g,'RDMA · MoE dispatch / combine',left,512,28,on(b,'combine'),P.coral);
  ink(g,'共享互连与 HBM 带宽',left,568,25,on(b,'bandwidth'),P.gloss);
  g.line([960,243,960,760],P.axis,1,a,false,true);
  // A row per allocation. Each lifetime ends with a short pulse at the free point.
  const resources=['MoE Acts','FC1 Outputs','EP Buffers','Perm Grads'];
  const cues=['moe','fc1','ep','perm'];
  for(let i=0;i<4;i++) {
    const y=357+i*79, q=on(b,cues[i],37);
    ink(g,resources[i],1260,y,25,q,P.white,'right');
    g.line([1304,y,1672,y],P.axis,2,.48*on(b,'release'),false,true);
    g.data([1304,y-9,258-42*i,18],P.green,q);
    const x=1562-42*i, flash=Math.sin(Math.PI*q);
    for(let j=0;j<4;j++) {
      const angle=(j+.5)*Math.PI/2;
      g.line([x+12*Math.cos(angle),y+12*Math.sin(angle),x+(12+20*q)*Math.cos(angle),y+(12+20*q)*Math.sin(angle)],P.gold,2,flash);
    }
  }
  ink(g,'用毕即释',right,672,26,on(b,'last'),P.green);
  const pressure:XY[]=[[230,750],[310,741],[394,700],[460,722],[555,646],[628,676],[709,624],[795,624]];
  stroke(g,pressure,on(b,'peak',52),P.coral);
  const bounded:XY[]=[[1070,750],[1160,750],[1230,720],[1302,720],[1362,743],[1434,720],[1498,743],[1566,720],[1672,720]];
  stroke(g,bounded,on(b,'bound',96),P.green);
  g.line([1565,693,1565,750],P.gold,3,on(b,'cool'));
  ink(g,'Activation peak',left,818,27,on(b,'peak'),P.gloss);
  // Pending submissions stop at the gold gate instead of accumulating past it.
  for(let i=0;i<3;i++) {
    const q=on(b,'pending',50+i*12);
    g.dot(mix(1422+i*23,1480+i*24,q),701,5,P.gold,q);
  }
  ink(g,'Cooldown · bounded host lookahead',right,818,27,on(b,'cool'),P.gold);
}

export function ultra(g:Stage,b:Clock) {
  const a=b.intro(.4), combined=on(b,'combined');
  heading(g,'Inside a combined F&B layer','UltraEP 热专家副本的同步与归约','Fig. 7b',a);
  ink(g,'Micro-batch 6 · forward',730,275,28,combined,P.coral);
  ink(g,'Micro-batch 1 · backward',1340,275,28,on(b,'figure'),P.lightCyan);
  g.path([[445,254],[445,238],[1685,238],[1685,254]],P.axis,2,combined,true);
  const x=445, pitch=208;
  const names=['Attn Fwd','MLP Bwd','MLP Wgrad','MLP Fwd','Attn Bwd','Attn Wgrad'];
  ink(g,'Compute',396,373,28,combined,P.white,'right');
  names.forEach((name,i)=>block(g,x+pitch*i,331,pitch-9,84,name,
    i===0||i===3?P.coral:P.blue,combined,25));
  // Post-gating token loads fan out to replicas; the old synchronous copy
  // occupies the critical path until the two independent streams take over.
  const fan=on(b,'replicate')*off(b,'deep');
  const spread=between(b,'replicate','gating');
  ink(g,'Hot expert',575,526,27,fan,P.purple);
  for(let i=0;i<3;i++) {
    const y=467+57*i;
    const route:XY[]=[[696,527],[823,527],[1004,y],[1160,y]];
    stroke(g,route,spread,P.purple,fan);
    g.glass([1176,y-18,160,36],P.purple,fan);
    packet(g,route,cycle(b.frame-at(b,'gating'),102,i/3),P.gold,on(b,'gating')*fan);
  }
  ink(g,'Replicas',1450,525,27,fan);
  const deep=on(b,'deep'), weights=on(b,'weights'), grad=on(b,'grad');
  ink(g,'DeepEP',396,521,28,deep,P.lightCyan,'right');
  rail(g,x,1690,574,deep);
  ['Combine','Dispatch','Combine','Dispatch'].forEach((s,i)=>
    block(g,x+pitch*(.5+i*1.3),483,pitch-19,74,s,P.blue,deep,24));
  ink(g,'UltraEP',396,664,28,on(b,'ultra'),P.gold,'right');
  // Weight transfer overlaps attention forward. The peer only waits at GEMM.
  block(g,x,623,pitch-9,82,'Weights',P.gold,weights);
  packet(g,[[x+12,722],[x+pitch-11,722]],between(b,'async','peer'),P.gold,weights);
  g.line([x+pitch-5,599,x+pitch-5,712],P.gold,3,on(b,'peer'),false,true,true);
  ink(g,'Per-peer release / acquire',740,773,26,on(b,'peer')*off(b,'gemm'),P.gold);
  ink(g,'Release / acquire → expert GEMM',740,773,26,on(b,'gemm'),P.gold);
  g.rect([x+pitch*4,623,2*pitch-9,82],P.gold,1,on(b,'chunk'),true,true);
  block(g,x+pitch*4,623,2*pitch-9,82,'Replica grad reduction',P.gold,grad);
  for(let i=0;i<8;i++) {
    const phase=cycle(b.frame-at(b,'bulk'),110,i/8);
    g.dot(x+pitch*4+12+phase*(2*pitch-33),722,4,P.gold,on(b,'bulk')*Math.sin(Math.PI*phase));
  }
  ink(g,'DMA copy engines · async bulk-copy',1450,773,25,on(b,'dma'),P.gold);
  const context=off(b,'weights');
  readout(g,'门控后复制热门专家，按微批分流',823,on(b,'replicate')*off(b,'sync'));
  readout(g,'同步拷贝占用关键路径',823,on(b,'sync')*off(b,'restructure'),P.coral);
  readout(g,'权重同步与梯度归约移出计算流',823,on(b,'restructure')*context,P.gold);
  g.line([1165,610,1350,610],P.coral,3,on(b,'conflict')*off(b,'deep'));
  readout(g,'兼容延迟权重梯度',836,on(b,'delayed')*off(b,'drop'));
  readout(g,'跨卡清空等待已移除',836,on(b,'drop'),P.green);
}
