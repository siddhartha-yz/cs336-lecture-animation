import {P, Stage, Clock, type Scene, type Bounds, type Pt, label, mono, math, measure, on, ramp, mix, trace} from './ink';

const origin=173,width=1574,fw=width/3,bw=width-fw,joint=origin+fw;
export const flame:Scene=(g,b)=>{
  const model=on(b,'mlp'),stack=on(b,'stack',60),graph=on(b,'graph',48);
  const focus=on(b,'backward',28),ratio=on(b,'twice',28),slivers=on(b,'sliver',33);
  mono(g,'64-layer MLP',origin,133,41,P.white,.38+.62*model,'left');
  mono(g,'dim = 2048',690,133,28,P.lightCyan,on(b,'dim'),'left');
  mono(g,'batch = 1024',1047,133,28,P.lightCyan,on(b,'batch'),'left');
  mono(g,'with_stack=True',width+origin,200,25,P.white,stack,'right');

  // Flame widths aggregate GPU self-time by call path. The two matrix
  // products in reverse mode occupy sibling branches, not sequential layers.
  const tier=(box:Bounds,ink:string,txt:string,u:number,size=31)=>{
    const [x,y,w,h]=box, fillA=.22+.78*u;
    const hh=h*u,yy=y+h-hh;
    g.glass([x,yy,w,hh],ink,fillA);
    mono(g,txt,x+w/2,yy+hh/2,size,P.white,ramp(u,.83,.17));
  };
  tier([origin,615,width,78],P.blue,'run_mlp',.8+.2*model,32);
  const branch=.28+.72*stack,leaf=.19+.81*graph;
  tier([origin,520,fw-3,85],P.cyan,'forward()',branch);
  tier([joint+3,520,bw-3,85],P.orange,'backward()',branch);
  const fmm=fw*.936, bmm=bw*.925, half=bmm/2;
  tier([origin,429,fmm-3,81],P.cyan,'Linear',leaf,29);
  tier([joint+3,429,bmm-5,81],P.orange,'AddmmBackward0',leaf,31);
  tier([origin,336,fmm-3,82],P.cyan,'aten::addmm',leaf,31);
  tier([joint+3,336,half-5,82],P.orange,'aten::mm',leaf,31);
  tier([joint+half+3,336,half-5,82],P.orange,'aten::mm',leaf,31);

  const colors=.31+.69*slivers;
  for(const [x,w] of [[origin+fmm,fw-fmm-3],[joint+bmm,bw-bmm]]){
    const u=graph;
    if(u>0)g.data([x,509-79*u,w,79*u],P.magenta,u*colors);
    if(u>0)g.data([x,417-56*u,w,56*u],P.magenta,u*colors);
  }
  // The tiny activation strips cannot carry text: labels live on two spacious ledges.
  const gY=277,gX=origin+fmm+(fw-fmm)/2,bX=joint+bmm+(bw-bmm)/2;
  g.line([gX,gY+36,gX,340],P.magenta,2,slivers);
  g.line([bX,gY+36,bX,340],P.magenta,2,slivers);
  mono(g,'gelu',gX,gY,24,P.pink,slivers);
  mono(g,'gelu_backward',bX+22,gY,24,P.pink,slivers,'right');
  // Orientation labels for the two GEMMs are attached to their own wide leaves.
  math(g,'dX = dY W',joint+half/2,286,30,P.white,focus);
  math(g,'dW = dYᵀ X',joint+half*1.49,286,30,P.white,focus);
  const span=on(b,'width',32);
  measure(g,origin+2,joint-7,741,P.cyan,span);
  measure(g,joint+8,origin+width-2,741,P.orange,span);
  const work=on(b,'fwork');
  math(g,'2ND',origin+fw/2,807,46,P.lightCyan,work);
  math(g,'4ND',joint+bw/2,807,46,P.orange,on(b,'bwork'));
  label(g,'反向 ≈ 2× 前向',joint+bw/2,807,35,P.orange,ratio*(1-work));
  label(g,'GPU 耗时 · GPU time',origin+fw/2,807,29,P.lightCyan,span*(1-work));
};

export const timeline:Scene=(g,b)=>{
  const emerge=on(b,'assignment',75,58),cpu=on(b,'cpu',34),gpu=on(b,'gpu',44),idle=on(b,'idle',32),copy=on(b,'copy',33);
  const tiny=on(b,'tiny',45), zoom=on(b,'zoom',95), fuse=on(b,'fusion',42);
  const x0=444,xE=1710,cy=342,gy=539;
  const waitX=693,done=990,resume=1117;
  mono(g,'Nsight Systems',174,118,45,P.white,emerge,'left');
  mono(g,'nsys',641,118,32,P.gold,on(b,'nsys'),'left');
  label(g,'时间 · t (ns)',xE,153,28,P.white,on(b,'ns'),'right');
  g.line([x0,206,xE,206],P.axis,2,emerge,true,true);
  for(let i=0;i<=15;i++){
    const x=x0+77*i;
    g.line([x,196,x,206+(i%4===0?13:5)],P.axis,1.4,emerge);
  }
  mono(g,'CPU',180,cy-20,40,P.lightCyan,emerge,'left');
  label(g,'Python thread',180,cy+33,27,P.white,emerge,'left');
  mono(g,'GPU',180,gy-20,40,P.orange,emerge,'left');
  label(g,'CUDA stream',180,gy+33,27,P.white,emerge,'left');
  g.line([x0,cy,waitX-12,cy],P.axis,2,emerge,false,true);
  g.line([waitX-12,cy,done+12,cy],P.axis,2,emerge*(1-idle));
  g.line([done+12,cy,xE,cy],P.axis,2,emerge,true,true);
  g.line([x0,gy,xE,gy],P.axis,2,emerge,true,true);
  const early=[[490,525,131],[583,664,95],[634,770,86]];
  for(const [i,[launch,start,dur]] of early.entries()){
    const a=emerge*(.36+.64*cpu);
    g.data([launch,cy-27,14,54],P.cyan,a);
    g.line([launch+7,cy+37,start+10,gy-37],P.lightCyan,1.6,gpu*.65,false,false,true);
    g.data([start,gy-23,Math.max(1,dur*(.26+.74*gpu)),46],i===1?P.green:P.blue,emerge*(.33+.67*gpu));
  }
  g.glass([waitX,cy-39,done-waitX,78],P.coral,idle);
  mono(g,'.cpu()',waitX+(done-waitX)/2,cy,28,P.white,idle);
  // D2H finishes before the CPU can submit more kernels. The bubble is
  // the empty GPU interval AFTER that transfer, not the transfer itself.
  g.data([874,gy-23,done-874,46],P.coral,copy);
  mono(g,'D2H',932,gy+68,23,P.coral,copy);
  g.line([done,cy+46,done,gy-34],P.coral,2,copy,false,true,true);
  g.rect([done+5,gy-30,resume-done-10,60],P.coral,2,idle,true,true);
  label(g,'空泡 · Idle',1080,gy-68,25,P.coral,idle);
  const colors=[P.cyan,P.green,P.orange,P.purple];
  const kernelWidths=[27,34,20,30];
  for(let i=0;i<12;i++){
    const sx=resume+48*i,launch=sx-27;
    const a=emerge*(.20+.80*on(b,'chain',22,i*5));
    g.data([launch,cy-17,8,34],P.cyan,a);
    g.data([sx,gy-21,kernelWidths[i%4],42],colors[i%4],a);
  }
  const left=resume+4*48-5,right=resume+7*48+kernelWidths[3]+5;
  measure(g,left,right,gy+62,P.gold,tiny);
  const lx=mix(left,653,zoom),rx=mix(right,1697,zoom),ly=710;
  for(const [x,d] of [[left,lx],[right,rx]]){
    g.line([x,gy+74,d,ly-40],P.gold,1.5,tiny*.65,false,true);
  }
  const scale=(rx-lx)/(right-left);
  for(let i=0;i<4;i++){
    const bx=lx+(resume+(4+i)*48-left)*scale;
    g.data([bx,ly-20,kernelWidths[i]*scale,40],colors[i],tiny*(1-fuse));
  }
  if(fuse>0)g.data([lx+5*scale,ly-20,(right-left-10)*scale,40],P.green,fuse);
  mono(g,'HBM',502,ly,30,P.lightCyan,tiny*(1-fuse),'right');
  label(g,'融合 · Kernel fusion',(lx+rx)/2,805,40,P.green,fuse);
};

// Preserve the exact last flame pose at the join. Fade all names before
// folding stack heights into the time rail: flame x is a share, not time.
export function foldFlame(g:Stage, b:Clock, previous:Clock){
  flame(g,previous);
  const clear=1-on(b,'assignment',32), fold=on(b,'assignment',64,33),
    opacity=1-on(b,'assignment',50,53);
  const target=(y:number)=>mix(y,490,fold);
  for(const m of g.items){
    if(m.kind==='text'){m.a*=clear;continue;}
    m.a*=opacity;
    if(m.kind==='rect'){
      const [x,y,w,h]=m.box;m.box=[x,target(y),w,h*(1-fold)];
    }else if(m.kind==='line')m.dots=[m.dots[0],target(m.dots[1]),m.dots[2],target(m.dots[3])];
    else if(m.kind==='path')m.points=m.points.map(([x,y])=>[x,target(y)]);
  }
}
