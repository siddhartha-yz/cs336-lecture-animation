import {P, type Scene, type Bounds, label, mono, math, mesh, on, ramp, mix, trace, measure} from './ink';
import {kernelRanks} from './observations';

export const xray:Scene=(g,b)=>{
  const scan=on(b,'scan',146),names=on(b,'names',22),sorted=on(b,'sort',58);
  label(g,'总耗时 · Wall time',425,162,40);
  // There is no inner timing information on the benchmark side.
  const box:Bounds=[227,292,405,243];
  g.data(box,P.blue,1-.24*scan);
  g.line([161,414,209,414],P.cyan,4,1,true,true);
  g.line([650,414,744,414],P.cyan,4,1,true,true);
  math(g,'f',430,414,103,P.white);
  measure(g,box[0],box[0]+box[2],604,P.lightCyan,on(b,'wall'));
  label(g,'Total',361,688,34,P.white,on(b,'total'),'right');
  math(g,'14.2 ms',389,685,63,P.lightCyan,on(b,'total'),'left');

  mono(g,'torch.profiler.profile',1247,158,39,P.white,.36+.64*scan);
  mono(g,'naive_gelu',856,231,25,P.lightCyan,.28+.72*scan,'left');
  const dataX=1280,dataW=414,ys=301,dy=84;
  const inks=[P.gold,P.cyan,P.green,P.purple,P.orange];
  const alphabetic=[1,0,3,4,2];
  // The scanner intersects only the data, not the symbols in the left gutter.
  const cursor=dataX+scan*(dataW+13);
  g.line([dataX-19,ys-47,dataX-19,ys+4*dy+43],P.axis,1.5,.36+.64*scan,false,true);
  kernelRanks.forEach(([name,ms],i)=>{
    const y=ys+mix(alphabetic[i],i,sorted)*dy, l=dataW*ms/kernelRanks[0][1];
    const reveal=Math.max(0,Math.min(l,cursor-dataX));
    if(reveal>0) g.data([dataX,y-13,reveal,26],inks[i]);
    // Type never travels through another row's lettering during the re-sort.
    const blank=on(b,'sort',12,-15)*(1-on(b,'sort',15,56));
    mono(g,name,dataX-43,y,23,P.white,(.20+.80*names)*(1-blank),'right');
  });
  g.line([cursor,ys-43,cursor,ys+4*dy+42],P.gold,4,scan*(1-on(b,'inside',32)),false,true);
  mono(g,'cuda_time_total',1485,711,25,P.gold,on(b,'sort'));
  mono(g,'ProfilerActivity.CPU',1060,794,25,P.lightCyan,on(b,'cpu'));
  mono(g,'ProfilerActivity.CUDA',1495,794,25,P.green,on(b,'device'));
};

export const terminal:Scene=(g,b)=>{
  // Typeset selected columns of lecture_06.py's real A100 profile, trace steps
  // 6608 and 6648. Python sleep has no CUDA event; the 100% row is the sync
  // call, NOT a fabricated 50-ms PyTorch operator or CPU utilization metric.
  const ink=P.bg, surf=ramp(b.frame,9,28), sleep=on(b,'sleep'),add=on(b,'add',28);
  const x=177,y=115,w=1566,h=688;
  g.paper([x,y,w,h],surf);
  const tx=245, sc=1321, cu=1655;
  const pen=(v:string,xx:number,yy:number,size:number,a=1,align:'left'|'right'='left')=>
    mono(g,v,xx,yy,size,ink,surf*a,align);
  const rule=(yy:number)=>g.line([tx,yy,cu,yy],ink,1.2,.55*surf);
  pen('time.sleep(50 / 1000)',tx,176,37);
  pen('Self CPU',sc,183,25,1,'right');
  pen('CUDA',cu,183,25,1,'right');rule(219);
  pen('cudaDeviceSynchronize',tx,277,29,.27+.73*sleep);
  pen('100.00%',sc,277,29,.16+.84*on(b,'cpu'), 'right');
  pen('0 µs',cu,277,29,.16+.84*on(b,'zero'),'right');
  const blank=on(b,'zero');
  measure(g,cu-67,cu,327,P.green,surf*blank);
  pen('a + b',tx,392,39,.30+.70*add);
  pen('2048 × 2048',422,392,27,.27+.73*add);
  pen('Self CPU',sc,397,25,.35+.65*add,'right');
  pen('CUDA total',cu,397,25,.35+.65*add,'right');rule(435);
  const aten=on(b,'aten'),host=on(b,'host'),gpu=on(b,'gpu'),vec=on(b,'vector');
  pen('aten::add',tx,478,29,.26+.74*add);
  pen('1.392 ms',sc,478,27,.26+.74*aten,'right');
  pen('17.119 µs',cu,478,27,.26+.74*aten,'right');
  // Colored margin rules identify queue submission versus actual device work.
  g.line([tx-26,520,tx-26,566],P.cyan,7,surf*host);
  pen('cudaLaunchKernel',tx,544,29,.18+.82*host);
  pen('19.392 µs',sc,544,27,.18+.82*host,'right');
  pen('0 µs',cu,544,27,.18+.82*host,'right');
  g.line([tx-26,596,tx-26,683],P.green,7,surf*gpu);
  pen('at::native::vectorized_elementwise_kernel<4,',tx,616,26,.15+.85*gpu);
  pen('at::native::CUDAFunctor_add<float>, …>',tx+45,663,26,.15+.85*vec);
  pen('0 µs',sc,617,27,.16+.84*gpu,'right');
  pen('17.119 µs',cu,617,27,.16+.84*gpu,'right');
  label(g,'一次发射 · 1 kernel',tx,742,25,ink,surf*on(b,'single'),'left');
  g.text('PyTorch Profiler Output · lecture_06.py',cu,755,21,'source',{font:'serif',color:ink,align:'right',a:surf});
};

export const symbols:Scene=(g,b)=>{
  const intro=ramp(b.frame,15,30),sel=on(b,'select'),lib=on(b,'library'),ar=on(b,'arch'),ba=on(b,'barch');
  // First compare the two dispatches; revisit the exact tile when the lecturer
  // reads its name aloud. Identifier, shape selector and mesh share this state.
  const chooseSmall=on(b,'decode',28), revisit=on(b,'blackwell',28), last=on(b,'tile32',32);
  const narrow=chooseSmall*(1-revisit)+last;
  const codeX=187;
  mono(g,'a @ b',codeX,110,43,P.white,intro,'left');
  label(g,'核函数名 · Kernel symbol',479,111,32,P.white,intro,'left');
  // The whole symbol stays on ONE baseline. Color brackets are indexed into
  // the actual monospaced identifier, rather than an approximation made of labels.
  function identifier(raw:string,fields:[string,string,number][],y:number,size:number,alpha:number){
    mono(g,raw,codeX,y,size,P.white,alpha,'left');
    for(const [token,ink,focus] of fields){
      const at=raw.indexOf(token);
      if(at<0)throw Error('Missing CUTLASS field: '+token);
      const advance=size*1233/2048; // the bundled DejaVu Sans Mono advance
      const left=codeX+at*advance,r=left+token.length*advance;
      g.line([left,y+41,r,y+41],ink,3.5,alpha*(.3+.7*focus),false,true);
    }
  }
  const a100='cutlass_80_simt_sgemm_256x128_8x4_nn_align1';
  const tile=narrow<.5?'64x64x16':'32x32x16';
  const b200='cutlass3x_sm100_simt_sgemm_f32_f32_f32_f32_f32_'+tile+'_1x1x1_3_nnn_align1_bias_f32_relu';
  label(g,'Ampere  /  A100',codeX,215,35,P.purple,intro,'left');
  identifier(a100,[['cutlass',P.cyan,lib],['80',P.purple,ar],['sgemm',P.green,sel],
    ['256x128',P.gold,on(b,'atile')]],281,36,intro);
  label(g,'Blackwell  /  B200',codeX,394,35,P.purple,intro,'left');
  identifier(b200,[['cutlass3x',P.cyan,lib],['sm100',P.purple,ba],['f32_f32_f32_f32_f32',P.green,sel],
    [tile,P.gold,on(b,'tile64')]],460,28,intro);

  const legendY=603;
  for(const [i,[zh,en,ink,u]] of ([
    ['库','CUTLASS',P.cyan,lib],['架构','sm80 / sm100',P.purple,ar],
    ['精度','float32',P.green,sel],
  ] as const).entries()){
    const x=codeX+i*264;
    label(g,zh,x,legendY,29,ink,intro*(.45+.55*u),'left');
    mono(g,en,x,legendY+68,28,P.white,intro*(.45+.55*u),'left');
  }
  // Two tile cross sections share an origin and scale; K=16 is the depth of
  // each reduction step. Remove the old dimension text before resizing the mesh.
  const big=on(b,'big'),tiny=on(b,'tiny'),t64=on(b,'tile64');
  mono(g,'dim',1066,legendY,28,P.white,intro,'left');
  math(g,'2048',1161,legendY,37,P.lightCyan,big*(1-.78*narrow),'left');
  math(g,'128',1300,legendY,37,P.gold,tiny*(.22+.78*narrow),'left');
  const mark=mix(1202,1330,narrow);
  g.dot(mark,legendY+43,6,P.gold,big,true);
  const tx=1484,ty=556,edge=mix(165,82.5,narrow);
  mesh(g,[tx,ty,165,165],4,4,P.blue,intro*.55);
  g.glass([tx,ty,edge,edge],P.gold,intro*(.30+.70*t64));
  for(let i=1;i<4;i++){
    g.line([tx+i*edge/4,ty,tx+i*edge/4,ty+edge],P.gold,1,intro*.6);
    g.line([tx,ty+i*edge/4,tx+edge,ty+i*edge/4],P.gold,1,intro*.6);
  }
  const narrowInk=on(b,'decode',14,28)*(1-on(b,'blackwell',14,-15))+on(b,'tile32',14,32);
  const wideInk=1-on(b,'decode',14,-15)+on(b,'blackwell',14,28)*(1-on(b,'tile32',14,-15));
  mono(g,'64 × 64 × 16',1566,782,30,P.gold,intro*wideInk);
  mono(g,'32 × 32 × 16',1566,782,30,P.gold,intro*narrowInk);
  label(g,'分块 · Tile',1220,727,34,P.gold,intro*(.38+.62*t64));
};
