import {after, between, clamp, ease, grid, label, lerpBox, mix, P, packet,
  phase, source, trace, type Bounds, type Clock, type Painter, type Point, type Stage} from './ink';
import {smDetail} from './silicon';

function families(g:Stage,b:Clock,a:number) {
  const mat=after(b,'matrix'),ram=after(b,'sram'),hbm=after(b,'hbm',8);
  const header='趋同演化 · Convergent evolution';
  label(g,header,237,128,42,P.white,a,'left');
  label(g,'矩阵乘 · Matmul',809,226,30,P.green,a);
  label(g,'片上 · SRAM',1168,226,30,P.purple,a);
  label(g,'片外 · HBM',1552,226,30,P.blue,a);
  const rows=[['NVIDIA GPU','nvidia'],['AMD Instinct MI','amd'],['Google TPU','tpu']];
  rows.forEach(([name,cue],i)=>{
    const y=325+166*i,on=a*(.24+.76*after(b,cue,26));
    label(g,name,239,y+7,36,P.white,on,'left');
    g.rect([626,y-52,693,119],P.green,1.7,on,true);
    const tile=[675,y-30,260,74] as Bounds;
    grid(g,tile,4,2,6,P.green,on*(.44+.44*mat));
    grid(g,[1083,y-30,174,74],8,2,4,P.purple,on*(.39+.49*ram));
    g.line([953,y+8,1060,y+8],P.purple,2,on,true);
    g.line([1335,y+8,1431,y+8],P.blue,2,on,true);
    for(let k=0;k<4;k++)g.data([1460,y-36+k*24,188,17],P.blue,on*(.44+.45*hbm));
    packet(g,[[1339,y+8],[1422,y+8]],phase(b.frame+24*i,105),P.lightCyan,on,4);
  });
}
// Red pencil marks encircle two words on DIFFERENT rows. The horizontal arrows,
// which indicate an actual correspondence, never cross between those rows.
function oval(g:Stage,x:number,y:number,rx:number,ry:number,t:number,a:number) {
  const points:Point[]=Array.from({length:79},(_,i)=>{
    const angle=Math.PI*(-.81+2*i/78);return [x+rx*Math.cos(angle),y+ry*Math.sin(angle)];
  });
  trace(g,points,t,P.coral,a,3.1);
}
export const glossary: Painter = (g,b)=>{
  const leave=1-after(b,'book',20),doc=after(b,'book',28,15);
  if(leave>0) families(g,b,leave);
  if(doc<=0)return;
  // Edited from the chapter's GPU/TPU glossary, not a ceremonial paper texture:
  // https://jax-ml.github.io/scaling-book/gpus/#what-is-a-gpu
  g.paper([209,122,1502,668],doc);
  const ink=P.bg;
  label(g,'部件对照 · Hardware glossary',285,198,38,ink,doc,'left');
  label(g,'NVIDIA GPU',575,283,35,ink,doc);
  label(g,'Google TPU',1345,283,35,ink,doc);
  g.line([286,323,1634,323],ink,1.2,doc*.8);
  const entries=[
    ['Streaming Multiprocessor (SM)','TensorCore','处理器'],
    ['Tensor Core','MXU · Systolic array','矩阵单元'],
    ['Shared memory','VMEM','片上内存'],
    ['HBM','HBM','显存'],
  ];
  entries.forEach(([l,r,what],i)=>{
    const y=386+94*i;
    label(g,l,564,y,i===0?30:36,ink,doc);
    label(g,r,1347,y,35,ink,doc);
    label(g,what,960,y,23,ink,doc);
    g.line([891,y,830,y],ink,1.6,doc*.80,true);
    g.line([1029,y,1090,y],ink,1.6,doc*.80,true);
  });
  const gpu=after(b,'gpuTc',30),tpu=after(b,'tpuTc',30);
  oval(g,564,480,176,44,gpu,doc);
  oval(g,1347,386,180,44,tpu,doc);
  // A processor CONTAINS a matrix unit. Keep this elbow on the TPU side,
  // distinct from the horizontal equivalences and clear of the words.
  const contains=between(b,'systolic','mxu');
  trace(g,[[1552,386],[1624,386],[1624,480],[1546,480]],contains,P.coral,doc,2.3);
  if(contains>=1)g.line([1570,480,1546,480],P.coral,2.3,doc,true);
  source(g,b.row.paper!.source+' · JAX Scaling Book',1633,742,doc,true);
};

const gx=230,gy=234,gw=683,gh=350,frame:Bounds=[gx,gy,gw,gh];
function smSlot(c:number,r:number):Bounds {
  const gap=5,pad=14,w=(gw-2*pad-11*gap)/12,h=(gh-2*pad-10*gap)/11;
  return [gx+pad+c*(w+gap),gy+pad+r*(h+gap),w,h];
}
function tensorQuad(g:Stage,box:Bounds,a:number){
  const [x,y,w,h]=box;
  const pad=Math.min(12,w*.085),gap=Math.min(7,h*.12);
  g.rect(box,P.lightCyan,1.1,a*.84,true);
  grid(g,[x+pad,y+pad,w-2*pad,h-2*pad],2,2,gap,P.gold,a*.89);
}
function mxus(g:Stage,b:Clock,a:number,show:number) {
  const ox=1010,oy=gy,w=681,h=gh;
  g.rect([ox,oy,w,h],P.green,1.8,a,true);
  for(let core=0;core<2;core++){
    const cx=ox+15+core*333;
    g.glass([cx,oy+15,318,h-30],P.green,.71*a);
    for(let i=0;i<4;i++){
      const x=cx+14+(i%2)*150,y=oy+29+Math.floor(i/2)*152,ww=139,hh=141;
      const light=a*(.2+.8*show);g.data([x,y,ww,hh],P.green,light*.86);
      // The wave progresses diagonally through one matrix unit, unlike the
      // independently scheduled little blocks on the GPU.
      for(let row=0;row<6;row++)for(let col=0;col<6;col++){
        const ph=phase(b.frame/2-4*(row+col),58);
        const amp=Math.max(0,1-Math.min(ph,1-ph)*7);
        g.dot(x+16+col*21.3,y+17+row*21.4,2.5,P.white,light*(.18+.81*amp));
      }
    }
  }
}
function batchSweep(g:Stage,b:Clock,a:number){
  const f=after(b,'story'),move=between(b,'sweep','stop'),stop=after(b,'stop',14);
  const u=a*f;label(g,'本次扫描 · Batch size',232,769,32,P.white,u,'left');
  const end=1544,floor=790,x=mix(end,floor+11,move);
  g.line([floor,768,end,768],P.lightCyan,2,u,false,true);
  g.line([floor-158,768,floor-24,768],P.axis,1.5,u,false,false,true);
  g.line([floor,732,floor,803],P.coral,4,u*(.42+.58*stop));
  g.dot(x,768,9,P.gold,u,true);
  label(g,'64',floor,840,28,P.coral,u,'center','number');
  label(g,'min dim ≥ 64',end,839,29,P.white,u*stop,'right','formula');
}
export const granularity: Painter = (g,b)=>{
  const z=between(b,'zoom','enter'),out=1-ease(z/.35),gpu=after(b,'cores',44),tpu=after(b,'two',32);
  const sel=smSlot(11,5);
  if(out>0){
    label(g,'H100 · GPU',gx,123,48,P.gold,out,'left');
    label(g,'TPU v5p',1010,123,48,P.green,out,'left');
    label(g,'细粒度 · Fine-grained',913,128,27,P.gold,out*after(b,'grain'),'right');
    label(g,'粗粒度 · Coarse-grained',1691,128,27,P.green,out*after(b,'grain'),'right');
    label(g,'132 SMs × 4',gx,185,31,P.white,out*after(b,'sm'),'left','formula');
    label(g,'2 TensorCores × 4',1010,185,31,P.white,out*tpu,'left','formula');
    g.rect(frame,P.lightCyan,1.8,out,true);
    for(let r=0;r<11;r++)for(let c=0;c<12;c++){
      if(r===5&&c===11)continue;
      tensorQuad(g,smSlot(c,r),out*(.31+.69*gpu));
    }
    mxus(g,b,out,after(b,'eight',28));
    label(g,'528 Tensor Cores',gx,648,47,P.gold,out*gpu,'left','number');
    label(g,'8 MXUs',1010,648,47,P.green,out*after(b,'eight'),'left','number');
    batchSweep(g,b,out);
  }
  const box=lerpBox(sel,[232,236,681,403],z);
  const detail=ease((z-.63)/.34),quad=1-ease((z-.53)/.25);
  if(quad>0) tensorQuad(g,box,(.31+.69*gpu)*quad);
  if(detail<=0)return;
  smDetail(g,box,detail,[1,.88,.65,.55,.58],after(b,'enter',25,4));
  label(g,'一个 SM',232,152,48,P.green,detail,'left');
  const warp=after(b,'simt',23);
  label(g,'线程束 · SIMT',1040,152,42,P.lightCyan,warp,'left');
  const x0=1043,x1=1680,y=427;
  g.line([939,y,1009,y],P.gold,2.5,detail,true);
  label(g,'Warp scheduler',1359,306,35,P.white,detail);
  g.line([1359,348,1359,379],P.lightCyan,2.2,detail);
  g.line([x0+15,379,x0+615,379],P.lightCyan,2.2,detail);
  const issue=phase(b.frame-b.row.cues.simt,58);
  for(let c=0;c<16;c++){
    const xx=x0+15+c*40;
    g.line([xx,379,xx,y-22],P.lightCyan,1.7,detail);
    if(issue<.6)g.dot(xx,mix(379,y-22,issue/.6),3.2,P.gold,warp);
  }
  for(let i=0;i<32;i++){
    const xx=x0+(i%16)*40,yy=y+Math.floor(i/16)*62;
    const fire=1-clamp(Math.abs(issue-.70)/.18);
    g.data([xx,yy,30,47],P.lightCyan,detail*(.32+warp*(.46+.20*fire)));
  }
  label(g,'32 threads',1359,604,38,P.white,warp,'center','number');
};
