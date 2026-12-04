import {Clock, Stage, P, anchor, circuit, file, ink, mix, on, source, token, wire} from './ink';

export function stages(g: Stage,b: Clock) {
  const traces=on(b,'zero',70), filter=on(b,'filter',75), hero=on(b,'feedback',75);
  anchor(g,'阶段 1：300K 条无执行轨迹 · SWE-Zero Traces',635,169);
  anchor(g,'阶段 2：13K 条执行反馈轨迹 · SWE-Hero Traces',1402,240,1,26);
  // The teacher's file tools and the forbidden execution branch share one origin.
  g.glass([215,245,787,380],P.blue);
  ink(g,'150K real PRs',362,304,26,P.lightCyan);
  file(g,305,366,69,99,P.lightCyan,1);
  file(g,335,390,69,99,P.blue,1,1);
  wire(g,[[417,411],[507,411]],b.frame,P.blue);
  circuit(g,605,411,.92,P.blue);
  ink(g,'OpenHands  +  Qwen3-Coder-480B',656,552,26);
  ink(g,'Read / edit files',837,306,24,P.green);
  wire(g,[[687,408],[735,408],[774,353],[969,353]],b.frame,P.green);
  const ban=on(b,'ban',55);
  g.path([[687,412],[738,412],[774,472],[912,472]],P.coral,2,.55+.45*ban,true);
  const barX=mix(959,927,ban);
  g.line([barX-7,457,barX+7,487],P.coral,4,.6+.4*ban);
  g.line([barX+7,457,barX-7,487],P.coral,4,.6+.4*ban);
  anchor(g,'禁用 Python，剔除违纪轨迹 · Ban Python & Filter Cheats',633,700,.70+.30*filter,26);
  wire(g,[[1002,353],[1080,353],[1135,409],[1203,409]],b.frame,P.blue,.68+.32*traces);
  g.glass([1203,337,461,296],P.green,.72+.28*hero);
  ink(g,'Execution feedback',1434,398,30,P.green);
  for(let i=0;i<4;i++){
    const y=463+i*26;
    g.path([[1260,y],[1326,y],[1344,y-11],[1390,y-11],[1408,y],[1482,y]],P.green,2,.55+.45*hero,true);
    token(g,1507,y,16,9,P.green,.55+.45*hero);
  }
  ink(g,'13K',1590,496,47,P.green,.68+.32*hero,'number');
  g.path([[1514,633],[1514,686],[1341,686],[1341,640]],P.green,2,.57+.43*hero,true);
  ink(g,'Grounded fine-tuning',1434,586,25,P.white,.68+.32*hero);
  ink(g,'300K',1095,509,42,P.lightCyan,.70+.30*traces,'number');
}

export function rebench(g: Stage,b: Clock) {
  const first=on(b,'first',60), exec=on(b,'exec',70), other=on(b,'other',70);
  const join=on(b,'both',85), peak=on(b,'million',46);
  anchor(g,'v1：450K 个 PR 筛出 21K 道可执行题 · 450K PRs to 21K Tasks',607,151,1,26);
  anchor(g,'v2：合用 2 类任务 · Executable + Non-Executable',1340,231,1,25);
  g.glass([233,233,637,426],P.blue);
  ink(g,'SWE-rebench v1',551,292,35,P.lightCyan);
  ink(g,'3.4K repositories   /   450K PRs',551,370,27);
  // A sieve collapses the pull-request collection to verified Python tasks.
  g.path([[327,426],[775,426],[627,505],[627,530],[475,530],[475,505],[327,426]],P.blue,2.5,1,true);
  for(let i=0;i<13;i++)token(g,348+i*34,426,16,10,P.lightCyan);
  for(let i=0;i<4;i++)token(g,495+i*38,mix(487,548,first),19,9,P.green,.72+.28*first);
  ink(g,'21K executable Python tasks',551,602,29,P.green);
  ink(g,'SWE-rebench-v2',1350,315,33);
  const x=1029,w=625, y=430, split=x+w*32/152;
  g.data([x,y,split-x-3,55],P.green,.68+.32*exec);
  g.data([split,y,x+w-split,55],P.gold,.68+.32*other);
  ink(g,'32K exec',x+65,383,23,P.green);
  ink(g,'120K non-executable',split+(x+w-split)/2,383,25,P.gold);
  for(const [port,col] of [[x+65,P.green],[1456,P.gold]] as const)
    wire(g,[[port,487],[port,519],[1314,551],[1314,573]],b.frame,col,.62+.38*join,129);
  g.glass([1088,573,454,70],P.gold);
  ink(g,'Lightweight coder model',1315,608,26);
  ink(g,'12,000,000',1315,711,56+10*peak,P.gold,.5+.5*peak,'number');
  anchor(g,'轻量模型生成的轨迹 · Agent Trajectories',1315,783,.61+.39*peak,26);
  source(g,'Badertdinov et al., 2025 · SWE-rebench-v2');
}
