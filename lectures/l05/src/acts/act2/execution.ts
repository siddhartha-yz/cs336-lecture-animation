// The mapping changes scale, not ownership: many blocks can reside on one SM,
// but a resident block is never split across two SMs.
import {P, L, R, C, Stage, type Scene, at, mix, ease, phase, solid, line, text,
  code, term, bracket, packet} from './ink';

function threads(g:Stage,x:number,y:number,cols:number,rows:number,dx:number,dy:number,r:number,c:string,a:number){
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)g.dot(x+dx*i,y+dy*j,r,c,a,true);
}
export const hierarchy:Scene=(g,b)=>{
  const th=at(b,'thread'),rg=at(b,'regs'),bl=at(b,'block'),lock=at(b,'single'),
    smem=at(b,'shared'),gr=at(b,'grid',18),fan=at(b,'dispatch',24),bus=at(b,'hbm',19);
  const centers=[382,905,1468], es=[.55+.45*th,.25+.75*bl,.24+.76*gr];
  const names=[['线程','Thread'],['线程块','Thread block'],['网格','Grid']];
  const colors=[P.lightCyan,P.green,P.gold];
  centers.forEach((x,i)=>term(g,names[i][0],names[i][1],x,172,42,colors[i],es[i],C));
  // The nested unit itself recurs: one dot, a block of dots, an array of blocks.
  line(g,491,325,715,325,P.lightCyan,.20+.80*bl,2,true);
  line(g,1083,325,1250,325,P.green,.20+.80*gr,2,true);
  g.dot(382,325,18,P.lightCyan,es[0],true);
  code(g,'threadIdx.x',382,405,26,P.white,es[0]);
  g.rect([751,257,308,136],P.green,2.4,es[1],true);
  threads(g,785,286,8,4,34,26,5.4,P.green,es[1]);
  g.rect([1280,237,376,173],P.gold,2.2,es[2],true);
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const x=1303+i*85,y=256+j*47;
    g.glass([x,y,70,38],P.green,es[2]);
    threads(g,x+13,y+12,4,2,14.5,13,2.5,P.lightCyan,es[2]);
  }
  // Vertical landing paths stop short of both the labels and receiving silicon.
  line(g,382,446,382,531,P.lightCyan,.20+.8*rg,2.5,true);
  packet(g,382,451,382,518,phase(b.frame-b.row.cues.regs,114),P.lightCyan,rg);
  term(g,'私有寄存器','Registers',382,591,32,P.white,.24+.76*rg,C);
  for(let i=0;i<4;i++)solid(g,[240+73*i,648,64,44],P.lightCyan,.24+.76*rg);
  line(g,905,418,905,520,P.green,.22+.78*lock,3,true);
  const landing=at(b,'single',42),fy=410+86*landing;
  if(landing>0&&landing<1){
    const op=Math.sin(Math.PI*landing);
    g.glass([882,fy,46,24],P.green,op);
    threads(g,890,fy+7,4,2,10,10,2.0,P.lightCyan,op);
  }
  solid(g,[897,461,16,16],P.green,lock);
  g.glass([726,548,358,167],P.green,.33+.67*lock);
  text(g,'1 block  →  1 SM',905,592,34,P.white,.35+.65*lock);
  g.glass([753,628,304,66],P.purple,.18+.82*smem);
  text(g,'SMEM',905,661,29,P.white,.18+.82*smem);
  for(const [i,cx] of [1319,1468,1617].entries()){
    const y=440,shift=(i-1)*64;
    g.path([[1468+shift,428],[1468+shift,y+12],[cx,y+57]],P.gold,1.8,es[2],true);
    line(g,cx,y+57,cx,544,P.gold,es[2],1.8,true);
    packet(g,cx,492,cx,541,phase(b.frame-b.row.cues.dispatch+i*9,58),P.gold,fan);
    g.rect([cx-55,572,110,117],P.blue,2,es[2],true);
    text(g,'SM',cx,607,27,P.white,es[2]);
    solid(g,[cx-26,646,52,19],P.green,es[2]);
    line(g,cx,714,cx,740,P.blue,.26+.74*bus,1.7,true);
  }
  g.glass([228,762,1464,69],P.blue,.22+.78*bus);
  text(g,'全局显存 · Global HBM',960,796,28,P.white,.22+.78*bus);
};

const laneLeft=233, pitch=46, lx=(i:number)=>laneLeft+i*pitch;
export const warp:Scene=(g,b)=>{
  const group=at(b,'group',40),simt=at(b,'simt'),decode=at(b,'shared'),
    exec=at(b,'execute'),input=at(b,'inputs');
  const t=phase(b.frame-b.row.cues.execute,108);
  term(g,'线程束','Warp',213,125,50,P.lightCyan);
  text(g,'32',1641,125,78,P.lightCyan,.26+.74*group,R);
  g.glass([214,220,1490,81],P.gold,.20+.80*decode);
  text(g,'共享取指与译码 · Shared instruction fetch / decode',960,261,33,P.white,.32+.68*decode);
  const spread=1+.037*(1-at(b,'warp',50));
  for(let i=0;i<32;i++){
    const x=960+(lx(i)-960)*spread;
    // Thread numbers sit on staggered baselines; the travelling operand is below them.
    code(g,'T'+i,x,343+(i%2)*38,20,P.lightCyan,.40+.60*group);
    line(g,x,421,x,568,P.blue,.36+.55*simt,1.9,false,true);
    packet(g,x,425,x,565,t,P.gold,exec,5.8);
    solid(g,[x-15,594,30,68],P.cyan,.30+.7*group);
    // Thirty-two distinct register values on one shared issue edge.
    const h=10+51*i/31;
    solid(g,[x-14,747-h,28,h],P.lightCyan,(.22+.78*input));
  }
  line(g,lx(0)-14,415,lx(31)+14,415,P.gold,.22+.78*decode,2.4,false,true);
  bracket(g,lx(0)-17,lx(31)+17,677,-7,P.lightCyan,.24+.76*simt);
  // Only advance the synchronized wave after FMA is spoken.
  if(exec>0)line(g,lx(0)-11,425+140*t,lx(31)+11,425+140*t,P.gold,
    exec*.50*Math.sin(Math.PI*t)**2,1.5);
  code(g,'x[0]',214,800,25,P.lightCyan,.34+.66*input,L);
  text(g,'FMA   y[i] = a · x[i] + b',960,800,36,P.white,.34+.66*exec);
  code(g,'x[31]',1704,800,25,P.lightCyan,.34+.66*input,R);
  term(g,'单指令多线程','SIMT',960,169,31,P.gold,simt*(1-at(b,'amortize',16,-14)),C);
  text(g,'1 decode : 32 lanes',960,169,31,P.gold,at(b,'amortize',19,3));
  g.path([[213,260],[174,260],[174,415],[209,415]],P.gold,2,decode,true);
  const fire=Math.max(0,1-Math.abs(t-.88)/.10)*exec;
  line(g,lx(0)-15,592,lx(31)+15,592,P.gold,fire,2.2);
};

const wColor=[P.lightCyan,P.purple,P.green,P.orange];
export const scheduler:Scene=(g,b)=>{
  const scope=at(b,'whole'),bound=at(b,'bound'),many=at(b,'resident'),
    sch=at(b,'scheduler'),ready=at(b,'ready'),ptx=at(b,'ptx');
  const t=Math.max(0,b.frame-b.row.cues.ready), step=Math.floor(t/112), f=t%112;
  const move=ease((f-71)/33),pos=ready*(step%2?1-move:move);
  // W2 enters one instruction ahead. Each warp advances its own PC when issued.
  const pcs=[0,1,1,2,2,0],pc=pcs[step%6],nextPc=pcs[(step+1)%6];
  const selY=331+204*pos;
  term(g,'束内锁步','Intra-warp lockstep',226,140,43,P.white);
  text(g,'SM',230,222,29,P.lightCyan,1,L);
  g.rect([219,254,914,497],P.blue,2,.60,true);
  // Per-warp lane rows share a boundary but not an instruction pointer.
  for(let w=0;w<4;w++){
    const y=331+w*102;
    const chosen=w===0?1-pos:w===2?pos:0;
    const a=mix(.32+.18*many+.50*chosen,.20+.80*chosen,sch);
    text(g,'Warp '+w,367,y,28,P.white,a,C);
    const cx=475,span=18.95;
    for(let i=0;i<32;i++)solid(g,[cx+i*span,y-16,span-3.4,32],wColor[w],a);
    if(w===0||w===2){
      bracket(g,cx,cx+32*span-3,y+34,-6,wColor[w],(.25+.75*chosen)*bound);
    }
  }
  // A real issue selector, in its own gutter to the left of the row names.
  line(g,250,331,250,637,P.gold,.15+.42*sch,1.5);
  g.dot(250,selY,7,P.gold,.4+.6*sch,true);
  line(g,261,selY,295,selY,P.gold,.45+.55*sch,3,true);
  term(g,'束间调度','Warp scheduler',232,806,31,P.gold,.22+.78*sch);
  text(g,'Thread block',1104,218,31,P.white,.36+.64*scope,R);
  const cols=[P.lightCyan,P.green,P.purple];
  const labels=['ld.global.f32  %x, [%p];','fma.rn.f32  %y,%x,%a,%b;','st.global.f32  [%q], %y;'];
  text(g,'PTX',1214,254,48,P.lightCyan,.38+.62*ptx,L);
  g.path([[1701,321],[1736,321],[1736,600],[1701,600]],P.blue,1.8,.39+.61*ptx,true);
  const intensity=[0,1,2].map(j=>(pc===j?1-move:0)+(nextPc===j?move:0));
  for(let j=0;j<3;j++){
    const y=376+j*87, a=.34+.40*ptx+.26*intensity[j];
    code(g,labels[j],1214,y,28,P.white,a,L);
    line(g,1177,y,1190,y,cols[j],(.25+.75*intensity[j])*sch,2.6,true);
  }
  code(g,'map(f, x)',1214,684,36,P.gold,at(b,'map'),L);
};
