import {P,clamp,ease,mix,math,term,mesh,on,phase,bracket,bar,
  type Painter,type Stage} from './ink';

function ruler(g:Stage,x:number,y:number,w:number,ticks:[number,string][],u:number) {
  g.line([x,y,x+w,y],P.axis,2,1,false,true);
  for(const [pos,s] of ticks){
    const px=x+pos*w;
    g.line([px,y-9,px,y+9],P.white,1.5);
    math(g,s,px,y+42,26,P.white,1,'center');
  }
  g.dot(x+w*u,y,8,P.gold,1,true);
}

// During a move, geometry sweeps between stops. Extinguish the old digits
// before lighting the new ones: a superposition of two read counts is unreadable.
type Move = [start:number, end:number, stop:number];
function dial(frame:number,initial:number,moves:Move[]){
  let stop=initial;
  for(const [start,end,next] of moves){
    if(frame<start)break;
    if(frame<end){
      const width=end-start,edge=Math.min(14,width*.22);
      return {pos:mix(stop,next,ease((frame-start)/width)),
        ink:1-ease((frame-start)/edge)+ease((frame-end+edge)/edge)};
    }
    stop=next;
  }
  return {pos:stop,ink:1};
}
export const traffic:Painter=(g,b)=>{
  // N is fixed so all three readings use the SAME denominator, including the
  // spoken limit T=N. Switch only among divisors; never round a fractional read.
  const N=1024;
  const c=b.row.cues,setting=dial(b.frame,0,[
    [c.tile,c.divide,3],[c.extreme,c.all,10],[c.practical,c.width,7],
  ]);
  const level=Math.round(setting.pos),T=2**level,divided=on(b,'tile'),reuse=on(b,'reuse');
  term(g,'片上复用','Tile reuse',206,126,34);
  math(g,'M[i, k]',223,303,36,P.cyan);
  g.data([245,366,59,59],P.cyan);
  g.line([324,395,391,395],P.gold,2.6,1,true,true);
  const box:[number,number,number,number]=[415,224,349,349];
  mesh(g,box,8,8,P.green,.65);
  // Hold i,k fixed. Consecutive output columns all use the same left operand.
  for(let j=0;j<8;j++){
    const a=.18+.8*clamp((level===0?1:Math.min(8,T))-j);
    g.data([418+j*349/8,224+3*349/8+3,349/8-6,349/8-6],P.green,a);
  }
  bracket(g,415,764,602,P.green);
  math(g,'T',589,647,38,P.green,1,'center');
  math(g,'T = '+T,211,705,39,P.gold,setting.ink);
  ruler(g,247,783,524,[[0,'1'],[.3,'8'],[.7,'128'],[1,'N']],setting.pos/10);

  const x=974,w=694,y=264;
  term(g,'单元素读取','Reads per input',x,124,34);
  math(g,'N = 1024',x+w,124,32,P.lightCyan,1,'right');
  math(g,'HBM · naive',x,206,31,P.white);
  math(g,'N = 1024',x+w,206,35,P.orange,1,'right');
  bar(g,[x,y,w,36],1,P.orange);
  math(g,'HBM · tiled',x,361,31,P.white);
  math(g,'N / T = '+N/T,x+w,361,39,P.green,Math.max(.18,divided)*setting.ink,'right');
  bar(g,[x,415,w,36],2**(-setting.pos),P.green);
  term(g,'片内','SRAM',x,524,30,Math.max(.18,reuse));
  math(g,T+'× reuse',x+w,524,39,P.purple,reuse*setting.ink,'right');
  // One global fetch, then fan-out on chip. No artificial floor on the green bar.
  g.line([x+6,597,x+w-6,597],P.purple,2,reuse,false,true);
  const dt=Math.max(0,b.frame-b.row.cues.reuse)/110;
  for(let j=0;j<8;j++){
    const px=x+j*w/7;
    g.dot(px,597,7,P.purple,reuse,true);
    g.line([px,606,px,630],P.purple,1.8,reuse,true);
  }
  if(reuse)g.dot(x+w*(dt%1),597,6,P.white,reuse);
  const extreme=on(b,'all')*(1-on(b,'practical'));
  math(g,'T = N   →   1 read',x,736,54,P.gold,extreme);
  const final=on(b,'saving',24);
  math(g,'128×',x,739,86,P.gold,final);
  math(g,'fewer HBM reads',x+255,748,35,P.white,final);
};

function bank(g:Stage,x:number,y:number,w:number,name:string,limit:number,usable:number,
  used:number,readout:number,col:string,a:number,showUse:number,ink:number) {
  const sw=w*limit/256, uw=w*usable/256, over=used>usable;
  math(g,name,x,y-46,31,P.white,a);
  math(g,limit+' KB',x+sw,y-46,33,P.white,a,'right');
  g.rect([x,y,sw,29],P.white,1.7,a,true);
  // Hatched area belongs to the unified L1/SMEM pool, not to the block's SMEM allocation.
  if(uw<sw){
    for(let dx=uw+6;dx<sw-8;dx+=12)g.line([x+dx,y+25,x+dx+7,y+5],P.axis,1.5,a);
    g.line([x+uw,y-10,x+uw,y+37],P.gold,2,a);
  }
  if(showUse>0)g.data([x,y,Math.min(used,usable)/256*w,29],over?P.coral:col,a*showUse);
  const note=usable<limit?'SMEM ≤ '+usable+' KB':'C: 4 T² B';
  math(g,note,x,y+66,26,usable<limit?P.gold:P.cyan,a);
  math(g,'need '+readout+' KB',x+w,y+66,26,over?P.coral:col,a*showUse*ink,'right');
}
export const capacity:Painter=(g,b)=>{
  const c=b.row.cues,stop=(f:number,level:number):Move=>[f-23,f+25,level];
  const width=dial(b.frame,0,[stop(c.inputs,1),stop(c.registers,2),stop(c.exceed,3),stop(c.medium,1),stop(c.large,2)]);
  const copies=dial(b.frame,1,[stop(c.double,2)]),stages=Math.round(copies.pos),dou=copies.pos-1;
  const power=Math.round(width.pos),T=64*2**power,K=64,drawnT=64*2**width.pos;
  const input=2*T*K*2*stages/1024,reg=T*T*4/1024;
  const inputFill=2*drawnT*K*2*copies.pos/1024,regFill=drawnT*drawnT*4/1024;
  const inputInk=width.ink*copies.ink;
  term(g,'分块尺寸','Tile width',214,122,36);
  math(g,'T = '+T,214,225,67,P.gold,width.ink);
  ruler(g,250,312,493,[[0,'64'],[1/3,'128'],[2/3,'256'],[1,'512']],width.pos/3);
  const bw=90+width.pos*36,bh=49,base=210;
  math(g,'BF16',base,440,34,P.white);
  math(g,'K-slice = 64',base+512,440,30,P.lightCyan,1,'right');
  for(let i=0;i<2;i++){
    const x=base+i*298,col=i?P.purple:P.cyan;
    if(dou)g.rect([x+13,496-13,bw,bh],col,2,dou,true);
    g.data([x,496,bw,bh],col,.9);
    for(let j=1;j<4;j++)g.line([x+j*bw/4,496,x+j*bw/4,496+bh],P.white,1,.8);
    math(g,i?'N : 64 × T':'M : T × 64',x,595,28,col);
  }
  math(g,'2 × T × 64 × 2 B',base,685,40);
  math(g,'× '+stages+(stages===1?' buffer':' buffers'),base,752,36,P.purple,copies.ink);
  const x=970,w=710;
  term(g,'每个 SM','On-chip capacity',x,107,34);
  bank(g,x,248,w,'A100   L1 + SMEM',192,164,inputFill,input,P.purple,.43+.57*on(b,'a100'),on(b,'inputs'),inputInk);
  bank(g,x,447,w,'H100   L1 + SMEM',256,228,inputFill,input,P.purple,.43+.57*on(b,'h100'),on(b,'inputs'),inputInk);
  bank(g,x,646,w,'Register file',256,256,regFill,reg,P.cyan,.43+.57*on(b,'acc'),on(b,'registers'),width.ink);
  const warning=on(b,'exceed',18)*(1-phase(b,'medium',16,-17));
  term(g,'容量溢出','Capacity exceeded',x,810,41,warning,'left',P.coral);
  math(g,'T ≈ 128–256',x,810,45,P.gold,phase(b,'medium',18,9));
};
