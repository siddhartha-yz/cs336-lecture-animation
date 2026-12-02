import {type Painter, type Stage, type Clock, P, enter, leave, mix, context, label, math} from './ink';

const limits={regs:65536, warpSlots:64, threads:128, laneCount:32, regsPerThread:160};
const perBlock=limits.threads*limits.regsPerThread;
const blocks=Math.floor(limits.regs/perBlock);
const warpsPerBlock=limits.threads/limits.laneCount;
const active=blocks*warpsPerBlock;
const pct=(100*active/limits.warpSlots).toFixed(2);
const fmt=(n:number)=>n.toLocaleString('en-US');
const x=230, width=672, rx=1056, regY=327;

function budgets(g:Stage,regs:number,warps:number,device=1) {
  label(g,'寄存器 · Register File',x,130,39,P.cyan);
  label(g,'驻留束 · Resident Warps',rx,130,39,P.gold);
  math(g,fmt(limits.regs),x,232,76,P.white,regs);
  label(g,'regs / SM',x+295,249,30,P.lightCyan,regs);
  math(g,String(limits.warpSlots),rx,232,76,P.white,warps);
  label(g,'warp slots / SM',rx+123,249,30,P.gold,warps);
  g.rect([x,regY,width,65],P.cyan,2.4,1,true);
  // Register ticks divide the capacity, not the number of blocks.
  for(let j=0;j<=8;j++) g.line([x+width*j/8,regY-14,x+width*j/8,regY-4],
    P.cyan,1.6,context(regs));
  label(g,'B200  /  SM 0',x,regY+98,25,P.lightCyan,device);
}
function slots(g:Stage,show:(i:number)=>number){
  for(let i=0;i<limits.warpSlots;i++){
    const box:[number,number,number,number]=[rx+(i%16)*40,321+Math.floor(i/16)*47,31,33];
    g.rect(box,P.gold,1.6,.58,true);
    g.data(box,P.green,show(i));
  }
}
function blockTemplate(g:Stage,block:number,threads:number,cost:number,limit:number,a=1){
  g.glass([x,509,width,216],P.green,a*context(block));
  label(g,'线程块 · Thread Block',x+29,548,29,P.white,a*context(block));
  for(let i=0;i<warpsPerBlock;i++){
    const bx=x+32+i*76;
    g.data([bx,600,58,28],P.lightCyan,a*context(threads));
  }
  math(g,'128 threads = 4 warps',x+345,615,26,P.white,a*threads);
  math(g,'160 regs / thread',x+33,675,34,P.white,a*cost);
  math(g,'≤ 255 / thread',x+width-40,677,27,P.white,a*limit,'right');
}
function unknown(g:Stage,a:number,blink:number){
  label(g,'占用率 · Occupancy',rx,565,31,P.white,a);
  math(g,'Active warps / 64  =',rx,652,45,P.white,a);
  math(g,'?%',rx+452,650,63,P.gold,a*blink);
}
export const riddle: Painter = (g,b) => {
  const regs=enter(b,'registers',16),warps=enter(b,'warps',16),blk=enter(b,'block',26);
  // An explicit identity camera and an absent camera have different dissolve
  // keys. Drop the settled camera so this ledger matches the answer pixel for pixel.
  if(b.frame<24)g.camera(mix(.976,1,enter(b,'open',24)));
  budgets(g,regs,warps,context(enter(b,'device')));slots(g,()=>0);
  blockTemplate(g,blk,enter(b,'threads',17),enter(b,'cost',17),enter(b,'limit',17));
  const ask=enter(b,'ask',16);
  unknown(g,ask,1-.18*Math.sin((b.frame-b.row.cues.ask)/31)**2*ask*(1-enter(b,'low')));
  // story.ts freezes this exact resource ledger, keeps the last question
  // caption and adds the gold arc at (960,836) only for the editorial hold.
};

function coarsening(g:Stage,b:Clock){
  const a=enter(b,'coarse',24),count=enter(b,'eight',18);
  label(g,'线程粗化 · Coarsening',rx,662,28,P.gold,a);
  const sx=rx+231, stride=44;
  label(g,'8 threads',rx,723,24,P.white,a);
  label(g,'1 thread',rx,792,24,P.white,a);
  for(let i=0;i<8;i++){
    const xx=sx+stride*i;
    g.rect([xx,704,34,34],P.lightCyan,1.5,a,true);
    g.data([xx+8,713,18,15],P.gold,a);
    g.data([xx+8,782,18,15],P.gold,count);
  }
  g.rect([sx,768,7*stride+34,43],P.green,2,a,true);
  math(g,'×8',sx+7*stride+60,790,30,P.gold,count);
}
export const answer: Painter = (g,b) => {
  const multiply=enter(b,'multiply',18),bill=enter(b,'bill',16), divide=enter(b,'divide',25), third=enter(b,'three',22),
    reject=enter(b,'reject',22), live=enter(b,'active',18), percent=enter(b,'percent',16),
    coarse=enter(b,'coarse',25);
  budgets(g,1,1);
  const stride=width*perBlock/limits.regs;
  const fill=[divide,enter(b,'second',30),third];
  fill.forEach((t,i)=>{
    if(t>0)g.data([x+i*stride+3,regY+5,(stride-6)*t,55],P.orange,.95);
  });
  // The fourth block is compared against the sliver OUTSIDE the accepted slots.
  const fence=x+blocks*stride;
  const elapsed=b.frame-b.row.cues.reject;
  const bounce=elapsed<0?0:Math.sin(Math.PI*Math.min(1,elapsed/38))*18;
  g.line([fence,regY-15,fence,448],P.coral,2.5,reject);
  g.line([fence,448,x+width,448],P.coral,2,reject);
  const ty=465+bounce;
  g.rect([x+width-stride-.7*bounce,ty,stride,20],P.coral,1.7,.80*reject,true,true);
  label(g,'4th block',x+width-stride-48,ty+10,22,P.coral,reject,'right');
  math(g,'4,096 free',fence-28,426,25,P.coral,reject,'right');
  math(g,'61,440',x+width-54,regY-51,31,P.orange,third,'right');
  const template=leave(b,'multiply',18);
  if(template>0)blockTemplate(g,1,1,1,1,template);
  if(multiply>0){
    g.glass([x,521,width,222],P.orange,multiply);
    label(g,'单块用量 · Registers / Block',x+28,559,28,P.white,multiply);
    math(g,'128 × 160',x+28,637,49,P.white,multiply);
    math(g,'= '+fmt(perBlock),x+281,637,49,P.white,bill);
    math(g,'3 blocks = '+fmt(perBlock*blocks)+' regs',x+29,700,28,P.white,third);
  }
  slots(g,i=>i<active ? enter(b,'active',16,(i%4)*2+Math.floor(i/4)*4) : 0);
  const ask=1-enter(b,'perBlock',22);
  if(ask>0)unknown(g,ask,1);
  const up=enter(b,'trade',26);
  math(g,'3 × 4 = 12 warps',rx,mix(558,531,up),32,P.green,live);
  math(g,'12 / 64 =',rx,mix(654,603,up),42,P.white,percent);
  math(g,pct+'%',rx+222,mix(649,599,up),67,P.gold,percent);
  math(g,'≈ 18%',rx+500,mix(657,607,up),32,P.gold,percent);
  if(coarse>0)coarsening(g,b);
};
