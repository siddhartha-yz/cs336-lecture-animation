import {Clock, Stage, P, type Point, anchor, circuit, file, ink, mix, on, source, token, wire} from './ink';

export function factory(g: Stage,b: Clock) {
  const setup=on(b,'setup',80), test=on(b,'verify',56), issue=on(b,'tasks',68);
  anchor(g,'128 个真实开源仓库 · 128 Real GitHub Repos',476,176);
  ink(g,'SWE-smith',475,265,42,P.lightCyan);
  for(let i=0;i<6;i++){
    const x=244+(i%3)*117, y=355+Math.trunc(i/3)*115;
    g.path([[x,y+85],[x,y],[x+35,y],[x+45,y+12],[x+94,y+12],[x+94,y+85],[x,y+85]],P.blue,2,1,true);
    g.path([[x+21,y+30],[x+21,y+65],[x+66,y+65]],P.lightCyan,2,.85);
    token(g,x+21,y+30,9,9,P.lightCyan);
    token(g,x+66,y+65,12,8,P.green);
  }
  g.path([[249,270],[249,229],[702,229],[702,270]],P.blue,2,.6,true);
  g.path([[802,627],[802,654],[1150,654],[1150,627]],P.green,2,.6+.4*test,true);
  wire(g,[[589,456],[673,456],[704,426],[767,426]],b.frame,P.lightCyan,.67+.33*setup);
  g.glass([767,261,418,356],P.blue);
  ink(g,'Setup agent',976,312,32);
  circuit(g,976,410,.91,P.blue,.63+.37*setup);
  ink(g,'Install dependencies',976,522,25,P.gloss);
  ink(g,'Run unit tests',976,571,25,P.green,.66+.34*test);
  anchor(g,'修改源码，用测试核验缺陷 · Inject & Verify Synthetic Bugs',977,697,.68+.32*test,25);
  wire(g,[[1185,427],[1267,427],[1304,464],[1348,464]],b.frame,P.green,.64+.36*test);
  for(let i=0;i<3;i++) file(g,1348+i*33,377-i*16,127,142,P.lightCyan,.7+.3*issue,i);
  ink(g,'~50K',1496,580,62,P.cyan,.62+.38*issue,'number');
  anchor(g,'约 50K 道可运行题 · Runnable SWE Tasks',1479,200,1,24);
  source(g,'Yang et al., 2025 · SWE-smith');
}

export function dependencies(g: Stage,b: Clock) {
  const past=on(b,'rewind',74), docker=on(b,'docker',74), stall=on(b,'bottleneck',70);
  anchor(g,'历史仓库难以开箱即跑 · Old Repos Fail to Build',531,176);
  // Checking out an older commit feeds an older manifest into the build.
  g.line([235,280,776,280],P.gloss,3,1,false,true);
  for(let i=0;i<7;i++)g.dot(254+i*81,280,7,P.blue,1,true);
  token(g,mix(740,335,past),280,18,22,P.gold);
  ink(g,'2-year-old GitHub PR',466,383,31,P.gold);
  file(g,372,441,91,112,P.blue);
  file(g,433,467,91,112,P.lightCyan,.95,1);
  wire(g,[[539,521],[648,521],[718,451],[815,451]],b.frame,P.blue);
  anchor(g,'依赖与容器泥潭 · Dependency & Docker Swamp',1220,219,1,27);
  const layers=['Package','Compiler','Repo-specific Docker build'];
  for(let i=0;i<3;i++){
    const y=322+i*106;
    g.glass([815,y,405,88],P.blue,.69+.31*docker);
    ink(g,layers[i],1017,y+44,25);
    const col=P.coral, a=.49+.51*on(b,['missing','docker','swamp'][i],60);
    const points:Point[]=[[1220,y+44],[1274,y+44],[1302,y+66],[1330,y+66]];
    g.path(points,col,2.4,a,true);
    token(g,1343,y+66,12,19,col,a);
    ink(g,['Missing package','Deprecated compiler','Broken build'][i],1514,y+66,25,col,a);
  }
  g.path([[841,651],[841,705],[1570,705],[1570,651]],P.coral,2,.62+.38*stall,true);
  anchor(g,'执行环境卡住规模扩张 · Execution Bottlenecks Scale',1198,747,.65+.35*stall,28);
}

export function execution(g: Stage,b: Clock) {
  const withRun=on(b,'withRun',100), noRun=on(b,'noRun',80), gap=on(b,'gap',55);
  ink(g,'MiniMax-M2.5   /   SWE-bench Verified',960,139,40);
  ink(g,'NVIDIA   ·   SWE-Zero   ·   2026',960,201,24,P.gloss);
  const left=700,w=940, y1=384,y2=582;
  g.path([[left,250],[left,671],[left+w,671]],P.gloss,2,.79,true);
  for(let i=0;i<=4;i++){
    const x=left+w*i/4;
    g.line([x,315,x,645],P.axis,1.5,.56,false,true,true);
    ink(g,i*25+'%',x,694,21,P.gloss,1,'number');
  }
  const bars=[
    {y:y1,rate:.802,u:withRun,col:P.blue,name:'有执行反馈 · With Execution',value:'80.2%'},
    {y:y2,rate:.695,u:noRun,col:P.gold,name:'禁用执行 · Execution-Free',value:'69.5%'},
  ];
  bars.forEach(({y,rate,u,col,name,value})=>{
    anchor(g,name,429,y-28,1,26);
    ink(g,value,429,y+44,48,col,.56+.44*u,'number');
    g.rect([left,y-30,w,60],P.axis,1.5,.80,true);
    g.rect([left,y-30,w*rate,60],col,2,.75,true);
    g.data([left,y-30,w*rate*(.08+.92*u),60],col);
  });
  const a=left+w*.695, z=left+w*.802;
  g.path([[a,512],[a,483],[z,483],[z,451]],P.gold,3,.55+.45*gap,true);
  ink(g,'10.7 pts',z+93,483,26,P.gold,.52+.48*gap,'number');
  anchor(g,'模型已内化代码语义 · Only a 10.7-Point Gap',960,773,.66+.34*gap,28);
  source(g,'Ludwig et al., 2026 · SWE-Zero');
}
