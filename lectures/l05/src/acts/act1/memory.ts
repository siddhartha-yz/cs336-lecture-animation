import {after, ease, fadeEnd, grid, label, lerpBox, mix, P, packet, phase,
  trace, type Bounds, type Painter, type Point, type Stage} from './ink';
import {detailBank} from './silicon';

interface Access { reg:number; local:number; l2:number; hbm:number; capacity:number }
const origin:Point=[1225,303];
const near:Point[]=[origin,[1225,327]];
const across:Point[]=[origin,[1225,363],[1180,363],[1180,418],[974,418]];
const outside:Point[]=[origin,[1225,363],[1180,363],[1180,418],[1397,418],[1397,391],[1498,391]];
function hbmStack(g: Stage,box: Bounds,a:number){
  const [x,y,w,h]=box;g.rect(box,P.blue,1.7,a,true);
  for(let i=0;i<4;i++)g.data([x+8,y+7+i*(h-14)/4,w-16,(h-14)/4-3],P.blue,a*.86);
}
function packagePlan(g:Stage,f:number,v:Access,a:number) {
  g.rect([206,203,1508,437],P.lightCyan,1.6,a*.65,true);
  g.rect([566,232,786,379],P.green,2.2,a,true);
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const x=623+i*174,y=j===0?258:504;
    const p=i===3&&j===0?1:.62;
    g.glass([x,y,138,83],P.green,p*a);
    g.data([x+10,y+13,19,30],P.cyan,p*a*(.34+.60*v.reg));
    grid(g,[x+41,y+13,85,30],5,1,3,P.green,.83*p*a);
    g.data([x+10,y+61,116,12],P.purple,a*p*(.22+.76*v.local));
  }
  g.glass([596,395,725,57],P.cyan,a*(.30+.70*v.l2));
  for(let i=0;i<12;i++){
    const x=613+i*59;g.data([x,432,40,8],P.cyan,a*(.20+.68*v.l2));
  }
  for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    // Six package sites; A100 80 GB uses five active HBM stacks.
    const spare=i===0&&j===2;
    hbmStack(g,[i===0?263:1471,239+132*j,180,79],a*(.32+.63*v.hbm)*(spare?.23+.77*v.capacity:1));
  }
  for(const [pts,ink,intensity,period] of [[near,P.purple,v.local,36],
    [across,P.cyan,v.l2,288],[outside,P.coral,v.hbm,360]] as const){
    if(intensity<=0)continue;
    const u=intensity*a;
    g.path(pts,ink,pts===near?4.4:2.7,u,false,pts===outside);
    packet(g,pts,phase(f,period),ink,u,pts===near?5:6);
  }
}
export const hierarchy: Painter = (g,b)=>{
  const reg=after(b,'reg'),local=after(b,'l1'),l2=after(b,'cross'),hbm=after(b,'outside');
  const capacity=after(b,'h200'),out=fadeEnd(b,32);
  const dock=ease((b.frame-25)/86);
  packagePlan(g,b.frame-b.row.frames,{reg,local,l2,hbm,capacity},dock);
  if(dock<1)g.glass(lerpBox(detailBank,[1155,319,116,12],dock),P.purple,1-dock*.70);
  label(g,'物理内存 · Memory hierarchy',230,122,42,P.white,dock,'left');
  label(g,'Package',1688,158,28,P.lightCyan,dock,'right');
  // Registers and the slower L1/SMEM have separate readouts; do not assign
  // 20–30 cycles to the register file.
  const showReg=reg*(1-after(b,'localTime',16,-16));
  label(g,'Registers',235,699,34,P.cyan,showReg,'left');
  label(g,'≈ 1 cycle',235,761,36,P.white,showReg,'left','number');
  const showL1=after(b,'localTime',24);
  label(g,'片上 · L1 / SMEM',235,699,33,P.purple,showL1,'left');
  label(g,'20–30 cycles',235,764,43,P.white,showL1,'left','number');
  label(g,'片上互联 · L2 cache',782,699,33,P.cyan,after(b,'l2'),'left');
  label(g,'≈ 200 cycles',782,764,43,P.white,after(b,'l2Time'),'left','number');
  label(g,'片外 · HBM',1334,699,33,P.blue,after(b,'hbm'),'left');
  label(g,'≈ 10× L1 latency',1334,764,37,P.coral,after(b,'tenfold',12),'left','number');
  label(g,'A100 · 80 GB',1058,836,25,P.gloss,after(b,'eighty')*out,'left');
  // The locked narration uses the instructor's “144 GB”; distinguish that
  // rounded, spoken figure from NVIDIA's H200 usable memory specification.
  label(g,'H200 · 141 GB   (课堂 “144 GB”)',1690,836,25,P.gloss,capacity*out,'right');
};

const proposed:Bounds=[658,247,604,348];
function hypothesis(g: Stage, box: Bounds, a: number, words: number){
  const [x,y,w,h]=box;
  g.rect(box,P.gold,2.4,a,true,true);
  if(words>0){
    label(g,'80 GB',x+w/2,y+h*.36,76,P.gold,words,'center','number');
    label(g,'All-SRAM?',x+w/2,y+h*.62,45,P.white,words,'center','question');
  }
}
export const question: Painter = (g,b)=>{
  const spread=ease(b.frame/90),prior=1-ease(b.frame/43);
  const annotations=ease((b.frame-39)/25);
  if(prior>0) packagePlan(g,b.frame,{reg:1,local:1,l2:1,hbm:1,capacity:1},prior);
  const nearA=.50+.50*after(b,'local'),farA=.50+.50*after(b,'offchip');
  label(g,'片上 · SRAM',373,167,38,P.purple,annotations*nearA);
  g.glass([222,228,304,356],P.green,spread*nearA);
  grid(g,[248,255,253,99],8,3,5,P.green,.80*spread*nearA);
  grid(g,[248,458,253,100],8,4,5,P.purple,.93*spread*nearA);
  const short:Point[]=[[374,358],[374,454]];
  g.path(short,P.purple,2.8,spread);packet(g,short,phase(b.frame,36),P.purple,spread,6);
  label(g,'20–30 cycles',373,647,36,P.white,annotations*nearA,'center','number');
  label(g,'片外 · HBM',1547,167,38,P.blue,annotations*farA);
  for(let j=0;j<3;j++)hbmStack(g,[1412,228+j*127,278,102],spread*farA);
  label(g,'80 GB',1551,647,43,P.white,annotations*farA,'center','number');

  const ask=after(b,'why',38);
  // Compare two reads from the same issue point before proposing a different die.
  const long:Point[]=[[554,409],[603,409],[660,468],[1233,468],[1303,409],[1381,409]];
  const link=spread*(1-ask);
  g.path(long,P.coral,2.8,link,true,true);
  packet(g,long,phase(b.frame,360),P.coral,link,7);
  label(g,'≈ 10×',960,368,61,P.coral,link*after(b,'gap',23),'center','number');
  label(g,'访问延迟 · Latency',960,548,32,P.white,link*annotations);
  hypothesis(g,proposed,ask,after(b,'capacity',30));
  label(g,'≈ 10× L1 latency',1551,713,29,P.coral,ask,'center','number');
  const prompt=after(b,'allSram',27);
  label(g,'为何保留显存 · Why keep HBM?',960,710,37,P.white,prompt,'center','question');
  // Leave (960,836) and the entire subtitle band to the shared thinking clock.
};

function transistor(g: Stage,x:number,y:number,ink:string,a:number){
  g.path([[x+15,y-22],[x+15,y-12],[x+2,y-12],[x+2,y+12],[x+15,y+12],[x+15,y+22]],ink,2.3,a,true);
  g.line([x-5,y-11,x-5,y+11],ink,2.3,a);g.line([x-18,y,x-5,y],ink,2.3,a);
}
function walls(g: Stage,b: Parameters<Painter>[1],a:number) {
  const debt=after(b,'cost',35),area=after(b,'area',35),power=after(b,'power',35);
  const grow=ease((b.frame-26)/164), band:Bounds=[246,578,1428,79];
  const ticket=lerpBox(proposed,band,grow);
  hypothesis(g,ticket,a,a*(1-ease((b.frame-26)/43)));
  label(g,'80 GB all-SRAM?',960,618,34,P.gold,ease((grow-.93)/.07)*a);
  const xs=[446,966,1466],labels=['面积 · Area','造价 · Cost / GB','静态功耗 · Power'];
  [area,debt,power].forEach((u,i)=>{
    const x=xs[i];label(g,labels[i],x,187,35,P.white,a*(.4+.6*u));
    // The three constraints intersect the gold capacity outline at separate ports.
    const pinX=x+[105,213,-105][i];
    trace(g,[[pinX,487],[pinX,608]],u,P.coral,a,5,5);
  });
  const six=after(b,'six'),cost=after(b,'ratio'),energy=after(b,'static');
  for(let i=0;i<6;i++){
    const x=xs[0]-72+(i%3)*72,y=291+Math.floor(i/3)*66;
    transistor(g,x,y,P.purple,a*(.20+.80*six));
  }
  label(g,'6T / bit',xs[0],448,43,P.purple,six*a,'center','formula');
  // One DRAM cost unit against a hundred SRAM cost units (lower bound).
  g.data([xs[1]-124,342,13,13],P.blue,a*(.28+.72*cost));
  grid(g,[xs[1]-20,261,144,144],10,10,3,P.coral,a*(.17+.70*cost));
  label(g,'DRAM',xs[1]-118,399,24,P.blue,cost*a);
  label(g,'SRAM',xs[1]+52,437,23,P.coral,cost*a);
  label(g,'> 100×',xs[1],505,42,P.coral,cost*a,'center','number');
  // The stored bit does not switch. Current is still drawn from the supply.
  g.glass([1416,276,143,99],P.purple,a*(.45+.55*energy));
  label(g,'Q = 1',1487,326,28,P.white,a*(.48+.52*energy),'center','formula');
  const path:Point[]=[[1316,326],[1396,326]];
  g.path(path,P.purple,2.4,a*(.3+.7*energy),true);
  packet(g,path,phase(b.frame,60),P.gold,a*energy,5);
  label(g,'VDD',1349,272,23,P.purple,a*energy);
  label(g,'P > 0',xs[2],449,41,P.coral,energy*a,'center','formula');
  const groq=after(b,'groq'),train=after(b,'training');
  label(g,'Groq LPU · Inference',274,736,31,P.purple,a*groq,'left');
  label(g,'≈ 230 MB SRAM',274,799,37,P.white,a*after(b,'small'),'left','number');
  label(g,'Training',1650,736,31,P.blue,a*train,'right');
  label(g,'80 GB HBM',1650,799,37,P.white,a*after(b,'hbm'),'right','number');
}
function sharedBank(g:Stage,b:Parameters<Painter>[1],a:number){
  const hw=after(b,'l1'),sw=after(b,'smem');
  label(g,'一块片上 SRAM',241,132,44,P.white,a,'left');
  label(g,'SM · On-chip SRAM',1664,142,34,P.purple,a,'right');
  g.rect([227,219,1466,443],P.purple,2,a,true);
  g.line([960,240,960,638],P.purple,2,a*.8);
  const labels=['L1 cache','Shared memory'];
  for(let side=0;side<2;side++){
    const x=side===0?270:1001,ink=side===0?P.blue:P.gold,on=side===0?hw:sw;
    const u=a*(.37+.63*on);
    label(g,labels[side],x+20,292,46,P.white,u,'left');
    label(g,side===0?'硬件自动 · Hardware':'程序员显式 · Programmer',x+20,359,30,ink,u,'left');
    const left=x+20,top=481,selected=side===0?Math.floor(phase(b.frame,200)*4)*2:2;
    for(let r=0;r<4;r++)for(let c=0;c<8;c++){
      const hit=c===selected;g.data([left+c*74,top+r*36,61,21],ink,u*(hit?.90:.25));
    }
    // Top gutter carries the address; it lands above its slot, never on text.
    const tx=left+selected*74+30;
    g.line([tx,409,tx,457],ink,2.5,u,true);
    if(on>0)packet(g,[[tx,402],[tx,451]],phase(b.frame,60),ink,a*on,4);
    label(g,side===0?'load  A[i]':'smem[2] ← x',x+318,749,39,ink,a*on,'center','sample');
  }
}
export const reveal: Painter = (g,b)=>{
  const leave=1-after(b,'split',32),enter=after(b,'split',32,23);
  if(leave>0){
    walls(g,b,leave);
    // The proposed box is the shared object. All other evidence waits until
    // the question's side labels have cleared.
    const arrival=ease((b.frame-69)/25);
    if(arrival<1)for(const m of g.items){
      if(m.kind==='rect'&&m.dashed&&m.line===P.gold)continue;
      if(m.kind==='text'&&(m.value==='80 GB'||m.value==='All-SRAM?'))continue;
      m.a*=arrival;
    }
  }
  if(enter>0)sharedBank(g,b,enter);
};
