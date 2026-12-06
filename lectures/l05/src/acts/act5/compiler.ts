import {type Painter, type XY, P, clamp, ease, mix, cue, on, span, phase, label, code, wire, packet} from './ink';

// One paper plate. The right-hand measure is a *range* relative to eager;
// neither endpoint is a matmul benchmark.
export const compilerPage:Painter=(g,b)=>{
  g.paper([158,101,1604,712]);
  const ink=P.bg, x=224;
  const decor=on(b,'decorator',22),graph=on(b,'capture',32),ind=on(b,'inductor',28);
  label(g,'图编译 · PyTorch 2',x,172,46,ink,1,'left');
  code(g,'@torch.compile',x,250,34,ink,.28+.72*decor);
  code(g,'def f(x):',x,303,29,ink);
  code(g,'    return x.sin()**2 + x.cos()**2',x,350,29,ink);
  wire(g,[[x,398],[1117,398]],P.axis,.64,1.3);
  label(g,'TorchDynamo',x,483,36,ink,.45+.55*graph,'left');
  const a=.25+.75*graph;
  label(g,'x',586,487,31,ink,a);
  for(const [i,y] of [451,525].entries()){
    wire(g,[[616,487],[643,487],[643,y],[677,y]],ink,a,2,true);
    label(g,i===0?'sin':'cos',722,y,31,ink,a);
    wire(g,[[763,y],[799,y]],ink,a,2,true);
    label(g,'(·)²',851,y,31,ink,a);
    wire(g,[[899,y],[931,y],[931,487],[964,487]],ink,a,2,true);
  }
  label(g,'add',1013,487,32,ink,a);
  label(g,'TorchInductor → OpenAI Triton',x,595,38,ink,.38+.62*ind,'left');
  const gen=on(b,'codegen',38);
  code(g,'x = tl.load(X + i, mask)',x,657,26,ink,gen);
  code(g,'s, c = tl.sin(x), tl.cos(x)',x,704,26,ink,on(b,'codegen',30,40));
  code(g,'tl.store(Y + i, s*s + c*c, mask)',x,751,26,ink,on(b,'triton',27));
  wire(g,[[1161,165],[1161,740]],P.axis,.65,1.4);
  const X=1221,y=409,unit=104,bound=on(b,'bound',32),lo=on(b,'two',10),hi=on(b,'four',12);
  label(g,'非矩阵乘模块',X,222,40,ink,1,'left');
  label(g,'Non-matmul speedup',X,285,33,ink,1,'left');
  label(g,'Eager',X,y-62,30,ink,1,'left');label(g,'1.0×',X+unit+27,y,34,ink,1,'left');
  g.data([X,y-15,unit,30],P.blue);
  label(g,'Compiled',X,y+100,30,ink,.42+.58*bound,'left');
  const yy=y+168;
  wire(g,[[X,yy+59],[X+4*unit,yy+59]],ink,.7,1.5);
  for(let i=1;i<=4;i++){
    wire(g,[[X+i*unit,yy+59],[X+i*unit,yy+70]],ink,.7,1.6);
    label(g,i+'×',X+i*unit,yy+103,24,ink,.8);
  }
  g.data([X,yy-16,Math.max(1,2*unit*lo),32],P.green,lo);
  // Hatching denotes the variable part of the reported 2×–4× interval.
  if(hi>0){
    g.rect([X+2*unit,yy-16,2*unit,32],P.green,2,hi,true);
    for(let k=0;k<12;k++){
      const sx=X+2*unit+5+16*k;
      wire(g,[[sx,yy+13],[sx+14,yy-13]],P.green,hi,2.2);
    }
  }
  label(g,'2×–4×',X+4*unit,yy-68,43,ink,lo,'right');
  label(g,'Ansel et al., 2024 · PyTorch 2',1697,768,21,ink,1,'right','serif','source');
};

// Four example shapes, each with two schedule candidates. Timings stay
// symbolic: the lecture specifies a search, not a measured universal winner.
const sizes=[[64,64],[128,64],[128,128],[256,128]];
const ti=['t₁','t₂','t₃','t₄','t₅','t₆','t₇','t₈'];
export const autotune:Painter=(g,b)=>{
  const f=b.frame, measured=on(b,'time',34),win=on(b,'win',26);
  code(g,"torch.compile(model, mode='max-autotune')",183,118,45);
  label(g,'候选分块 · Tile',184,236,32,P.lightCyan,1,'left');
  label(g,'Schedule',518,236,28,P.white);
  label(g,'实机计时 · Hardware trials',686,236,33,P.white,1,'left');
  const start=635,finish=1182;
  // The traces are normalized progress through successive trials, not latency
  // bars. No dimension gets credited with a speed the source never measured.
  const sweep=.8*span(b,'freeze','bench')+7.2*span(b,'bench','cache');
  for(let i=0;i<8;i++){
    const y=313+i*62,[m,n]=sizes[Math.floor(i/2)];
    const t=clamp(sweep-i),ink=t>=1?P.green:P.lightCyan;
    const ww=m/4,hh=n/4;
    g.data([210+(60-ww)/2,y-hh/2,ww,hh],i%2?P.purple:P.blue,.9);
    label(g,m+' × '+n,324,y,29,P.white,1,'left');
    label(g,i%2?'β':'α',518,y,34,i%2?P.purple:P.lightCyan);
    wire(g,[[start,y],[finish,y]],P.blue,.62,1.5);
    if(t>0){
      wire(g,[[start,y],[mix(start,finish,t),y]],ink,1,3.4);
      g.dot(mix(start,finish,t),y,6,ink,1,true);
    }
    label(g,ti[i],finish+49,y,29,P.white,t);
  }
  const sec=Math.round(900*ease(span(b,'mode','fifteen')));
  const clock=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  label(g,'首次编译 · Cold compile',1353,234,29,P.white,1,'left');
  label(g,clock,1348,331,79,P.gold,1,'left','mono','number');
  const cache=on(b,'cache',25);
  // All eight times feed the selector, which caches a kernel for this key.
  const spine=1285;
  wire(g,[[spine,310],[spine+12,310],[spine+12,747],[spine,747]],P.green,measured,2.2);
  wire(g,[[spine+13,535],[1351,535]],P.green,cache,2.8,true);
  const tested=Math.floor(sweep);
  if(tested>0){
    const best=tested===1?'t₁':('min(t₁, …, '+ti[tested-1]+')');
    label(g,best,1390,550,34,P.white,1-cache,'left','math','formula');
  }
  label(g,'最快配置 · Fastest',1395,462,28,P.green,cache,'left');
  g.tex('k^* = \\arg\\min_i t_i',1390,550,34,'formula',{color:P.white,a:cache,align:'left',write:cache});
  g.rect([1369,504,344,87],P.green,2.5,win,true);
  const keyPath:XY[]=[[1677,604],[1677,670]];
  wire(g,keyPath,P.green,win,2.5,true);
  const u=span(b,'cache','win');
  if(u>0&&u<1)packet(g,keyPath,u,P.gold,cache,14);
  label(g,'缓存 · Cache',1395,663,32,P.white,cache,'left');
  label(g,'(shape, GPU) → k*',1395,725,29,P.gold,win,'left');
};

export const breaks:Painter=(g,b)=>{
  const snap=on(b,'item',29),frag=on(b,'break',32),dynamic=on(b,'lengths',39);
  const bucket=on(b,'bucket',64),pure=on(b,'pure',43);
  label(g,'计算图断裂 · Graph break',181,123,48,P.coral,1,'left');
  label(g,'纯张量路径 · Tensor path',1032,123,47,P.green,1,'left');
  code(g,'if x.item() > 0:',183,215,34,P.white,.35+.65*snap);
  code(g,'torch.where(x > 0, a, b)',1034,215,32,P.white,.32+.68*pure);
  const x=197,y=415,X=868,cut=532,gap=37*snap;
  // The computation strip splits physically. Scalar control detours to the
  // host; variable shape guards are a separate mechanism below.
  // Freeze GPU packets while the host resolves the scalar; the predicated
  // path at right keeps the same cadence throughout the comparison.
  const syncAt=cue(b,'sync'),dt=Math.max(0,b.frame-syncAt),period=170,part=dt%period;
  const gpuClock=b.frame<syncAt?b.frame:syncAt+Math.floor(dt/period)*82+Math.max(0,part-88);
  const tube=(a:number,z:number,j:number,h:number,ink:typeof P.green|typeof P.coral,opacity:number,clock:number)=>{
    g.glass([a,j,z-a,h],ink,opacity);
    for(let k=0;k<4;k++){
      const xx=a+22+(z-a-40)*phase(clock,125,k/4);
      wire(g,[[xx-6,j+h/2+4],[xx,j+h/2-4],[xx+6,j+h/2+4]],ink,opacity,2.4);
    }
  };
  tube(x,cut-gap,y,55,P.green,1,gpuClock);tube(cut+gap,X,y,55,P.green,1,gpuClock);
  if(frag>0){
    for(const xx of [337,724]){wire(g,[[xx,y],[xx,y+55]],P.coral,frag,3);}
  }
  wire(g,[[cut-32,404],[cut-32,328],[cut-82,328]],P.coral,snap,2.8,true);
  label(g,'CPU',cut-154,328,37,P.white,snap);
  wire(g,[[cut-155,293],[cut-155,274],[cut+77,274],[cut+77,386]],P.coral,snap,2.8,true);
  wire(g,[[cut+10,y-18],[cut-9,y+15],[cut+9,y+15],[cut-12,y+75]],P.coral,snap,4.5);
  label(g,'CPU sync',687,347,28,P.coral,snap,'left');
  if(b.frame>=syncAt&&part<88){
    const send:XY[]=[[cut-32,390],[cut-32,328],[cut-82,328]];
    const receive:XY[]=[[cut-155,293],[cut-155,274],[cut+77,274],[cut+77,386]];
    packet(g,part<32?send:receive,part<32?part/32:(part-32)/56,P.coral,1,10);
  }
  tube(1036,1715,y,55,P.green,.55+.45*pure,b.frame);
  label(g,'同步停顿 · Stall',197,530,30,P.coral,snap,'left');
  label(g,'不间断 · Fused',1036,530,30,P.green,pure,'left');
  const lengths=[5,8,4,7],gA=.35+.65*dynamic,groupA=.27+.73*bucket;
  label(g,'Shape guards',196,620,33,P.white,gA,'left');
  label(g,'定长分桶 · Buckets',1036,620,31,P.white,groupA,'left');
  for(let i=0;i<4;i++){
    const Y=667+i*39,n=lengths[i],capacity=n<=5?5:8;
    for(let j=0;j<n;j++)g.data([198+j*37,Y,32,22],P.blue,gA);
    for(let j=0;j<capacity;j++){
      const loc: [number,number,number,number]=[1037+j*37,Y,32,22];
      if(j<n)g.data(loc,P.blue,groupA);
      else g.rect(loc,P.green,1.9,on(b,'bucket',23,12*i+9*(j-n)),true,true);
    }
    const end=1037+capacity*37+15;
    wire(g,[[end,Y],[end+14,Y],[end+14,Y+22],[end,Y+22]],P.green,groupA,2);
  }
  label(g,'重编译 · Recompile',573,721,30,P.coral,on(b,'recompile',24),'left');
  label(g,'复用 · Reuse',1458,721,31,P.green,bucket,'left');
};
