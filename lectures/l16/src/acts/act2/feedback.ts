import {Clock, Stage, P, anchor, cell, label, mix, on, packet, tile, wire, type Point} from './ink';

export function blueprint(g: Stage, b: Clock) {
  anchor(g,'1 页实现 · One-Page GRPO',521,147,P.lightCyan);
  anchor(g,'逐词展开 · Sum of Token Log-Probs',1322,147,P.gold);
  g.glass([239,212,567,505],P.blue);
  label(g,'McGill   nano-aha-moment',522,267,31,P.white);
  const steps=['采样 K 份','验证打分','组内标准化','计算 KL','反向传播'];
  const cues=['sample','verify','normalize','kl','backprop'];
  steps.forEach((step,i)=>{
    const y=346+i*77, active=on(b,cues[i],45);
    if(i<4) g.line([342,y+12,342,y+66],P.cyan,2.5);
    tile(g,342,y,19,19,i===4?P.green:P.cyan,mix(.36,1,active));
    cell(g,step,556,y,288,53,P.blue,26,mix(.58,1,active));
  });
  g.glass([1311-68,264-38,136,76],P.gold);
  g.tex('A_i', 1311, 264, 42, 'formula', {color: P.white});
  const xs=[1009,1160,1311,1462,1613], broadcast=on(b,'broadcast',65);
  g.line([1311,303,1311,359],P.gold,3,broadcast);
  xs.forEach((x,i)=>{
    wire(g,[[1311,359],[x,359],[x,413]],P.gold,on(b,'broadcast',99,i*5),broadcast);
    g.glass([x-49,451-35,98,70],P.cyan);
    g.tex(`t_${i+1}`, x, 451, 28, 'formula', {color: P.white});
    tile(g,x,510,56,11,P.green,on(b,'tokens',52,i*5));
  });
  g.tex('\\log \\pi_\\theta(y \\mid x) = \\sum_t \\log \\pi_\\theta(y_t \\mid x, y_{<t})', 1310, 575, 27, 'formula', {color: P.lightCyan, a: on(b, 'sum'), write: on(b, 'sum')});
  anchor(g,'精准停梯 · Stop-Grad Targets',1312,653,P.coral);
  ['R_i','\\mu,\\;\\sigma','\\pi_{\\text{old}}'].forEach((name,i)=>{
    const x=1081+i*228, stop=on(b,['rewardLock','statLock','oldLock'][i]);
    const shield:Point[]=[[x-79,704],[x+79,704],[x+69,771],[x,797],[x-69,771],[x-79,704]];
    g.path(shield,P.coral,3,mix(.36,1,stop),true);
    g.tex(name, x, 741, 29, 'formula', {color: P.white, a: mix(.58, 1, stop)});
  });
  g.text('stop_grad', 522, 781, 30, 'formula', {color: P.coral, a: on(b, 'rewardLock'), font: 'mono'});
}

export function filterOrPush(g: Stage, b: Clock) {
  const sampling=on(b,'sample',95), discard=on(b,'reject',85), sft=on(b,'sft',74);
  anchor(g,'拒绝微调 · Rejection Fine-Tuning',511,153,P.lightCyan);
  anchor(g,'正负双向 · Positive & Negative Push',1370,153,P.green);
  const funnel:Point[]=[[263,269],[747,269],[575,428],[575,486],[442,486],[442,428],[263,269]];
  g.path(funnel,P.lightCyan,3,1,true);
  const colours=[P.green,P.coral,P.coral,P.green,P.coral];
  colours.forEach((c,i)=>{
    const x=321+91*i, t=on(b,'sample',85,i*6);
    tile(g,mix(x,509+(i-2)*19,t),mix(243,384,t),22,19,c);
  });
  wire(g,[[509,489],[509,557],[424,557],[424,604]],P.green,sft);
  cell(g,'SFT',424,659,190,81,P.green,38);
  const waste:Point[]=[[559,455],[698,455],[756,522],[756,572]];
  wire(g,waste,P.coral,discard);
  g.path([[697,570],[707,652],[805,652],[815,570]],P.gloss,3,1,true);
  g.line([685,566,825,566],P.gloss,4);
  for(let i=0;i<3;i++)tile(g,727+i*28,612+(i%2)*11,18,16,P.coral,discard);
  anchor(g,'丢弃错解 · Throw Away Failures',555,742,P.coral,discard);
  label(g,'Online RFT',364,780,26,P.gloss,on(b,'refresh'));
  wire(g,[[329,659],[230,659],[230,244],[276,244]],P.blue,on(b,'refresh',91),on(b,'refresh'));

  g.glass([975,230,704,442],P.blue);
  label(g,'GRPO',1328,291,42,P.white);
  cell(g,'正确解',1100,395,153,66,P.green,26);
  cell(g,'错误解',1100,544,153,66,P.coral,26);
  wire(g,[[1178,395],[1224,395],[1263,449]],P.green,on(b,'negative',79));
  wire(g,[[1178,544],[1224,544],[1263,493]],P.coral,on(b,'negative',79));
  g.glass([1324-60.5,471-54,121,108],P.blue);
  g.tex('\\nabla_\\theta', 1324, 471, 42, 'formula', {color: P.white});
  const active=on(b,'negative',70);
  for (const sign of [-1,1]) {
    const c=sign===-1?P.green:P.coral, y=471+sign*48;
    g.path([[1385,471],[1437,471],[1490,y],[1552,y]],c,3,1,true);
    g.line([1552,y,1552,y+sign*mix(10,74,active)],c,5,1,true);
  }
  label(g,'利用失败样本能胜过 RFT 吗？',1350,742,30,P.white,on(b,'compare'));
}

export function gradePlacement(g: Stage, b: Clock) {
  const xs=[754,1113,1472];
  const endScore=on(b,'end'), back=on(b,'broadcast',86), grades=on(b,'boundary',76);
  anchor(g,'结果监督 · Outcome Supervision',442,269,P.green);
  anchor(g,'过程监督 · Process Supervision',442,507,P.lightCyan);
  anchor(g,'未来累加 · Cumulative Step Score',442,737,P.gold,on(b,'future'));
  g.glass([640,192,968,170],P.green);
  g.glass([640,431,968,170],P.blue);
  xs.forEach((x,i)=>{
    for(const y of [277,517]){
      cell(g,'推导 '+(i+1),x,y,163,71,y===277?P.green:P.blue,28);
      if(i<2)g.line([x+83,y,xs[i+1]-99,y],P.gloss,2.5,1,true);
    }
    for(let k=0;k<3;k++){
      tile(g,x-41+k*41,333,23,9,P.gold,back);
      tile(g,x-41+k*41,572,23,9,P.cyan);
    }
    if(i<2)wire(g,[[xs[2],204],[x,204],[x,229]],P.gold,on(b,'broadcast',83,(1-i)*12),back);
    g.line([x+61,554,x+61,602],P.lightCyan,2,grades);
    g.tex(['z_1','z_2','z_3'][i], x + 61, 636, 32, 'formula', {color: P.lightCyan, a: grades});
    g.tex(['z_1 + z_2 + z_3','z_2 + z_3','z_3'][i], x, 738, 32, 'formula', {color: P.gold, a: on(b, 'future', 65, (2 - i) * 8)});
  });
  label(g,'末步评分',1472,136,27,P.green,endScore);
  g.path([[1460,202],[1470,213],[1493,183]],P.green,5,endScore,true);
  label(g,'按组标准化',433,638,28,P.lightCyan,on(b,'normalize'));
  g.line([675,689,1561,689],P.gold,2,on(b,'future'),false,false,true);
}

