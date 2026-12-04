import {type Painter, P, cue, ease, label, term, code, credit, arrow, travel} from './ink';

// Stanford CS336 lecture_06.py, lines 740–762: all executable statements, in
// order. Only blank lines and comments are omitted; wrap the signature and load.
const source = [
  '@triton.jit',
  'def triton_softmax_kernel(x_ptr, y_ptr,',
  '                          x_row_stride, y_row_stride,',
  '                          num_cols, BLOCK_SIZE: tl.constexpr):',
  '    assert num_cols <= BLOCK_SIZE',
  '    row_idx = tl.program_id(0)',
  '    col_offsets = tl.arange(0, BLOCK_SIZE)',
  '    x_start_ptr = x_ptr + row_idx * x_row_stride',
  '    x_ptrs = x_start_ptr + col_offsets',
  '    x_row = tl.load(x_ptrs, mask=col_offsets < num_cols,',
  '                    other=float("-inf"))',
  '    x_row = x_row - tl.max(x_row, axis=0)',
  '    numerator = tl.exp(x_row)',
  '    denominator = tl.sum(numerator, axis=0)',
  '    y_row = numerator / denominator',
  '    y_start_ptr = y_ptr + row_idx * y_row_stride',
  '    y_ptrs = y_start_ptr + col_offsets',
  '    tl.store(y_ptrs, y_row, mask=col_offsets < num_cols)',
];
const core=['max','exp','sum','div'] as const;

export const kernel: Painter = (g,b) => {
  const x=152,y=93,w=1066,h=739, top=143, lineH=34.3;
  const rowY=(i:number)=>top+lineH*i+(i>=7?8:0)+(i>=11?9:0)+(i>=15?11:0);
  const load=cue(b,'load'), coreOn=cue(b,'core',23), store=cue(b,'store');
  g.paper([x,y,w,h]);
  g.rect([x+25,rowY(11)-19,w-51,rowY(14)-rowY(11)+39],P.blue,2,coreOn,true);
  const index = core.reduce((v,k)=>v+cue(b,k,21),0);
  const marker = rowY(11) + (Math.max(1,index)-1)*lineH;
  g.data([x+31,marker-15,w-62,30],P.gold,.41*coreOn*(1-.72*store));
  source.forEach((s,i)=>code(g,s,x+44,rowY(i),24,P.bg,1));
  credit(g,'Triton Fused Softmax · lecture_06.py',x+w-31,y+h-26,1,P.bg);

  const rx=1300, right=1732, xx=rx+44;
  term(g,'显存','HBM',rx,130,29,P.lightCyan);
  const memory=(yy:number,a:number)=>{
    for(let c=0;c<8;c++)g.data([rx+54*c,yy,51,27],P.blue,a);
  };
  memory(171,1); memory(682,.25+.75*store);
  arrow(g,xx,219,xx,272,P.gold,.35+.65*load);
  travel(g,[[xx,215],[xx,273]],cue(b,'load',60),P.gold);
  code(g,'tl.load',xx+47,248,27,P.gold,.4+.6*load);
  g.path([[right,308],[right,294],[rx,294],[rx,591],[right,591],[right,577]],P.lightCyan,2.5,1,true);
  term(g,'片上','Registers / SRAM',rx+20,333,27,P.white);
  const ty=396;
  for(let i=0;i<4;i++){
    const cy=ty+i*51, t=cue(b,core[i],18);
    g.dot(xx,cy,8,P.lightCyan,.25+.75*t,true);
    if(i<3)g.line([xx,cy+12,xx,cy+38],P.lightCyan,2,.5,false,true);
    code(g,['x − max(x)','exp(x)','sum(numerator)','numerator / denominator'][i],
      xx+27,cy,23,P.white,.36+.64*t);
  }
  arrow(g,xx,608,xx,663,P.green,.30+.70*store);
  travel(g,[[xx,605],[xx,669]],cue(b,'store',45),P.green);
  code(g,'tl.store',xx+47,636,27,P.green,store);
  label(g,'≈ 8MN  →  2MN',rx,766,40,P.green,cue(b,'hbm'));
};

// Mean synchronized wall times (ms), 1 warmup + 3 measured trials, FP32.
// Stanford's H100 trace (NOT the B200 classroom run): lecture_06.py 673–676;
// profiler output: 681, 684, 687, 690. The launch glyphs encode count, not time.
// https://cs336.stanford.edu/spring2025-lectures/?trace=var/traces/lecture_06.json
const measurement=[
  ['manual_softmax',3.713210423787435,'manual',P.coral],
  ['compiled_softmax',1.358350118001302,'compiled',P.gold],
  ['pytorch_softmax',1.5397071838378906,'pytorch',P.cyan],
  ['triton_softmax',1.9167264302571614,'triton',P.green],
] as const;
export const benchmark: Painter = (g,b) => {
  const open=ease((b.frame-23)/30);
  const gx=595, tx=1149, sf=136, top=292, dy=113;
  const fused=cue(b,'fused',25), five=cue(b,'five',25), times=cue(b,'bench',86);
  label(g,'16,384 × 16,384',174,112,58,P.white,open);
  code(g,'FP32  /  H100',1741,116,28,P.lightCyan,open,'right');
  term(g,'调用','Kernel launches',gx,200,29,P.white,open);
  term(g,'耗时','Wall time (ms)',tx,200,29,P.white,open);
  for(let i=0;i<4;i++){
    const [name,ms,k,color]=measurement[i], y=top+i*dy;
    const a=open*(.32+.68*cue(b,k,23));
    code(g,name,174,y,31,P.white,a);
    if(i===0){
      const ops=['max','sub','exp','sum','div'];
      for(let j=0;j<5;j++){
        const on=cue(b,ops[j],14);
        g.glass([gx+j*85,y-24,72,48],color,open*(.30+.70*five));
        code(g,ops[j],gx+j*85+36,y,22,P.white,open*(.21+.79*on),'center');
      }
    }else{
      // One indivisible kernel per invocation; no invented per-op durations.
      g.glass([gx,y-24,152,48],color,a);
      code(g,'fused',gx+76,y,25,P.white,open*(.26+.74*fused),'center');
    }
    const grow=cue(b,k,56);
    g.data([tx,y-17,Math.max(1,ms*sf*grow),34],color,a*times);
    label(g,ms.toFixed(2),tx+ms*sf+22,y,32,color,open*grow);
  }
  g.line([tx,716,tx+sf*4,716],P.white,1.4,open,false,true);
  for(let i=0;i<=4;i++){
    g.line([tx+i*sf,716,tx+i*sf,725],P.white,1.5,open);
    label(g,String(i),tx+i*sf,755,23,P.white,open,'center');
  }
  const speedup=measurement[0][1]/measurement[3][1];
  label(g,'t(eager) / t(Triton) ≈ '+speedup.toFixed(2)+'×',gx,789,36,P.green,cue(b,'gain'));
  credit(g,'Stanford CS336 · Spring 2025 · H100',1743,825,open);
};
