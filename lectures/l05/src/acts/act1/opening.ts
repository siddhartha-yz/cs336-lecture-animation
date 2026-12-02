import {after, between, bracket, ease, fadeEnd, grid, label, mix, P, packet, phase,
  source, trace, type Painter, type Point, type Stage} from './ink';
import {bands, frequencyMHz, transistorsK} from './observations';

export const course: Painter = (g,b) => {
  const systems=after(b,'systems'), old=mix(1,.18,systems), survey=after(b,'survey');
  const gpu=after(b,'gpu'), parallel=after(b,'parallel'), infer=after(b,'infer');
  const foot=after(b,'mental'), out=fadeEnd(b);
  // The two completed units are objects in a left-to-right course map, not slides.
  label(g,'CS336',215,147,39,P.white,1,'left');
  g.glass([215,208,332,170],P.blue,old);
  label(g,'Tokenization',381,252,31,P.white,old);
  ['to','ken','s'].forEach((s,i)=>{
    const x=288+i*93;g.glass([x-40,293,80,62],P.lightCyan,old);
    label(g,s,x,324,22,P.white,old);
  });
  g.glass([215,400,332,183],P.purple,old);
  label(g,'Transformer Blocks',381,444,31,P.white,old);
  for(const [i,s] of ['Attention','MLP'].entries()){
    g.glass([235+i*151,495,142,65],P.purple,old);
    label(g,s,306+i*151,527.5,22,P.white,old);
  }
  g.path([[568,298],[601,298],[601,399],[645,399]],P.axis,2,1,true);
  g.path([[568,473],[601,473],[601,399]],P.axis,2,1,true);
  const focus=.52+.48*systems;
  g.glass([674,180,546,418],P.gold,focus);
  label(g,'系统工程',723,246,55,P.white,focus,'left');
  label(g,'Unit 2 · Systems',727,310,35,P.gold,focus,'left');
  const yy=[380,455,530];
  const terms=['GPUs','Parallelism','Inference'];
  [gpu,parallel,infer].forEach((on,i)=>{
    const a=mix(.20,1,on);label(g,terms[i],914,yy[i],31,P.white,a,'left');
    if(i===0)grid(g,[742,yy[i]-18,110,36],6,2,4,P.green,a);
    if(i===1)for(let k=0;k<4;k++){
      const y=yy[i]-17+k*11;g.line([742,y,850,y],P.lightCyan,1.5,a);
      g.dot(746+99*phase(b.frame,87),y,3.2,P.gold,a);
    }
    if(i===2)for(let k=0;k<4;k++)g.data([742+29*k,yy[i]-13,21,26],k===3?P.gold:P.blue,a*(k===3?.55+.45*phase(b.frame,84):.9));
  });
  // The class poll gives an upper bound, not a measured percentage. Fill the
  // interval up to an OPEN quarter mark; don't assign a made-up point estimate.
  g.line([1244,399,1302,399],P.lightCyan,2,survey,true);
  label(g,'GPU 编程课',1515,298,38,P.white,survey);
  label(g,'Prior GPU course',1515,350,28,P.lightCyan,survey);
  g.rect([1336,401,358,40],P.lightCyan,1.5,survey,true);
  const q=after(b,'quarter',32);
  if(q>0)g.data([1336,401,86*q,40],P.lightCyan,q);
  g.line([1425.5,392,1425.5,457],P.white,2,survey,false,false,true);
  label(g,'0',1336,481,23,P.gloss,survey);
  label(g,'100%',1694,481,23,P.gloss,survey);
  label(g,'< 25%',1515,545,50,P.lightCyan,q,'center','number');
  bracket(g,674,1220,645,P.gold,.60);
  label(g,'硬件心智模型 · Hardware mental model',947,701,30,P.lightCyan,foot*out);
  label(g,'Scaling  =  Model  ×  Silicon Utilization',947,797,49,P.white,after(b,'scaling',36)*out,'center','formula');
};

const left=283, right=1637, base=683, top=180;
const gx=(n:number)=>left+(right-left)*n/4096;
const gy=(v:number)=>base-(base-top)*v/290;
const inks=[P.blue,P.orange,P.green,P.coral,P.purple];
const nearest=(samples:Point[],n:number)=>samples.reduce((a,p)=>Math.abs(p[0]-n)<Math.abs(a[0]-n)?p:a);
const drops=[1280,1792,2560].map(n=>({
  n,hi:nearest(bands[4],n)[1],lo:nearest(bands[0].filter(([x])=>x>n),n+1)[1],
}));
const expectation: Point[]=Array.from({length:77},(_,i)=>{
  const q=i/76;return [gx(q*4096),gy(250*(1-Math.exp(-3.6*q*q)))];
});
function axes(g: Stage, x2=right, y1=top) {
  g.line([left,base,x2+43,base],P.axis,2.6,1,true,true);
  g.line([left,base,left,y1-18],P.axis,2.6,1,true,true);
}
export const mystery: Painter = (g,b) => {
  axes(g);
  label(g,'方阵乘法 · A100',left,92,43,P.white,1,'left');
  label(g,'吞吐 · TFLOP/s',left-34,133,27,P.lightCyan,1,'right');
  for(const v of [0,50,100,150,200,250]){
    const y=gy(v);g.line([left-9,y,left,y],P.axis,2);
    label(g,String(v),left-33,y,24,P.white,1,'right','number');
  }
  for(const n of [0,1024,2048,3072,4096]){
    const x=gx(n);g.line([x,base,x,base+10],P.axis,2);
    label(g,String(n),x,base+46,25,P.white,1,'center','number');
  }
  label(g,'矩阵维度 · N',right+18,788,30,P.white,1,'right');
  const pair=1-after(b,'intuition',32), size=between(b,'benchmark','throughput');
  // The opening question establishes what a point means before showing hundreds.
  if(pair>0) {
    const w=mix(94,167,size);
    for(const [i,x] of [655,1029].entries()){
      grid(g,[x-w/2,376-w/2,w,w],8,8,3,i===0?P.blue:P.purple,pair*.88);
      bracket(g,x-w/2,x+w/2,499,P.white,pair);
      label(g,'N',x,542,31,P.white,pair,'center','formula');
    }
    label(g,'×',842,376,54,P.white,pair,'center','formula');
  }
  const smooth=after(b,'intuition',160);
  const actual=after(b,'measured',115);
  const predA=smooth*(1-.87*actual);
  trace(g,expectation,smooth,P.lightCyan,predA,3.5,4,true);
  label(g,'直觉 · Smooth saturation',right-10,140,28,P.lightCyan,smooth*(1-actual),'right');
  label(g,'分层色带 · Stratified bands',right-10,123,32,P.white,after(b,'bands',22),'right');
  // Original sampled coordinates, not jitter drawn around a fitted curve.
  if(actual>0)bands.forEach((series,k)=>{
    for(const [n,v] of series){
      const a=ease((actual*1.08-n/4096)/.08);
      g.dot(gx(n),gy(v),k<2?3.3:3.8,inks[k],a*.95,true);
    }
  });
  const cliff=after(b,'cliffs',24), tag=after(b,'one',23);
  // The vertical spans connect measured bands. Only the lecture's named
  // adjacent pair (1792,1793) gets exact N labels.
  for(const [i,{n,hi,lo}] of drops.entries()){
    const a=cliff*(i===1?1:.40);
    trace(g,[[gx(n),gy(hi)-1],[gx(n),gy(lo)+2]],cliff,P.coral,a,2.8);
    g.dot(gx(n),gy(hi),5,P.coral,a);g.dot(gx(n),gy(lo),5,P.coral,a);
  }
  label(g,'1792 → 1793',gx(1792)-46,221,35,P.white,tag,'right','number');
  label(g,'断崖 · ΔN = +1',gx(1792)-46,274,30,P.coral,tag,'right','formula');
  g.path([[gx(1792)-6,275],[gx(1792),275],[gx(1792),gy(173)-23]],P.coral,1.6,tag,false,true);
  source(g,'Horace He  ·  GPU MODE  ·  JAX Scaling Book',right,847,after(b,'credit')*fadeEnd(b));
};

const hx=(y:number)=>mix(left,right,(y-1990)/35);
const hy=(v:number)=>mix(base,top, (Math.log10(v)-1)/7);
const clockPts=frequencyMHz.map(([y,v]):Point=>[hx(y),hy(v)]);
const countPts=transistorsK.map(([y,v]):Point=>[hx(y),hy(v)]);
function throughYear(g: Stage, pts: Point[], until: number, color: string, a: number) {
  const x=hx(until),out:Point[]=[];
  for(const [i,p] of pts.entries()){
    if(p[0]<=x) {out.push(p);g.dot(...p,4.4,color,a,true);}
    else {if(i>0){const [lx,ly]=pts[i-1];out.push([x,mix(ly,p[1],(x-lx)/(p[0]-lx))]);}break;}
  }
  g.path(out,color,4.3,a,true);
}
export const history: Painter = (g,b) => {
  axes(g);
  label(g,'单核时代 · Dennard scaling',left,96,41,P.white,1,'left');
  label(g,'log₁₀',left-31,135,26,P.gloss,1,'right','formula');
  for(const [p,s] of [[1,'10'],[3,'10³'],[5,'10⁵'],[7,'10⁷']] as const){
    const y=hy(10**p);g.line([left-8,y,left,y],P.axis,2);label(g,s,left-30,y,25,P.white,1,'right','number');
  }
  for(const yr of [1990,2000,2005,2010,2020,2025]){
    const x=hx(yr);g.line([x,base,x,base+8],P.axis,2);label(g,String(yr),x,730,25,yr===2005?P.orange:P.white);
  }
  const first=between(b,'nineties','dennard'), second=between(b,'mid2000s','count'),
    year=1993+12*first+17*second;
  const trans=mix(.23,1,after(b,'count',48));
  throughYear(g,countPts,year,P.purple,trans);
  throughYear(g,clockPts,year,P.cyan,1);
  const wall=after(b,'mid2000s',40), y=hy(4000);
  g.line([hx(2005),y,hx(2023),y],P.orange,2.6,wall,false,true,true);
  g.line([hx(2005),base-18,hx(2005),y+15],P.axis,1.7,wall,false,false,true);
  label(g,'功耗墙 · ≈ 4 GHz',hx(2023),y-42,29,P.orange,wall,'right');
  label(g,'Transistors (× 10³)',right,150,29,P.purple,trans,'right');
  label(g,'Clock (MHz)',right,hy(720),29,P.cyan,1,'right');
  // Hold the time axis fixed: shorter gate delays fit more clock edges into
  // the same observation window. Withdraw the inset before later years enter.
  const shrink=after(b,'dennard',26)*(1-after(b,'mid2000s',24));
  if(shrink>0){
    const u=between(b,'shrink','voltage'), start=1060, span=436,period=mix(103,52,u);
    const pts:Point[]=[[start,333]];
    for(let t=0;t<span;t+=period){
      const hi=t+period*.22,lo=t+period*.69;
      if(hi<span)pts.push([start+hi,333],[start+hi,290]);
      if(lo<span)pts.push([start+lo,290],[start+lo,333]);
    }
    pts.push([start+span,pts.at(-1)![1]]);
    label(g,'门延迟 · Gate delay',start,227,29,P.lightCyan,shrink,'left');
    g.path(pts,P.cyan,2.7,shrink,true);bracket(g,start,start+period,366,P.gold,shrink);
    label(g,'T',start+period/2,404,24,P.gold,shrink,'center','formula');
    label(g,'V ↓',start+span,397,29,P.white,after(b,'voltage')*shrink,'right','formula');
  }
  source(g,'K. Rupp et al. · Processor Trend Data',right,837,.82*fadeEnd(b));
};

const gens=[
  ['K20X',2012,3.94,'k20'],['M40',2015,6.84,'m40'],['P100',2016,21.20,'p100'],
  ['V100',2017,125,'volta'],['A100',2020,1248,'peak'],['H100',2022,4000,'climb'],
  ['B200',2024,9000,'narrow'],
] as const;
// Dally, Hot Chips 2023: best inference mode per generation, not fixed-precision
// training FLOP/s. The dashed last segment is separate: DGX B200, 72 sparse
// FP8 PFLOP/s divided by eight GPUs. https://www.nvidia.com/en-us/data-center/dgx-b200/
export const parallelism: Painter = (g,b) => {
  const chart=after(b,'dally',30,14), serial=1-after(b,'dally',20,-7);
  label(g,'单核主频 · Clock',242,142,41,P.cyan,serial,'left');
  const osc: Point[]=[];
  for(let i=0;i<10;i++){
    const x=260+79*i;osc.push([x,518],[x+20,518],[x+20,451],[x+56,451],[x+56,518],[x+78,518]);
  }
  g.path(osc,P.cyan,3,serial,true);
  packet(g,osc,phase(b.frame,235),P.lightCyan,serial,7);
  label(g,'≈ 4 GHz',677,353,54,P.white,serial,'center','number');
  bracket(g,596,675,565,P.cyan,serial);label(g,'T',635,610,27,P.cyan,serial,'center','formula');

  const rx=1246,rend=1668,ry=227,spacing=7.38;
  label(g,'横向并行',rx,128,42,P.white,1,'left');
  label(g,'Parallel execution',rx,183,28,P.green,1,'left');
  const open=between(b,'horizontal','together'), flow=phase(b.frame-b.row.cues.horizontal,94);
  for(let i=0;i<64;i++){
    const y=ry+i*spacing,on=ease((open*67-i)/3),a=.14+.86*on;
    g.line([rx,y,rend,y],i%8===0?P.lightCyan:P.green,i%8===0?1.8:1.2,a,false,true);
    if(on>0)g.dot(mix(rx+6,rend-6,flow),y,2.7,P.gold,on);
  }
  bracket(g,rx,rend,734,P.green,.78);
  label(g,'同一拍 · One clock tick',1457,789,30,P.lightCyan,after(b,'together'));

  if(chart>0){
    const x0=293,x1=1096,y0=693,y1=189;
    const x=(yr:number)=>mix(x0+23,x1-23,(yr-2012)/12);
    const y=(v:number)=>mix(y0,y1,Math.log10(v)/4.1);
    label(g,'单卡推理峰值 · Peak TOP/s',248,118,37,P.white,chart,'left');
    g.line([x0,y0,x1+28,y0],P.axis,2,chart,true,true);
    g.line([x0,y0,x0,y1-28],P.axis,2,chart,true,true);
    for(const [v,t] of [[1,'1'],[10,'10'],[100,'10²'],[1000,'10³'],[10000,'10⁴']] as const){
      g.line([x0-8,y(v),x0,y(v)],P.axis,2,chart);label(g,t,x0-30,y(v),24,P.white,chart,'right');
    }
    gens.forEach(([name,yr,v,cue],i)=>{
      const on=after(b,cue,25),color=name==='V100'?P.green:P.gold;
      if(i>0)trace(g,[[x(gens[i-1][1]),y(gens[i-1][2])],[x(yr),y(v)]],on,P.gold,chart,3.7,0,i===6);
      g.dot(x(yr),y(v),i===3?8:5.8,color,on*chart,true);
      if(i===3){
        label(g,'2017 · V100',x(yr)-136,y(v)-109,33,P.green,on*chart);
        label(g,'Tensor Cores',x(yr)-136,y(v)-61,27,P.white,after(b,'tensor')*chart);
        g.path([[x(yr)-40,y(v)-67],[x(yr),y(v)-67],[x(yr),y(v)-26]],P.green,1.6,on*chart,false,true);
      }else{
        const dx=[44,-28,-36,0,-20,-33,28][i],dy=[-53,48,-46,0,-46,-47,43][i];
        label(g,name,x(yr)+dx,y(v)+dy,27,color,on*chart);
      }
    });
    for(const yr of [2012,2017,2024]){
      g.line([x(yr),y0,x(yr),y0+8],P.axis,2,chart);
      label(g,String(yr),x(yr),737,24,yr===2017?P.green:P.white,chart);
    }
    label(g,'FP32  →  FP16  →  INT8 / FP8',x0,799,29,P.lightCyan,after(b,'tensor'),'left','formula');
    source(g,'B. Dally · Hot Chips 2023   /   NVIDIA B200',1104,851,chart*fadeEnd(b));
  }
};
