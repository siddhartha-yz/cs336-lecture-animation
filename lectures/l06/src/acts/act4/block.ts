import {type Painter, P, on, seen, between, mix, code, label, math, bank, span, arrow, pulse} from './ink';

export const addressing: Painter = (g,b) => {
  const pid=on(b,'pid'), start=on(b,'start'), range=between(b,'arange','width');
  // Top: all eight programs. Below: the logical address space of just program 1.
  const x=899, w=795, ix=x+w/8, right=x+w;
  code(g,'@triton.jit',195,137,44,P.green,seen(on(b,'jit'),.69));
  code(g,'x_ptr, y_ptr',197,223,34,P.gold,seen(on(b,'ptr')));
  code(g,'BLOCK_SIZE: tl.constexpr',197,298,31,P.white,seen(on(b,'constexpr')));
  math(g,'1024 = 2¹⁰',199,361,37,P.lightCyan,on(b,'power'),'left');
  code(g,'pid = tl.program_id(axis=0)',197,474,29,P.white,seen(pid));
  code(g,'block_start = pid * BLOCK_SIZE',197,540,28,P.gold,seen(start));
  code(g,'offsets = block_start +',197,633,29,P.white,seen(on(b,'arange')));
  code(g,'    tl.arange(0, BLOCK_SIZE)',197,689,29,P.lightCyan,seen(on(b,'arange')));
  const pcY=137+86*on(b,'ptr')+75*on(b,'constexpr')+176*pid+66*start+93*on(b,'arange');
  g.line([167,160,167,691],P.green,1.5,.45,false,true);
  g.data([163,pcY-10,8,20],P.gold);
  label(g,'块号 · Program ID',x,143,36,P.white);
  for(let i=0;i<8;i++){
    const bx=x+i*w/8, a=i===1?1:1-.8*on(b,'wake');
    g.glass([bx,217,w/8-4,78],i===1?P.green:P.blue,a);
    code(g,String(i),bx+(w/8-4)/2,257,28,P.white,a,'center');
  }
  const select=x+w/16+pid*w/8; // centre moves from program 0 to program 1
  g.line([select,196,select,208],P.gold,4,seen(pid));
  g.line([ix,313,x,493],P.green,1.7,seen(pid));
  g.line([ix+w/8-4,313,right,493],P.green,1.7,seen(pid));
  // A line of labels belongs to the projection, not to either oblique sight line.
  code(g,'pid = 1',right,354,28,P.green,pid,'right');
  code(g,'1 × 1024',right,414,28,P.gold,start,'right');
  span(g,x,right,513,12,P.lightCyan);
  g.glass([x,550,w,55],P.lightCyan,.34);
  if(range>0)g.data([x,550,w*range,55],P.lightCyan);
  for(let j=1;j<32;j++)g.line([x+w*j/32,551,x+w*j/32,604],P.white,1,.56);
  const reach=Math.min(1023,Math.floor(1024*range));
  if(start>0)code(g,String(1024+reach),x+w*range,649,28,P.gold,start,range>.91?'right':range<.09?'left':'center');
  // Resolve individual consecutive addresses at *both* ends; no fictitious
  // truncated vector is substituted for the 1,024 logical offsets.
  const labels=['1024','1025','1026','…','2046','2047'];
  labels.forEach((s,j)=>{
    const bx=x+j*w/6;
    g.glass([bx,704,w/6-8,62],P.blue,seen(range));
    code(g,s,bx+(w/6-8)/2,735,26,P.white,seen(range),'center');
  });
};

export const maskedLoad: Painter = (g,b) => {
  const mask=on(b,'mask'), yes=on(b,'valid'), no=on(b,'invalid'), addr=on(b,'address');
  const load=between(b,'load','chip'), ex=on(b,'exp'), result=on(b,'result'), store=between(b,'writeMask','store');
  // A symbolic non-divisible length, not a fictitious partial block of the
  // exactly divisible 8,192-element launch. Zoom into the last valid address.
  label(g,'末块边界 · Tail mask',179,129,46);
  math(g,'N mod 1024 ≠ 0',1701,130,40,P.gold,seen(on(b,'length'),.62),'right');
  code(g,'mask = offsets < num_elements',181,263,29,P.white,seen(mask));
  code(g,'x = tl.load(x_ptr + offsets,',181,389,28,P.lightCyan,seen(addr));
  code(g,'            mask=mask)',181,438,28,P.white,seen(addr));
  code(g,'exp = tl.exp(2 * a)',181,536,28,P.purple,seen(ex));
  code(g,'tanh = (exp - 1) / (exp + 1)',181,586,28,P.white,seen(on(b,'divide')));
  code(g,'y = 0.5 * x * (1 + tanh)',181,640,28,P.white,seen(result));
  code(g,'tl.store(y_ptr + offsets, y,',181,728,28,P.green,seen(store));
  code(g,'         mask=mask)',181,778,28,P.white,seen(store));

  const pcY=263+126*on(b,'load')+147*ex+50*on(b,'divide')+54*result+88*store;
  g.line([149,250,149,779],P.green,1.5,.45,false,true);
  g.data([145,pcY-10,8,20],P.gold);
  const cx=919, pitch=98, valid=5;
  const names=['N−5','N−4','N−3','N−2','N−1','N','N+1','N+2'];
  label(g,'HBM',cx,206,28,P.lightCyan);
  label(g,'N = num_elements',cx+8*pitch-8,205,26,P.white,1,'right');
  for(let i=0;i<8;i++){
    const v=i<valid, x=cx+pitch*i, mid=x+43, c=v?P.green:P.coral;
    const test=v?yes:no, show=seen(test);
    // Address calculation is legal for tail lanes; the predicate suppresses the access.
    g.glass([x,248,86,67],P.blue,v?1:.3);
    code(g,names[i],mid,282,24,P.white,v?1:.72,'center');
    g.glass([x,379,86,56],c,show);
    code(g,v?'1':'0',mid,407,28,P.white,test,'center');
    g.rect([x,533,86,61],v?P.gold:P.coral,1.7,v?.65:.25,true,!v);
    g.rect([x,714,86,54],v?P.green:P.coral,1.7,v?.7:.25,true,!v);
    if(v){
      g.line([mid,457,mid,509],P.lightCyan,1.7,load*.74,false,true);
      const iy=mix(470,548,load);
      if(load>0)g.data([mid-23,iy,46,25],ex>.6?P.gold:P.lightCyan,load);
      // The input remains a register operand. Only the computed result travels on.
      const oy=mix(617,729,store);
      if(store>0)g.data([mid-23,oy,46,25],P.green,store);
    }else{
      // The empty registers and output slots below these closed gates stay empty.
      g.line([mid-13,470,mid+13,470],P.coral,3,no);
    }
  }
  const edge=cx+valid*pitch-6;
  g.line([edge,239,edge,327],P.coral,2,seen(no));
  label(g,'mask',cx-28,407,26,P.white,1,'right');
  label(g,'regs',cx-28,564,26,P.gold,1,'right');
  label(g,'HBM',cx-28,741,26,P.green,1,'right');
};

export const debugging: Painter = (g,b) => {
  const flip=between(b,'flip','native'), jit=on(b,'jit');
  const cpu=seen((1-flip)+flip*(on(b,'emulation')*(1-jit)),.29);
  const gpu=seen(flip,.20);
  code(g,'TRITON_INTERPRET',960,119,57,P.white,1,'center');
  const lx=597, rx=1323, y=238;
  g.line([lx,y,rx,y],P.axis,3,1,false,true);
  g.rect([lx-10,y-10,20,20],P.cyan,2,1,true);
  g.rect([rx-10,y-10,20,20],P.green,2,1,true);
  g.data([mix(lx,rx,flip)-10,y-10,20,20],flip<.5?P.cyan:P.green);
  code(g,'= 1',lx-46,y,40,P.cyan,seen(on(b,'interpret'),.65),'right');
  code(g,'= 0',rx+46,y,40,P.green);
  label(g,'解释执行 · CPU',220,333,42,P.cyan,cpu);
  label(g,'即时编译 · GPU',1035,333,42,P.green,gpu);

  // One debugger prompt at a time; values are the actual interior program from the address ruler.
  const stops=[on(b,'pdb'),on(b,'offsets'),on(b,'mask')];
  const names=['pid','offsets','mask'], vals=['1','[1024, 1025, …, 2047]','[True, True, …, True]'];
  for(let i=0;i<3;i++){
    const yy=418+i*113, a=cpu*seen(stops[i]);
    code(g,'(Pdb) p '+names[i],248,yy,27,P.white,a);
    code(g,vals[i],273,yy+48,27,P.lightCyan,stops[i]*cpu);
  }
  const cursor=stops[1]+stops[2];
  g.data([210,406+113*cursor,9,24],P.gold,on(b,'step')*cpu);
  code(g,'CPU emulation · no PTX',221,792,26,P.lightCyan,seen(on(b,'noPtx'),.46));

  const x=1037;
  code(g,'@triton.jit',x,425,34,P.green,gpu);
  arrow(g,x+254,425,x+345,425,P.white,gpu);
  code(g,'PTX',x+384,425,35,P.gold,gpu);
  const t=between(b,'jit','run');
  pulse(g,x+256,425,x+341,425,t,P.gold);
  // Four resident warps of one compiled block; the right path has machine instructions, not pdb.
  const run=on(b,'run',60);
  for(let w=0;w<4;w++){
    const yy=506+48*w;
    code(g,'W'+w,x,yy+12,22,P.white,gpu);
    bank(g,[x+76,yy,522,24],32,P.green,gpu);
    if(run>0)g.data([x+76+run*430,yy,85,24],P.green,gpu*run);
  }
  code(g,'Native GPU · JIT',x,792,26,P.green,seen(jit));
};
