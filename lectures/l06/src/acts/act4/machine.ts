import {type Ink, type Painter, P, mix, on, seen, between, label, code, arrow, span, pulse} from './ink';

// A source expression and the instruction that implements it share one ordinate.
// %r is a bit-register class in this dump; the opcode determines how its bits are used.
const ops=[
  {py:'0.044715 * x * x', isa:'mul.f32', reg:'%f33', word:'mul', color:P.lightCyan},
  {py:'x + (0.044715 * x * x) * x', isa:'fma.rn.f32', reg:'%f41', word:'fma', color:P.gold},
  {py:'tl.exp(2 * a)', isa:'ex2.approx.f32', reg:'%f1', word:'ex2', color:P.purple},
  {py:'(exp - 1) / (exp + 1)', isa:'div.full.f32', reg:'%r10', word:'div', color:P.cyan},
  {py:'tl.store(y_ptr + offsets, y, mask=mask)', isa:'st.global.v4.b32', reg:'[%rd3]', word:'store', color:P.green},
] as const;
export const instructions: Painter = (g,b) => {
  label(g,'GELU · Python',202,133,49);
  label(g,'单线程 · PTX',1011,133,49);
  code(g,'x_ptr + offsets',203,216,27,P.lightCyan);
  code(g,'%r47',1014,216,27,P.lightCyan,seen(on(b,'integer')));
  arrow(g,1110,216,1170,216,P.lightCyan);
  code(g,'%rd1',1200,216,27,P.lightCyan);
  code(g,'address',1694,216,23,P.lightCyan,1,'right');
  g.line([200,260,1705,260],P.axis,1,1,false,true);
  ops.forEach((op,i)=>{
    const y=319+84*i, hi=on(b,op.word), next=i<ops.length-1?on(b,ops[i+1].word):0;
    const active=hi*(1-next), a=seen(active,.39);
    code(g,op.py,202,y,i===4?25:30,P.white,a);
    const begin=833,end=978;
    g.line([begin,y,end,y],op.color,2,seen(active,.22),true,true);
    const t=on(b,op.word,43);
    pulse(g,begin,y,end-10,y,t,op.color);
    code(g,op.isa,1013,y,36,op.color,seen(active,.55));
    code(g,op.reg,1689,y,27,P.white,seen(active,.48),'right');
  });
  const exp=on(b,'baseTwo')*(1-on(b,'store')), wr=on(b,'store');
  const poly=on(b,'fma')*(1-on(b,'ex2'));
  code(g,'a = 0.79788456 *',201,736,27,P.gold,poly);
  code(g,'    (x + 0.044715 * x**3)',201,785,27,P.white,poly);
  // Keep the base conversion readable without relying on tiny superscript glyphs.
  code(g,'exp(z) = 2^(z · log2(e))',201,773,28,P.purple,exp);
  code(g,'y_ptr → HBM',201,773,31,P.green,wr);
  const colors:Ink[]=[P.lightCyan,P.gold,P.purple,P.cyan,P.green];
  const stages=ops.map(o=>on(b,o.word));
  const x=901, dx=100, deposited=between(b,'store','hbm');
  const slotY=mix(758,786,deposited);
  for(let j=0;j<8;j++){
    const xx=x+j*dx+(j>=4?12:0);
    const registers=['%f'+(17+j),'%f'+(33+j),'%f'+(41+j),'%f'+(1+2*j),'%r'+(10+3*j),'%r'+(34+j)];
    for(let k=0;k<registers.length;k++){
      const a=(k===0?on(b,'float'):stages[k-1])*(k<stages.length?1-stages[k]:1);
      code(g,registers[k],xx+43,717,23,P.white,a,'center');
    }
    g.rect([xx,753,86,39],P.gold,1.5,.66*(1-wr),true);
    g.data([xx+5,slotY,76,28],P.gold,seen(on(b,'float'),.28));
    for(let k=0;k<5;k++)if(stages[k]>0)g.data([xx+5,slotY,76,28],colors[k],stages[k]);
  }
  span(g,x,x+7*dx+98,836,-12,P.gold,on(b,'eight')*(1-on(b,'ex2')));
  span(g,x,x+3*dx+86,836,-12,P.green,wr);
  span(g,x+4*dx+12,x+7*dx+98,836,-12,P.green,wr);
};

export const scheduler: Painter = (g,b) => {
  const x0=405, cols=[495,687,882,1077,1274,1510], y0=344, dy=98;
  const load=on(b,'load'), wait=on(b,'wait'), returned=on(b,'return');
  label(g,'线程束调度 · Warp scheduler',210,115,47);
  code(g,'x = tl.load(x_ptr + offsets)',1695,118,27,P.lightCyan,seen(on(b,'latency')),'right');
  code(g,'ld.global',438,206,26,P.lightCyan,seen(load));
  code(g,'%f ready',1610,206,26,P.gold,seen(returned),'right');
  // A separate flight path above the issue lanes keeps the memory request,
  // the dependent warp, and the independent work legible at the same instant.
  const pathY=260;
  g.path([[cols[0],292],[cols[0],pathY],[cols[5],pathY],[cols[5],292]],P.blue,2.5,seen(load),true);
  const travel=between(b,'load','return');
  g.data([mix(cols[0],cols[5],travel)-12,pathY-8,24,16],P.lightCyan,load);
  const hundreds=on(b,'hundreds');
  code(g,'%f17 → fma',1004,210,27,P.gold,on(b,'dependency')*(1-on(b,'need')),'center');
  label(g,'HBM · hundreds of cycles',1004,211,29,P.lightCyan,hundreds,'center');

  const events=[
    {lane:0,col:0,tag:'ld.global',cue:'load',colr:P.blue},
    {lane:1,col:1,tag:'fma',cue:'switchWarp',colr:P.green},
    {lane:2,col:2,tag:'ex2',cue:'tick',colr:P.green},
    {lane:3,col:3,tag:'fma',cue:'resident',colr:P.green},
    {lane:0,col:5,tag:'fma',cue:'resume',colr:P.green},
  ] as const;
  for(let i=0;i<4;i++){
    const y=y0+dy*i;
    label(g,'Warp '+i,216,y,34,i===0?P.lightCyan:P.white);
    // Break the baseline at each printed instruction, including during fades.
    let last=x0;
    for(const {col} of events.filter(e=>e.lane===i)){
      const left=cols[col]-80, right=cols[col]+80;
      if(left-last>20)g.line([last,y,left-19,y],P.axis,1.6,.85,false,true);
      last=right+19;
    }
    if(last<1617)g.line([last,y,1617,y],P.axis,1.6,.85,false,true);
    // The time axis is broken between the three adjacent issue slots and completion.
    g.line([1226,y+10,1239,y-10],P.white,1.5,.8);
    g.line([1240,y+10,1253,y-10],P.white,1.5,.8);
  }
  // Only warp 0 owns the outstanding dependency. Its arithmetic cannot issue
  // until the register is ready, regardless of what the other three warps do.
  g.line([601,y0,1400,y0],P.coral,3,wait*(1-.56*returned),false,true,true);
  label(g,'寄存器未就绪 · Waiting for %f',1002,y0+39,25,P.coral,wait,'center');
  for(const {lane,col,tag,cue,colr} of events){
    const a=on(b,cue,22), x=cols[col], y=y0+dy*lane;
    g.rect([x-80,y-26,160,52],colr,2,seen(a),true);
    if(a>0){
      g.glass([x-80,y-26,160,52],colr,a);
      g.data([x-81,y-26,6,52],colr,a);
      code(g,tag,x,y,26,P.white,a,'center');
    }
  }
  // The issued work, read by column; the ellipsis compresses hundreds of cycles,
  // it does not imply that three instructions cover an entire HBM round trip.
  const ticks=['t','t+1','t+2','t+3','…','t+L'];
  g.line([x0,733,1658,733],P.white,2,1,true,true);
  cols.forEach((x,i)=>{
    g.line([x,726,x,743],P.white,2);
    code(g,ticks[i],x,786,25,P.white,1,'center');
  });
  label(g,'发射时钟',214,730,28,P.white,seen(on(b,'scheduler'),.65));
};

const layers=[
  {name:'Triton Python',token:'@triton.jit',cue:'python',color:P.green},
  {name:'TTIR → TTGIR',token:'tt.load',cue:'ir',color:P.cyan},
  {name:'Portable PTX',token:'ld.global.v4.b32',cue:'ptx',color:P.gold},
  {name:'Native SASS',token:'sm_80   /   sm_100',cue:'sass',color:P.purple},
] as const;
export const lowering: Painter = (g,b) => {
  const inspect=on(b,'inspect'), graph=on(b,'graph');
  label(g,'同一次加载 · One load',225,117,46);
  const x=222, width=875, top=202, dy=157, h=84;
  // The first pass reads the emitted artifact, before following the compiler
  // from the other end. Reading the listing and supplying input are distinct.
  code(g,'.asm["ptx"]',1620,122,27,P.gold,
    on(b,'asm')*(1-on(b,'python'))+inspect,'right');
  layers.forEach((l,i)=>{
    const y=top+i*dy, a=on(b,l.cue);
    const next=i<3?on(b,layers[i+1].cue):0;
    const initial=i===2?(1-on(b,'python')):0;
    const focus=Math.max(initial,a*(1-next),i===2?inspect:0);
    g.glass([x,y,width,h],l.color,.42+.58*focus);
    label(g,l.name,x+35,y+h/2,38,P.white,seen(Math.max(focus,a),.75));
    code(g,l.token,x+width-29,y+h/2,26,l.color,seen(Math.max(focus,a),.78),'right');
    if(i<3){
      const cx=x+96, nextOn=on(b,layers[i+1].cue);
      arrow(g,cx,y+h+14,cx,y+dy-14,l.color,seen(nextOn));
      pulse(g,cx,y+h+15,cx,y+dy-16,between(b,l.cue,layers[i+1].cue),l.color);
    }
  });
  const right=1243, rail=1171, irY=top+dy+42, ptxY=irY+dy;
  g.path([[x+width+19,irY],[rail,irY],[rail,314],[1208,314]],P.cyan,2,seen(on(b,'ir')),true);
  label(g,'块布局 · Tile layout',right,250,34,P.lightCyan,seen(on(b,'ir')));
  code(g,'coalescing',right,314,25,P.white,seen(on(b,'coalesce')));
  code(g,'shared memory',right,365,25,P.white,seen(on(b,'layout')));
  code(g,'8× coarsening',right,416,25,P.white,seen(on(b,'coarse')));
  const detail=seen(Math.max(on(b,'ptx'),1-on(b,'python')),.24);
  // Open-sided inspection bracket: trace one PTX load sideways through four return lanes.
  g.path([[x+width+18,ptxY],[rail,ptxY],[rail,499],[1204,499]],P.gold,2,detail,true);
  label(g,'指令检查 · Inspect PTX',right,516,32,P.gold,detail);
  for(let i=0;i<4;i++)g.data([right+i*97,573,86,39],P.gold,detail);
  span(g,right,right+377,643,-12,P.gold,detail);
  const y=765;
  g.path([[right,662],[right,y],[1338,y]],P.gold,2,graph,true);
  arrow(g,1338,y,1362,y,P.gold,graph);
  label(g,'第五幕 · 图编译',1392,701,25,P.white,graph);
  code(g,'torch.compile',1391,y,32,P.gold,graph);
};
