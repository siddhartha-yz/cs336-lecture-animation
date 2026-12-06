import {type Painter, type Stage, P, mix, ease, enter, leave, phase, context, label, math, code, packet, rail} from './ink';

const codeLines: [number,string][] = [
  [16,'def main():'], [25,'    review_of_gpus()'], [26,'    benchmarking_and_profiling()'],
  [29,'    cuda_kernels()'], [30,'    triton_kernels()'], [31,'    pytorch_compilation()'],
];

export const executable: Painter = (g,b) => {
  const open=enter(b,'script',48), fn=enter(b,'filename'), cut=enter(b,'slice',36);
  const a2=enter(b,'assignment'), roof=enter(b,'roof',44);
  // The roofline shrinks into the left margin when the actual source takes its place.
  const s=mix(1,.26,open), ox=mix(356,80,open), oy=mix(385,410,open);
  const X=(x:number)=>ox+x*s, Y=(y:number)=>oy+y*s;
  const ra=mix(1,.18,open);
  // .38 is the renderer's glass transmittance; split rim and fill for this .34 window.
  g.items.push({kind:'rect',box:[250,160,1420,576],fill:P.cyan,st:0,a:.34/.38,material:'glass',main:true});
  g.rect([250,160,1420,576],P.cyan,2,1,true);
  g.line([250,252,1670,252],P.cyan,2,.75);
  label(g,'可执行代码',296,206,31);
  code(g,'lecture_06.py',497,206,32,P.white,context(fn));
  g.glass([1246,170,392,72],P.gold,a2);
  label(g,'作业 · Assignment 2: Systems',1442,206,26,P.white,a2,'center');
  const ink=context(roof)*ra;
  g.line([X(0),Y(250),X(0),Y(0)],P.white,2,ink,true,true);
  g.line([X(0),Y(250),X(548),Y(250)],P.white,2,ink,true,true);
  g.path([[X(24),Y(221)],[X(270),Y(48)],[X(523),Y(48)]],P.lightCyan,4,ink,true);
  label(g,'屋顶线 · Roofline',X(0),Y(-73),37,P.white,1-open);
  math(g,'FLOP/s',X(26),Y(4),24,P.white,1-open);
  math(g,'FLOP / byte',X(516),Y(287),24,P.white,(1-open)*context(enter(b,'intensity')),'right');
  const pt=phase(b,'roof',216);
  packet(g,[[X(24),Y(221)],[X(270),Y(48)],[X(523),Y(48)]],pt,P.gold,roof*(1-open),7);
  const print=enter(b,'script',22,36);
  const bright=[open,open,enter(b,'profile'),enter(b,'cuda'),enter(b,'triton'),open];
  codeLines.forEach(([line,source],i)=>{
    const a=print*mix(.64,1,bright[i]), y=327+i*58;
    code(g,String(line),337,y,21,P.lightCyan,print,'right');
    code(g,source,370,y,26,P.white,a);
  });
  const shellY=mix(392,286,cut), shell=enter(b,'shell');
  label(g,'撕开黑盒 · Tearing Open PyTorch',1314,319,30,P.white,leave(b,'slice',20),'center');
  g.glass([1024,shellY,580,68],P.cyan,context(open));
  code(g,'torch.nn.functional',1314,shellY+34,32,P.white,context(open),'center');
  const layers: [string,string,string,string][]=[
    ['Profiler','GPU trace','profile',P.gold],['CUDA C++','cuda_kernels()','cuda',P.orange],
    ['Triton','triton_kernels()','triton',P.green],['PTX ISA','ld.global','ptx',P.purple],
  ];
  layers.forEach(([name,sample,key,color],i)=>{
    const y=381+i*82,lit=enter(b,key,14);
    const vis=enter(b,'slice',29,i*3);
    g.glass([1024,y,580,70],color,vis*context(lit));
    label(g,name,1054,y+35,31,P.white,vis*context(lit));
    code(g,sample,1576,y+35,22,P.white,vis*context(lit),'right');
  });
  const edge=enter(b,'slice',40);
  g.line([1027,370,1027+574*edge,370],P.gold,3,shell*(1-ease((edge-.8)/.2)));
};

const models=['A100','H100','B200'];
const generations=['Ampere','Hopper','Blackwell'];
const smCounts=[108,132,148];
// Relative column heights use the 80 GB A100 SXM and H100 SXM (NVIDIA A100
// specifications; NVIDIA HGX reference architecture, Components, table 1):
// https://www.nvidia.com/en-us/data-center/a100/
// https://docs.nvidia.com/reference-architectures/hgx-ai-factory-h100-h200-b200/components
// Only the bandwidth number given in the lecture is called out on screen.
const bandwidth=[2.039,3.35,8];
const centers=[574,1018,1462];
function die(g:Stage,x:number,y:number,model:string,gen:string,a:number){
  const w=244,h=128;
  for(let k=0;k<8;k++) {
    const px=x-w/2+25+k*28;
    g.line([px,y-9,px,y],P.cyan,2,a);
    g.line([px,y+h,px,y+h+9],P.cyan,2,a);
  }
  g.glass([x-w/2,y,w,h],P.cyan,a);
  label(g,model,x,y+41,40,P.white,a,'center');
  label(g,gen,x,y+94,23,P.white,a,'center');
}
export const generationsBench: Painter = (g,b) => {
  const probe=enter(b,'probe',30), sm=enter(b,'sm',42), hbm=enter(b,'bandwidth',38);
  g.camera(mix(.972,1,enter(b,'open',24)));
  label(g,'硬件探针',213,108,36);
  code(g,'torch.cuda.get_device_properties(0)',425,108,29,P.white,context(probe));
  label(g,'NVIDIA  /  SXM',1693,108,26,P.lightCyan,1,'right');
  const active=[enter(b,'ampere'),enter(b,'hopper'),enter(b,'blackwell')];
  const readout=[enter(b,'a100sm',15),enter(b,'sm',18),enter(b,'b200sm',15)];
  for(const [i,x] of centers.entries()){
    die(g,x,170,models[i],generations[i],mix(.44,1,active[i]));
    const sh=smCounts[i]*.92, bh=bandwidth[i]/8*142;
    g.rect([x-52,540-sh,104,sh],P.cyan,1.5,.30,true);
    g.data([x-52,540-sh*sm,104,sh*sm],P.cyan,sm);
    math(g,String(smCounts[i]),x,540-sh-39,45,P.white,readout[i],'center');
    g.rect([x-52,790-bh,104,bh],P.gold,1.5,.24,true);
    g.data([x-52,790-bh*hbm,104,bh*hbm],P.gold,hbm);
  }
  g.line([381,545,1670,545],P.axis,2,1,false,true);
  g.line([381,795,1670,795],P.axis,2,1,false,true);
  label(g,'处理器',220,427,31,P.cyan);
  label(g,'SMs',220,484,43);
  math(g,'100–200',220,530,25,P.lightCyan,enter(b,'band'));
  label(g,'显存带宽',220,691,31,P.gold);
  label(g,'HBM',220,750,43);
  math(g,'8 TB/s',centers[2],599,51,P.gold,enter(b,'eight',14),'center');
  // Locate the specific SM that opens into the next shot.
  g.rect([centers[2]+80,185,20,20],P.gold,2,enter(b,'eight',25),true);
};

// A100's 164 KB is a shared-memory carve-out, not the total SRAM on B200.
// The two local B200 capacity bars meet at 256 KB; L2 and HBM are chip-wide.
const levels=[
  {name:'Registers',ink:P.green,cap:138,rate:501},
  {name:'Shared + L1',ink:P.lightCyan,cap:138,rate:370},
  {name:'L2 Cache',ink:P.purple,cap:318,rate:218},
  {name:'HBM',ink:P.blue,cap:502,rate:90},
];
export const memory: Painter = (g,b) => {
  const ins=enter(b,'open',24),reg=enter(b,'registers'), ss=enter(b,'sram'),
    split=enter(b,'split',36),l2=enter(b,'outside',19),hbm=enter(b,'farthest',19);
  if(b.frame<64){
    const z=enter(b,'open',49),a=1-enter(b,'open',18,44);
    die(g,centers[2],170,models[2],generations[2],1-enter(b,'open',22));
    g.rect([mix(centers[2]+80,218,z),185,mix(20,1484,z),mix(20,562,z)],P.gold,2,a,true);
  }
  const chartStart=g.items.length;
  g.camera(mix(.968,1,ins),0,0,[1170,400]);
  label(g,'B200  /  SM 0',226,110,37,P.lightCyan,context(enter(b,'sm')));
  label(g,'容量 · Capacity',740,173,35,P.white,context(enter(b,'capacity')),'right');
  label(g,'带宽 · Bandwidth',1180,173,35,P.white,context(enter(b,'rate')));
  const act=[reg,ss,l2,hbm];
  const y0=290,dy=126;
  for(let i=0;i<4;i++){
    const l=levels[i],y=y0+i*dy,a=context(act[i]),h=40;
    const size=l.cap*mix(.3,1,enter(b,'capacity',30));
    const rate=l.rate*mix(.3,1,enter(b,'rate',30));
    const ex=738-size,rx=1180;
    g.data([ex,y-h/2,size,h],l.ink,a);
    if(i===1){
      // The very same bar acquires a divider: neither face adds another SRAM bank.
      const cutX=ex+size*.57;
      g.line([cutX,y-h/2,cutX,y+h/2],P.bg,4,split);
      g.line([cutX,y-h/2,cutX,y+h/2],P.white,1.3,split);
    }
    g.data([rx,y-h/2,rate,h],l.ink,a);
    // Same observation interval for all levels: a faster path advances
    // farther in that time. The rate scale is ordinal, not calibrated in TB/s.
    const t=phase(b,'rate',124);
    g.line([rx+rate*t,y-h/2+4,rx+rate*t,y+h/2-4],P.white,2.8,
      Math.sin(t*Math.PI)**2*act[i]*enter(b,'rate'));
    label(g,l.name,954,y,36,P.white,context(act[i]),'center');
  }
  const y1=y0+dy;
  math(g,'256 KB / SM',584,y0-48,27,P.green,enter(b,'kb'),'right');
  math(g,'256 KB / SM',584,y1-48,27,P.lightCyan,enter(b,'range'),'right');
  label(g,'程序员 · Shared',540,y1+58,25,P.lightCyan,enter(b,'shared'),'right');
  label(g,'L1 · 硬件',739,y1+58,25,P.lightCyan,enter(b,'l1'),'right');
  label(g,'Chip-wide',954,y0+2*dy+48,22,P.purple,l2,'center');
  label(g,'Off-chip',954,y0+3*dy+47,22,P.lightCyan,enter(b,'hbm',12),'center');
  label(g,'80–192 GB / GPU',233,y0+3*dy-63,29,P.white,hbm);
  rail(g,236,755,1446,P.axis,.8);
  const sr=enter(b,'sram',18), info=enter(b,'range',18)*(1-enter(b,'l2',18));
  math(g,'65,536',738,805,41,P.white,enter(b,'count')*(1-sr),'right');
  math(g,'× 32 bits',778,805,41,P.white,enter(b,'bits')*(1-sr));
  math(g,'= 256 KB',1003,805,41,P.green,enter(b,'kb')*(1-sr));
  label(g,'A100: 164 KB shared',635,806,28,P.lightCyan,info,'center');
  label(g,'B200: 256 KB shared + L1',1260,806,28,P.white,info,'center');
  // Keep type off the expanding section boundary; the geometry leads the zoom.
  if(b.frame<78){
    const typeIn=enter(b,'open',16,62);
    for(let i=chartStart;i<g.items.length;i++)if(g.items[i].kind==='text')g.items[i].a*=typeIn;
  }
};
