import {Stage, Clock, P, at, on, off, ease, ink, heading, rail, block, packet, between, stroke, type XY} from './kit';

export function recovery(g:Stage,b:Clock) {
  const a=b.intro(.4), restart=on(b,'restart'), reload=on(b,'reload');
  heading(g,'Restart fast, checkpoint often','缩短作业重启与进度回滚','§ 3.2.4',a);
  ink(g,'T_restart',542,265,37,restart,P.gold);
  ink(g,'T_reload',1338,265,37,reload,P.cyan);
  const setup=[
    ['cpp','Prebuilt C++ extensions','容器预编译'],
    ['triton','Triton + autotune cache','共享缓存'],
    ['index','Dataset index','每节点取用 1 次'],
    ['cache','Checkpoint prefetch','预取至页缓存'],
    ['warm','Collective + JIT warm-up','预热内核']
  ];
  g.line([241,326,241,755],P.axis,2,restart,false,true);
  setup.forEach(([cue,label,zh],i)=>{
    const y=355+92*i,v=on(b,cue);
    g.dot(241,y,8,P.gold,v,true);
    ink(g,label,279,y,27,v,P.white,'left');
    ink(g,zh,864,y,24,v,P.gloss,'right');
  });
  g.line([935,255,935,785],P.axis,1,a,false,true);
  const async=on(b,'async'), pause=on(b,'pause');
  ink(g,'Training',1079,359,25,async,P.gloss,'right');
  g.data([1120,345,148,27],P.green,async);
  g.data([1273,345,37,27],P.gold,pause);
  g.data([1316,345,349,27],P.green,on(b,'hand'));
  ink(g,'Copy',1291,402,23,pause,P.gold);
  const hand=on(b,'hand'), shm=on(b,'shm'), flush=on(b,'flush');
  ink(g,'Weights',1380,489,27,on(b,'weights')*off(b,'optim'));
  ink(g,'Weights + optimizer state',1380,489,27,on(b,'optim'));
  g.line([1291,439,1291,447],P.gold,2,pause,true);
  block(g,1130,539,528,94,'Pinned  /dev/shm',P.cyan,shm,32);
  const route:XY[]=[[1410,648],[1410,696],[1560,696]];
  stroke(g,route,hand,P.cyan);
  packet(g,route,between(b,'hand','flush'),P.white,hand);
  ink(g,'Background flush',1234,693,24,flush,P.gloss);
  g.glass([1587,664,110,65],P.blue,flush);
  ink(g,'Disk',1642,697,23,flush);
  const checkpoints=on(b,'loss',44);
  rail(g,1086,1701,784,flush);
  for(let i=0;i<7;i++) {
    const x=1107+88*i;
    g.line([x,772,x,793],P.green,3,checkpoints);
  }
  ink(g,'传递主机缓冲句柄，绕开 GPU IPC',1380,839,25,on(b,'ipc')*off(b,'loss'),P.lightCyan);
  ink(g,'高频存盘，减少回滚',1390,839,26,checkpoints,P.green);
}

export function bridge(g:Stage,b:Clock) {
  // A horizontal half-turn around the centre line. Type retires before edge-on.
  const turn=between(b,'pivot','inference');
  const scale=Math.cos(Math.PI*turn);
  const train=off(b,'pivot'), infer=on(b,'inference');
  heading(g,'The training foundation','大规模训练的计算利用率与有效工时','Act 5',b.intro(.4)*train);
  heading(g,'The inference stack','国产超节点、缓存卸载与计算解耦','',infer);
  ink(g,'Act 6  ·  § 3.3',1726,127,24,on(b,'act'),P.gold,'right','source');
  const points=[389,769,1149,1529];
  const specs=[
    ['vit','Combined-1F1B','UltraEP',P.blue],
    ['balance','3-tier ViT','级联均衡',P.green],
    ['magi','MagiSparse','KL prefetch',P.purple],
    ['graph','MGraph','/dev/shm',P.gold]
  ];
  const px=(x:number)=>960+(x-960)*Math.abs(scale);
  const beam=(x:number,y:number,w:number,h:number,color:string,a:number)=>{
    g.data([px(x),y,w*Math.abs(scale),h],color,a);
  };
  const front=ease(scale*4);
  specs.forEach(([cue,s,t,color],i)=>{
    const v=on(b,cue,46)*front;
    const x=points[i];
    beam(x-137,688,274,16,color,v);
    beam(x-37,467,74,217,color,v);
    beam(x-117,439,234,24,color,v);
    ink(g,s,x,761,29,v*train);
    ink(g,t,x,821,25,(i===0?on(b,'ultra'):1)*v*train,P.gloss);
  });
  beam(216,408,1488,21,P.gloss,on(b,'stack')*front);
  for(const [x,c] of [[675,'mfu'],[1265,'ettr']] as const) {
    const sign=on(b,c)*train;
    g.glass([x-190,265,380,116],P.green,sign);
    g.line([x,382,x,408],P.gloss,3,sign,false,true);
  }
  ink(g,'High MFU',675,324,45,on(b,'mfu')*train,P.green);
  ink(g,'High ETTR',1265,324,45,on(b,'ettr')*train,P.gold);

  // The same beam opens onto three distinct pieces of inference hardware.
  const back=ease(-scale*4);
  beam(216,408,1488,21,P.cyan,back);
  for(const [x,c] of [[632,'serving'],[1280,'rl']] as const) {
    const request=on(b,c);
    g.glass([x-190,257,380,116],P.blue,request);
    g.line([x,380,x,405],P.lightCyan,2,request,true,true);
  }
  ink(g,'Online serving',632,315,32,on(b,'serving'),P.white);
  ink(g,'RL rollouts',1280,315,32,on(b,'rl'),P.white);
  const demand=on(b,'share')*off(b,'domestic');
  ink(g,'推理占用更多总算力',960,578,35,demand);
  for(let i=0;i<11;i++) {
    const q=ease((b.frame-at(b,'share')-i*12)/32);
    g.data([594+i*68,653,54,24],P.cyan,q*demand);
  }
  const domestic=on(b,'domestic'), flash=on(b,'flash'), afd=on(b,'afd',20);
  const supernodes:XY[]=[[352,498],[521,498],[352,642],[521,642]];
  for(const [i,j] of [[0,1],[0,2],[1,3],[2,3],[0,3],[1,2]]) {
    g.line([...supernodes[i],...supernodes[j]],P.blue,3,domestic,false,true);
  }
  supernodes.forEach(([x,y])=>{
    g.glass([x-21,y-21,42,42],P.blue,domestic);
    g.data([x-7,y-7,14,14],P.cyan,domestic);
  });
  ink(g,'Supernode kernels',437,751,29,domestic);
  ink(g,'国产超节点算子',437,815,24,domestic,P.gloss);
  block(g,838,477,244,72,'HBM',P.purple,flash);
  g.line([960,559,960,592],P.purple,3,flash,true,true);
  block(g,838,609,244,72,'SSD',P.blue,flash);
  ink(g,'MFlashKV',960,751,29,flash);
  ink(g,'KV 缓存卸载',960,815,24,flash,P.gloss);
  block(g,1270,534,153,86,'Attention',P.orange,afd,24);
  g.line([1441,577,1491,577],P.gold,3,afd,true,true);
  block(g,1508,534,141,86,'FFN',P.gold,afd);
  ink(g,'AFD',1460,751,29,afd);
  ink(g,'注意力与前馈解耦',1460,815,24,afd,P.gloss);
}
