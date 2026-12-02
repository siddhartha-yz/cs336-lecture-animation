import {Clock,Stage,P,clamp,ease,mix,type Pt,term,code,math,slot,lattice,trace,walk,
  cross,brace,fader,arrive,at,between} from './apparatus';

function bus(g:Stage,x:number,z:number,y:number,a=1){
  g.line([x,y-9,z,y-9],P.lightCyan,1.6,a,true,true);
  g.line([z,y+9,x,y+9],P.lightCyan,1.6,a,true,true);
  math(g,'PCIe',.5*(x+z),y-44,32,P.lightCyan,a);
}
function packet(g:Stage,x:number,y:number,a=1){
  g.data([x-16,y-11,32,22],P.gold,a);
  g.line([x,y-11,x,y+11],P.white,1,a);
}
export function devices(g:Stage,b:Clock){
  const cpu=fader(b,'cpu',21),gpu=fader(b,'gpu',22);
  const inspect=fader(b,'inspect',22),direct=fader(b,'direct',24);
  const transfer=between(b,'to','landed'),land=fader(b,'landed',16);
  const both=fader(b,'two',22),total=at(b,'bytes');
  term(g,'主存 · CPU DRAM',157,132,41,P.lightCyan);
  term(g,'显存 · GPU HBM',1157,132,41,P.cyan);
  g.glass([157,190,573,377],P.lightCyan,1);
  g.glass([1157,190,604,377],P.blue,1);
  code(g,"device='cpu'",182,228,26,P.white,cpu);
  code(g,"device='cuda:0'",1183,228,26,P.white,gpu);
  bus(g,732,1155,371);
  const matrixY=278,n=174;
  lattice(g,[356,matrixY,n,n],32,32,P.blue,.18+.82*cpu);
  code(g,'x = torch.zeros(32, 32)',443,511,27,P.white,cpu,'center');
  code(g,"x.to('cuda:0')",945,431,25,P.gold,fader(b,'to',20),'center');
  if(transfer>0&&transfer<1)packet(g,mix(738,1148,ease(transfer)),371);
  lattice(g,[1200,matrixY,n,n],32,32,P.blue,land);
  lattice(g,[1523,matrixY,n,n],32,32,P.cyan,direct);
  code(g,'y',1287,496,33,P.white,land,'center');
  code(g,'z',1610,496,33,P.white,direct,'center');
  const native=fader(b,'direct',24);
  code(g,"z = torch.zeros(32, 32, device='cuda:0')",1758,634,29,P.lightCyan,native,'right');
  code(g,'torch.cuda.is_available()',159,631,26,P.white,inspect*(1-.8*native));
  term(g,'已分配 · Δ memory_allocated()',159,752,33,P.lightCyan,inspect);
  math(g,'+4,096 B',1757,759,61,P.white,land*(1-direct),'right');
  math(g,'2 × 32 × 32 × 4 B',783,760,42,P.white,both,'left');
  if(total)math(g,'+8,192 B',1757,757,64,P.gold,1,'right');
}

// Pageable addresses may be relocated; the DMA reads from a distinct pinned host buffer.
const pages=['p₀','p₁','p₂','p₃'];
function pageRow(g:Stage,x:number,y:number,w:number,h:number,ink:string,a:number,skip=-1){
  pages.forEach((p,i)=>{if(i!==skip)slot(g,[x+i*w,y,w-4,h],p,ink,a,false,31);});
}
function engine(g:Stage,x:number,y:number,a=1){
  g.glass([x,y-34,108,68],P.blue,a);
  code(g,'DMA',x+54,y,31,P.white,a,'center');
}
function lock(g:Stage,x:number,y:number,a:number){
  if(!a)return;
  g.path([[x-11,y-1],[x-11,y-12],[x-8,y-20],[x,y-24],[x+8,y-20],[x+11,y-12],[x+11,y-1]],P.gold,3,a);
  g.data([x-15,y-2,30,23],P.gold,a);
}
export function pageable(g:Stage,b:Clock){
  const virtual=fader(b,'pageable',24),swap=fader(b,'swap',26);
  const dma=fader(b,'dma',25),denied=fader(b,'unsafe',15);
  const staging=fader(b,'stage',30),pin=fader(b,'pinned',24),extra=fader(b,'bandwidth',22);
  const pageY=283,stageY=491;
  term(g,'主存 · CPU DRAM',157,132,41,P.lightCyan);
  term(g,'显存 · GPU HBM',1157,132,41,P.cyan);
  term(g,'可分页 · Pageable',158,pageY-51,34,P.white,virtual);
  const disk=(1-arrive(b,'stage',24))*fader(b,'sourceDisk',20);
  const exchange:Pt[]=[[350,pageY+32],[350,433],[277,510],[277,663]];
  // A virtual page keeps its number when the OS evicts it. Bring it back before staging.
  const displaced=swap*(1-arrive(b,'stage',44));
  pageRow(g,158,pageY,77,65,P.lightCyan,1,2);
  g.path([[350,pageY+72],exchange[1],exchange[2],[277,622]],P.lightCyan,2,disk,false,true);
  g.rect([227,628,100,70],P.lightCyan,1.6,disk,true,true);
  term(g,'磁盘 · Swap',277,752,27,P.white,disk,'center');
  const loc=walk(exchange,displaced).at(-1)!;
  g.rect([312,pageY,73,65],P.lightCyan,1.5,displaced,true,true);
  const tile:[number,number,number,number]=[loc[0]-36.5,loc[1]-32,73,65];
  // Occlude the guide and slot outlines under the page while it crosses them.
  if(displaced>0&&displaced<1)g.items.push({kind:'rect',box:tile,fill:P.bg,st:0,a:1});
  slot(g,tile,pages[2],P.lightCyan);
  const stagePath:Pt[]=[[472,315],[508,315],[508,448],[557,499]];
  trace(g,stagePath,staging,P.coral,staging,3,5);
  pageRow(g,562,stageY,66,57,P.coral,staging);
  term(g,'锁页中转 · Staging buffer',546,585,28,P.coral,staging);
  lock(g,798,470,pin);
  // The rejected direct request is above the copy path, never tangled with the numbers.
  g.line([481,315,945,315],P.coral,2,denied,false,false,true);
  cross(g,962,315,13,denied);
  const detour:Pt[]=[[827,520],[860,520],[1008,396],[1191,396]];
  trace(g,detour,pin,P.coral,pin,3,6);
  bus(g,1007,1186,396);
  engine(g,1205,396,dma);
  g.line([1321,396,1454,396],P.lightCyan,3,dma,true,true);
  pageRow(g,1460,364,71,64,P.blue,mix(.20,1,extra));

  // Qualitative comparison only: both rows have the SAME transfer, one has an extra host copy.
  const x=576,w=507,y1=686,y2=778;
  if(staging>0){
    term(g,'可分页 · Pageable',156,y1+23,27,P.white,staging);
    term(g,'锁页 · Pinned',156,y2+23,27,P.white,pin);
    g.glass([x,y1,264,47],P.coral,staging);code(g,'host copy',x+132,y1+23,24,P.white,staging,'center');
    g.glass([x+264,y1,w,47],P.cyan,pin);code(g,'DMA',x+264+w/2,y1+23,25,P.white,pin,'center');
    g.glass([x,y2,w,47],P.cyan,pin);code(g,'DMA',x+w/2,y2+23,25,P.white,pin,'center');
  }
}

function gantt(g:Stage,x:number,z:number,y:number,fill:string,label:string,progress:number,a:number){
  if(a<=0)return;
  g.rect([x,y,z-x,48],fill,1.4,a,true);
  const u=clamp((progress-x)/(z-x));
  if(u>0)g.glass([x,y,(z-x)*u,48],fill,a);
  code(g,label,(x+z)/2,y+24,25,P.white,a,'center');
}
export function pipeline(g:Stage,b:Clock){
  const locked=fader(b,'pin',24),async=fader(b,'nonblocking',22),direct=fader(b,'reads',24);
  const sched=fader(b,'control',26),over=fader(b,'parallel',22);
  term(g,'主存 · CPU DRAM',157,132,41,P.lightCyan);
  term(g,'显存 · GPU HBM',1157,132,41,P.cyan);
  code(g,'x = x.pin_memory()',158,208,32,P.gold,locked);
  const py=283,h=65;
  pageRow(g,158,py,77,h,P.lightCyan,1-locked);
  pageRow(g,158,py,77,h,P.gold,locked);
  lock(g,448,py-18,locked);
  trace(g,[[474,py+h/2],[558,py+h/2],[635,py+h/2]],locked,P.gold,locked,3);
  bus(g,648,1186,py+h/2);
  engine(g,1205,py+h/2,locked);
  g.line([1322,py+h/2,1452,py+h/2],P.lightCyan,3,locked,true,true);
  pageRow(g,1460,py,71,h,P.blue,mix(.20,1,direct));
  if(async>0){
    const u=between(b,'nonblocking','reads');
    if(u>0&&u<1)packet(g,mix(654,1190,ease(u)),py+h/2);
  }
  code(g,'x.to(device, non_blocking=True)',647,397,28,P.white,async);
  const x0=554,x1=877,x2=1250,end=1732;
  const cur=mix(x0,end,between(b,'control','computed'));
  // The two device streams are independent. Batch t+1 can only compute after its DMA.
  const yy=[534,636,738],tasks=[
    {x:x0,z:x1,y:yy[0],ink:P.cyan,s:'fetch t+1'}, {x:x1,z:x2,y:yy[0],ink:P.cyan,s:'fetch t+2'},
    {x:x1,z:x2,y:yy[1],ink:P.blue,s:'DMA t+1'}, {x:x2,z:end,y:yy[1],ink:P.blue,s:'DMA t+2'},
    {x:x0,z:x2,y:yy[2],ink:P.green,s:'compute t'}, {x:x2,z:end,y:yy[2],ink:P.green,s:'compute t+1'},
  ];
  const names=['CPU · Fetch','Copy stream · DMA','Compute stream · GPU'];
  yy.forEach((y,i)=>{
    term(g,names[i],157,y+24,30,i===2?P.green:P.lightCyan,async);
    g.line([x0,y+48,end,y+48],P.axis,1.5,async*(1-sched),false,true);
  });
  for(const t of tasks)gantt(g,t.x,t.z,t.y,t.ink,t.s,cur,sched);
  g.line([cur,yy[0]-10,cur,yy[2]+55],P.gold,2,sched*(1-fader(b,'computed',15)));
  brace(g,x1,808,x2-x1,P.gold,over);
  term(g,'并行窗口 · Overlap',(x1+x2)/2,847,26,P.gold,over,'center');
}
