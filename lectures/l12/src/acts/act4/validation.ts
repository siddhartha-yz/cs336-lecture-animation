import {P, bead, between, bracket, contact, cross, ease, ellipse, glass, mix, on, source,
  tick, type, until, type Point, type Scene} from './geometry';

// Paired midranks of the models with both columns present in Dubois et al.'s paper snapshot.
// https://github.com/tatsu-lab/alpaca_eval/blob/a291ea779e35e1e5533e492ac5bde6d958808cdc/notebooks/benchmarks.csv
// Arena Elo [Feb 2, 2024] and LC AlpacaEval 2.0, descending. Preserve the two Arena ties.
const publishedRanks: Point[] = [
  [1,1],[2,2],[3,5],[4,4],[5,7],[6,6],[7,3],[8.5,8],[8.5,10],[10,9],
  [11,13],[12,15],[13,16],[14,14],[15,12],[16,19],[17,11],[18,17],[19,20],
  [20,23],[21,24],[22,22],[23.5,18],[23.5,21],[25,27],[26,25],[27,26],
  [28,32],[29,29],[30,31],[31,28],[32,34],[33,30],[34,36],[35,33],
  [36,35],[37,37],[38,38],
];
const rankPosition = ([arena,alpaca]: Point): Point =>
  [mix(318,1010,(38-arena)/37),mix(663,244,(38-alpaca)/37)];

export const metric: Scene = (g,b) => {
  const metric=on(b,'metric'), rank=on(b,'rank'), corr=on(b,'correlation',22);
  type(g,'如何评测新指标本身 · Evaluating the Metric Itself',221,105,32,
    mix(.57,1,metric)*until(b,'controlled'),P.white,'left');
  type(g,'Length-Controlled AlpacaEval Rank',285,175,31,1,P.white,'left');
  g.line([287,686,1048,686],P.axis,2.2,1,true,true);
  g.line([294,692,294,225],P.axis,2.2,1,true,true);
  for (const k of [38,1]) {
    const [x,y]=rankPosition([k,k]);
    g.line([x,680,x,692],P.white,1.6,1);
    g.line([286,y,301,y],P.white,1.6,1);
    type(g,String(k),x,720,25);
    type(g,String(k),262,y,25,1,P.white,'right');
  }
  type(g,'Chatbot Arena Rank',663,772,34);
  g.line([318,663,1010,244],P.blue,2.1,.85,false,true,true);
  const build=between(b,'rank','reference');
  publishedRanks.forEach((p,i)=>{
    const weight=ease((build-(37-i)*.012)/.53);
    const [x,y]=rankPosition(p);
    bead(g,x,y,6.7,P.lightCyan,mix(.26,1,weight));
  });
  const [hx,hy]=rankPosition([17,11]), project=on(b,'evaluate',70)*until(b,'controlled');
  g.line([hx,683,hx,mix(683,hy,project)],P.gold,1.8,project,false,true,true);
  g.line([296,hy,mix(296,hx,project),hy],P.gold,1.8,project,false,true,true);
  ellipse(g,hx,hy,14,14,P.gold,2,project);
  const tested=on(b,'tested'), beyond=on(b,'outgrow',24);
  type(g,'模型强过裁判相关易失灵 · May Break Beyond Judge Tier',1702,124,30,
    tested,P.white,'right');
  g.rect([1158,200,544,104],P.gold,2,mix(.25,1,tested),true,true);
  type(g,'Models stronger than GPT-4 Preview?',1430,252,29,tested);
  const reach: Point[]=[[1025,235],[1084,199],[1127,199]];
  g.path(reach,P.gold,2.2,on(b,'fray'),true,true);
  contact(g,reach,beyond,P.gold);

  type(g,'Spearman rank correlation',1158,373,33,mix(.64,1,rank),P.white,'left');
  g.tex('r = ?', 1429, 488, 78, 'formula', {color: P.lightCyan, a: until(b, 'correlation')});
  g.tex('r = 0.98', 1429, 488, 78, 'number', {color: P.gold, a: corr});
  bracket(g,1280,1578,561,P.gold,on(b,'proxy')*until(b,'tested'));
  glass(g,[1158,591,544,123],P.blue);
  type(g,'Model-set rank correlation',1430,628,29,mix(.68,1,corr));
  type(g,'≠  Per-item agreement',1430,676,29,corr);
  type(g,'长度控制版相关 0.98 · r = 0.98 With Arena',1702,777,30,
    corr*until(b,'outgrow'),P.white,'right');
  source(g,'Dubois et al., 2024',corr);
};

export const wildBench: Scene = (g,b) => {
  const tasks=on(b,'tasks'), million=on(b,'million'), list=on(b,'checklist');
  type(g,'百万对话抽 1,024 条 · 1,024 From 1M Real Chats',216,132,30,
    tasks*until(b,'checklist'),P.white,'left');
  type(g,'WildBench',218,221,45,1,P.white,'left');
  type(g,'1,000,000',218,307,49,million,P.white,'left','number');
  type(g,'Real chats',218,361,30,1,P.white,'left');
  const top: Point[]=[[220,407],[581,407],[458,548],[458,572]];
  const bottom: Point[]=[[220,407],[345,548],[345,572]];
  g.path(top,P.cyan,2.5,1,true); g.path(bottom,P.cyan,2.5,1,true);
  for (let r=0;r<3;r++) for (let c=0;c<7-2*r;c++) {
    const x=261+38*r+c*46, y=438+r*37;
    const t=ease((between(b,'chats','million')-.035*(c+r))/.7);
    const picked=c===r+1;
    bead(g,x,y,5.3,P.lightCyan,mix(.9,picked?.24:.68,t));
    if(picked) bead(g,mix(x,380+21*r,t),mix(y,558,t),6,P.gold,t);
  }
  type(g,'1,024',396,625,48,tasks,P.gold,'center','number');
  type(g,'Challenging tasks',396,684,29,1);
  const select: Point[]=[[486,559],[603,559],[603,352],[659,352]];
  g.path(select,P.lightCyan,2.4,1,true);
  contact(g,select,between(b,'instead','checklist'),P.gold);

  // Condensed criteria from WildBench v2, session df80fe35b4b544b4.
  // The pictured two-line response supplies a distinction and a function, but no example.
  glass(g,[675,214,537,515],P.blue);
  type(g,'GPT-4 judge',706,261,33,1,P.white,'left');
  g.line([704,301,1181,301],P.blue,1.5,.94);
  type(g,'Routing tables vs. topologies',706,344,31,1,P.white,'left','sample');
  type(g,'Table → next hop',707,399,27,on(b,'instead'),P.lightCyan,'left','sample');
  type(g,'Topology → layout of links',707,441,27,on(b,'instead'),P.lightCyan,'left','sample');
  g.line([704,483,1181,483],P.blue,1.5,.94);
  type(g,'Does the answer seem good?',944,593,33,on(b,'vague')*until(b,'instead'));
  const criteria=['Distinguishes the two','Explains the table’s role','Gives an example'];
  criteria.forEach((s,i)=>{
    const y=532+i*72, a=on(b,['verify','item','lastItem'][i],20);
    g.rect([713,y-15,30,30],P.lightCyan,1.8,list*mix(.7,1,on(b,'criterion')),true);
    if (i===2) cross(g,728,y,8,P.coral,a); else tick(g,728,y,8,P.green,a);
    type(g,s,773,y,28,list,P.white,'left');
  });
  type(g,'逐题定制清单精细打分 · Task-Specific Checklists',704,785,28,
    list*until(b,'arena'),P.white,'left');

  const corr=on(b,'correlation'), loop=between(b,'why','circular');
  type(g,'WildBench ranks',1488,278,32,1);
  type(g,'Arena ranks',1488,618,32,1);
  const forward: Point[]=[[1635,303],[1688,355],[1688,535],[1635,586]];
  const back: Point[]=[[1334,586],[1279,535],[1279,355],[1334,303]];
  g.path(forward,P.lightCyan,2.6,mix(.28,1,corr),true);
  g.line([1662,560,1635,586],P.lightCyan,2.6,corr,true);
  g.path(back,P.gold,2.6,loop,true);
  g.line([1306,330,1334,303],P.gold,2.6,loop,true);
  contact(g,back,loop,P.gold);
  g.tex('r = 0.95', 1482, 445, 60, 'number', {color: P.gold, a: corr});
  type(g,'Is Arena ground truth?',1486,695,29,on(b,'why'));
  type(g,'相关 0.95 隐含循环 · r = 0.95 & Circularity',1700,785,28,on(b,'arena'),P.white,'right');
  source(g,'Lin et al., 2024 · WildBench',on(b,'bench'));
};

export const direction: Scene = (g,b) => {
  type(g,'Pairwise vote',222,169,36,mix(.7,1,on(b,'habits')),P.white,'left');
  type(g,'两两比拼优于绝对打分 · Pairwise Beats 7/10 vs 8/10',217,791,29,
    on(b,'pair')*until(b,'humans'),P.white,'left');
  const pair=on(b,'pair'), direction=on(b,'direction');
  glass(g,[217,239,184,100],P.lightCyan);
  glass(g,[481,239,184,100],P.purple);
  type(g,'A',309,289,49,1); type(g,'B',573,289,49,1);
  type(g,'>',441,289,46,direction,P.gold,'center','formula');
  bracket(g,219,664,399,P.lightCyan,pair);
  type(g,'Directional preference',441,453,31,direction);
  const x=265, x7=x+39*7, x8=x+39*8, y=625;
  type(g,'Absolute score',221,547,31,1,P.white,'left');
  g.line([x,y,x+39*10,y],P.axis,2,1,false,true);
  for (let i=0;i<=10;i++) g.line([x+39*i,y-9,x+39*i,y+9],P.white,1.3,.90);
  g.data([x7,y-5,x8-x7,10],P.gold,.86*on(b,'eight'));
  bead(g,x7,y,8,P.gold,on(b,'seven')); bead(g,x8,y,8,P.gold,on(b,'eight'));
  g.path([[x7,638],[x7-12,649],[x7-43,649]],P.gold,1.5,on(b,'seven'),true);
  g.path([[x8,638],[x8+12,649],[x8+43,649]],P.gold,1.5,on(b,'eight'),true);
  type(g,'7/10',x7-25,682,28,on(b,'seven'),P.white,'right','number');
  type(g,'8/10',x8+24,682,28,on(b,'eight'),P.white,'left','number');

  type(g,'人机多路裁判交叉核验 · Triangulate Multiple Judges',959,128,29,
    on(b,'humans')*until(b,'rubric'),P.white);
  const tri: Point[]=[[949,292],[760,553],[1138,553]];
  const judges=['Human voter','LM judge A','LM judge B'], inks=[P.gold,P.lightCyan,P.purple];
  const link=between(b,'triangulate','confidence');
  tri.forEach(([vx,vy],i)=>{
    const end=tri[(i+1)%3], route: Point[]=[[vx,vy],end];
    g.path(route,inks[i],2.5,mix(.28,1,link),true);
    contact(g,route,link,inks[i]);
    g.line([vx,vy,949,448],inks[i],1.6,mix(.22,.9,link),false,true,true);
  });
  tri.forEach(([vx,vy],i)=>{
    bead(g,vx,vy,14,inks[i]);
    type(g,judges[i],vx,vy+(i?56:-48),29,i?on(b,'models'):on(b,'humans'));
  });
  bead(g,949,448,10,P.green,on(b,'confidence'));
  ellipse(g,949,448,23,23,P.green,2.1,on(b,'confidence'));
  type(g,'Shared verdict',949,681,31,on(b,'confidence'));

  const rubric=on(b,'rubric');
  glass(g,[1274,205,429,509],P.green);
  type(g,'Explicit rubric',1307,266,37,1,P.white,'left');
  g.line([1305,322,1672,322],P.green,1.6,.92);
  const names=['Distinction','Function','Example'];
  names.forEach((s,i)=>{
    const yy=379+89*i;
    g.rect([1308,yy-15,30,30],P.green,2,1,true);
    type(g,s,1370,yy,31,mix(.65,1,rubric),P.white,'left');
    tick(g,1323,yy,9,P.green,on(b,'checklist',28+i*20));
  });
  type(g,'Human + LM',1488,653,31,on(b,'crowd'));
  const hand: Point[]=[[1164,552],[1214,552],[1214,377],[1263,377]];
  g.path(hand,P.green,2,mix(.4,1,rubric),true);
  contact(g,hand,between(b,'rubric','checklist'),P.gold);
  contact(g,hand,on(b,'grading',74),P.green);
  type(g,'评分细则乃人机共同基石 · Rubrics Essential for All',1703,791,29,rubric,P.white,'right');
};
