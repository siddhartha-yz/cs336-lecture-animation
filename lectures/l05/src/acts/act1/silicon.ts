import {after, between, bracket, ease, fadeEnd, grid, label, lerpBox, mix, P, packet,
  phase, type Bounds, type Clock, type Painter, type Point, type Stage} from './ink';

const cpuBox: Bounds = [228,232,676,321], gpuBox: Bounds = [1016,232,676,321];
function dieLabel(g: Stage, x: number, name: string, sub: string, color: string, a: number) {
  label(g,name,x,132,51,color,a,'left');label(g,sub,x+2,193,29,P.white,a,'left');
}
function cpuDie(g: Stage, a: number, predictor: number, order: number, cache: number, alu: number) {
  const [x,y,w,h]=cpuBox;
  g.rect(cpuBox,P.lightCyan,2,a,true);
  // Four ALUs share the same area budget as control and three cache levels.
  g.glass([x+20,y+20,418,155],P.purple,a*(.4+.6*predictor));
  label(g,'Branch predictor',x+229,y+66,35,P.white,a*(.52+.48*predictor));
  label(g,'Out-of-order control',x+229,y+125,27,P.white,a*(.42+.58*order));
  grid(g,[x+460,y+22,195,95],2,2,8,P.gold,a*(.36+.64*alu));
  label(g,'ALU',x+557,y+153,27,P.gold,a*(.65+.35*alu));
  let dx=x+20;
  [111,180,305].forEach((width,i)=>{
    const v=a*(.5+.5*cache);
    g.glass([dx,y+194,width,h-214],P.blue,v);
    label(g,'L'+(i+1),dx+width/2,y+245,35,P.white,v);
    dx+=width+18;
  });
}
function gpuDie(g: Stage, box: Bounds, a: number, glow: (i:number,j:number)=>number, edge=1) {
  const [x,y,w,h]=box, k=w/676, l=h/321;
  g.rect(box,P.green,2,a,true);
  g.glass([x+17*k,y+17*l,32*k,249*l],P.purple,a*edge);
  grid(g,[x+65*k,y+17*l,593*k,249*l],12,8,4*k,P.green,(i,j)=>.86*a*glow(i,j));
  g.glass([x+17*k,y+282*l,641*k,22*l],P.blue,a*edge);
}
const pathHi: Point[]=[[407,691],[603,691],[676,644],[866,644],[938,691],[1310,691]];
const pathLo: Point[]=[[603,691],[676,737],[866,737],[938,691]];
function instruction(g: Stage, f: number, a: number, go: number, latency: number) {
  label(g,'取指 · Fetch',373,691,27,P.white,a,'right');
  g.path(pathHi,P.lightCyan,3,a,true);
  g.path(pathLo,P.purple,2.5,a*.52,true,true);
  label(g,'if (x > 0)',773,598,26,P.lightCyan,a);
  g.line([1310,691,1352,691],P.lightCyan,3,a,true);
  label(g,'提交 · Retire',1382,691,30,P.white,a,'left');
  packet(g,pathHi,phase(f+62,178),P.gold,go*a,8);
  bracket(g,407,1352,791,P.gold,a*latency);
  label(g,'单指令延迟 · Δt',860,838,32,P.gold,a*latency,'center','formula');
}
export const cpu: Painter = (g,b)=>{
  const c=mix(.85,1,after(b,'cpu')),right=.16;
  dieLabel(g,cpuBox[0],'CPU','低延迟 · Low latency',P.lightCyan,c);
  dieLabel(g,gpuBox[0],'GPU','吞吐量 · Throughput',P.green,right);
  cpuDie(g,c,after(b,'predict'),after(b,'reorder'),after(b,'cache'),after(b,'alu'));
  gpuDie(g,gpuBox,right,()=>1);
  instruction(g,b.frame-b.row.frames,mix(.47,1,after(b,'serial')),after(b,'serial'),after(b,'latency'));
};

type Run={lane:number;parts:[number,number][];ink:string};
const cpuRuns: Run[] = [
  {lane:0,parts:[[.015,.24]],ink:P.blue},{lane:0,parts:[[.29,.52]],ink:P.blue},
  {lane:0,parts:[[.57,.80]],ink:P.blue},
];
const gpuRuns: Run[] = [
  {lane:0,parts:[[.015,.20],[.43,.63]],ink:P.green},
  {lane:0,parts:[[.22,.41]],ink:P.purple},
  ...[1,2,3].flatMap((lane):Run[]=>[
    {lane,parts:[[.02+.024*lane,.43+.024*lane]],ink:P.green},
    {lane,parts:[[.47+.020*lane,.89+.020*lane]],ink:P.green},
  ]),
];
function gantt(g: Stage, b: Clock, a: number) {
  const x0=373,x1=1191;
  const x=(t:number)=>mix(x0,x1,t);
  const now=.015+.185*between(b,'dispatch','stall')+.022*between(b,'stall','switch')+
    .44*between(b,'switch','done')+.338*between(b,'done','rate');
  label(g,'CPU',316,639,29,P.lightCyan,a,'right');
  label(g,'GPU',316,754,29,P.green,a,'right');
  for(const [runs,y0] of [[cpuRuns,635],[gpuRuns,708]] as const) {
    const isGpu=runs===gpuRuns;
    for(let l=0;l<(isGpu?4:1);l++)g.line([x0,y0+l*24+6,x1,y0+l*24+6],P.axis,1.5,a);
    for(const {parts,lane,ink} of runs){
      for(const [start,end] of parts){
        const y=y0+lane*24;
        g.rect([x(start),y,x(end)-x(start),13],ink,1,a*.45,true);
        if(now>start)g.data([x(start),y,x(Math.min(now,end))-x(start),13],ink,a*.93);
      }
    }
    const results=runs.map(r=>r.parts.at(-1)![1]).sort((u,v)=>u-v);
    const bx=isGpu?1551:1389;
    // Stack a gold block only when that job ends. Both columns count work
    // through the exact same cursor, with one block per completed job.
    results.forEach((done,i)=>{
      const alpha=ease((now-done)/.028);
      g.data([bx,795-(i+1)*21,81,18],P.gold,a*alpha);
    });
    label(g,isGpu?'GPU':'CPU',bx+40,837,24,isGpu?P.green:P.lightCyan,a);
  }
  g.line([x(now),602,x(now),810],P.gold,2,a);
  label(g,'t',x1+47,806,25,P.gold,a,'center','formula');
  g.line([1350,798,1671,798],P.axis,2,a);
  label(g,'完工 · Done',1508,588,28,P.gold,a);
  const stall=after(b,'stall',17)*(1-after(b,'switch',16,-16));
  label(g,'等待 · Stall',790,847,25,P.purple,a*stall);
  label(g,'切换 · Switch',790,847,25,P.purple,a*after(b,'switch',19)*(1-after(b,'done')));
}
export const gpu: Painter = (g,b)=>{
  const f=after(b,'gpu',68),end=fadeEnd(b,60);
  dieLabel(g,cpuBox[0],'CPU','低延迟 · Low latency',P.lightCyan,(1-.82*f)*end);
  dieLabel(g,gpuBox[0],'GPU','吞吐量 · Throughput',P.green,(.16+.84*f)*end);
  cpuDie(g,(1-.82*f)*end,1,1,1,1);
  const fill=between(b,'pack','lanes');
  gpuDie(g,gpuBox,.16+.84*f,(i)=>mix(1,.24+.76*ease((fill*14-i)/2),f),1-.55*after(b,'control'));
  const old=1-after(b,'strip',21);
  if(old>0) instruction(g,Math.max(0,b.frame-26)-1,old,1,1);
  gantt(g,b,after(b,'strip',25,20)*end);
};

// One four-part SM cutaway is used both when opening the die and when entering
// the SIMT model at the end. The left gutter names rows; signals never cross type.
export function smDetail(g: Stage, box: Bounds, a: number, rows: readonly number[], names=a) {
  const [x,y,w,h]=box, pad=w*.046, rx=x+w*.49, rw=w*.465;
  g.glass(box,P.green,a*.85);
  const configs=[
    ['Warp schedulers',P.lightCyan],['Register file',P.cyan],['CUDA cores',P.green],
    ['Tensor Cores',P.gold],['L1 / SMEM',P.purple],
  ] as const;
  const dy=(h-40)/5;
  configs.forEach(([s,ink],i)=>{
    const on=rows[i],cy=y+20+(i+.5)*dy, u=a*(.17+.83*on),bh=dy*.56;
    if(names>0)label(g,s,x+pad,cy,25,P.white,names*(.20+.80*on),'left');
    if(i===4)g.glass([rx,cy-bh/2,rw,bh],ink,u);
    else if(i===1)grid(g,[rx,cy-bh/2,rw,bh],4,3,3,ink,u);
    else if(i===2)grid(g,[rx,cy-bh/2,rw,bh],12,2,3,ink,u);
    else grid(g,[rx,cy-bh/2,rw,bh],4,1,7,ink,u);
  });
}
const overview: Bounds=[235,232,652,419], detail: Bounds=[1053,232,630,419];
// Same bank, same rectangle at the seam: it becomes the local stripe in the
// package view. Keep it out of the outgoing die's dimming pass.
const detailPitch=(detail[3]-40)/5;
export const detailBank:Bounds=[detail[0]+detail[2]*.49,
  detail[1]+20+4.5*detailPitch-detailPitch*.28,detail[2]*.465,detailPitch*.56];
function smTile(box: Bounds,c: number,r: number,cols: number,rows: number): Bounds {
  const [x,y,w,h]=box,gap=5,margin=20,tw=(w-2*margin-(cols-1)*gap)/cols,th=(h-2*margin-(rows-1)*gap)/rows;
  return [x+margin+c*(tw+gap),y+margin+r*(th+gap),tw,th];
}
export const anatomy: Painter = (g,b)=>{
  const pull=ease((b.frame-25)/155), open=between(b,'sm','cutaway');
  const spread: Bounds=[373,217,1174,458];
  const pos=lerpBox(lerpBox(gpuBox,spread,pull),overview,open);
  const old=1-after(b,'die',48);
  if(old>.001)gpuDie(g,pos,old,()=>1,.45+.55*pull);
  const ga=1-old,h=after(b,'h100',47),active=after(b,'active',30);
  g.rect(pos,P.green,2,ga,true);
  const populations=[
    {cols:16,rows:8,a:ga*(1-h),hopper:false},{cols:12,rows:11,a:ga*h,hopper:true},
  ];
  for(const pop of populations){
    if(pop.a<=0)continue;
    for(let j=0;j<pop.rows;j++)for(let i=0;i<pop.cols;i++){
      const id=j*pop.cols+i;
      // The white rims of disabled sites remain on the GA100 die. Their
      // positions are a count layout, not a manufacturing/disable map.
      const disabled=!pop.hopper&&((id*37)%128>=108);
      const alpha=pop.a*(disabled?1-.82*active:1);
      g.data(smTile(pos,i,j,pop.cols,pop.rows),P.green,alpha*.85);
    }
  }
  const focus=smTile(pos,15,3,16,8);
  const sel=after(b,'sm')*(1-h);
  g.rect([focus[0]-3,focus[1]-3,focus[2]+6,focus[3]+6],P.gold,3,sel,true);
  const title=after(b,'repeat');
  label(g,'流式多处理器 · SM',235,138,42,P.white,title,'left');
  label(g,'Streaming Multiprocessor',1683,142,34,P.green,open,'right');
  // Grow the cutaway from the edge cell, then reveal its labels only at full size.
  if(open>0){
    const src:Bounds=[focus[0]+focus[2],focus[1],6,focus[3]];
    const box=lerpBox(src,detail,open);
    const guides=sel*open;
    g.line([pos[0]+pos[2]+11,focus[1],box[0]-18,box[1]+8],P.green,1.6,guides,false,false,true);
    g.line([pos[0]+pos[2]+11,focus[1]+focus[3],box[0]-18,box[1]+box[3]-8],P.green,1.6,guides,false,false,true);
    const stages=['scheduler','registers','cuda','tensor','local'].map(k=>after(b,k,24));
    smDetail(g,box,open,stages,ease((open-.93)/.07));
  }
  const fleet=after(b,'fleet');
  label(g,'GA100',235,711,31,P.green,fleet*(1-.79*h),'left');
  label(g,'128 physical',235,774,37,P.white,after(b,'physical')*(1-.65*h),'left','number');
  label(g,'108 active · A100',534,774,37,P.gold,active*(1-.65*h),'left','number');
  label(g,'H100 SXM5',detail[0],711,31,P.green,h,'left');
  label(g,'132 active SMs',detail[0],774,39,P.white,after(b,'hopper'),'left','number');
  const tail=fadeEnd(b,32);
  if(tail<1)for(const m of g.items){
    if(m.kind==='rect'&&m.fill===P.purple&&m.box[0]===detailBank[0])continue;
    m.a*=tail;
  }
};
