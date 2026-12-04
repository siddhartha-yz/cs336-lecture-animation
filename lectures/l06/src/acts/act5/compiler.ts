import {P,on,between,ease,clamp,mix,line,span,code,label,term,cell,curve,gelu,geluOps,opColor,dot,monoAdvance,FUSED_NAME,type Pt,type Painter,type Ink} from './instruments';

export const wrapper:Painter=(g,b)=>{
  // The chapter breath is inside the first spoken cue, never an extra edit.
  const card=1-ease((b.frame-206)/34), roster=ease((b.frame-216)/36);
  const fifth=on(b,'fifth'),wrap=on(b,'wrapper'),done=on(b,'optimize',62);
  term(g,'第五幕 · Act V',196,272,33,card,P.gold);
  term(g,'不写核函数行不行？',192,365,56,card,P.white,'left',on(b,'open',32));
  label(g,'Can compilers do it all?',196,443,40,P.lightCyan,card);
  const entries:[string,Ink,string][]=[['F.gelu',P.green,'library'],['manual_gelu',P.coral,'manual'],['cuda_gelu',P.orange,'cuda'],['triton_gelu',P.lightCyan,'triton'],['compiled_gelu',P.gold,'fifth']];
  entries.forEach(([s,ink,cue],i)=>{
    const y=226+i*105;
    const spot=on(b,cue,16)*(i<4?1-on(b,entries[i+1][2],18):1);
    const a=roster*(i===4?fifth:mix(1,.19,Math.max(done,between(b,'library','manual')*(1-spot)))) ;
    g.data([192,y-19,12,38],ink,a);
    code(g,s,234,y,36,P.white,a);
    if(i<4)line(g,176,y-27,176,y+27,ink,spot*roster,4);
  });
  // The curve stays fixed under compilation: only the implementation changes.
  const xy=(x:number,y:number):Pt=>[1222+148*x,571-115*y];
  const point=(t:number):Pt=>{const x=-3+6*t;return xy(x,gelu(x));};
  line(g,756,571,1699,571,P.axis,1,2,true); line(g,1222,623,1222,184,P.axis,1,2,true);
  label(g,'x',1731,571,32);
  label(g,'GELU(x)',1249,150,39,P.lightCyan);
  for(const x of [-2,2]){
    const px=xy(x,0)[0];
    line(g,px,570,px,582);label(g,String(x),px,608,23,P.white,1,'center','number');
  }
  const draw=.14+.86*on(b,'open',240);
  curve(g,point,draw,P.lightCyan,.95,4.5);
  const scout=between(b,'question','fifth');
  const t=mix(.14,.92,scout),[px,py]=point(t);
  line(g,px,571,px,py,P.lightCyan,(1-wrap)*.7,1.6,false,true);dot(g,px,py,7,P.lightCyan,1-wrap);
  curve(g,point,between(b,'wrapper','optimize'),P.gold,1,5);
  // Move the original operand into the call. Its identity, like its curve, is unchanged.
  const y=716,em=34,ch=monoAdvance(em),lhs='compiled_gelu = ',fn='torch.compile(';
  const operand='manual_gelu',left=1222-(lhs.length+fn.length+operand.length+1)*ch/2;
  const operandX=mix(1222-operand.length*ch/2,left+(lhs.length+fn.length)*ch,on(b,'assignment',72));
  code(g,operand,operandX,y,em,P.white,roster);
  code(g,lhs,left,y,em,P.gold,on(b,'assignment',50));
  code(g,fn,left+lhs.length*ch,y,em,P.gold,wrap);
  code(g,')',operandX+operand.length*ch,y,em,P.gold,wrap);
  // These two curved strokes track the argument before the actual parentheses take over.
  const halo=on(b,'oneLine',28)*(1-on(b,'assignment',24));
  for(const sign of [-1,1])curve(g,u=>[1222+sign*(159+12*Math.sin(Math.PI*u)),y-37+74*u],1,P.gold,halo,2.7,28);
};

export const capture:Painter=(g,b)=>{
  const xs=geluOps.map((_,i)=>328+184*i);
  const scan=7*between(b,'times','hbm'),memory=on(b,'materialize',34);
  term(g,'即时执行 · Eager',155,116,42);
  code(g,'0.5 * x',1695,116,33,P.lightCyan,on(b,'python')*(1-on(b,'compile')),'right');
  geluOps.forEach((op,i)=>{
    const x=xs[i],focus=clamp(1-Math.abs(scan-i));
    cell(g,x-59,186,118,60,op,opColor(op),.19+.81*focus,27);
    const transfer=ease((scan-i+.6)/.6);
    line(g,x,261,x,291,P.coral,transfer,2,true);
    g.data([x-42,309,84,18],P.coral,transfer);
  });
  const visorX=xs[0]+184*scan;
  // The instruction window travels with the interpreter. It never masks a neighbour's label.
  g.rect([visorX-70,173,140,86],P.gold,2.1,on(b,'eager')*(1-on(b,'compile')),true);
  label(g,'HBM',178,319,28,P.coral,.35+.65*memory);
  const dx=on(b,'dynamo'),ad=on(b,'autograd'),ind=on(b,'inductor');
  term(g,'整图捕获 · Graph capture',155,417,36);
  const stages:[number,string,string,Ink,number][]=[
    [456,'TorchDynamo','Python bytecode',P.cyan,dx],
    [967,'AOTAutograd','forward + backward',P.purple,ad],
    [1478,'TorchInductor','Triton',P.green,ind],
  ];
  for(const [i,[x,s,detail,c,a]] of stages.entries()){
    const visible=.2+.8*a;
    label(g,s,x,488,40,c,visible,'center');
    const detailAt=[on(b,'bytecode'),on(b,'backward'),ind][i];
    code(g,detail,x,534,24,P.white,.2+.8*detailAt,'center');
  }
  line(g,646,488,786,488,P.purple,ad,2,true);
  line(g,1161,488,1287,488,P.green,ind,2,true);
  const collect=on(b,'dynamo',70),fuse=on(b,'fuse',40);
  const y=704;
  for(let i=0;i<8;i++){
    const x=xs[i],op=geluOps[i],a=.19+.81*collect;
    const boxWidth=i===5?100:83;
    cell(g,x-boxWidth/2,y-25,boxWidth,50,op,opColor(op),a,24);
    if(i>0 && i<7)line(g,x+boxWidth/2+11,y,xs[i+1]-61,y,P.lightCyan,a,2,true);
  }
  // 0.5*x is a separate input to the final product; it does not feed the cubic branch.
  g.path([[xs[0],y-38],[xs[0],608],[xs[7],608],[xs[7],y-39]],P.lightCyan,2,collect,true);
  g.path([[220,y],[220,754],[xs[1],754],[xs[1],y+37]],P.lightCyan,2,collect,true);
  g.rect([237,581,1465,200],P.gold,2.6,fuse,true);
  label(g,'x',177,y,35,P.white,collect,'center');
  label(g,'y',1763,y,35,P.white,collect,'center');
  line(g,204,y,261,y,P.cyan,collect,2,true);
  line(g,1669,y,1731,y,P.green,collect,2,true);
  label(g,'1 HBM pass',974,826,33,P.gold,fuse,'center');
};

export const profiler:Painter=(g,b)=>{
  const fold=on(b,'disappear',142),one=on(b,'single',24),named=on(b,'name',20);
  const pg=on(b,'profiler'),eight=on(b,'eight'),focus=on(b,'pointwise',22);
  term(g,'核函数调用 · GPU launches',162,108,39);
  code(g,'check_equal(compiled_gelu, manual_gelu)',1755,111,25,P.white,(1-fold)*(.2+.8*on(b,'check')),'right');
  // The eight launches have an ordinal x axis, not an invented time scale.
  code(g,'manual_gelu',175,191,29,P.coral,.85*(1-fold));
  const left=576,pitch=133,firstY=233,stepY=43;
  // This ruler counts submissions (one port per row); it is not a time axis.
  const ruler=pg*(1-fold);
  line(g,left,177,left+7*pitch+92,177,P.axis,ruler,1.5);
  geluOps.forEach((op,i)=>{
    const x=left+i*pitch,y=firstY+i*stepY;
    line(g,x+46,177,x+46,186,P.axis,ruler,1.5);
    const lift=ease(clamp((fold-.035*i)/(.755)));
    const a=1-fold;
    code(g,'aten::'+op,188,y,24,P.white,a);
    g.data([mix(x,314+i*154,lift),mix(y-9,565,lift),mix(92,154,lift),mix(18,26,lift)],opColor(op),(1-one)*(.75+.25*pg));
  });
  label(g,'8',1676,396,117,P.coral,eight*(1-fold),'center','number');
  // One fused invocation, with the profiler's actual name kept whole on a single baseline.
  const united=on(b,'disappear',165);
  // Compare launch counts, not bar lengths: eight disjoint submissions vs one.
  for(let i=0;i<8;i++)g.data([626+i*32,200,22,18],opColor(geluOps[i]),united);
  g.data([1165,200,22,18],P.green,one);
  label(g,'8',750,318,135,P.coral,united,'center','number');
  label(g,'→',961,318,90,P.white,united,'center','formula');
  label(g,'1',1176,318,135,P.green,one,'center','number');
  code(g,'manual_gelu',750,418,26,P.white,united,'center');
  code(g,'compiled_gelu',1176,418,26,P.white,one,'center');
  g.data([314,565,1232,26],P.green,one);
  const size=46,advance=monoAdvance(size), nameLeft=960-FUSED_NAME.length*advance/2;
  code(g,FUSED_NAME,960,664,size,P.green,named,'center');
  const key=(start:number,end:number,word:string,ink:Ink,a:number)=>{
    const x=nameLeft+advance*start,X=nameLeft+advance*end;
    span(g,x,X,716,ink,a);label(g,word,(x+X)/2,762,30,ink,a,'center');
  };
  key(0,6,'Triton',P.lightCyan,on(b,'name'));
  const poi=on(b,'poi',15);
  span(g,nameLeft+7*advance,nameLeft+10*advance,716,P.gold,poi);
  label(g,'pointwise',nameLeft+8.5*advance,762,30,P.gold,focus,'center');
  key(11,29,'add · mul · tanh',P.purple,on(b,'operations'));
  const enact=between(b,'inductor','writes');
  dot(g,314+1232*enact,578,9,P.white,on(b,'inductor')*(1-on(b,'writes')));
};

const generated=[
  '@triton.jit','def triton_(in_ptr0, out_ptr0,',
  '           xnumel, XBLOCK: tl.constexpr):',
  'xoffset = tl.program_id(0) * XBLOCK',
  'xindex = xoffset + tl.arange(0, XBLOCK)',
  'xmask = xindex < xnumel',
  'x = tl.load(in_ptr0 + xindex, xmask)',
  'a = 0.79788456 * (x + 0.044715*x*x*x)',
  '', 't = libdevice.tanh(a)','y = 0.5 * x * (1 + t)',
  'tl.store(out_ptr0 + xindex, y, xmask)',
];
const handmade=[
  '@triton.jit','def triton_gelu_kernel(x_ptr, y_ptr,',
  '      num_elements, BLOCK_SIZE: tl.constexpr):',
  'pid = tl.program_id(axis=0)',
  'offsets = pid * BLOCK_SIZE + tl.arange(0, BLOCK_SIZE)',
  'mask = offsets < num_elements',
  'x = tl.load(x_ptr + offsets, mask=mask)',
  'a = 0.79788456 * (x + 0.044715*x*x*x)',
  'exp = tl.exp(2 * a)','tanh = (exp - 1) / (exp + 1)','y = 0.5 * x * (1 + tanh)',
  'tl.store(y_ptr + offsets, y, mask=mask)',
];
// Source excerpts: aliases on the generated side expose the same dataflow.
// The handwritten tanh is deliberately NOT rewritten as libdevice.tanh.
export const source:Painter=(g,b)=>{
  const right=on(b,'compare',44)*(.3+.7*on(b,'handwritten')),jit=on(b,'jit');
  code(g,'TORCH_LOGS="output_code"',142,108,43,P.gold,.28+.72*on(b,'logs'));
  term(g,'自动生成 · TorchInductor',148,200,34);
  term(g,'手写 · Triton',1055,200,34,right);
  const groups=[on(b,'index'),on(b,'mask'),on(b,'load'),on(b,'compute'),on(b,'store',14)];
  const ys=[277,316,354,412,451,490,549,603,643,683,723,780];
  const panel=(x:number,rows:string[],ink:Ink,alpha:number)=>{
    g.glass([x,238,755,592],ink,alpha);
    rows.forEach((s,i)=>{
      // White ink in both panes; leave a gutter for the moving row pin.
      const pad=i>2?64:36, size=i===4?21:24;
      code(g,s,x+pad,ys[i],size,P.white,alpha);
    });
    if(jit)line(g,x+12,264,x+12,290,P.gold,jit*alpha*(1-groups[0]),3);
  };
  panel(136,generated,P.blue,.26+.74*on(b,'generated',40));panel(1029,handmade,P.green,right);
  // Matching ports live in the gutter; none of the four wires crosses a line of code.
  const links:[number,number][]=[[490,groups[1]],[549,groups[2]],[683,on(b,'tanh')],[780,groups[4]]];
  for(const [y,t] of links){
    line(g,903,y,903+113*t,y,P.lightCyan,t,2.5);
    dot(g,903,y,4,P.lightCyan,t);dot(g,1016,y,4,P.lightCyan,t);
  }
  for(const [i,y] of [412,490,549,683,780].entries()){
    const a=groups[i]*(i<4?1-groups[i+1]:1);
    for(const x of [150,1043])line(g,x,y-12,x,y+12,P.gold,a,3);
  }
};
