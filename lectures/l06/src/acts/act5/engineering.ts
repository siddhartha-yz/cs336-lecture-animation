import {P,on,between,clamp,ease,mix,term,label,code,line,span,cell,curve,gelu,dot,FUSED_NAME,type Ink,type Pt,type Painter} from './instruments';

export const warmup:Painter=(g,b)=>{
  term(g,'首轮与稳态 · Wall time',153,116,41);
  const trace=on(b,'trace',42),tune=on(b,'tune',34),warm=on(b,'warmup',38),measure=on(b,'measure');
  const x0=184,coldEnd=875,base=311;
  // A duration strip makes clear *which* interval gets excluded from the stopwatch.
  const spans:[number,number,string,Ink,number][]=[
    [x0,271,'Dynamo',P.orange,trace],
    [x0+273,coldEnd-x0-273,'Inductor · autotune',P.gold,tune],
  ];
  for(const [x,w,s,ink,a] of spans){
    g.glass([x,base-69,w,69],ink,.21+.79*a);
    code(g,s,x+w/2,base-34,27,P.white,.24+.76*a,'center');
  }
  line(g,x0,base+12,1749,base+12,P.axis,1,2,true);
  label(g,'t',1775,base+12,29);
  label(g,'Compile',x0,192,33,P.orange,.24+.76*trace);
  label(g,'seconds to tens of seconds',coldEnd,192,27,P.orange,on(b,'seconds'),'right');
  label(g,'Warm calls',1047,192,33,P.green,.24+.76*warm);
  for(let k=0;k<8;k++){
    const x=1048+k*83;
    g.data([x,base-33,22,33],P.green,.2+.8*warm);
  }
  // A break in time separates second-scale cold work from millisecond-scale kernels.
  for(let i=0;i<2;i++)line(g,937+i*12,base+22,948+i*12,base+2,P.white,.85,2);
  span(g,x0,coldEnd,361,P.orange,warm);
  label(g,'Warmup',.5*(x0+coldEnd),402,29,P.orange,warm,'center');
  span(g,1048,1651,361,P.green,measure);
  label(g,'Benchmark',1350,402,29,P.green,measure,'center');

  const shapes=on(b,'shapes'),miss=on(b,'recompile'),pad=on(b,'pad',57),bucket=on(b,'buckets',36);
  term(g,'输入长度 · Shape cache',153,491,36);
  code(g,'torch.profiler',1275,493,26,P.white,on(b,'profile'));
  label(g,'1 GELU launch',1748,493,29,P.green,on(b,'fusion'),'right');
  const levels=[.46,.81,.51,.88,.46,.56,.81,.91];
  const xx=(i:number)=>257+i*198, baseY=712;
  const sequence=between(b,'shapes','recompile');
  for(const [i,h] of levels.entries()){
    const x=xx(i),height=h*152,init=.2+.8*shapes;
    const bucketHeight=(h>.6?1:.6)*152;
    const addition=(bucketHeight-height)*pad;
    const observed=ease((sequence*8-i)/.9);
    g.data([x-36,baseY-height,72,height],P.blue,.2+(init-.2)*observed);
    if(addition>.3)g.rect([x-36,baseY-height-addition,72,addition],P.gold,1.8,1,true,true);
    // Static shape specializations: repeat lengths already hit the cache.
    // Once padded, only the first sequence of each bucket is a miss.
    const newLength=levels.indexOf(h)===i,firstBucket=i<2;
    const stamp=(s:string,ink:Ink,a:number)=>code(g,s,x,785,24,ink,a,'center');
    if(newLength===firstBucket)stamp(newLength?'compile':'reuse',newLength?P.coral:P.green,miss);
    else{
      stamp('compile',P.coral,miss*clamp(1-2*bucket));
      stamp('reuse',P.green,clamp(2*bucket-1));
    }
  }
  line(g,182,baseY+18,1749,baseY+18,P.axis,1,2,true);
  code(g,'batch',1761,776,22,P.white,1,'center');
  label(g,'Shape bucketing',960,838,31,P.gold,bucket,'center');
};

export const backward:Painter=(g,b)=>{
  const custom=on(b,'custom'),opaque=on(b,'opaque'),rule=on(b,'chain');
  const aot=on(b,'aot'),fwd=on(b,'fwd'),bwd=on(b,'bwd'),gen=on(b,'generate');
  term(g,'手写 · CUDA / Triton',154,115,40);
  term(g,'自动求导 · torch.compile',1035,115,40);
  // Same input/output curve as the opening; the upstream adjoint needs its slope.
  const X=(x:number)=>451+85*x,Y=(y:number)=>425-65*y;
  const pt=(t:number):Pt=>{const x=-2.75+5.5*t;return [X(x),Y(gelu(x))];};
  line(g,191,Y(0),729,Y(0),P.axis,1,1.7,true);
  line(g,X(0),460,X(0),204,P.axis,1,1.7,true);
  curve(g,pt,1,P.lightCyan,1,4);
  const gx=mix(-1.3,1.15,between(b,'opaque','chain')),gy=gelu(gx);
  // Differentiate the displayed approximation, not the erf-based exact GELU.
  const slope=(gelu(gx+.0001)-gelu(gx-.0001))/.0002;
  line(g,X(gx-.75),Y(gy-.75*slope),X(gx+.75),Y(gy+.75*slope),P.gold,rule,3);
  dot(g,X(gx),Y(gy),7,P.gold,opaque);
  code(g,'gelu_kernel',178,204,27,P.lightCyan,.26+.74*on(b,'forward'));
  g.tex('\\frac{\\partial L}{\\partial y} \\cdot \\operatorname{GELU}\'(x)',462,517,32,'formula',{color:P.gold,a:rule,write:rule});
  line(g,461,560,461,599,P.gold,rule,2,true);
  g.rect([180,623,566,103],P.gold,2.5,.35+.65*opaque,true,true);
  code(g,'custom_backward(grad_y, x)',463,779,27,P.white,.2+.8*on(b,'second'),'center');

  // A joint graph forks into separate forward and backward compiled kernels.
  const rx=1333,centerY=471;
  const premise=on(b,'compile')*(1-custom),gift=on(b,'bonus')*(1-custom);
  cell(g,rx-164,centerY-39,328,78,'AOTAutograd',P.purple,.22+.78*Math.max(aot,premise),35);
  const ay=306,by=638;
  line(g,rx,centerY-60,rx,ay+43,P.green,.2+.8*fwd,2.5,true);
  line(g,rx,centerY+60,rx,by-43,P.purple,.2+.8*Math.max(gift,bwd),2.5,true);
  const first=.2+.8*fwd,second=.2+.8*Math.max(gift,bwd);
  for(const [y,ink,a,call,name] of [
    [ay,P.green,first,'forward(x)',FUSED_NAME],
    [by,P.purple,second,'backward(grad_y, x)','triton_poi_fused_gelu_backward'],
  ] as const){
    g.glass([rx-354,y-32,708,64],ink,a);
    code(g,call,rx,y,29,P.white,a*clamp(1-2*gen),'center');
    code(g,name,rx,y,29,P.white,clamp(2*gen-1),'center');
  }
  label(g,'y',rx,220,38,P.green,.2+.8*fwd,'center','formula');
  g.tex('\\frac{\\partial L}{\\partial x}',rx,735,30,'formula',{color:P.purple,a:.2+.8*Math.max(on(b,'bonus')*(1-custom),bwd)});
};

export const hierarchy:Painter=(g,b)=>{
  const native=on(b,'native'),comp=on(b,'compile'),tri=on(b,'triton'),tile=on(b,'tiling');
  const zoom=between(b,'next','row');
  g.camera(1+.075*zoom,0,0,[1515,430]);
  term(g,'算子选择 · Kernel selection',151,113,39);
  // One staircase, with one actual unit of work resting on each tread.
  const edge:Pt[]=[[163,738],[675,738],[675,566],[1221,566],[1221,389],[1733,389]];
  g.path(edge,P.white,2.1,1,true);
  const paintTread=(x:number,X:number,y:number,ink:Ink,t:number)=>{
    line(g,x,y,x+(X-x)*t,y,ink,t,5);
  };
  paintTread(163,675,738,P.cyan,native);
  paintTread(675,1221,566,P.gold,comp);
  paintTread(1221,1733,389,P.green,tri);
  const walk=(start:Pt,corner:number,end:Pt,t:number):Pt=>{
    const a=corner-start[0],b=start[1]-end[1],s=t*(a+b+end[0]-corner);
    if(s<a)return [start[0]+s,start[1]];
    if(s<a+b)return [corner,start[1]-(s-a)];
    return [corner+s-a-b,end[1]];
  };
  const next=between(b,'norm','triton');
  const mark=next>0?walk([942,566],1221,[1472,389],next):walk([395,738],675,[942,566],between(b,'fits','compile'));
  dot(g,mark[0],mark[1],7,P.gold,native*(1-zoom));
  const n=.25+.75*native,c=.2+.8*comp,t=.2+.8*tri;
  term(g,'内置算子 · Native',178,502,32,n);
  cell(g,190,568,403,65,'F.gelu(x)',P.cyan,n,32);
  code(g,'cuBLAS GEMM',391,683,26,P.lightCyan,.2+.8*on(b,'fits'),'center');

  term(g,'逐元素链 · Pointwise',704,330,32,c);
  code(g,'torch.compile',710,396,34,P.gold,c);
  const chain=on(b,'chain'),vx=[740,825,910,995,1080];
  for(let i=0;i<vx.length;i++){
    g.data([vx[i],456,34,33],i===2?P.purple:P.blue,c);
    if(i<4)line(g,vx[i]+43,472,vx[i+1]-9,472,P.lightCyan,c,2,true);
  }
  g.rect([710,440,433,65],P.gold,2.5,chain,true);
  label(g,'SwiGLU',779,531,24,P.white,c,'center');
  label(g,'RoPE',924,531,24,P.white,.2+.8*on(b,'rotary'),'center');
  label(g,'Norm',1061,531,24,P.white,.2+.8*on(b,'norm'),'center');

  term(g,'片上分块 · Triton',1250,178,31,t);
  const x0=1260,y0=233,w=183,h=95,rows=4,cols=8;
  g.rect([x0,y0,w,h],P.green,2,t,true);
  for(let j=1;j<rows;j++)line(g,x0,y0+h*j/rows,x0+w,y0+h*j/rows,P.green,t,1);
  for(let i=1;i<cols;i++)line(g,x0+w*i/cols,y0,x0+w*i/cols,y0+h,P.green,t,1);
  g.rect([x0,y0+h/rows,w,h/rows],P.gold,2,on(b,'reduce')*(1-tile),true);
  const sweep=between(b,'tiling','savings'),row=between(b,'next','row');
  if(tile>0)g.data([x0+mix(w*.64*sweep,0,row),y0+h/rows,w*mix(.36,1,row),h/rows],P.green,tile);
  line(g,1472,280,1523,280,P.green,t,2,true);
  code(g,'SRAM',1550,280,30,P.white,.2+.8*on(b,'sram'));
  // Lift one row out of the tile. Every output uses the same row sum.
  const pull=between(b,'next','row'),bottom=529;
  for(let j=0;j<cols;j++){
    const x=mix(x0+j*w/cols,1252+j*56,pull),y=mix(y0+h/rows,bottom,pull);
    g.data([x,y,mix(w/cols-2,53,pull),h/rows],P.green,pull);
  }
  span(g,1252,1697,bottom+55,P.green,pull,10);
  g.tex('\\sum_k \\exp(x_k)',1474,bottom+103,32,'formula',{color:P.green,a:pull});
  label(g,'Row-wise softmax',1474,bottom+172,42,P.white,on(b,'row',20)*(.72+.28*on(b,'softmax',8)),'center');
};
