import {Clock, Stage, P, anchor, between, bracket, clamp, credit, ease, ink, mix, on, packet, strip, wire, type Point} from './ink';

// Narayanan et al., SC21, Tables 1 and 2. Table 2 gives the combined model-parallel
// degree for 175B. Its DP and peak fraction below are 384/96 and 153/312 respectively.
const runs = [
  {size:'1.7B', tp:1, pp:1, dp:32, gpus:'32', peak:44},
  {size:'18.4B', tp:8, pp:1, dp:32, gpus:'256', peak:43},
  {size:'39.1B', tp:8, pp:2, dp:32, gpus:'512', peak:44},
  {size:'175B*', tp:0, pp:0, dp:4, gpus:'384', peak:49},
  {size:'530B', tp:8, pp:35, dp:9, gpus:'2,520', peak:52},
  {size:'1,008B', tp:8, pp:64, dp:6, gpus:'3,072', peak:52},
];
export function megatronSweep(g: Stage, b: Clock) {
  const chapter = 1-ease((b.frame-216)/24), open = ease((b.frame-222)/24);
  if (chapter > 0) {
    const rise = ease((b.frame+1)/27);
    ink(g,'ACT VII',960,295,27,P.lightCyan,chapter);
    g.text('前沿训练实录',960,418,77,'format',{color:P.white,a:chapter,rise});
    ink(g,'Anatomy of Frontier Runs',960,520,40,P.gold,chapter);
  }
  if (open <= 0) return;
  anchor(g,'扩展实测','Megatron-LM',208,115,47,open,'left',P.white,open);
  ink(g,'A100  /  1B → 1T',1710,118,32,P.lightCyan,open*on(b,'cards'),'right');
  const left=208, right=1252, head=223, first=301, pitch=72;
  const cols=[left+20,423,565,715,884,1088];
  ['Model','TP','PP','DP','A100s','% of peak'].forEach((s,i) =>
    ink(g,s,cols[i],head,27,[P.white,P.cyan,P.orange,P.green,P.white,P.white][i],open,i===0?'left':'center'));
  wire(g,left,head+35,right,head+35,P.white,open*.65);
  wire(g,left,first+5*pitch+43,right,first+5*pitch+43,P.white,open*.65);
  const sweep=between(b,'small','trillion'), tp=on(b,'focus'), pp=on(b,'pipeline'), dp=on(b,'sixWay');
  const peak=on(b,'utilization'), table=on(b,'table');
  runs.forEach((r,i) => {
    const y=first+i*pitch;
    const a=open*(i===0?1:ease((sweep*6-i+.4)/.8));
    ink(g,r.size,cols[0],y,34,P.white,a,'left');
    if (r.tp) {
      ink(g,String(r.tp),cols[1],y,34,P.cyan,a*(.45+.55*tp));
      ink(g,String(r.pp),cols[2],y,34,P.orange,a*(.45+.55*pp));
    } else ink(g,'TP × PP = 96',494,y,25,P.white,a*(.45+.55*table));
    ink(g,String(r.dp),cols[3],y,33,P.green,a*(.50+.50*(i===0?on(b,'data'):dp)));
    ink(g,r.gpus,cols[4],y,31,P.white,a);
    const barX=985, w=165;
    g.rect([barX,y-8,w,16],P.axis,1.5,a,true);
    g.data([barX,y-8,w*r.peak/100,16],P.green,a*(.5+.5*peak));
    ink(g,r.peak+'%',1226,y,27,P.white,a,'right');
  });
  const profile=runs.map((r,i):Point=>[985+165*r.peak/100,first+i*pitch]);
  const flat=on(b,'flat');
  g.path(profile,P.green,2.5,flat,true);
  for (const point of profile) g.dot(...point,5,P.green,flat);
  // A measured TP=8 ceiling, and the separate fixed-model throughput experiment (Fig. 13).
  const chart=on(b,'tensor',45)*open, cliff=on(b,'sixteen',28)*open;
  ink(g,'GPU throughput',1510,252,31,P.white,chart);
  const start:Point=[1340,425], crest:Point=[1487,335], end:Point=[1667,465];
  g.line([1320,551,1695,551],P.axis,2,chart,true,true);
  g.path([start,crest],P.cyan,5,chart,true);
  g.dot(...crest,8,P.gold,chart,true);
  const tip:Point=[mix(crest[0],end[0],cliff),mix(crest[1],end[1],cliff)];
  g.path([crest,tip],P.coral,5,cliff,true);
  g.dot(...tip,7,P.coral,cliff,true);
  ink(g,'TP = 8',crest[0],594,27,P.cyan,chart);
  ink(g,'16',end[0],594,27,P.coral,cliff);
  anchor(g,'跨机','Cross-node',1510,669,29,cliff,'center');
  const ppProgress=between(b,'two','sixtyFour');
  const ppY=mix(first+2*pitch,first+5*pitch,ppProgress);
  wire(g,654,first+2*pitch,654,first+5*pitch,P.orange,pp*.45);
  g.line([654,ppY,628,ppY],P.orange,2.5,pp,true,true);
  ink(g,'* 175B  ·  PTD-P, Table 2',left,758,22,P.white,open*table,'left','source');
  ink(g,'8 × 64 × 6 = 3,072',right,765,34,P.gold,open*dp,'right');
  credit(g,'Narayanan et al., 2021',open*on(b,'study'));
}

export function denseRecipes(g: Stage, b: Clock) {
  const olmo=on(b,'olmo'), single=on(b,'single'), gather=on(b,'focus'), dense=on(b,'dense',45);
  anchor(g,'稠密模型','Dense pretraining',208,116,45);
  ink(g,'AI2 OLMo 7B',260,220,39,P.green,.35+.65*olmo,'left');
  ink(g,'Dolma',818,221,27,P.white,on(b,'dolma'),'right');
  ink(g,'TP = 1    PP = 1',260,270,28,P.white,single,'left');
  // Each column owns one parameter shard. A prefetched layer assembles while
  // the preceding layer is still doing local math.
  const x=254, y=310, pitch=143;
  const load=between(b,'fits','gathered');
  for (let rank=0; rank<4; rank++) {
    const X=x+rank*pitch;
    g.rect([X,y,115,225],P.green,2,.36+.64*gather,true);
    for (let layer=0; layer<4; layer++) {
      const sy=y+22+layer*50;
      const hot=layer===0?.90:layer===1?.20+.72*load:.20;
      g.data([X+18,sy,78,26],P.green,hot*(.45+.55*olmo));
    }
    wire(g,X+57,y+225,X+57,563,P.green,.32+.54*gather);
  }
  wire(g,x+57,563,x+3*pitch+57,563,P.green,.36+.6*gather,3);
  for (let rank=0; rank<4; rank++) {
    const X=x+57+rank*pitch, target=427+rank*99;
    const t=ease(clamp(load*1.35-.10*rank));
    g.data([mix(X-16,target,t),mix(554,614,t),mix(32,93,t),mix(13,31,t)],P.green,gather*(.22+.78*t));
  }
  const prefetched=on(b,'prefetch');
  ink(g,'W(k + 1)',218,631,30,P.white,prefetched,'left');
  ink(g,'GEMM k',218,704,30,P.white,on(b,'fits'),'left');
  g.rect([427,689,390,30],P.green,2,on(b,'fits'),true);
  g.data([427,689,390*load,30],P.green,on(b,'fits')*.85);
  anchor(g,'分片预取','FSDP prefetch',534,798,30,gather,'center');
  const x2=1025,w=647, context=.20+.80*dense;
  ink(g,'Yi  /  DeepSeek-V1',x2,220,39,P.white,.28+.72*on(b,'yi'),'left');
  ink(g,'34B–67B',x2+w,266,30,P.gold,dense,'right');
  g.rect([x2,307,w,366],P.green,2,context,true);
  ink(g,'ZeRO-1 DP',x2+24,348,30,P.white,on(b,'zero'),'left');
  const pipe=on(b,'pipeline');
  for (const X of [x2+32,x2+w-216]) {
    g.glass([X,412,184,192],P.orange,context*(.32+.25*on(b,'threeD')+.43*pipe));
    for (let lane=0; lane<4; lane++)
      g.data([X+23+lane*36,481,27,72],P.cyan,context*(.40+.60*on(b,'tensor')));
  }
  ink(g,'⋯',x2+w/2,508,43,P.orange,context);
  wire(g,x2+216,553,x2+w-216,553,P.orange,context);
  packet(g,[[x2+216,553],[x2+w-216,553]],b.frame/126,P.gold,pipe);
  bracket(g,x2+50,x2+w-50,637,-10,P.orange,pipe);
  ink(g,'TP + SP',x2+w/2,733,34,P.cyan,on(b,'sequence'));
  ink(g,'PP',x2+w/2,805,30,P.orange,pipe);
  const arrow=between(b,'dense','deepseek');
  g.line([864,505,mix(864,971,arrow),505],P.gold,3,dense,true,true);
}

const torusSlices=[286,823];
function slice(g: Stage, x: number, z: number, wrap: number, wide: number, phase: number) {
  const y=378, dx=103, dy=91, right=x+3*dx, bottom=y+2*dy;
  for (let r=0;r<3;r++) {
    const Y=y+r*dy;
    wire(g,x,Y,right,Y,P.lightCyan,.65,3);
    // Each row's boundary edge returns to *the same* row; mirrored side lanes keep it distinct.
    const outer=18+14*r, below=bottom+37+13*r;
    const loop:Point[]=[[x,Y],[x-outer,Y],[x-outer,below],[right+outer,below],[right+outer,Y],[right,Y]];
    g.path(loop,P.lightCyan,1.7,wrap*(.42+.14*r),true);
    if (r===1) packet(g,loop,phase,P.lightCyan,wrap);
  }
  for (let c=0;c<4;c++) {
    const X=x+c*dx;
    wire(g,X,y,X,bottom,P.lightCyan,.6,2);
    const rightLane=X+21;
    g.path([[X,y],[X,y-33],[rightLane,y-33],[rightLane,bottom+19],[X,bottom+19],[X,bottom]],P.blue,1.5,wrap*.63,true);
    for (let r=0;r<3;r++) {
      const hot=wide * (r===1?1:.04);
      g.data([X-13,y+r*dy-13,26,26],r===1?P.cyan:P.lightCyan,.55+.45*hot);
    }
  }
  ink(g,'z = '+z,(x+right)/2,688,26,P.white,.72);
}
export function gemmaTorus(g: Stage, b: Clock) {
  const outer=on(b,'fsdp'), topology=on(b,'focus',35), wide=on(b,'wide',30), closed=on(b,'wrap',25);
  anchor(g,'环网','Gemma 2',208,116,47);
  ink(g,'Google TPU  /  3D torus',1708,118,32,P.lightCyan,on(b,'gemma')*(.60+.40*topology),'right');
  g.rect([192,250,1060,487],P.green,2,.27+.73*outer,true,true);
  ink(g,'FSDP',223,290,26,P.green,outer,'left');
  // The two planar slices expose the third dimension without an isometric projection.
  const zWire:Point[]=[[595,378],[665,378],[665,303],[1205,303],[1205,378],[1132,378]];
  g.path(zWire,P.gold,2.5,topology,true);
  packet(g,zWire,b.frame/195,P.gold,topology);
  torusSlices.forEach((x,z)=>slice(g,x,z,topology,wide,b.frame/210+.22*z));
  ink(g,'Wide TP + SP',1326,304,39,P.cyan,on(b,'tensor'),'left');
  const partitions=.26+.74*on(b,'sequence');
  strip(g,[1328,364,100,34],3,P.cyan,partitions);
  strip(g,[mix(1489,1572,wide),364,100,34],3,P.cyan,partitions);
  ink(g,'⋯',mix(1457,1500,wide),380,29,P.white,partitions);
  bracket(g,1328,mix(1370,1672,wide),430,-12,P.lightCyan,.25+.30*on(b,'chassis')+.45*wide);
  ink(g,'PP = 1',1496,554,70,P.gold,on(b,'one'));
  anchor(g,'零流水线','No pipeline',1496,645,30,on(b,'one'),'center');
  ink(g,'Wraparound',1496,735,30,P.lightCyan,closed*(1-on(b,'bubbles',16)));
  ink(g,'Pipeline bubbles = 0',1496,735,28,P.gold,on(b,'bubbles',36)*on(b,'bubbles',16));
  credit(g,'Gemma Team, 2024');
}
