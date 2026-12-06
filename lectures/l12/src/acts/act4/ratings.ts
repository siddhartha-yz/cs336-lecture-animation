import {P, bead, between, contact, ease, ellipse, mix, on, type, until,
  type Point, type Scene, type Stage} from './geometry';

function ratingDifference(g: Stage, x: number, y: number) {
  g.tex('R_A - R_B', x, y, 36, 'formula', {color: P.white});
}

const logistic = (d: number) => 1 / (1 + Math.exp(-d));
const curvePoint = (d: number): Point => [627+92*d, 663-417*logistic(d)];

// Directional votes for the pictured edges, counted in the first 2,048 records of train.csv (ties omitted).
// https://huggingface.co/datasets/lmarena-ai/arena-human-preference-55k/tree/18c298340948c0e7f7727399fd459cca6ce0ca6f
// In node order: gpt-3.5-turbo-0613, gpt-4-1106-preview, gpt-4-0613, claude-2.1,
// gpt-4-0314, claude-1, claude-instant-1, vicuna-13b, claude-2.0, llama-2-70b-chat,
// vicuna-33b, pplx-7b-online, gpt-3.5-turbo-1106. Names stay hidden on the voting apparatus.
type Match = [left: number, right: number, leftWins: number, rightWins: number];
const matches: Match[] = [
  [0,1,5,18],[0,2,8,5],[0,3,1,5],[1,3,27,12],[2,4,6,6],[3,5,10,13],[3,6,4,6],
  [4,7,4,1],[5,8,6,1],[6,8,2,2],[6,9,4,3],[7,9,2,5],[8,10,1,1],[9,11,2,5],
  [10,12,2,3],[11,12,7,1],
];

// Bradley–Terry minorization-maximization, once for each observed comparison graph.
// Center on the established nodes in both fits to keep the rail's reference point fixed.
function fitRatings(sample: Match[], count: number, established = count): number[] {
  const wins = Array<number>(count).fill(0);
  for (const [i,j,ij,ji] of sample) {wins[i]+=ij; wins[j]+=ji;}
  let strengths=Array<number>(count).fill(1);
  for (let iter=0;iter<500;iter++) {
    const exposure=Array<number>(count).fill(0);
    for (const [i,j,ij,ji] of sample) {
      const e=(ij+ji)/(strengths[i]+strengths[j]);
      exposure[i]+=e; exposure[j]+=e;
    }
    const next=wins.map((n,i)=>n/exposure[i]);
    const change=Math.max(...next.map((n,i)=>Math.abs(Math.log(n/strengths[i]))));
    strengths=next;
    if (change<1e-9) break;
  }
  const logs=strengths.map(Math.log), mean=logs.slice(0,established).reduce((s,x)=>s+x,0)/established;
  return logs.map(x=>x-mean);
}

const trio=[1,3,0];
const duelSample: Match[]=matches.filter(([l,r])=>trio.includes(l)&&trio.includes(r))
  .map(([l,r,lr,rl])=>[trio.indexOf(l),trio.indexOf(r),lr,rl]);
const wins=trio.map(()=>[0,0,0]);
for (const [i,j,ij,ji] of duelSample) {wins[i][j]=ij; wins[j][i]=ji;}
const logStrength=fitRatings(duelSample,3);
const ratingUnits=218/Math.max(...logStrength.map(Math.abs));
const modelColors = [P.lightCyan,P.purple,P.green];

export const ratings: Scene = (g,b) => {
  const elo=on(b,'elo'), gap=between(b,'gap','probability'), half=on(b,'half',30);
  type(g,'分差平滑映射胜出概率 · Rating Gap → Win Prob',230,131,32,
    until(b,'half'),P.white,'left');
  g.tex('P(A \\text{ beats } B)', 287, 209, 31, 'formula', {align: 'left', color: P.white});
  g.line([252,663,1016,663],P.axis,2.2,1,true,true);
  g.line([260,672,260,228],P.axis,2.2,1,true,true);
  for (const [p,word] of [[0,'0'],[.5,'1/2'],[1,'1']] as const) {
    const y=663-417*p;
    g.line([252,y,268,y],P.white,1.6,1);
    type(g,word,229,y,26,p===.5?mix(.68,1,half):1,p===.5?P.gold:P.white,'right','number');
  }
  type(g,'0',627,704,25);
  ratingDifference(g,942,718);
  const points: Point[]=[];
  for (let i=0;i<=96;i++) points.push(curvePoint(-3.9+7.8*i/96));
  g.path(points,P.blue,4.8,mix(.44,1,elo),true);
  const trace=between(b,'maps','probability');
  const highlight: Point[]=[];
  for (let i=0;i<=40;i++) highlight.push(curvePoint(-2.55+4.8*trace*i/40));
  g.path(highlight,P.lightCyan,2.1,on(b,'maps')*until(b,'half'),true);
  const d=mix(mix(-2.55,2.25,gap),0,between(b,'probability','half'));
  const [x,y]=curvePoint(d);
  g.line([260,y,x,y],P.lightCyan,1.8,mix(.36,1,elo)*(1-half),false,true,true);
  g.line([260,y,x,y],P.gold,1.8,half,false,true,true);
  g.line([x,y,x,663],P.lightCyan,1.7,mix(.36,1,elo),false,true,true);
  bead(g,x,y,10,P.lightCyan,1-half);
  bead(g,627,curvePoint(0)[1],10,P.gold,half);
  ellipse(g,627,curvePoint(0)[1],21,21,P.gold,2,half);
  type(g,'同分对称对决胜率一半 · Equal Ratings → P = 1/2',230,795,30,half,P.white,'left');

  type(g,'Elo / Bradley–Terry',1134,132,37,mix(.6,1,on(b,'bradley')),P.white,'left');
  type(g,'Observed ballots',1134,210,30,1,P.white,'left');
  type(g,'Row wins / column wins',1698,210,24,on(b,'votes'),P.white,'right');
  const labels=['A','B','C'], sx=1234, sy=294, dx=148, dy=62;
  const votes=on(b,'votes');
  labels.forEach((s,i)=>{
    type(g,s,sx+i*dx+57,252,26,1,modelColors[i]);
    type(g,s,1182,sy+i*dy+18,26,1,modelColors[i]);
    labels.forEach((_,j)=>{
      const xx=sx+dx*j, yy=sy+dy*i, w=116;
      g.rect([xx,yy,w,36],P.blue,1.4,.8,true);
      if(i===j){
        g.line([xx+9,yy+28,xx+w-9,yy+8],P.axis,1.5,.92);
        return;
      }
      const fraction=wins[i][j]/(wins[i][j]+wins[j][i]);
      g.data([xx,yy,w*fraction,36],modelColors[i],.86*votes);
      g.data([xx+w*fraction,yy,w*(1-fraction),36],modelColors[j],.86*votes);
    });
  });
  const fit=between(b,'fit','ranks'), ready=on(b,'likelihood');
  type(g,'Relative ratings',1134,512,32,until(b,'fit'),P.white,'left');
  g.tex('\\max \\sum \\log P(\\text{observed vote})', 1134, 512, 28, 'formula', {align: 'left', color: P.gold, a: on(b, 'fit'), write: on(b, 'fit')});
  const mid=1418;
  g.line([mid,552,mid,747],P.axis,1.8,1,false,true);
  logStrength.forEach((s,i)=>{
    const yy=576+72*i, xx=mid+ratingUnits*s*fit;
    type(g,labels[i],1169,yy,28,1,modelColors[i]);
    g.line([1220,yy,1698,yy],P.axis,1.3,1,false,true);
    g.line([mid,yy,xx,yy],modelColors[i],4,ready,false,true);
    bead(g,xx,yy,10,modelColors[i],mix(.32,1,on(b,'scalar')));
  });
  type(g,'极大似然拟合全局榜单 · MLE Fits Relative Order',1700,795,29,on(b,'ranks'),P.white,'right');
};

const nodes: Point[] = [[747,369],[842,235],[869,487],[952,349],[1026,570],[1077,211],
  [1163,405],[1220,624],[1305,259],[1373,478],[1499,332],[1513,585]];
const edges=matches.slice(0,-2);
const joins=matches.slice(-2).map(([i])=>i);
const newNode: Point = [1650,445];
const oldRatings=fitRatings(edges,nodes.length);
const newRatings=fitRatings(matches,nodes.length+1,nodes.length);
const low=Math.min(...oldRatings,...newRatings), high=Math.max(...oldRatings,...newRatings);
const onRail=(rating: number)=>mix(780,1668,(rating-low)/(high-low));

function matrix(g: Stage, newInk: number, links: number) {
  const x=224, y=274, pitch=26, n=nodes.length+1;
  const cell=(r: number,c: number,color: typeof P.cyan | typeof P.gold,a: number)=>{
    g.data([x+c*pitch+4,y+r*pitch+4,pitch-8,pitch-8],color,.86*a);
  };
  g.rect([x,y,pitch*n,pitch*n],P.blue,1.8,1,true);
  for (let i=1;i<n;i++) {
    g.line([x+i*pitch,y,x+i*pitch,y+n*pitch],P.axis,1.1,.8);
    g.line([x,y+i*pitch,x+n*pitch,y+i*pitch],P.axis,1.1,.8);
  }
  for (let i=0;i<n;i++) {
    const xx=x+i*pitch,yy=y+i*pitch;
    g.line([xx+5,yy+pitch-5,xx+pitch-5,yy+5],P.axis,1.3,.88);
  }
  for (const [a,b] of edges) {cell(a,b,P.cyan,links); cell(b,a,P.cyan,links);}
  for (const a of joins) {cell(a,n-1,P.gold,newInk); cell(n-1,a,P.gold,newInk);}
}

export const sparse: Scene = (g,b) => {
  const sparseInk=on(b,'sparse'), connected=on(b,'connected'), add=on(b,'newModel',45);
  const weld=between(b,'fresh','connect'), refit=between(b,'connect','update');
  type(g,'无须全量逐对同题交手 · No All-Pairs Matrix Needed',218,138,31,
    until(b,'sparse'),P.white,'left');
  type(g,'Played pairs',224,221,34,1,P.white,'left');
  matrix(g,weld,mix(.46,1,on(b,'prompt')));
  // Pick out one empty pair while the lecturer explains why the matrix need not be full.
  g.rect([224+8*26,274+2*26,26,26],P.gold,2.3,on(b,'all')*until(b,'sparse'),true);
  type(g,'Model × model',390,667,29);
  type(g,'Arena match graph',1698,130,40,mix(.67,1,on(b,'network')),P.white,'right');
  g.rect([newNode[0]-40,newNode[1]-40,80,80],P.gold,1.8,.34*(1-add),true,true);
  for (const [i,[a,c]] of edges.entries()) {
    const n=nodes[a], m=nodes[c];
    g.line([...n,...m],P.cyan,2.6,mix(.55,1,sparseInk),false,true);
    contact(g,[n,m],ease((between(b,'sparse','connected')-i/32)/.59),P.gold,4);
  }
  nodes.forEach(([x,y],i)=>bead(g,x,y,i===6?15:11,i===6?P.gold:P.blue));
  joins.forEach((i,k)=>{
    const t=ease((weld-.22*k)/(1-.22*k)),[x,y]=nodes[i];
    g.line([newNode[0],newNode[1],mix(newNode[0],x,t),mix(newNode[1],y,t)],P.gold,3,t,false,true);
  });
  bead(g,...newNode,15,P.gold,add);
  type(g,'New model',1650,371,27,add);
  type(g,'比较图连通即解全局分 · Connected Graph Suffices',714,683,31,
    connected*until(b,'newModel'),P.white,'left');

  // This is an ordinal rail. Only observations on the joined node can move the old marks.
  g.line([753,752,1700,752],P.blue,2.1,mix(.55,1,on(b,'elo')),true,true);
  oldRatings.forEach((rating,i)=>{
    const x=onRail(mix(rating,newRatings[i],refit));
    g.line([x,742,x,762],i===6?P.gold:P.lightCyan,2.3,mix(.40,1,connected),false,true);
  });
  bead(g,mix(1685,onRail(newRatings[nodes.length]),refit),752,9,P.gold,on(b,'connect'));
  type(g,'Relative ratings',733,803,26,1,P.white,'left');
  type(g,'随时平滑接纳新模型 · Natural Continuous Updates',1700,803,28,on(b,'newModel'),P.white,'right');
};
