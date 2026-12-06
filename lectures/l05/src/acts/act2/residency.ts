import {P,L,R,Stage,type Scene,at,bracket,ease,line,mix,solid,term,text} from './ink';

// The same 256 KB rectangle survives both shots. Each original allocation is
// one warp at 32 registers/thread. At 128 registers/thread four allocations
// fuse, leaving 2 columns × 8 rows (two blocks of 256 threads).
const BX=226, BY=240, BW=858, BH=236;
const palette=[P.lightCyan,P.green,P.purple,P.orange];
function file(g:Stage, paired:number, quartets:number, resident:number, ownership:number){
  const sy=BH/8;
  // Each outlined rectangle is ONE warp's allocation. Fine dark rulings are
  // register groups; unlike a white boundary they never start a new warp.
  for(let j=0;j<8;j++)for(let half=0;half<2;half++){
    const x=BX+half*BW/2+3,y=BY+j*sy+2.5,w=BW/2-6,h=sy-5;
    solid(g,[x,y,w,h],P.cyan,.41+.59*resident);
    if(half===1&&ownership>0)solid(g,[x,y,w,h],P.green,ownership);
    for(let n=1;n<16;n++){
      const xx=x+n*w/16;
      if(n%4!==0){
        line(g,xx,y+4,xx,y+h-4,P.bg,.30+.24*resident,1.2);
      }else{
        const sep=n===8?1-quartets:1-paired;
        line(g,xx,y,xx,y+h,P.bg,1,1.2+4*sep);
        if(sep>0)line(g,xx+2.5,y,xx+2.5,y+h,P.white,.86*sep,1.25);
      }
    }
  }
  // Braces give every group of 8 resident warps a block identity.
  const mid=BX+BW/2;
  bracket(g,BX+3,mid-3,BY+BH+14,-7,P.lightCyan,ownership);
  bracket(g,mid+3,BX+BW-3,BY+BH+14,-7,P.green,ownership);
}
const X=423,S=109,N=12;
function issueRow(g:Stage, warp:number[], visible:(i:number)=>number, idle:number, idledFrom=7){
  term(g,'发射','Issue',X-35,710,28,P.white,1,R);
  for(let i=0;i<N;i++){
    const x=X+i*S,a=visible(i),empty=i>=idledFrom?idle:0;
    g.rect([x,682,S-3,56],P.blue,1.3,.34*(1-empty),true);
    if(a>0){
      solid(g,[x,682,S-3,56],palette[warp[i]],a*(1-empty));
      // Labels outside the colored data, so even short slots have space.
      text(g,'W'+warp[i],x+(S-3)/2,774,24,P.white,a*(1-empty));
    }
    if(empty>0){
      g.rect([x,682,S-3,56],P.coral,1.8,empty,true);
      for(let j=0;j<3;j++)line(g,x+11+j*28,725,x+31+j*28,695,P.coral,empty*.7,1.6);
    }
  }
}
function memoryWait(g:Stage,amt:number,all=false){
  const start=all?7:2, end=X+N*S-3;
  text(g,all?'All warps':'Warp 0',X-35,598,28,P.white,.48+.52*amt,R);
  const left=X+start*S;
  if(amt>0){
    const stop=mix(left,end,amt);
    line(g,left,598,stop,598,all?P.coral:P.blue,amt,2.6,false,true);
    g.dot(left,598,5,all?P.coral:P.blue,amt,true);
    line(g,stop,589,stop,607,all?P.coral:P.blue,amt,2.4);
  }
  text(g,'HBM read stall',left,550,27,all?P.coral:P.lightCyan,amt,L);
}
const issues=[0,0,1,2,3,1,2,3,1,2,3,1];
export const hiding:Scene=(g,b)=>{
  const reg=at(b,'count'),word=at(b,'wordSize'),live=at(b,'resident'),
    oversub=at(b,'live'),stall=at(b,'stall'),sw=at(b,'switch');
  term(g,'寄存器堆','Register file',BX,143,46,P.lightCyan);
  text(g,'A100 / H100   ·   1 SM',BX,201,28,P.white,.55+.45*at(b,'chip'),L);
  file(g,0,0,.34+.66*live,0);
  text(g,'65,536',1183,268,88,P.lightCyan,.22+.78*reg,L);
  text(g,'× 32-bit registers',1189,348,39,P.white,.22+.78*word,L);
  text(g,'256 KB / SM',1190,432,39,P.white,.25+.75*reg,L);
  memoryWait(g,at(b,'hbm',44)*.26+.74*stall);
  issueRow(g,issues,i=>{
    if(i<2)return .50+.50*live;
    // The time axis has no context-save cell: W1 follows W0 immediately.
    return .12+.88*at(b,'switch',21,(i-2)*11);
  },0);
  const j=2+Math.min(9,Math.max(0,Math.floor((b.frame-b.row.cues.switch)/11)));
  line(g,X+j*S+S/2,641,X+j*S+S/2,661,P.gold,sw,2.7,true);
  text(g,'0 switch cycles',X+2*S,828,31,P.gold,sw,L);
  bracket(g,BX+3,BX+BW-3,BY+BH+14,-7,P.lightCyan,oversub);
};

export const pressure:Scene=(g,b)=>{
  const a=at(b,'pressure',50),q=at(b,'private',57),group=at(b,'fewer'),
    wait=at(b,'wait',51),idle=at(b,'starve',38);
  const regs=q>=.5?128:a>=.5?64:32, cap=65536/(32*regs);
  const inDetent=(t:number)=>ease((Math.abs(2*t-1)-.43)/.57);
  const settled=inDetent(a)*inDetent(q);
  term(g,'寄存器堆','Register file',BX,143,46,P.lightCyan);
  text(g,'A100   ·   256 KB / SM',BX,201,28,P.white,1,L);
  file(g,a,q,1,group);
  // Resident (not ready) warps: the register-only bound, before other limits.
  term(g,'驻留率','SM occupancy',1190,109,34,P.lightCyan);
  text(g,'Regs / thread',1192,179,33,P.white,1,L);
  text(g,String(regs),1192,260,81,P.gold,settled,L);
  const l=1197,r=1687;
  line(g,l,344,r,344,P.gold,.8,2);
  for(const v of [32,64,128]){
    const x=mix(l,r,(v-32)/96);
    line(g,x,334,x,355,P.gold,.90,2);
    text(g,String(v),x,394,25,P.white);
  }
  const slider=l+(r-l)*(a/3+q*2/3);
  g.dot(slider,344,10,P.gold,1,true);
  text(g,cap+' / 64 warps',1191,460,39,P.lightCyan,(.45+.55*at(b,'occupancy'))*settled,L);
  for(let i=0;i<64;i++){
    const x=1497+(i%16)*12.5,y=438+Math.floor(i/16)*13;
    g.dot(x,y,3.6,P.lightCyan,.18+.77*(i<16?1:i<32?1-q:1-a),true);
  }
  text(g,'256 threads / block',BX,525,26,P.white,.23+.77*q,L);
  text(g,'2 blocks × 8 warps',BX+BW,525,29,P.green,group,R);
  const smem=at(b,'smem')*(1-at(b,'fewer'));
  if(smem>0)text(g,'Shared memory / block',1192,525,27,P.purple,smem,L);
  memoryWait(g,wait,true);
  issueRow(g,issues,()=>1,idle);
  text(g,'0 ready warps',X+7*S,823,32,P.coral,idle,L);
};
