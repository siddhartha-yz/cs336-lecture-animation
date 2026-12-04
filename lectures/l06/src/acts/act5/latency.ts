import {P,on,between,mix,ease,line,span,term,label,code,dot,diamond,matrix,type Ink,type Painter,type Stage} from './instruments';
import type {Mark} from '../../stage';

// A100 measurements use one ruler. B200 is a single separate live observation.
const runs=[
  {name:'manual_gelu',ms:8.1,ink:P.coral,cue:'manual'},
  {name:'cuda_gelu',ms:1.8,ink:P.orange,cue:'cuda'},
  {name:'triton_gelu',ms:1.4,ink:P.lightCyan,cue:'triton'},
  {name:'compiled_gelu',ms:1.2,ink:P.gold,cue:'compiled'},
  {name:'pytorch_gelu',ms:1.1,ink:P.green,cue:'native'},
] as const;
const fused=runs.slice(1);
const benchOrigin=492,benchPx=127,benchRows=[233,369,475,581,687];
const bytes=16384**2*4, gb=bytes/1e9, traffic=2*gb, bandwidth=1.9;
const floorMs=traffic/bandwidth; // GB / (TB/s) is ms; compare all timings at one decimal.
const val=(n:number)=>n.toFixed(1);
function tick(g:Stage,x:number,y:number,s:string,a=1) {
  line(g,x,y,x,y+9,P.axis,a);label(g,s,x,y+43,26,P.white,a,'center','number');
}

export const benchmark:Painter=(g,b)=>{
  const origin=benchOrigin,x=(ms:number)=>origin+benchPx*ms;
  const axis=752,carry=new Set<Mark>();
  term(g,'核函数耗时 · A100',151,111,42);
  code(g,'16,384 × 16,384   FP32',1748,114,32,P.lightCyan,.2+.8*on(b,'shape'),'right');
  line(g,origin,axis,1595,axis,P.axis,1,2,true);
  for(const ms of [0,2,4,6,8])tick(g,x(ms),axis,String(ms));
  label(g,'ms',1653,axis,29,P.white,1,'center','number');
  const gains=on(b,'gains');
  label(g,'Speedup',1734,177,27,P.white,gains,'center');
  // Before there are times to plot, show the common input rather than five empty tracks.
  const operand=1-on(b,'unfused',32),side=227,mx=1114,my=353;
  matrix(g,mx,my,side,P.cyan,operand,8);
  const scan=between(b,'shape','unfused');
  g.rect([mx,my+(side-side/8)*scan,side,side/8],P.gold,3,operand*on(b,'shape'),true);
  span(g,mx,mx+side,my+side+24,P.lightCyan,operand,8);
  label(g,'16,384',mx+side/2,my+side+62,29,P.lightCyan,operand,'center','number');
  runs.forEach((r,i)=>{
    const y=benchRows[i],readout=on(b,r.cue,16);
    const prep=['unfused','cudaName','tritonName','','nativeName'][i];
    const fill=prep?between(b,prep,r.cue):readout;
    const v=.22+.78*Math.max(on(b,'lineup'),fill);
    code(g,r.name,156,y,31,P.white,v);
    const ready=on(b,i?'fused':'unfused');
    g.data([origin-29,y-15,8,30],r.ink,.25+.75*ready);
    if(fill>0){
      g.data([origin,y-18,(x(r.ms)-origin)*fill,36],r.ink);
      if(i && b.remaining<=22)carry.add(g.items[g.items.length-1]);
    }
    // Fixed readout is separated from the moving tip even during the reveal.
    label(g,val(r.ms),x(r.ms)+27,y,37,r.ink,readout,'left','number');
    if(i)label(g,(runs[0].ms/r.ms).toFixed(1)+'×',1734,y,32,r.ink,gains,'center','number');
  });
  const a=on(b,'b200');
  diamond(g,x(3.75),291,8,P.coral,a);
  label(g,'B200 · 3.75 ms',x(3.75)+30,292,26,P.coral,a);
  if(b.remaining<=22){
    const out=ease((b.remaining-1)/21);
    for(const m of g.items)if(!carry.has(m))m.a*=out;
  }
};

export const roofline:Painter=(g,b)=>{
  // Keep all four surviving rectangles at their original coordinates through
  // the dissolve, then widen their millisecond scale on the word "fused".
  const zoom=ease((b.frame-26)/(b.row.cues.cluster-26)),carry=new Set<Mark>();
  const start=mix(benchOrigin,395,zoom),px=mix(benchPx,252,zoom),pos=(ms:number)=>start+px*ms;
  term(g,'带宽地板 · A100',152,109,42);
  const floor=on(b,'floor',58),roof=on(b,'roof',45);
  const ys=[286,386,486,586],axis=mix(752,694,zoom);
  // A detail of the same four endpoints. The lower bound is rounded to
  // one decimal, just like the measured bars (the unrounded estimate is 1.13).
  for(const [i,r] of fused.entries()){
    const y=mix(benchRows[i+1],ys[i],zoom),height=mix(36,24,zoom);
    code(g,r.name,150,y,26);
    g.data([start,y-height/2,px*r.ms,height],r.ink);
    if(b.frame<42)carry.add(g.items[g.items.length-1]);
    label(g,val(r.ms),pos(r.ms)+24,y,28,r.ink,1,'left','number');
  }
  line(g,start,axis,pos(2.1),axis,P.axis,1,2,true);
  for(const t of [0,1,2])tick(g,pos(t),axis,String(t));
  label(g,'ms',pos(2.1)+39,axis,25);
  // The fence appears in the empty intervals, never through a latency value.
  const wall=pos(Number(floorMs.toFixed(1)));
  const bands=[[214,258],[314,358],[414,458],[514,558],[614,665]];
  for(const [y,Y] of bands){
    const tip=mix(214,665,floor);
    if(tip>y)line(g,wall,y,wall,Math.min(Y,tip),P.gold,1,3,false,true);
  }
  label(g,'≈ '+val(floorMs)+' ms',wall,177,34,P.gold,floor,'center','number');
  const lx=1062,rx=1742,cx=(lx+rx)/2;
  term(g,'最低流量 · FP32',lx,188,32);
  label(g,'16,384² × 4 B',cx,267,48,P.white,.24+.76*on(b,'tensor'),'center','formula');
  const one=on(b,'bytes'),load=on(b,'read'),store=on(b,'write'),both=on(b,'traffic');
  const amount=gb.toFixed(3)+' GB';
  for(const [j,c] of ([P.cyan,P.green] as Ink[]).entries()){
    const xx=lx+j*360;
    label(g,j?'Write y':'Read x',xx+150,354,30,c,j?store:one,'center');
    g.data([xx,394,300,35],c,j?store:one);
    label(g,amount,xx+150,474,35,P.white,j?store:one,'center','number');
  }
  if(load>0 && load<1)dot(g,lx+300*load,410,6,P.white);
  span(g,lx,lx+660,531,P.gold,both,17);
  label(g,traffic.toFixed(2)+' GB',cx,587,45,P.gold,both,'center','number');
  const div=on(b,'divide'),bw=on(b,'bandwidth',16),lim=on(b,'limit');
  line(g,cx-125,627,cx+125,627,P.white,div,2);
  label(g,'≈ '+bandwidth.toFixed(1)+' TB/s',cx,675,37,P.lightCyan,bw,'center','number');
  label(g,'≈ '+val(floorMs)+' ms',cx,776,59,P.gold,lim,'center','number');
  // The answer is a position on the *same* measured ruler.
  const settle=on(b,'ceiling',28);
  if(settle>0)diamond(g,wall,axis,9,P.gold,settle);
  dot(g,wall,665,6,P.gold,roof);
  if(b.frame<42)for(const m of g.items)if(!carry.has(m))m.a*=ease((b.frame-11)/31);
};

export const details:Painter=(g,b)=>{
  const zoom=between(b,'gap','native')*(1-between(b,'context','fusion'));
  const lo=mix(0,1.0,zoom),hi=mix(8.5,1.92,zoom);
  const start=459,end=1695,x=(ms:number)=>start+(end-start)*(ms-lo)/(hi-lo);
  term(g,'融合后的间距 · A100',153,97,38);
  label(g,'ms',1759,427,27,P.white,1,'center');
  const ys=[165,218,271,324,377],axis=427;
  for(const [i,r] of runs.entries()){
    const a=i===0?1-zoom:1,y=ys[i];
    code(g,r.name,150,y,26,r.ink,a);
    if(a<=0 || x(r.ms)>end+1)continue;
    line(g,start,y,x(r.ms)-8,y,r.ink,a*.65,1.5);
    dot(g,x(r.ms),y,7,r.ink,a);
    label(g,val(r.ms),x(r.ms)+23,y,26,r.ink,a,'left','number');
    if(i){
      const next=['','factors','cuda','triton','compiled'][i];
      diamond(g,x(r.ms),y,12,r.ink,on(b,r.cue,13)*(1-on(b,next,12)));
    }
  }
  line(g,start,axis,end+6,axis,P.axis,1,2,true);
  // Crossfade only the two actual tick families as the observed interval opens.
  for(const [set,opacity] of [[[0,2,4,6,8],1-zoom],[[1.1,1.4,1.8],zoom]] as [number[],number][]){
    for(const t of set)if(x(t)>=start && x(t)<=end)tick(g,x(t),axis,String(t),opacity);
  }
  const ar=on(b,'arithmetic'),va=on(b,'vector'),hw=on(b,'architecture');
  const a=.2+.8*ar,v=.2+.8*va,h=.2+.8*hw;
  // Three details are actual instructions, memory accesses and tuning choices, not prose panels.
  term(g,'指令 · tanh',160,548,31,a);
  code(g,'e = tl.exp(2 * a)',161,616,27,P.white,.2+.8*on(b,'exp'));
  label(g,'e − 1',298,675,29,P.lightCyan,a,'center','formula');
  line(g,247,701,349,701,P.lightCyan,a);
  label(g,'e + 1',298,732,29,P.lightCyan,a,'center','formula');
  code(g,'tanh.approx.f32',161,810,29,P.gold,on(b,'approx'));

  term(g,'加载 · float4',687,548,31,v);
  const xs=[930,982,1034,1086];
  code(g,'float',686,638,27,P.white,v);
  code(g,'float4',686,754,27,P.white,v);
  for(const xx of xs){
    line(g,xx,595,xx,618,P.orange,v,2,true);
    g.data([xx-20,637-12,40,25],P.orange,v);
    g.data([xx-20,754-12,40,25],P.lightCyan,v);
  }
  span(g,910,1106,715,P.lightCyan,v);
  line(g,1008,679,1008,702,P.lightCyan,v,2,true);

  term(g,'调优 · Heuristics',1260,548,31,h);
  code(g,'A100',1262,643,34,P.white,.2+.8*on(b,'a100'));
  code(g,'B200',1262,747,34,P.white,.2+.8*on(b,'b200'));
  line(g,1376,643,1442,643,P.purple,h,2,true);
  line(g,1376,747,1442,747,P.purple,h,2,true);
  // Both devices make these choices; no fabricated winning configurations or clocks.
  g.path([[1461,643],[1475,643],[1475,747],[1461,747]],P.purple,2,h,true);
  code(g,'BLOCK_SIZE',1510,662,24,P.purple,h);
  code(g,'num_warps',1510,729,24,P.purple,h);
};
