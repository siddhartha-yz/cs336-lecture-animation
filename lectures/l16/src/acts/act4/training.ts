import {Clock,Stage,P,on,mix,text,anchor,cell,arrow,packet,type XY} from './ink';

export function demonstrations(g:Stage,b:Clock){
  text(g,'DeepSeek-R1',444,170,39);
  anchor(g,'语言一致 · Language Consistency',1165,170,22);
  const stages=[
    {x:366,w:260,name:'V3-Base',c:P.blue},
    {x:719,w:310,name:'冷启动 SFT',c:P.purple},
    {x:1155,w:414,name:'推理 GRPO',c:P.green},
    {x:1575,w:224,name:'通用对齐',c:P.gold},
  ];
  stages.forEach(({x,w,name,c},i)=>{
    g.glass([x-w/2,250,w,196],c);
    text(g,name,x,303,29);
    if(i<3){
      const link:XY[]=[[x+w/2+3,350],[stages[i+1].x-stages[i+1].w/2-6,350]];
      arrow(g,link,P.gloss);packet(g,link,on(b,['cold','language','align'][i],68),P.gold);
    }
  });
  // The language reward measures the target-language share, not chain correctness.
  for(let i=0;i<7;i++)g.data([275+i*26,365,19,29],P.blue);
  for(let r=0;r<3;r++)for(let i=0;i<4+r%2;i++)
    g.data([621+i*40,354+r*19,31,8],P.purple);
  text(g,'目标语词数 / 总词数',1155,373,25,P.lightCyan);
  const fraction=on(b,'fraction',67);
  g.line([1016,410,1294,410],P.gloss,3);
  g.line([1016,410,mix(1062,1225,fraction),410],P.green,7);
  text(g,'通用偏好',1575,377,24,P.gloss);
  // s1 is an independent comparison. Its sample count never enters the R1 rail.
  g.glass([235,526,1452,223],P.lightCyan);
  anchor(g,'1,000 题旁证 · Independent s1 (1,000)',532,577,22);
  text(g,'Muennighoff et al., 2025',532,642,25,P.gloss);
  text(g,'独立实验的精选长解法',532,700,24);
  for(let k=0;k<4;k++){
    const x=846+20*k, y=638-8*k;
    g.rect([x,y,105,70],P.lightCyan,2,1,true);
  }
  const examplePath:XY[]=[[1036,647],[1161,647]];
  arrow(g,examplePath,P.blue);packet(g,examplePath,on(b,'examples',100),P.gold);
  anchor(g,'发现与模仿 · RL Discovers, SFT Imitates',1410,577,22);
  text(g,'RL 搜出长链',1410,638,27,P.gold);
  text(g,'SFT 学习示范',1410,699,27,P.green,mix(.63,1,on(b,'imitate',35)));
  text(g,'R1 冷启动长链的具体来源未详述',718,486,23,P.gloss,on(b,'unknown'));
}

export function checkpoint(g:Stage,b:Clock){
  anchor(g,'800K 混集 · 600K + 200K Samples',933,155,27);
  cell(g,415,278,370,94,'推理 RL 检查点',P.purple,30);
  text(g,'拒绝采样',692,234,23,P.gloss);
  const rejected:XY[]=[[609,278],[766,278]];
  arrow(g,rejected,P.purple);packet(g,rejected,on(b,'reject',87),P.gold);
  cell(g,926,278,296,84,'≈600K 推理轨迹',P.cyan,26);
  cell(g,926,407,296,84,'≈200K 非推理样本',P.green,25);
  const fork=(fromY:number,c:string,cue:string)=>{
    const p:XY[]=[[1081,fromY],[1150,fromY],[1150,343],[1222,343]];
    arrow(g,p,c);packet(g,p,on(b,cue,95),c);
  };
  fork(278,P.cyan,'reason');fork(407,P.green,'other');
  g.glass([1232,247,444,193],P.gold);
  text(g,'≈800K',1454,309,43,P.gold,1,'number');
  // Ratio of strip lengths encodes 600K reasoning + 200K non-reasoning.
  g.data([1292,371,243,24],P.cyan);g.data([1535,371,81,24],P.green);
  const back:XY[]=[[1454,445],[1454,479],[415,479],[415,548]];
  arrow(g,back,P.gold,mix(.48,1,on(b,'mixData')),4);
  packet(g,back,on(b,'mixData',199),P.gold,11);
  anchor(g,'回流基座 · 2 Epochs on V3-Base',718,527,22);
  cell(g,415,619,370,108,'DeepSeek-V3-Base',P.cyan,32);
  cell(g,892,619,302,108,'SFT × 2 epochs',P.green,29);
  const train:XY[]=[[608,619],[733,619]];
  arrow(g,train,P.green);packet(g,train,on(b,'epochs',78),P.gold);
  const finish:XY[]=[[1051,619],[1195,619]];
  arrow(g,finish,P.gold);packet(g,finish,on(b,'finalRL',105),P.gold);
  cell(g,1447,619,465,108,'终局 RL   /   推理 + 通用偏好',P.purple,26);
  text(g,'Table 4    /    AIME 2024    /    pass@1',580,752,25,P.gloss);
  anchor(g,'反超得分 · R1 79.8% vs 79.2%',1372,745,22);
  text(g,'R1    79.8%',1196,804,27,P.green,mix(.55,1,on(b,'rScore')));
  text(g,'o1-1217    79.2%',1545,804,27,P.gloss,mix(.55,1,on(b,'oScore')));
}

export function distill(g:Stage,b:Clock){
  anchor(g,'纯监督学生 · Zero Student RL',600,164,31);
  text(g,'Table 5    /    AIME 2024 pass@1',1418,164,28);
  g.glass([214,243,399,462],P.gold);
  text(g,'R1 教师',414,313,38);
  const dots:XY[]=[[281,487],[341,428],[412,473],[480,393],[547,425]];
  g.path(dots,P.gold,3,1,true);
  dots.forEach(([x,y])=>{g.data([x-8,y-8,16,16],P.gold);});
  packet(g,dots,on(b,'teacher',95),P.white);
  text(g,'RL 搜出可读轨迹',414,565,27,P.gold);
  text(g,'教师承担搜索算力',414,635,24,P.gloss,mix(.6,1,on(b,'paid')));
  // One batch is copied to both students. Only the teacher has an RL path.
  text(g,'≈800K',805,329,45,P.lightCyan,1,'number');
  g.path([[614,426],[730,426],[748,412],[906,412],[924,426],[1016,426]],P.cyan,3,1,true);
  g.path([[614,486],[730,486],[748,500],[906,500],[924,486],[1016,486]],P.cyan,3,1,true);
  for(let i=0;i<6;i++){
    const x=652+54*i+26*on(b,'sft',150);
    g.data([x,446,26,21],P.blue);
  }
  text(g,'纯 SFT',812,560,31);
  text(g,'学生 RL 步数 = 0',812,629,24,P.green,mix(.68,1,on(b,'noRL')));
  g.glass([1028,229,673,500],P.blue);
  const bars=[
    {name:'千问蒸馏 · Qwen-32B: 72.6%',model:'R1-Distill-Qwen-32B',v:72.6,y:296,c:P.cyan,cue:'qwen'},
    {name:'羊驼蒸馏 · Llama-70B: 70.0%',model:'R1-Distill-Llama-70B',v:70,y:502,c:P.green,cue:'llama'},
  ];
  bars.forEach(({name,model,v,y,c,cue})=>{
    anchor(g,name,1365,y,27);
    text(g,model,1365,y+63,23,P.gloss);
    const x=1110,w=508,bar=y+103;
    g.rect([x,bar,w,33],P.axis,2,1,true);
    g.data([x,bar,w*v/100*mix(.12,1,on(b,cue,64)),33],c);
  });
  text(g,'0%',1111,683,20,P.gloss);
  text(g,'100%',1617,683,20,P.gloss);
}
