import {Stage,Clock,P,mix,ease,on,between,ramp,label,pair,stream,type Pt,type Ink} from './ink';

const desk=[222,199,1476,559] as const;
function shell(g:Stage,t:number,a:number){
  const [x,y,w,h]=desk;
  g.glass([x,mix(y,782,t),w,mix(h,6,t)],P.blue,a*.92);
}
const source=[
  ['123','spawn(collective_operations_main,'],
  ['',   '      world_size=4)'],
  ['128','setup(rank, world_size)'],
  ['131','dist.barrier()'],
  ['133','tensor = torch.tensor([0., 1, 2, 3],'],
  ['',   '    device=get_device(rank)) + rank'],
  ['136','dist.all_reduce(tensor=tensor,'],
  ['',   '    op=dist.ReduceOp.SUM,'],
  ['',   '    async_op=False)'],
] as const;
// Excerpt order and values are from spring2025-lectures/var/traces/
// lecture_08_stdout.txt, lines 44–51, not a simulated rank-ordered log.
const records=[
  [3,false],[0,false],[1,false],[2,false],[0,true],[1,true],[3,true],[2,true],
] as const;
export function executable(g:Stage,b:Clock){
  const script=on(b,'script'),year=on(b,'year');
  const live=on(b,'stdout',28);
  shell(g,0,1);
  pair(g,'可执行并行脚本','Executable Python',221,80,47);
  label(g,'2025  /',942,104,34,P.gloss,on(b,'oldYear'),'left');
  label(g,'L08',1087,104,34,P.gloss,on(b,'eight'),'left');
  g.line([1188,104,1290,104],P.lightCyan,2.6,on(b,'moved'),true);
  label(g,'2026  /',1320,104,38,P.gold,year,'left');
  label(g,'L07',1480,104,38,P.gold,on(b,'seven'),'left');
  g.line([962,219,962,730],P.blue,1.5,.91);
  label(g,'lecture_08.py',274,247,33,P.white,1,'left','mono');
  label(g,'tensor + rank',1005,247,31,P.lightCyan,1-on(b,'stdout',16),'left','mono');
  label(g,'lecture_08_stdout.txt',1005,247,32,P.white,on(b,'stdout',23,14),'left','mono');
  const start=322,dy=46;
  // A continuous line pointer, not a rounded row index. Row labels refer
  // to the unwrapped original; empty gutters are continuations of that line.
  const cursor=2*on(b,'step',55)+on(b,'trace',52)+on(b,'single',53)+2*on(b,'stdout',52);
  const cy=start+dy*cursor;
  // Only the pointer moves. The light behind a line dissolves on that line;
  // a travelling rectangle would put its top/bottom edge through the code.
  g.line([245,304,245,710],P.blue,1,.77);
  g.line([232,cy,250,cy],P.gold,2.4,script,true);
  source.forEach(([n,row],i)=>{
    const focus=ease(1-Math.min(1,Math.abs(i-cursor))),a=.76+.24*focus;
    if(focus>0)g.items.push({kind:'rect',box:[258,start+i*dy-21,661,42],fill:P.gold,st:0,
      material:'glass',a:.48*focus*script});
    label(g,n,305,start+i*dy,21,P.lightCyan,a,'right','mono');
    label(g,row,332,start+i*dy,24,P.white,a,'left','mono');
  });
  // Before inspecting stdout, show which values each process would see.
  // This is the script's [0., 1, 2, 3] + rank, the same data that scrolls in.
  const prev=1-on(b,'stdout',16);
  const startX=1185;
  for(let r=0;r<4;r++){
    const y=344+r*92;
    label(g,'rank '+r,1007,y,25,P.white,.88*prev,'left','mono');
    const color=[P.lightCyan,P.green,P.gold,P.purple][r];
    for(let c=0;c<4;c++){
      const x=startX+c*98;
      g.glass([x,y-31,69,62],color,.74*prev);
      label(g,String(r+c),x+34.5,y,23,P.white,prev,'center','mono');
    }
  }
  const scroll=4*91*between(b,'log','assignment');
  records.forEach(([rank,after],i)=>{
    const y=313+i*91-scroll;
    // Edge fades clip complete records before they reach the file heading
    // or desk footer. The text has genuine vertical travel between them.
    const a=live*ease((y-295)/18)*ease((719-(y+39))/27);
    if(a<=0)return;
    label(g,'Rank '+rank+' ['+(after?'after':'before')+' all-reduce]:',1005,y,22,after?P.green:P.lightCyan,a,'left','mono');
    const values=after?' 6., 10., 14., 18.':[0,1,2,3].map(v=>String(v+rank)+'.').join(', ');
    label(g,"tensor(["+values+"], device='cuda:"+rank+"')",1023,y+40,22,P.white,a,'left','mono');
  });
  label(g,'单步追踪 · Single-process trace',225,822,27,P.lightCyan,on(b,'trace'),'left');
  label(g,'并发输出 · Multi-GPU stdout',1689,823,27,P.lightCyan,live*(1-on(b,'blueprint')),'right');
  label(g,'系统作业 · Assignment 2',1689,823,32,P.gold,on(b,'assignment'),'right');
}

function matrix(g:Stage,x:number,y:number,kind:'batch'|'width',ink:Ink,a:number){
  for(let r=0;r<4;r++)for(let c=0;c<6;c++){
    const bright=kind==='batch'?r<2:c>=3;
    g.data([x+c*25+(kind==='width'&&c>=3?10:0),y+r*14+(kind==='batch'&&r>=2?7:0),20,9],ink,
      a*(bright?.95:.30));
  }
}
export function roadmap(g:Stage,b:Clock){
  const split=on(b,'split',48),a=.34+.66*split;
  const fold=ramp(b.frame,0,93);
  if(fold<1)shell(g,fold,1-fold);
  pair(g,'通信原语','Part 1  /  Building blocks',201,94,49,.46+.54*on(b,'blocks'));
  pair(g,'分布式训练','Part 2  /  Distributed training',1055,94,49,.46+.54*on(b,'training'),'left',P.green);
  // The left path is a staircase: the result of one operation is what the
  // next level implements or measures. Labels are outside its data blocks.
  const stair:Pt[]=[[211,277],[211,394],[271,394],[271,534],[331,534],[331,683],[409,683]];
  g.path(stair,P.blue,3,a,true);
  const one=on(b,'algebra'),two=on(b,'nccl'),three=on(b,'bw');
  const steps:[number,number,number,Ink,number][]=[
    [211,328,102,P.lightCyan,one],[271,470,149,P.cyan,two],[331,626,190,P.gold,three]];
  steps.forEach(([x,y,w,ink,glow],i)=>{
    const lit=(.30+.70*glow)*a;
    if(i===0){
      // Shards of the same tensor are separated, then brought together.
      const spread=Math.sin(Math.PI*between(b,'algebra','equality'));
      for(let j=0;j<4;j++)
        g.data([x+j*w/4, y+(j-1.5)*13*spread, w/4-3,43],ink,lit);
    }else if(i===1){
      const ranks:Pt[]=[[x+8,y+8],[x+w-8,y+8],[x+w-8,y+35],[x+8,y+35]];
      g.path([...ranks,ranks[0]],ink,3,lit,true);
      for(const [xx,yy] of ranks)g.data([xx-8,yy-8,16,16],ink,lit);
      stream(g,[...ranks,ranks[0]],b.frame,140,P.gold,on(b,'group'),0,4);
    }else{
      g.rect([x,y,w,43],ink,1.8,lit,true);
      if(three>0)g.data([x,y,w*three,43],ink,lit);
      for(let j=1;j<4;j++)g.line([x+w*j/4,y+28,x+w*j/4,y+41],P.white,1.4,lit);
    }
  });
  label(g,'Collectives',349,301,38,P.white,.58+.42*one,'left');
  label(g,'All-Reduce = Reduce-Scatter + All-Gather',348,363,25,P.lightCyan,on(b,'equality'),'left');
  label(g,'NCCL',454,445,37,P.white,.58+.42*two,'left');
  label(g,'PyTorch process group',454,501,26,P.cyan,on(b,'group'),'left');
  label(g,'NVLink benchmark',551,604,33,P.white,.58+.42*three,'left');
  label(g,'~400 GB/s',551,666,48,P.gold,three,'left');
  // Four distinct cuts of the same workload: rows, columns, scheduled
  // micro-batches, then the five-axis placement and its resource tradeoff.
  const ys=[263,403,543,697],x=1069,tx=1292;
  const inks=[P.green,P.orange,P.purple,P.magenta] as const;
  const hot=[on(b,'batch'),on(b,'tensor'),on(b,'pipe'),on(b,'triad')];
  for(let i=0;i<4;i++){
    const rowA=(.25+.75*hot[i])*a;
    if(i<2)matrix(g,x,ys[i],i?'width':'batch',inks[i],rowA);
    else if(i===2){
      for(let r=0;r<3;r++)for(let c=0;c<4;c++){
        const time=r+c,glow=on(b,'micro',26,time*6);
        g.data([x+time*25,ys[i]+r*20,21,13],inks[i],rowA*(.36+.64*glow));
      }
    }else{
      const nodes:Pt[]=[[x+8,ys[i]+52],[x+78,ys[i]-4],[x+148,ys[i]+52]];
      g.path([...nodes,nodes[0]],P.magenta,2.6,rowA,true);
      for(const [k,q] of nodes.entries())g.dot(...q,8,[P.green,P.gold,P.cyan][k],rowA,true);
    }
  }
  const names=['DDP / FSDP','Tensor parallel','Pipeline parallel','5D synthesis'];
  const axes=['Batch','Width','Depth × micro-batches','DP · TP · PP · SP · EP'];
  for(let i=0;i<4;i++){
    label(g,names[i],tx,ys[i]+7,34,P.white,.49+.51*hot[i],'left');
    label(g,axes[i],tx,ys[i]+56,25,inks[i],.36+.64*hot[i],'left');
  }
  label(g,'Compute  /  Memory  /  Communication',1070,828,27,P.magenta,hot[3],'left');
}
