import {P, Clock, Stage, anchor, disk, enter, mix, sheet, text, tower, wire} from './ink';

export function coverage(g:Stage,b:Clock){
  const zero=enter(b,'zero'),need=enter(b,'need'),code=enter(b,'covered');
  const bridge=enter(b,'bridge',64),reach=enter(b,'reward',55),boost=enter(b,'general');
  text(g,'预训练的代码覆盖',416,193,32);
  g.line([239,245,239,658],P.gloss,2,1,false,true);
  for(let i=0;i<2;i++){
    const y=334+i*281;
    g.glass([277,y-53,288,106],i ? P.cyan : P.coral);
    text(g,i ? '代码与仓库' : '0 代码覆盖',421,y,30);
    g.line([239,y,276,y],P.gloss,3);
    disk(g,239,y,8,i ? P.cyan : P.coral);
  }
  anchor(g,'0 覆盖危机 · No Code Needs Mid-Train',886,225,29);
  wire(g,[[565,334],[837,334]],P.coral,b.frame,zero);
  disk(g,863,334,21,P.coral);
  g.line([851,334,875,334],P.white,4);
  g.glass([956,279,671,113],P.gold,mix(.50,1,need));
  sheet(g,984,298,54,70,P.gold);
  text(g,'需要中期训练补足代码',1310,335,30,mix(.6,1,need));
  g.line([238,465,1673,465],P.axis,1.5,.75);
  anchor(g,'冷启搭桥 · SFT Reaches Rewards',873,521,29);
  wire(g,[[565,615],[704,615]],P.cyan,b.frame,code);
  // The cold start spans the gap between a covered base and a reachable reward.
  g.path([[704,615],[762,568],[969,568],[1030,615]],P.lightCyan,4,.8,true);
  for(const x of [759,811,863,915,967])g.line([x,618,x,575],P.blue,2,mix(.45,1,bridge));
  wire(g,[[704,615],[762,568],[969,568],[1030,615],[1167,615]],P.lightCyan,b.frame,bridge);
  text(g,'冷启动 SFT',865,669,25);
  g.glass([1167,560,460,111],P.green,mix(.58,1,reach));
  text(g,'可采到正奖励',1397,615,30);
  g.line([1212,691,mix(1212,1581,boost),691],P.green,5,boost,false,true);
  anchor(g,'泛化增益 · Better Generalization',1397,756,26);
  text(g,'中期训练拓宽覆盖',868,757,24,boost,P.gloss);
}

export function organization(g:Stage,b:Clock){
  const prompt=enter(b,'prompts'),blend=enter(b,'mixture');
  const parallel=enter(b,'teams'),loop=enter(b,'joint');
  const colors=[P.cyan,P.purple,P.green,P.magenta];
  anchor(g,'团队并行 · Parallel Team Velocity',541,173,22);
  anchor(g,'联合主环 · Single Joint Loop',1371,173,22);
  g.glass([226,232,680,429],P.blue);
  g.glass([1014,232,680,429],P.green);
  const left=329,right=1106;
  for(let i=0;i<4;i++){
    const y=304+i*88,c=colors[i];
    tower(g,left,y+25,83,c,mix(.68,1,parallel));
    const pts:[number,number][]=[[left+48,y],[460,y],[537,423+i*15],[589,423+i*15]];
    wire(g,pts,c,b.frame,mix(.36,1,parallel),i*.19);
    disk(g,right,y,13,c);
    wire(g,[[right+16,y],[1191,y],[1280,442],[1331,442]],c,b.frame,loop,i*.16);
  }
  // The prompt sequence is interleaved in one queue. Counts illustrate ordering, not mixture ratios.
  g.rect([589,382,151,127],P.gold,2.5,1,true);
  for(let i=0;i<4;i++){
    g.data([607+i*30,408,17,74],colors[i],mix(.55,1,blend));
  }
  wire(g,[[741,445],[804,445]],P.gold,b.frame,prompt);
  tower(g,846,473,72,P.gold);
  text(g,'提示序列 / 数据配比',676,583,24,mix(.7,1,prompt));
  anchor(g,'配比设计 · Distillation Prompt Mix',566,745,28);
  g.glass([1331,379,273,126],P.green);
  text(g,'联合训练器',1467,442,31);
  wire(g,[[1564,506],[1564,565],[1297,565],[1297,483],[1331,483]],P.green,b.frame,loop,.52);
  text(g,'4 项目标就绪',1354,306,27);
  text(g,'省去额外蒸馏',1354,745,28,enter(b,'skip'),P.green);
}
