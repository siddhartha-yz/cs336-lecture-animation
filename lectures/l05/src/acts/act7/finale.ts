import {P, clamp, during, ease, enter, line, math, mesh, mix, smooth, term, trace,
  type Draw, type Point} from './ink';
import type {Stage} from '../../stage';

export const backward: Draw=(g,b)=>{
  const miss=enter(b,'missing'),save=enter(b,'save'),l=enter(b,'normalizer'),back=enter(b,'back');
  const read=enter(b,'read',56),replay=enter(b,'recompute',56),more=enter(b,'more',35);
  const fast=enter(b,'faster'),noIO=enter(b,'traffic');
  term(g,'前向留存','Saved in HBM',189,129,37);
  const names=['Q','K','V','O','L'],cx=[220,318,416,514,614];
  for(let i=0;i<5;i++){
    const a=i<4?.35+.65*save:.18+.82*l,w=i<4?46:17,c=i<3?P.cyan:i===3?P.green:P.gold;
    math(g,names[i],cx[i],245,44,c,a);
    mesh(g,[cx[i]-w/2,307,w,223],i<4?2:1,10,c,a);
  }
  math(g,'Lᵢ = mᵢ + log ℓᵢ',188,608,43,P.gold,l,'left');
  math(g,'L ∈ ℝᴺ',188,677,33,P.white,l,'left');
  math(g,'+ dO',402,677,33,P.green,back,'left');
  // This outline is the missing global P; it vanishes before the SRAM tile appears.
  const lost=(1-smooth(back,0,.45))*(.25+.75*miss);
  const chamber=smooth(back,.53,.47);
  g.rect([802,304,208,208],P.coral,2,lost,true,true);
  math(g,'P ?',906,410,50,P.coral,lost);
  term(g,'反向重算','Recompute',730,129,37,P.white,back);
  g.rect([745,245,398,383],P.purple,2.4,chamber,true,true);
  math(g,'SRAM',781,291,29,P.white,chamber,'left','anchor');
  line(g,658,411,718,411,P.lightCyan,back,2.5,true);
  const tr=during(b,'read','recompute');trace(g,[[659,411],[718,411]],tr,P.gold,Math.sin(Math.PI*tr),6);
  for(const [i,x] of [798,982].entries()){
    const a=(i===0?read:replay);
    mesh(g,[x,363,103,87],4,3,i===0?P.coral:P.green,a);
    math(g,i===0?'Sᵢⱼ':'Pᵢⱼ',x+51,499,37,i===0?P.coral:P.green,a);
  }
  line(g,921,407,958,407,P.white,replay,2,true);
  math(g,'exp(Sᵢⱼ − Lᵢ)',943,562,33,P.white,replay);
  math(g,'dQᵢ    dKⱼ    dVⱼ',944,713,36,P.green,replay);
  line(g,944,647,944,673,P.green,replay,2,true);
  const x=1272,w=344;
  const mini=(y:number,label:string,c:string,k:number,a:number)=>{
    math(g,label,x,y,31,c,a,'left','anchor');
    g.data([x,y+35,w*k,23],c,a);
  };
  math(g,'Backward',x,130,39,P.white,.28+.72*back,'left','anchor');
  math(g,'A100  ·  N = 1,024  ·  d = 64',x,187,25,P.white,back,'left');
  math(g,'Dense matmuls',x,255,33,P.white,back,'left','anchor');
  mini(320,'PyTorch   ·   4',P.coral,.8,back);
  mini(425,'FA2',P.green,mix(.8,1,more),back);
  math(g,'5  (+QKᵀ)',x+99,425,30,P.green,more,'left');
  math(g,'Relative wall time',x,537,33,P.white,back,'left','anchor');
  // Dao 2023, Fig. 6a, noncausal A100 80 GB, N=1024, d=64, B=16.
  // Identical reference FLOP count / wall time: 43 vs 141 TFLOP/s.
  mini(609,'PyTorch   ·   1.00',P.coral,1,back);
  mini(698,'FA2',P.green,mix(1,43/141,fast),back);
  math(g,'≈ 0.305',x+182,698,30,P.green,fast,'left');
  math(g,'B = 16   ·   non-causal   ·   Dao, 2023',x,817,23,P.white,noIO,'left','source');
};

function silicon(g:Stage,x:number,y:number,c:string,kind:number,a:number){
  if(kind===0){
    for(let i=0;i<32;i++){
      g.data([x+(i%16)*19,y+Math.floor(i/16)*28,15,23],c,a);
    }
  }else if(kind===1){
    // Operand tiles and their accumulator, rather than a decorative chip glyph.
    mesh(g,[x,y,60,55],4,4,c,a);math(g,'×',x+94,y+28,29,P.white,a);
    mesh(g,[x+128,y,60,55],4,4,c,a);math(g,'=',x+222,y+28,28,P.white,a);
    mesh(g,[x+256,y,60,55],4,4,P.green,a);
  }else{
    for(const [k,w] of [92,178,291].entries()){
      mesh(g,[x+(291-w)/2,y+k*26,w,17],k===0?2:k===1?4:8,1,k===2?P.cyan:c,a);
    }
  }
}
export const synthesis: Draw=(g,b)=>{
  const rule=enter(b,'rule'),why=enter(b,'why'),warp=enter(b,'warp'),tc=enter(b,'tensor');
  const mx=enter(b,'mx'),burst=enter(b,'burst'),wave=enter(b,'wave'),flash=enter(b,'flash'),model=enter(b,'model');
  term(g,'硬件感知','Hardware-aware design',185,117,44);
  // An initially isolated divisibility rule gives way to the physical links.
  const myth=rule*(1-why);
  math(g,'N mod 32 = 0 ?',1180,125,47,P.coral,myth,'left');
  line(g,1176,135,1519,114,P.coral,myth*enter(b,'why',14),3);
  const bases=[377,957,1525],cy=642;
  const colors=[P.lightCyan,P.gold,P.purple];
  const acts=[warp,tc,flash];
  for(let i=0;i<3;i++){
    const x=bases[i],a=.63+.37*acts[i];
    silicon(g,x-146,cy,colors[i],i,a);
    math(g,['32-lane SIMT','Tensor Cores · 15×','SRAM / HBM'][i],x,770,38,colors[i],a);
  }
  // Each route has its own blank corridor between the upper evidence and lower silicon.
  const nodes=[
    {x:286,title:'128 B',detail:'Coalescing',from:0,a:burst},
    {x:619,title:'50,304',detail:'Vocab padding',from:1,a:tc},
    {x:940,title:'MXFP8',detail:'A, Aᵀ',from:1,a:mx},
    {x:1274,title:'108 SMs',detail:'98 → 120 blocks',from:-1,a:wave},
    {x:1592,title:'FlashAttention',detail:'Qᵢ  |  Kⱼ, Vⱼ',from:2,a:flash},
  ];
  nodes.forEach(({x,title,detail,from,a},k)=>{
    const c=[P.lightCyan,P.gold,P.gold,P.blue,P.green][k],on=.18+.82*a;
    // 108 SMs is the grid scheduler's capacity, not a consequence of warp width.
    if(from>=0){
      const bx=bases[from],p:Point[]=[[bx,610],[bx,534],[x,429],[x,374]];
      g.path(p,c,2.2,on,true);
      const seeking=clamp(during(b,'open','rule')*1.7-k*.15);
      if(seeking>0&&seeking<1)trace(g,p,seeking,c,Math.sin(Math.PI*seeking),6);
      if(a>0&&a<1)trace(g,p,a,P.white,1,5);
    }else{
      // The full 108-SM wave, then the twelve survivors in the next wave.
      for(let i=0;i<108;i++){
        const frac=mix(i<98?1:.18,i<12?1:.18,a);
        g.data([x-87+(i%12)*15,438+Math.floor(i/12)*10,11,7],c,on*frac);
      }
      line(g,x,414,x,374,c,on,2);
    }
    g.dot(x,352,7,c,on,true);
    math(g,title,x,240,k===4?40:45,c,on);
    math(g,detail,x,301,28,P.white,on);
  });
  // Continue upward from IO-aware attention to later architecture choices.
  const path:Point[]=[[1592,195],[1592,184],[1461,172],[1461,161]];
  g.path(path,P.green,2.2,model,true);
  math(g,'GQA  ·  MLA  ·  FlashAttention-3',1461,122,35,P.white,model);
};

function kernelLine(g:Stage,s:string,x:number,y:number,size:number,c:string,a:number){
  g.text(s,x,y,size,'sample',{font:'mono',color:c,a,align:'left'});
}
export const closing: Draw=(g,b)=>{
  const lect=enter(b,'lecture',65),open=enter(b,'code',58),profile=enter(b,'profile',44);
  const ker=enter(b,'kernel',58),triton=enter(b,'triton',26),end=enter(b,'bye',60);
  // A small rightward push, settled before the final spoken word and the 90-frame hold.
  g.camera(1+.026*end,-12*end,0,[1320,471]);
  term(g,'从硬件到代码','From silicon to code',189,138,44);
  const x=197,w=455;
  const hierarchy=1-smooth(profile,0,.46),prof=smooth(profile,.53,.47);
  for(let i=0;i<3;i++){
    const ww=[140,273,430][i],xc=x+(w-ww)/2;
    mesh(g,[xc,315+i*118,ww,37],i===0?2:i===1?4:8,1,[P.gold,P.purple,P.cyan][i],hierarchy);
    math(g,['Registers','SRAM','HBM'][i],x+w/2,274+i*118,27,P.white,hierarchy);
  }
  term(g,'性能探针','Nsight Systems',x,259,32,P.lightCyan,prof);
  const tracks=[[[.02,.19],[.42,.15],[.71,.24]],[[.12,.22],[.49,.18],[.76,.17]],[[.20,.15],[.56,.16],[.87,.11]]];
  for(let r=0;r<3;r++){
    const y=370+r*74;
    math(g,['CPU','Copy','SM'][r],x+65,y,26,P.white,prof,'right');
    for(const [u,length] of tracks[r]){
      g.data([x+95+356*u,y-12,356*length,24],[P.purple,P.cyan,P.green][r],prof);
    }
  }
  line(g,x+95,576,x+470,576,P.white,prof,1.8,true);
  math(g,'t',x+506,576,28,P.white,prof);
  const sweep=during(b,'profile','triton');
  if(profile&&sweep<1){
    const xx=x+95+350*sweep;
    line(g,xx,333,xx,550,P.gold,Math.sin(Math.PI*sweep),1.7);
  }
  const tx=813,ty=246,tw=861,th=358;
  const board=1-lect;
  math(g,'Qᵢ Kⱼᵀ',tx+201,ty+53,39,P.lightCyan,board);
  math(g,'Oᵢ',tx+654,ty+53,39,P.green,board);
  mesh(g,[tx+57,ty+110,288,166],6,4,P.cyan,board);
  mesh(g,[tx+558,ty+110,192,166],4,4,P.green,board);
  line(g,tx+373,ty+194,tx+528,ty+194,P.gold,board,2,true);
  g.glass([tx,ty,tw,th],P.green,lect);
  math(g,'Triton',tx+48,ty+55,34,P.white,lect,'left','anchor');
  kernelLine(g,'@triton.jit',tx+48,ty+130,39,P.gold,open);
  kernelLine(g,'def flash_fwd_kernel(Q, K, V, O):',tx+48,ty+207,35,P.white,ker);
  kernelLine(g,'    i = tl.program_id(0)',tx+48,ty+273,35,P.lightCyan,triton);
  // A literal insertion caret, with a steady final position.
  const caretX=tx+48+24*35*.602+25;
  line(g,caretX,ty+255,caretX,ty+293,P.green,triton,3);
  math(g,'Lecture 6',tx,704,58,P.gold,lect,'left','anchor');
  math(g,'Writing GPU Kernels in Triton',tx,779,41,P.white,lect,'left','anchor');
};
