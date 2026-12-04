import {type Painter, P, ease, mix, on, seen, between, label, code, math, source, bank, span} from './ink';

export const question: Painter = (g,b) => {
  const py=on(b,'python'), load=on(b,'load'), memory=on(b,'shared'), thread=on(b,'thread'), wait=on(b,'stall');
  code(g,'@triton.jit',246,130,32,P.green);
  code(g,'x = tl.load(x_ptr + offsets)',244,225,49,P.white);
  math(g,'1,024',1669,215,55,P.lightCyan,on(b,'width'),'right');
  bank(g,[240,295,1438,41],32,P.lightCyan,seen(load));
  // Three probe leads from the same load into one SM. No answer is filled
  // in on this side of the editorial hold.
  const X=[472,960,1448];
  X.forEach(x=>g.line([x,354,x,419],P.gold,2,.72,false,true,true));
  g.rect([228,440,1462,285],P.blue,2,seen(on(b,'silicon'),.55),true);
  label(g,'SM',272,480,30,P.lightCyan);
  const prompts=[
    ['解释器？','Python on GPU?',py],
    ['落在哪里？','SRAM or registers?',memory],
    ['每线程几个元素？','Elements / thread?',thread],
  ] as const;
  prompts.forEach(([zh,en,a],i)=>{
    const x=X[i];
    g.rect([x-196,527,392,135],P.gold,2,seen(a),true);
    label(g,zh,x,566,28,P.gold,seen(a,.42),'center');
    label(g,en,x,618,35,P.white,seen(a,.5),'center');
  });
  label(g,'等待显存 · Stalled SM?',1448,697,23,P.gold,wait,'center');
  // story.ts freezes this pose at voice end; the lower centre stays clear for its ring.
};

const traceLines=[
  '.target sm_90a',
  '.reqntid 128, 1, 1',
  'mov.u32 %r1, %ctaid.x;',
  'mov.u32 %r44, %tid.x;',
  '@%p1 ld.global.v4.b32',
  '    {%r2, %r3, %r4, %r5}, [%rd1 + 0];',
  'mov.b32 %f17, %r2;',
] as const;
const lineY=[270,328,421,482,567,615,697];

// Stanford CS336, spring2025-lectures/var/traces/lecture_06.json,
// steps[8214].renderings (lecture_06.py print_ptx_main; .target sm_90a).
// These are selected emitted instructions with whitespace reflow only.
export const ptxPage: Painter = (g,b) => {
  const read=on(b,'load'), floats=on(b,'float');
  const cta=on(b,'cta'), tid=on(b,'tid');
  code(g,'list(kernel.cache[0].values())[0].asm["ptx"]',193,122,30,P.gold,seen(on(b,'cache'),.72));
  g.paper([183,194,995,587]);
  traceLines.forEach((s,i)=>{
    const cue=i===2?'cta':i===3?'tid':i===6?'float':i>=4?'load':'ptx';
    const active=i<2?1-cta:i===2?cta*(1-tid):i===3?tid*(1-read):i<6?read*(1-floats):floats;
    const a=i<2?.9:seen(on(b,cue),.56);
    // Marginal marks track the original instruction without crossing a single glyph.
    g.line([215,lineY[i]-14,215,lineY[i]+14],i<4?P.blue:i===6?P.orange:P.green,5,active);
    code(g,s,247,lineY[i],i<2?26:30,P.bg,a);
  });
  source(g,'Triton Generated PTX · lecture_06.py',1147,750,1,P.bg,18);

  label(g,'虚拟汇编 · PTX',1242,158,40,P.gold,seen(on(b,'virtual')));
  code(g,'%ctaid.x',1244,268,32,P.lightCyan,seen(cta));
  label(g,'块号',1628,268,27,P.white,seen(cta),'right');
  code(g,'%tid.x',1244,344,32,P.lightCyan,seen(tid));
  label(g,'线程号',1628,344,27,P.white,seen(tid),'right');
  span(g,1245,1642,399,-10,P.axis,.85);
  // Read the same listing first as a whole program, then as one lane. The
  // diagram in this margin changes grain before decoding the actual memory read.
  const scope=1-ease((b.frame-b.row.cues.load+28)/20);
  const compile=on(b,'compiler',54), single=on(b,'single');
  label(g,'执行粒度 · Thread block',1244,456,28,P.white,scope);
  for(let r=0;r<4;r++)for(let c=0;c<8;c++){
    const select=r===0&&c===0;
    g.data([1247+c*50,512+r*35,44,26],select && single>.5?P.gold:P.green,
      scope*(select?1:1-.80*compile));
  }
  label(g,'单线程 · Single thread',1244,700,30,P.gold,scope*single);
  label(g,'显存 · HBM',1244,456,30,P.lightCyan,read);
  bank(g,[1246,505,397,44],4,P.blue,read);
  const flight=between(b,'hbm','float');
  for(let i=0;i<4;i++){
    const x=1246+101*i;
    g.rect([x,644,92,64],P.gold,2,read,true);
    if(flight>0)g.data([x+6,mix(517,658,flight),80,36],P.gold,flight);
    code(g,'%f'+(17+i),x+46,748,23,P.gold,floats,'center');
  }
  code(g,'ld.global.v4',1444,596,26,P.white,read*(1-flight),'center');
  // The frozen question stays fully legible until story.ts has dissolved it.
  const incoming=ease((b.frame-25)/24);
  if(incoming<1)for(const m of g.items)m.a*=incoming;
};

// The actual trace does NOT assign eight consecutive x values to a lane.
// Each thread takes four at 4*tid, then four at 4*tid + 512 (2,048 bytes).
export const coarsening: Painter = (g,b) => {
  const f0=on(b,'firstLoad',40), f1=on(b,'secondLoad',40), eight=on(b,'eight');
  const thread=on(b,'threads'), wide=on(b,'wide');
  label(g,'线程粗化 · Thread coarsening',203,101,46);
  code(g,'pid = 1    tid = 0',1708,105,28,P.gold,1,'right');
  const x=207, rw=1498, half=rw/2;
  for(let h=0;h<2;h++){
    const sx=x+half*h;
    bank(g,[sx,227,half-7,51],16,P.blue);
    g.data([sx,227,half*4/512,51],P.gold,seen(h?f1:f0));
  }
  span(g,x,x+rw-7,197,11,P.lightCyan);
  math(g,'1,024 elements',x+rw/2,159,34,P.lightCyan);
  for(const [sx,idx] of [[x,1024],[x+half,1536],[x+rw-7,2047]])code(g,String(idx),sx,311,25,P.white,1,idx===2047?'right':'left');

  const wy=398, wx=567, ww=1134;
  label(g,'硬件线程 · Threads',204,wy,31,P.white);
  math(g,'4 × 32 = 128',204,wy+60,36,P.green,seen(thread,.56),'left');
  for(let w=0;w<4;w++){
    const xx=wx+ww*w/4;
    code(g,'Warp '+w,xx+ww/8-5,wy-22,23,P.green,seen(thread,.72),'center');
    const sweep=Math.max(0,Math.min(1,4*between(b,'coarse','threads')-w));
    bank(g,[xx,wy+18,ww/4-12,51],32,P.green,seen(on(b,'block'),.48));
    if(sweep>0)g.data([xx,wy+60,(ww/4-12)*sweep,9],P.green,sweep);
  }
  g.data([wx,wy+18,8,51],P.gold);
  // Lane 0 splits into TWO memory transactions, not eight scalar loads.
  const groups=[{x:545,base:1024,k:0,t:f0},{x:1155,base:1536,k:4,t:f1}];
  g.path([[wx+4,487],[wx+4,511],[groups[1].x+254,511]],P.gold,2,.8,true);
  groups.forEach(({x:gx,base,k,t})=>{
    g.line([gx+254,511,gx+254,545],P.gold,2,.8,true,true);
    span(g,gx,gx+508,578,12,P.gold,seen(t));
    for(let i=0;i<4;i++){
      const sx=gx+i*130;
      g.rect([sx,615,117,76],P.gold,2,1,true);
      if(t>0)g.data([sx+4, mix(578,619,t),109,68],P.gold,t);
      code(g,'%f'+(17+k+i),sx+58,653,26,P.white,.65*on(b,'register')*(1-t),'center');
      code(g,'%f'+(17+k+i),sx+58,653,26,P.bg,t,'center');
      code(g,String(base+i),sx+58,730,25,P.lightCyan,seen(t),'center');
    }
  });
  math(g,'8×',326,620,99,P.gold,eight);
  label(g,'每线程 · FP32',326,720,26,P.white,seen(eight),'center');
  code(g,'2 × ld.global.v4.b32',1099,811,28,P.gold,wide,'center');
};
