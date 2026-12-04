import {Clock, Stage, P, axes, cite, contact, curve, ease, legend, mix, on,
  point, travel, type, until, type Box, type Point} from './canvas';

// Porian et al., Fig. 1 and Table 1, RefinedWeb. The publication reports all four
// extrapolated sizes at the SAME Chinchilla budget. This preserves the intercepts as well as the slopes.
const chinCompute = Math.log10(5.88e23);
const recipes = [
  [0.835, 3e12], [0.706, 787e9], [0.602, 292e9], [0.497, 77e9],
] as const;
const colors = [P.coral, P.cyan, P.purple, P.gold];
function frontier(i: number, c: number) {
  const [a, n] = recipes[i];
  return Math.log10(n) + (c - chinCompute) * a;
}
const chin = (c: number) => (c - Math.log10(120)) / 2;
// Centers of the actual circle marks from Fig. 1a, not samples of the regression.
// Registration: 10¹⁷ and 10¹⁹ FLOPs at x=114,214; 10⁶ and 10⁷ parameters at y=214,149.
const replica = [[69,208],[84,193],[99,177],[114,161],[129,144],[144,128],
  [159,107],[174,96],[189,75],[204,63],[219,47]].map(([x,y]) =>
  [17+(x-114)/50, 6+(214-y)/65] as Point);

function key(g: Stage, x: number, y: number, name: string, color: string, a: number, dashed = false) {
  g.line([x,y,x+42,y],color,3.2,a,false,true,dashed);
  type(g,name,x+69,y,27,a,'left');
}

export function rebuild(g: Stage, b: Clock) {
  const graph: Box = [244,239,852,488];
  const at = (c: number, n: number): Point => [263+(c-16.00)/3.35*798, 709-(n-5.77)/3.26*449];
  axes(g,graph);
  type(g,'log N*',244,187,34,1,'left');
  type(g,'log Compute C',1163,757,27,1,'left');
  const lo=16.02, hi=19.32;
  const kaplan=(c:number)=>frontier(0,17.6)+.73*(c-17.6);
  for(const [c,name] of [[16.5,''],[17,'10¹⁷'],[17.5,''],[18,'10¹⁸'],[18.5,''],[19,'10¹⁹']] as const){
    const [x]=at(c,7);
    g.line([x,727,x,735],P.axis,1.5);
    if(name)type(g,name,x,776,22,1,'center','number');
  }
  const red = on(b,'kaplan'), green = on(b,'chinchilla');
  curve(g,u=>{const c=mix(lo,hi,u);return at(c,kaplan(c));},
    P.coral,.82*red,red,true,3.5);
  curve(g,u=>{const c=mix(lo,hi,u);return at(c,chin(c));},P.green,(.80+.20*on(b,'destination'))*green,green,true,3.5);
  key(g,1182,209,'Kaplan  (0.73)',P.coral,red,true);
  key(g,1182,264,'Chinchilla  (0.50)',P.green,green,true);
  for (const [i, [c,n]] of replica.entries()) {
    const [x,y] = at(c,n), a = ease((travel(b,'replica','settings')*1.32-i*.031)/.24);
    point(g,x,y-20*(1-a),8.5,P.orange,a);
  }
  const fit=on(b,'trend',60);
  curve(g,u=>{const c=mix(replica[0][0],replica[replica.length-1][0],u);return at(c,frontier(0,c));},
    P.orange,.72*fit,fit,false,2);
  const compare = on(b,'opposites') * until(b,'first',40);
  const c = 16.43 + .66*travel(b,'opposites','practice') + 1.83*travel(b,'why','authors'), [x,y] = at(c,chin(c));
  const [,other] = at(c,kaplan(c));
  g.line([x,y,x,other],P.gold,2.4,compare,false,true);
  for (const yy of [y,other]) g.line([x-10,yy,x+10,yy],P.gold,2.4,compare);
  const controls = ['Last-Layer Cost','Warmup Length','Optimizer & Batch'];
  controls.forEach((name,i)=>{
    const y=376+i*122, a=on(b,'control',38);
    const live=ease((travel(b,'change','march')*1.25-i*.16)/.8);
    g.rect([1190,y-39,495,78],colors[i+1],2,.62+.38*a,true);
    g.glass([1190,y-39,495,78],colors[i+1],.43+.57*a);
    contact(g,1212,y+4,63,0,colors[i+1],.78+.22*live);
    type(g,['I','II','III'][i]+'   '+name,1311,y,30,.90+.10*a,'left');
  });
  type(g,'N* ∝ Cᵃ',245,117,46,on(b,'open'),'left');
  cite(g,'Porian, Carmon et al., 2024',on(b,'authors'));
  legend(g,b,[['open','先复现 Kaplan 趋势 · Reproduce Kaplan First'],
    ['control','逐项消融排查分歧 · Controlled Ablation'],['change','三步拉向 Chinchilla · 3 Steps to Chinchilla']]);
}

// The two diagnostic shots keep these axes in register. A dot on the horizontal
// cost ruler measures one fixed architecture; the frontier is refitted across all sizes.
function diagnostic(g: Stage, b: Clock, base: number, step: number) {
  const x=1310, y=264, w=364, h=236;
  axes(g,[x,y,w,h]);
  type(g,'log N*',x,217,27,1,'left');
  type(g,'log C',x+w,535,25,1,'right');
  const plot=(u:number,n:number):Point => [x+9+(w-20)*u, y+h-9-(n-5.95)/5.65*(h-22)];
  const minC=16.5,maxC=22.35,c=(u:number)=>mix(minC,maxC,u);
  curve(g,u=>plot(u,chin(c(u))),P.green,.86,1,true,2.2);
  curve(g,u=>plot(u,frontier(base,c(u))),colors[base],mix(.86,.30,step),1,true,2.7);
  curve(g,u=>plot(u,mix(frontier(base,c(u)),frontier(base+1,c(u)),step)),
    colors[base+1],step,1,false,3.6);
  if(base===0){
    // Three Table 2 architectures at the same published warmup-token budget (§3.1).
    // Reprice the output projection without moving the architectures vertically.
    const tokens=3000*2**19, slide=travel(b,'add','allocation'), lit=on(b,'small');
    for(const [body,whole] of [[4.301,15.60],[7.963,22.49],[17.69,37.06]]){
      const a=Math.log10(6*tokens*body*1e6), z=Math.log10(6*tokens*whole*1e6);
      const u=(mix(a,z,slide)-minC)/(maxC-minC), n=Math.log10(whole*1e6);
      const [px,py]=plot(u,n), [start]=plot((a-minC)/(maxC-minC),n);
      g.line([start,py,px,py],P.cyan,1.8,lit*slide,false,true);
      point(g,px,py,4.8,P.cyan,lit);
    }
  }
  const label=base===0?'I   Last-Layer Cost':'II   Warmup Length';
  const latch=base===0?on(b,'add'):on(b,'scale');
  contact(g,1313,630,80,latch,colors[base+1]);
  type(g,label,1419,630,25,1,'left');
}

function brackets(g: Stage, [x,y,w,h]: Box, a: number, color: string) {
  g.path([[x+12,y],[x,y],[x,y+h],[x+12,y+h]],color,2.6,a,true);
  g.path([[x+w-12,y],[x+w,y],[x+w,y+h],[x+w-12,y+h]],color,2.6,a,true);
}

export function projection(g: Stage, b: Clock) {
  const lookup=on(b,'lookup'), output=on(b,'multiply'), restored=on(b,'add',52);
  const scan=travel(b,'multiply','heavy');
  const input:Box=[244,278,323,358], out:Box=[717,327,472,254];
  brackets(g,input,1,P.cyan); brackets(g,out,1,P.gold);
  type(g,'Input Embedding Table',406,216,33);
  type(g,'Output Unembedding Matrix',954,262,31,.76+.24*on(b,'output'));
  type(g,'V × d',406,691,30); type(g,'d × V',954,640,30);
  for(let r=0;r<8;r++) for(let c=0;c<5;c++){
    const light=r===3 ? .36+.54*lookup : mix(.36,.18,lookup);
    g.data([input[0]+20+c*57,input[1]+13+r*42,46,32],P.cyan,light);
  }
  for(let r=0;r<5;r++) for(let c=0;c<8;c++){
    const lit=ease((scan*1.22-c/8)/.22), flash=Math.exp(-((scan*9.2-c-.4)**2)/.9);
    g.data([out[0]+19+c*55,out[1]+17+r*45,43,32],P.gold,
      .31+output*((.33+.10*on(b,'all'))*lit+.16*flash));
  }
  const lookupY=input[1]+13+3*42+16;
  g.line([179,lookupY,221,lookupY],P.cyan,3,on(b,'token'),true,true);
  type(g,'Lookup · O(1) row',407,746,28,on(b,'cheap'));
  type(g,'MatMul · O(d·V)',954,700,31,on(b,'heavy'));
  const tie=on(b,'tied');
  g.path([[590,302],[616,302],[616,177],[678,177],[678,282],[695,282]],P.lightCyan,2,tie*(.6+.4*on(b,'weights')),true,true);
  type(g,'Tied Shapes ≠ Equal FLOPs',643,123,40,tie);
  const old=on(b,'layer'), omitted=on(b,'omit')*(1-restored);
  type(g,'6ND',634,438,30,old*until(b,'multiply'));
  contact(g,590,490,105,restored,P.gold,output);
  type(g,'− head',640,545,24,omitted);
  diagnostic(g,b,0,on(b,'shift',54));
  const shift=travel(b,'add','allocation'), move=on(b,'small');
  g.line([1322,733,1658,733],P.cyan,2,.57+.43*move,true,true);
  point(g,mix(1380,1490,shift),733,8,P.cyan,move);
  type(g,'C  +  6D·dV',1490,771,26,move);
  legend(g,b,[['open','查表与投影开销悬殊 · Lookup vs Full MatMul'],
    ['tied','形状对偶算力不等 · Same Shape ≠ Same FLOPs'],
    ['add','补回末层移动斜率 · Step One Shifts Slope']]);
}

function schedule(g: Stage, y: number, warm: number, a: number, ink: string,
    effective: number, progress: number) {
  const x=240,w=912,h=100, corner=x+w*warm;
  g.line([x,y,x+w,y],P.axis,1.7,1,true,true);
  g.line([x,y,x,y-h-11],P.axis,1.7,1,true,true);
  g.path([[x+3,y-2],[corner,y-h],[x+w-4,y-h]],ink,3.5,a,true);
  g.line([corner,y-h,corner,y+25],ink,1.5,.64*a,false,true,true);
  g.data([x,y+26,w*warm-2,20],ink,.87*a);
  g.data([corner+2,y+26,w*(1-warm)-2,20],P.green,.84*effective);
  const p=x+progress*w, yy=y-h*Math.min(1,progress/warm);
  point(g,p,yy,7,ink,a);
}
export function warmup(g: Stage, b: Clock) {
  const short=on(b,'short'), fix=travel(b,'scale','comparable');
  const top=mix(.45,1,on(b,'fixed')), bottom=mix(.42,1,short);
  type(g,'Learning rate η',238,132,42,1,'left');
  type(g,'Long Frontier Run',244,226,32,1,'left');
  type(g,'Short Small-Scale Run',244,485,32,1,'left');
  type(g,'3,000 warmup updates',1146,226,26,on(b,'warm'),'right');
  type(g,'3,000 warmup updates',1146,485,26,on(b,'budget')*until(b,'scale'),'right');
  type(g,'Warmup tokens = N',1146,485,26,on(b,'proportional'),'right');
  const head=travel(b,'fixed','long'), spent=travel(b,'spent','stalled');
  schedule(g,378,.105,top,P.green,top,head);
  const fraction=mix(.73,.105,fix);
  schedule(g,639,fraction,bottom,P.coral,bottom,mix(.03+.75*spent,1,fix));
  // The repaired schedule grows inside the same budget; the earlier one is
  // still readable from the fixed budget endpoints, without interpolating time units.
  g.path([[243,637],[240+912*fraction,539],[1148,539]],P.green,3.7,fix,true);
  g.line([241,742,288,742],P.coral,4,1,false,true);
  type(g,'Warmup',311,742,27,1,'left');
  type(g,'Run budget →',1148,742,27,1,'right');
  diagnostic(g,b,1,travel(b,'slope','target'));
  legend(g,b,[['open','固定预热吞噬短训 · Fixed Warmup Hurts Small'],
    ['scale','按规模缩放预热期 · Scale-Matched Warmup'],
    ['comparable','大小实验回归可比 · Fair Cross-Scale Runs']]);
}

export function batches(g: Stage, b: Clock) {
  const coarse=on(b,'large'), fine=travel(b,'tune','perScale');
  type(g,'Same token budget D',235,177,38,1,'left');
  type(g,'Fixed large batch',239,292,31,1,'left');
  type(g,'Scale-tuned batch',239,499,31,1,'left');
  const x=236,w=606;
  for (const [y,count,color,progress] of [[350,3,P.coral,coarse],[554,24,P.green,fine]] as const) {
    g.rect([x,y,w,63],color,2,.88,true);
    for(let i=0;i<count;i++) {
      const a=ease((progress*1.25-i/count)/.24);
      const dx=w/count;
      g.data([x+i*dx+2,y+3,dx-4,57],color,.18+.71*a);
      g.line([x+(i+.5)*dx,y+76,x+(i+.5)*dx,y+91],color,2,a,false,true);
    }
  }
  type(g,'Updates = D / B',238,703,32,on(b,'scarce')*until(b,'law'),'left');
  const box:Box=[959,237,719,404]; axes(g,box);
  type(g,'log N*',959,179,30,1,'left'); type(g,'log C',1676,680,26,1,'right');
  type(g,'Chinchilla',1676,179,29,on(b,'chinchilla'),'right');
  g.line([1423,179,1497,179],P.green,3,on(b,'chinchilla'),false,true,true);
  const at=(u:number,n:number):Point=>[976+683*u,627-369*(n-5.98)/6.15];
  const c=(u:number)=>mix(16.6,23.30,u);
  const show=[1,on(b,'layer'),on(b,'warm'),on(b,'reproduced',53)];
  curve(g,u=>at(u,chin(c(u))),P.green,.91,1,true,3.5);
  for(let i=0;i<4;i++) curve(g,u=>at(u,frontier(i,c(u))),colors[i],show[i]*(i===3?1:.80),
    i===3?show[i]:1,i!==3,i===3?4.5:2.5);
  const keys=['Kaplan Repro','+ Last Layer','+ Warmup','+ Batch / Opt'];
  keys.forEach((s,i)=>{
    const col=i%2, row=i<2?0:1, xx=947+367*col, yy=715+row*55;
    g.line([xx,yy,xx+36,yy],colors[i],3,show[i],false,true,i<3);
    type(g,s,xx+64,yy,26,show[i],'left');
  });
  const law=on(b,'law');
  g.glass([235,665,632,123],P.gold,law);
  type(g,'Scaling Law Forecasts Your Exact Recipe',551,700,28,law);
  type(g,'(Flaws Included)',551,753,25,on(b,'flaws'));
  legend(g,b,[['open','按规模调批量步数 · Scale-Tuned Batch Size'],
    ['reproduced','三项微调汇成重合 · 3 Tweaks Reach Chinchilla'],
    ['law','缩放定律放大配方 · Forecasts Full Recipe']]);
}
