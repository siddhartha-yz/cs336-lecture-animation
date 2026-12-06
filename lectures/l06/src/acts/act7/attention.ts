import {P, clamp, mix, on, span, context, term, formula, code, grid, line, wire, packet, type Painter, type Stage, type XY} from './ink';

export const attention:Painter=(g,b)=>{
  const fusion=on(b,'fusion'),norm=on(b,'norm'),dot=on(b,'matmul'),join=on(b,'join',44);
  const pin=on(b,'pin',24),loop=on(b,'loop',24),score=on(b,'qk',16);
  const rescale=on(b,'scale',32),prod=on(b,'pv',16),noP=on(b,'never',24);
  // A single circuit first appears as three disconnected local operations.
  // Joining the wires turns the same operations into the inner attention loop.
  const hero=on(b,'flash',22);
  term(g,'片上融合','Fusion',226,111,41,P.white,1-hero);
  g.text('FlashAttention-2',226,111,58,'anchor',{font:'math',align:'left',a:hero});
  code(g,'Assignment 2 · Triton',1690,111,28,P.gold,on(b,'assignment',18),'right');

  const xq=260,qy=210;
  formula(g,'Qᵢ',xq+48,qy-37,34,P.lightCyan,context(pin));
  grid(g,[xq,qy,96,71],4,3,P.lightCyan,context(pin));
  term(g,'驻留','Resident',xq+125,qy+35,27,P.white,pin);
  // K_j and V_j advance in lockstep; the selected query never moves.
  const step=3*span(b,'kv','registers'),j=Math.min(2,Math.floor(step));
  for(let k=0;k<3;k++){
    const x=767+k*143,hot=context(k===j?loop:0);
    grid(g,[x,qy,121,28],4,1,P.purple,hot);
    grid(g,[x,qy+40,121,28],4,1,P.green,hot);
  }
  g.tex('K_j',1226,qy+14,26,'formula',{color:P.purple,a:context(loop)});
  g.tex('V_j',1226,qy+55,26,'formula',{color:P.green,a:context(loop)});
  term(g,'流入','Stream',1289,qy+35,29,P.white,loop);
  const starts=[386,933,1454], yy=494;
  const left=starts[0];
  // Only the currently used score tile exists in SRAM.
  grid(g,[left-102,yy-61,184,130],5,4,P.lightCyan,context(dot));
  if(score>0){
    const h=clamp(span(b,'qk','dot'))*4;
    for(let r=0;r<4;r++)
      grid(g,[left-102,yy-61+r*32.5,184,32.5],5,1,P.gold,score*clamp(h-r));
  }
  g.tex('S = \\frac{Q_i\\, K_j^\\top}{\\sqrt{d}}',left,623,30,'formula',{color:P.white,a:join,write:join});
  code(g,'tl.dot(Q, K.T)',left,371,26,P.lightCyan,context(dot),'center');
  const ports:XY[][]=[[[495,yy],[710,yy]],[[1114,yy],[1304,yy]]];
  ports.forEach((p,i)=>{line(g,...p[0],...p[1],i?P.green:P.gold,join,2.5,true);});
  packet(g,ports[0],on(b,'dot',53),P.gold,join,17);
  packet(g,ports[1],on(b,'online',43),P.green,join,17);
  // Carry the unnormalized denominator and numerator in the *new* scale.
  const vals=[3,1,4,1,5,9,2,6], oldM=4,newM=9;
  const heights=vals.map((x,i)=>i<4?Math.exp(x-oldM)*mix(1,Math.exp(oldM-newM),rescale):Math.exp(x-newM)*rescale);
  const axisY=554;
  line(g,744,axisY+1,1094,axisY+1,P.white,context(norm),1.5);
  heights.forEach((h,i)=>{
    if(h>0)g.data([753+i*42,axisY-118*h,30,118*h],i<4?P.gold:P.green,context(norm));
  });
  formula(g,'Online softmax',933,371,34,P.green,context(norm));
  g.tex("\\ell' = \\alpha\\,\\ell + \\sum P",933,623,32,'formula',{color:P.white,a:join,write:join});
  g.tex("\\alpha = \\exp(m - m')",933,676,27,'formula',{color:P.gold,a:rescale});
  // The third piece starts as two pointwise operations sharing a register;
  // it becomes the numerator update in the assembled circuit.
  const pair=fusion*(1-join);
  grid(g,[1360,yy-61,188,130],4,4,P.purple,.18*(1-pair));
  if(pair>0){
    slabPair(g,yy,pair);
    packet(g,[[1439,yy],[1470,yy]],on(b,'fusion',65),P.purple,pair);
  }
  if(prod>0){
    for(let r=0;r<4;r++)grid(g,[1360,yy-61+r*32.5,188,32.5],4,1,P.purple,
      clamp(on(b,'pv',48)*4-r));
  }
  formula(g,'f(g(x))',starts[2],371,33,P.purple,pair);
  code(g,'tl.dot(P, V)',starts[2],371,26,P.purple,join,'center');
  formula(g,'U′ = αU + P Vⱼ',starts[2],623,35,P.white,join);
  formula(g,'Oᵢ = U / l',starts[2],676,30,P.gold,prod);
  const scoreWire:XY[]=[[308,302],[308,319],[231,319],[231,495],[261,495]];
  wire(g,scoreWire,P.lightCyan,pin*.7);
  const keyWire:XY[]=[[742,qy+14],[615,qy+14],[615,332],[525,332],[525,452],[490,452]];
  const valueWire:XY[]=[[1100,qy+88],[1100,321],[1609,321],[1609,495],[1570,495]];
  wire(g,keyWire,P.purple,loop*.79);
  wire(g,valueWire,P.green,loop*.79);
  packet(g,scoreWire,on(b,'q',44),P.lightCyan,pin,16);
  packet(g,keyWire,on(b,'kv',95),P.purple,loop,17);
  packet(g,valueWire,on(b,'accum',94),P.green,loop,17);
  // P is deliberately unnormalized. O is normalized only after the
  // last key tile, never as a sum of separately normalized attentions.
  formula(g,'P = exp(S − m′)',228,745,32,P.green,rescale,'left');
  const x=833,y=742,w=89;
  grid(g,[x,y,w,w],9,9,P.coral,noP*.36);
  line(g,x-9,y+w+8,x+w+9,y-8,P.coral,noP,4);
  formula(g,'N × N  /  HBM',972,760,31,P.white,noP,'left');
  formula(g,'0 B',973,815,43,P.gold,noP,'left');
  g.text('Dao, 2023',1693,822,20,'source',{font:'math',color:P.white,a:hero,align:'right'});
};

function slabPair(g:Stage,y:number,a:number){
  for(let k=0;k<2;k++){
    const x=1371+103*k;
    g.glass([x,y-31,65,62],P.purple,a);
    formula(g,k?'f':'g',x+32,y,34,P.white,a);
  }
  line(g,1444,y,1466,y,P.purple,a,2,true);
}

const listing=[
 'class FlashAttention2(torch.autograd.Function):',
 '    @staticmethod',
 '    def forward(ctx, Q, K, V, is_causal=False):',
 '        O, L = flash_fwd(Q, K, V, is_causal)',
 '        ctx.save_for_backward(Q, K, V, O, L)',
 '        ctx.is_causal = is_causal',
 '        return O',
 '    @staticmethod',
 '    def backward(ctx, dO):',
 '        args = (*ctx.saved_tensors, dO, ctx.is_causal)',
 '        dQ, dK, dV = flash_bwd(*args)',
 '        return dQ, dK, dV, None',
];
export const autograd:Painter=(g,b)=>{
  // Launch wrappers keep the autograd interface independent of the
  // chosen backward: compiled PyTorch in the assignment, or optional Triton.
  const fwd=on(b,'forward'),saved=on(b,'save'),back=on(b,'backward'),re=on(b,'recompute');
  const gradients=on(b,'gradients',15);
  const targets=[on(b,'class')*(1-fwd),0,fwd*(1-on(b,'launch')),on(b,'launch')*(1-saved),
    saved*(1-back),0,0,0,back*(1-on(b,'kernel')),on(b,'kernel')*(1-re),re*(1-gradients),gradients];
  term(g,'自动求导','Autograd',222,111,40);
  g.paper([219,178,1038,605],1);
  for(let i=0;i<listing.length;i++){
    const y=224+i*39+(i>6?26:0),a=targets[i];
    if(a>0)g.data([241,y-14,5,28],i>=7?P.purple:P.green,a);
    code(g,listing[i],269,y,26,P.bg,.62+.38*a);
  }
  g.text('CS336 Assignment 2 · Systems',1217,743,20,'source',{font:'serif',color:P.bg,align:'right'});
  const X=1351,W=314;
  formula(g,'Q, K, V, O',X+W/2,221,36,P.white,context(fwd)*(1-back));
  term(g,'反向必做','torch.compile',X+W/2,186,29,P.white,back,'center');
  term(g,'反向选做','Triton',X+W/2,240,29,P.lightCyan,back,'center');
  line(g,X,284,X+W,284,P.lightCyan,context(saved),2);
  formula(g,'Lᵢ = log Σ exp Sᵢⱼ',X+W/2,332,33,P.gold,context(saved));
  const n=8,cell=25,x=X+43,y=410;
  // One vertical entry per query row. The square is *not* part of ctx.
  for(let r=0;r<n;r++)g.data([x,y+r*cell,cell-3,cell-3],P.gold,context(on(b,'log',30,r*2)));
  grid(g,[x+80,y,n*cell,n*cell],n,n,P.purple,.18);
  if(re>0){
    const f=span(b,'recompute','gradients')*3,k=Math.min(2,Math.floor(f));
    grid(g,[x+80+2*k*cell,y+2*cell,2*cell,2*cell],2,2,P.lightCyan,re);
  }
  formula(g,'L',x+10,y-32,27,P.gold,saved);
  formula(g,'Pᵢⱼ',x+80+n*cell/2,y-32,29,P.purple,context(back));
  formula(g,'O(N)',x+10,661,32,P.gold,on(b,'log'));
  formula(g,'SRAM',x+80+n*cell/2,661,32,P.lightCyan,re);
  formula(g,'Pᵢⱼ = exp(Sᵢⱼ − Lᵢ)',X+W/2,741,31,P.white,re*(1-gradients));
  code(g,'dQ, dK, dV',X+W/2,740,32,P.white,gradients,'center');
};
