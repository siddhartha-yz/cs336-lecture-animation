import {P, type Pt, type Painter, between, clamp, ease, label, line,
  mix, ramp, section, term, traveller, wire} from './ink';

// SXM boards, dense FP16 Tensor TFLOP/s, HBM GB/s, aggregate two-way NVLink GB/s.
// NVIDIA Tesla V100 datasheet / A100 80 GB datasheet / Hopper architecture whitepaper.
// Divide each series by ITS OWN V100 value before taking logs (never plot unlike units on one axis).
const generations = ['V100', 'A100', 'H100'];
const series = [
  {name:'FP16 FLOP/s',    v:[125,312,989.5], c:P.white, cue:'compute'},
  {name:'HBM GB/s',           v:[900,2039,3350], c:P.green, cue:'hbm'},
  {name:'NVLink GB/s',        v:[300,600,900],   c:P.cyan,  cue:'link'},
];
const gx = [330, 868, 1390], gy = (ratio:number) => 714-157*Math.log2(ratio);
const curve = (s: typeof series[number]) => s.v.map((v,i):Pt => [gx[i],gy(v/s.v[0])]);
function at(points: Pt[], t:number): Pt {
  const f = clamp(t)*(points.length-1), i=Math.min(points.length-2, Math.floor(f));
  return [mix(points[i][0],points[i+1][0],f-i),mix(points[i][1],points[i+1][1],f-i)];
}
function traced(p:Pt[], t:number) {return [...p.slice(0,1+Math.floor(clamp(t)*(p.length-1))),at(p,t)];}

export const wall: Painter = (g,b) => {
  const readoutRight = 1760;
  term(g,b,'算存剪刀差 · Compute vs. bandwidth',214,110);
  label(g,'SXM  ·  dense FP16   /   V100 = 1×',readoutRight,117,29,P.lightCyan,1,'right','formula');
  line(g,270,741,270,190,P.axis,2,1,true);
  line(g,270,741,1454,741,P.axis,2,1,true);
  for (const k of [1,2,4,8]) {
    const y=gy(k);
    line(g,259,y,272,y,P.axis,2); label(g,k+'×',235,y,29,P.white,1,'right','number');
  }
  generations.forEach((name,i)=>{
    line(g,gx[i],742,gx[i],753,P.axis);
    label(g,name,gx[i],795,33);
  });
  const curves=series.map(curve);
  // The vertical size of the coral aperture is log(compute gain / HBM gain).
  const shade=ramp(b,'link',120), sweep=ease(between(b,'today','gap'));
  if (shade>0) {
    const t=mix(.06,1,sweep), upper=traced(curves[0],t), lower=traced(curves[1],t);
    section(g,[...upper,...lower.reverse()],P.coral,.32*shade);
  }
  series.forEach((s,i)=>{
    const pts=curves[i], t=ramp(b,s.cue,110);
    wire(g,pts,s.c,.18,2);
    wire(g,traced(pts,t),s.c,1,4.5);
    for(let j=0;j<3;j++) g.dot(...pts[j],5.5,s.c,t>=j/2?1:.18,true);
    const y=pts[2][1];
    label(g,s.name,1440,y-4,34,s.c,.18+.82*t,'left');
    label(g,(s.v[2]/s.v[0]).toFixed(1)+'×',readoutRight,y-4,31,s.c,t,'right','number');
  });
  const conclusion=ramp(b,'memory',26);
  const gain=(series[0].v[2]/series[0].v[0])/(series[1].v[2]/series[1].v[0]);
  label(g,'算存比 · FLOP/byte',381,250,32,P.white,conclusion,'left');
  label(g,'1.0×  →  '+gain.toFixed(1)+'×',381,313,42,P.coral,conclusion,'left','number');
  const focus=ramp(b,'past',40);
  const hi=at(curves[0],sweep),lo=at(curves[1],sweep);
  if(focus) {
    line(g,hi[0],hi[1],lo[0],lo[1],P.coral,3,focus);
    for(const pt of [hi,lo]) {g.dot(...pt,8,P.gold,focus,true);g.dot(...pt,3,P.bg,focus);}
  }
};

export const disaggregate: Painter = (g,b) => {
  term(g,b,'推理分离 · Disaggregated inference',208,105);
  const split=ramp(b,'split',62), pre=ramp(b,'prefill',32), dec=ramp(b,'decode',32);
  const layer=ramp(b,'model',42), a=1-.72*layer;
  const arrivals=1+3*between(b,'request','split');
  label(g,'提示词 · Prompt',192,354,37,P.white,a,'left');
  for(let i=0;i<4;i++){
    const x=191+78*i,on=clamp(arrivals-i);
    g.glass([x,396,72,68],P.lightCyan,(.18+.82*on)*a);
    label(g,'x'+['₀','₁','₂','₃'][i],x+36,430,28,P.white,on*a);
  }
  const forkY=430, targetY=(top:boolean)=>top?276:593;
  const branch=(top:boolean):Pt[]=>[[518,forkY],[569,forkY],[643,targetY(top)],[699,targetY(top)]];
  for(const top of [true,false]){
    const col=top?P.gold:P.lightCyan,pts=branch(top);
    wire(g,pts,col,(.35+.65*split)*a,3);
    traveller(g,pts,top?ramp(b,'prefill',82):ramp(b,'decode',82),P.white,a,7);
  }
  const hi=(.30+.7*pre)*a,lo=(.30+.7*dec)*a;
  label(g,'预填充 · Prefill',735,186,38,P.gold,hi,'left');
  // One result row per prompt position; prefill processes them together.
  for(let r=0;r<4;r++) for(let c=0;c<6;c++){
    const k=clamp(ramp(b,'product',74)*5-r);
    g.data([735+27*c,228+27*r,22,22],P.gold,(.30+.70*k)*hi);
  }
  label(g,'Dense MatMul',956,250,36,P.white,hi,'left');
  label(g,'Compute pool',956,309,29,P.gold,hi,'left');
  label(g,'解码 · Decode',735,503,38,P.lightCyan,lo,'left');
  const grow=ease(between(b,'decode','reads'))*5;
  for(let i=0;i<6;i++){
    const x=735+32*i;
    g.rect([x,565,26,54],P.cyan,1.6,lo,true);
    g.data([x,565,26,54],i===5?P.gold:P.cyan,clamp(grow+1-i)*lo);
  }
  label(g,'1 token / step',971,570,34,P.white,lo,'left');
  label(g,'Bandwidth pool',971,627,29,P.lightCyan,lo,'left');
  // KV produced by prefill is carried to decode; these are not independent prompts.
  const kv:Pt[]=[[1216,265],[1494,265],[1494,588],[1248,588]];
  wire(g,kv,P.purple,split*a,3);
  line(g,1274,588,1248,588,P.purple,3,split*a,true);
  traveller(g,kv,ease(between(b,'product','decode')),P.gold,hi,7);
  label(g,'KV cache',1532,424,31,P.purple,split*a,'left');
  // In the finer split the two physical engines hold different parts of ONE layer.
  const att=ramp(b,'attention',24),mlp=ramp(b,'mlp',24);
  label(g,'Step-1',197,721,42,P.white,layer,'left');
  label(g,'Layer split',197,782,30,P.purple,layer,'left');
  const boxes=[[484,'Attention',att],[1206,'MLP',mlp]] as const;
  for(const [x,name,focus] of boxes){
    g.glass([x,695,333,118],P.purple,layer*(.35+.65*focus));
    label(g,name,x+217,754,38,P.white,layer*(.42+.58*focus));
    if(name==='Attention'){
      for(let r=0;r<4;r++)for(let c=0;c<=r;c++)g.data([x+28+c*18,722+r*18,13,13],P.purple,layer*focus);
    }else {
      for(let col=0;col<3;col++){
        const h=col===1?62:33;
        g.data([x+30+col*26,754-h/2,16,h],P.purple,layer*focus);
      }
    }
  }
  label(g,'activations',1008,681,27,P.lightCyan,mlp);
  line(g,842,730,1180,730,P.purple,2.8,layer,true);
  line(g,1180,773,842,773,P.lightCyan,2.8,layer,true);
  traveller(g,[[842,730],[1180,730]],ease(between(b,'attention','mlp')),P.white,layer,6);
};

const roofX=(i:number)=>316+244*Math.log2(i/8), roofY=(p:number)=>733-114*Math.log2(p/16);
export const roofline: Painter = (g,b) => {
  const bw=2.039, peak=312, knee=peak/bw;
  const x0=roofX(8), xk=roofX(knee), end=roofX(512), yp=roofY(peak);
  term(g,b,'屋顶线 · Roofline',217,107,48);
  label(g,'A100 SXM 80 GB   /   BF16',1696,114,31,P.lightCyan,1,'right');
  label(g,'TFLOP/s',212,199,26,P.white,1,'right');
  line(g,x0-22,748,x0-22,182,P.axis,2,1,true);
  line(g,x0-22,748,end+34,748,P.axis,2,1,true);
  for(const i of [8,32,128,512]){
    const x=roofX(i);line(g,x,748,x,758,P.axis);label(g,String(i),x,793,28);
  }
  for(const p of [16,64,256]){
    const y=roofY(p);line(g,x0-32,y,x0-22,y,P.axis); label(g,String(p),x0-58,y,27,P.white,1,'right');
  }
  label(g,'操作强度 · FLOP/byte',1000,851,33);
  wire(g,[[x0,roofY(8*bw)],[xk,yp]],P.coral,1,5);
  line(g,xk,yp,end,yp,P.green,5);
  const slope=ramp(b,'slope'),flat=ramp(b,'flat');
  label(g,'带宽上限 · Memory bound',468,296,33,P.coral,.2+.8*slope,'left');
  g.tex('P = B \\times I',468,351,31,'formula',{color:P.white,a:slope,align:'left',write:slope});
  label(g,'算力上限 · Compute bound',end,yp-55,34,P.green,.2+.8*flat,'right');
  label(g,'312 TFLOP/s',end,yp+58,31,P.green,flat,'right','number');
  const t=ease(between(b,'intensity','ridge')),u=ease(between(b,'ridge','peak'));
  const i=16*Math.pow(knee/16,t)*Math.pow(384/knee,u), x=roofX(i),y=roofY(Math.min(peak,bw*i));
  line(g,x,738,x,719,P.gold,3);
  g.dot(x,y,12,P.gold,1,true);g.dot(x,y,6,P.bg);
  const k=ramp(b,'ridge');
  line(g,xk,yp+38,xk,yp+95,P.white,1.7,k);
  g.tex('I^* \\approx 153\\;\\text{FLOP/B}',xk-8,yp+140,28,'formula',{color:P.white,a:k});
  label(g,'I = '+Math.round(i)+' FLOP/B',1742,620,36,P.gold,1,'right','formula');
};

const tiers=[
  {name:'Registers',col:P.gold,top:340,btm:469,capacity:'256 KB / SM',lat:'≈ 1 cycle',rate:'',touch:'registers',size:'regSize',delay:'regLatency'},
  {name:'Shared SRAM / L1',col:P.purple,top:489,btm:618,capacity:'192–256 KB / SM',lat:'≈ 20–30 cycles',rate:'> 20 TB/s',touch:'shared',size:'sharedSize',delay:'sharedLatency'},
  {name:'L2 cache',col:P.cyan,top:638,btm:767,capacity:'40–50 MB',lat:'≈ 200 cycles',rate:'',touch:'l2',size:'l2',delay:'l2'},
  {name:'Off-chip HBM',col:P.blue,top:787,btm:916,capacity:'80–141 GB',lat:'',rate:'2–4.8 TB/s',touch:'hbm',size:'hbm',delay:'hbmBW'},
];
export const pyramid: Painter = (g,b) => {
  term(g,b,'存储金字塔 · Memory hierarchy',217,105);
  label(g,'A100  /  H100  /  H200',1708,113,29,P.lightCyan,1,'right');
  label(g,'容量 · Capacity',1165,191,28,P.white,1,'left');
  label(g,'Latency / BW',1470,191,28,P.white,1,'left');
  const cx=644;
  tiers.forEach((d,i)=>{
    const y=235+i*127,h=108,on=ramp(b,d.touch,30);
    const next=i===3?0:ramp(b,tiers[i+1].touch,30);
    const light=.19+.81*on*(1-next)+.37*ramp(b,'hbmBW',32)*next;
    const top=d.top+52,base=d.btm+52;
    const pts:Pt[]=[[cx-top/2,y],[cx+top/2,y],[cx+base/2,y+h],[cx-base/2,y+h]];
    section(g,pts,d.col,.38*light,light);
    label(g,d.name,cx,y+h/2,40,P.white,.29+.71*light);
    const as=ramp(b,d.size,24);
    label(g,d.capacity,1165,y+h/2,34,P.white,as,'left','number');
    const ap=ramp(b,d.delay,22),two=Boolean(d.lat&&d.rate);
    if(d.lat) label(g,d.lat,1470,y+h/2-(two?24:0),31,d.col,ap,'left','number');
    if(d.rate) label(g,d.rate,1470,y+h/2+(two?24:0),31,d.col,i===1?ramp(b,'sramBW'):ap,'left','number');
  });
  const last=ramp(b,'hbmBW');
  wire(g,[[1730,440],[1770,440],[1770,670],[1730,670]],P.coral,last,3);
  label(g,'A100  ·  BW(SRAM) / BW(HBM) ≈ 10',1709,778,31,P.coral,last,'right','formula');
  label(g,'NVIDIA · Ampere & Hopper',1712,840,23,P.white,.85,'right','source');
};
