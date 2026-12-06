import {Clock, Stage, P, clamp, ease, mix, axes, clearBefore, curve, hBracket, label,
  pin, reveal, stroke, sweep, vBracket, xTick, yTick, type Point} from './plot';

// A common fixed warmup ends before either cosine begins. The 8M schedule
// is therefore just above half-peak at 4M, while the 4M schedule is at zero.
const lr=(s:number,end:number)=>{
  const warm=.025;
  return s<warm?s/warm:(1+Math.cos(Math.PI*clamp((s-warm)/(end-warm))))/2;
};

export function cosine(g:Stage,b:Clock) {
  const a=reveal(b,'open'), left=324,right=1624, floor=690, height=443;
  const plot={left,right:1700,top:166,bottom:floor};
  const pen=(h:number,t:number):Point=>[mix(left,right,t*h),floor-height*lr(t*h,h)];
  axes(g,plot,a);
  label(g,'η / ηₘₐₓ',left,120,31,a,'left');
  label(g,'Sequences',1696,790,29,a,'right');
  yTick(g,left,floor-height,'1',a);yTick(g,left,floor-height/2,'½',a);
  xTick(g,left,floor,'0',a);
  const sketch=mix(.10,1,sweep(b,'open','schedule')), settle=sweep(b,'declare','horizon');
  const h=mix(.73,.50,settle), short=reveal(b,'four'), long=reveal(b,'eight');
  const draft=a*(1-short);
  curve(g,t=>pen(h,t),P.lightCyan,draft,sketch,4.4);
  pin(g,pen(h,sketch),P.lightCyan,draft,8);
  const preselect=reveal(b,'force')*(1-short), xx=mix(left,right,h);
  g.line([xx,249,xx,floor-12],P.white,2,preselect,false,true,true);
  label(g,'Terminal horizon',xx+36,375,32,preselect,'left');
  label(g,'余弦日程须预知终点 · Cosine Needs Known End',1695,95,38,reveal(b,'schedule'),'right');
  const reach=mix(.44,1,sweep(b,'measure','longEnd'));
  curve(g,t=>pen(.5,t),P.cyan,short,1,5);
  curve(g,t=>pen(1,t),P.gold,reveal(b,'measure',40),reach,4.5);
  const mid=mix(left,right,.5), fork=pen(1,.5), probe=reveal(b,'mismatch');
  xTick(g,mid,floor,'4M',short);xTick(g,right,floor,'8M',long);
  label(g,'4M Cosine',498,187,33,short,'left');
  g.line([438,187,471,187],P.cyan,5,short);
  label(g,'8M Cosine',850,187,33,long,'left');
  g.line([790,187,823,187],P.gold,5,long);
  g.line([mid,238,mid,floor+5],P.white,2.4,probe,false,true);
  const shortTrace=sweep(b,'suppose','shortEnd');
  pin(g,pen(.5,shortTrace),P.cyan,reveal(b,'suppose'),9);
  pin(g,pen(1,reach),P.gold,reveal(b,'measure'),8);
  pin(g,fork,P.gold,probe,9);
  const compare=sweep(b,'checkpoint','zero');
  vBracket(g,mid+32,fork[1],mix(fork[1],floor,compare),P.coral,probe);
  label(g,'Incompatible state',1183,316,34,reveal(b,'mismatch'),'left');
  label(g,'Cannot resume 4M into 8M',1183,380,30,reveal(b,'whereas'),'left');
  label(g,'4M 与 8M 序列错位 · 4M vs 8M Mismatch',mid,825,33,long*clearBefore(b,'zero'));
  label(g,'衰减归零无法续训 · Cannot Resume Decayed Run',mid,825,34,reveal(b,'zero'));
}

// Hatch only work that the preceding run had already paid for.
function hatching(g:Stage,x:number,y:number,w:number,h:number,a:number){
  if(w<1||a<=0)return;
  for(let d=0;d<w+h;d+=17){
    const u=Math.max(0,d-h),v=Math.min(w,d);
    if(v>u)g.line([x+u,y+h-d+u,x+v,y+h-d+v],P.coral,2.5,a);
  }
}

export function restarts(g:Stage,b:Clock) {
  const a=reveal(b,'open'), left=431, unit=134, ladder=reveal(b,'ladder',57);
  const base=732;
  label(g,'每探新终点须从零跑 · Restart From Scratch',223,100,38,reveal(b,'waste'),'left');
  g.line([left,171,left,base],P.white,1.9,a,false,true);
  g.line([left,base,1163,base],P.gloss,1.8,a,true,true);
  const increments=[sweep(b,'open','longer'),sweep(b,'longer','scratch'),
    reveal(b,'three',42),reveal(b,'many',40),reveal(b,'total',45)];
  for(let i=0;i<5;i++){
    const y=216+i*98, active=i<2?a:ladder, w=unit*(i+1);
    label(g,'Run '+(i+1)+'  ('+(i===0?'t':(i+1)+'t')+')',left-38,y+19,30,active,'right');
    g.rect([left+3,y,w-3,38],P.lightCyan,1.5,active,true);
    const paid=increments[i]*w, redundant=Math.min(i*unit,paid);
    const red=reveal(b,'restart',48);
    if(paid>0){
      g.data([left+3,y,Math.max(0,paid-3),38],i===0?P.cyan:P.blue,.86*active);
      if(redundant>3){
        g.data([left+3,y,redundant-3,38],P.coral,.80*red*active);
        hatching(g,left+4,y+1,redundant-5,36,red*mix(.48,1,reveal(b,'repeated')));
        // The darker red prefix still has a high-contrast physical stripe.
        for(let j=20;j<redundant-18;j+=31)
          g.line([left+j,y+32,left+j+18,y+6],P.white,1.7,.90*red*active);
      }
      g.line([left+paid,y-6,left+paid,y+44],P.white,2.3,active);
    }
    if(i<2){
      const cue=i?'two':'one', next=i?'three':'two';
      const adding=reveal(b,cue,10)*clearBefore(b,next,12);
      g.line([left,y-8,left+w,y-8],P.gold,3,adding,false,true);
    }
  }
  for(let i=0;i<=5;i++)xTick(g,left+unit*i,base,i===0?'0':i===1?'t':i+'t',a);
  const sum=increments.reduce((n,v,i)=>n+(i+1)*v,0);
  const count=reveal(b,'sum'), fx=1448;
  // The height of the account and its integer readout accumulate the same five lengths.
  g.line([1220,166,1220,base],P.axis,1.6,a,false,true);
  label(g,'Total work',fx,222,35,a);
  g.rect([1270,292,363,31],P.lightCyan,1.8,a,true);
  if(sum>0)g.data([1270,292,363*sum/15,31],P.gold,.88*a);
  label(g,Number(sum.toFixed(1))+'t',fx,394,63,a,'center',P.gold,'number');
  label(g,'t + 2t + …',fx,491,32,count*clearBefore(b,'many'));
  label(g,'t · (1 + 2 + … + k)',fx,491,32,reveal(b,'many'));
  const quadratic=reveal(b,'square');
  label(g,'=',1283,605,39,quadratic);
  label(g,'t · k(k + 1)',fx,559,42,quadratic);
  g.line([fx-117,607,fx+117,607],P.white,2,quadratic);
  label(g,'2',fx,652,37,quadratic);
  label(g,'前缀算力反复白烧 · Redundant Prefix Waste',223,840,31,reveal(b,'throw')*clearBefore(b,'square'),'left');
  label(g,'评估点数呈平方开销 · O(k²) Cumulative Cost',1678,833,33,quadratic,'right');
}

export function trapezoid(g:Stage,b:Clock){
  const a=reveal(b,'open'), l=306, top=247, base=709, warm=443;
  // Lengthen the horizon while the fixed warmup occupies the very same steps.
  const r=mix(1328,1496,sweep(b,'independent','peak')),knee=l+.80*(r-l);
  const end=mix(base,base-.1*(base-top),reveal(b,'endRate',40));
  axes(g,{left:l,right:1666,top:173,bottom:base},a);
  label(g,'Learning rate',l,117,32,a,'left');
  const line:Point[]=[[l,base],[warm,top],[knee,top],[r,end]];
  stroke(g,line,P.lightCyan,a,mix(.12,1,sweep(b,'open','fix')),3);
  const shape=reveal(b,'wsd');
  stroke(g,line.slice(0,2),P.cyan,shape,1,5);
  stroke(g,line.slice(1,3),P.green,shape,1,5);
  stroke(g,line.slice(2),P.gold,shape,1,5);
  label(g,'巨型梯形三段日程 · WSD Trapezoid Schedule',1678,94,39,shape,'right');
  const w=reveal(b,'warm'),p=reveal(b,'stable'),d=reveal(b,'decay');
  pin(g,[mix(l,warm,sweep(b,'warm','steps')),mix(base,top,sweep(b,'warm','steps'))],P.cyan,w,8);
  pin(g,[mix(warm,knee,sweep(b,'stable','constant')),top],P.green,p,8);
  const down=sweep(b,'steep','zero');
  pin(g,[mix(knee,r,down),mix(top,end,down)],P.gold,d,8);
  label(g,'Warmup',l+124,576,38,w,'left');
  label(g,'Fixed steps',l+124,635,29,reveal(b,'fixed'),'left');
  hBracket(g,l,warm,762,P.cyan,reveal(b,'independent'));
  label(g,'Stable plateau',846,329,42,p);
  label(g,'Constant peak LR',846,396,31,reveal(b,'peak'));
  label(g,'Decay tail',1163,477,37,d);
  yTick(g,l,top,'1',p);yTick(g,l,base,'0',a);
  const dur=reveal(b,'duration'), rate=reveal(b,'lower');
  hBracket(g,mix(l+.9*(r-l),knee,sweep(b,'ten','twenty')),r,762,P.gold,dur);
  label(g,'10%–20% of run duration',(knee+r)/2,819,28,reveal(b,'ten'));
  const rateX=r+57;
  vBracket(g,rateX,base-.1*(base-top),base,P.gold,rate);
  label(g,'End LR',rateX+38,556,29,rate,'left');
  label(g,'0',rateX+38,614,28,reveal(b,'zero')*clearBefore(b,'endRate'),'left');
  label(g,'0 or ~10%',rateX+38,614,28,reveal(b,'endRate'),'left');
  label(g,'of peak',rateX+38,662,25,reveal(b,'endRate'),'left');
  label(g,'固定步预热配长平台 · Fixed Warmup + Plateau',225,826,31,reveal(b,'warm')*clearBefore(b,'decay'),'left');
  label(g,'短尾衰减 10%–20% · 10%–20% Steep Decay Tail',225,826,32,reveal(b,'ten'),'left');
}

// Plot body of Hu et al. (2024), Appendix B.1, Fig. 15. The four WSD corners
// are digitized from its 0..10,000 iteration and 0..0.020 rate axes. In the
// paper these tails end at .002, independently of the zero-ended opening example.
function paperSchedule(g:Stage,b:Clock,a:number){
  if(a<=0)return;
  g.paper([215,143,1490,615],a);
  const x=(iter:number)=>402+824*iter/10000, y=(eta:number)=>608-369*eta/.02;
  const at=(iter:number,eta:number):Point=>[x(iter),y(eta)];
  axes(g,{left:x(0),right:x(10000)+26,top:222,bottom:y(0)},a,P.bg);
  label(g,'Learning rate',x(0),183,27,a,'left',P.bg);
  for(const v of [0,.01,.02])yTick(g,x(0),y(v),v.toFixed(3),a,P.bg);
  for(const v of [0,2500,5000,7500,10000])xTick(g,x(v),y(0),String(v),a,P.bg);
  label(g,'Iteration',x(5000),702,29,a,'center',P.bg);
  curve(g,t=>at(115+(4875-115)*t,.002+.018*(1+Math.cos(Math.PI*t))/2),P.orange,a,1,4);
  const start=at(0,0),peak=at(115,.02);
  const short=[start,peak,at(4390,.02),at(4875,.002),at(10000,.002)];
  const long=[start,peak,at(8600,.02),at(9560,.002),at(10000,.002)];
  g.path(long,P.blue,4,a,true);
  g.path(short,P.green,3.1,a,true);
  const checkpoint=mix(115,8600,sweep(b,'open','extend'));
  pin(g,at(checkpoint,.02),P.green,a,7);
  for(const [i,[name,color]] of ([
    ['Cosine (40N)',P.orange],['WSD (40N, 4N)',P.green],['WSD (80N, 8N)',P.blue],
  ] as const).entries()){
    const yy=271+80*i;
    g.line([1295,yy,1338,yy],color,4,a);
    label(g,name,1367,yy,29,a,'left',P.bg);
  }
  label(g,'Hu et al., 2024 · MiniCPM',1669,714,20,a,'right',P.bg,'source');
}

export function checkpointBranches(g:Stage,b:Clock) {
  const page=reveal(b,'open')*clearBefore(b,'extend',33);
  paperSchedule(g,b,page);
  const a=reveal(b,'extend',34);
  if(a<=0)return;
  const l=293, base=692, peak=259, unit=282, warm=84, yEnd=643;
  axes(g,{left:l,right:1685,top:166,bottom:base},a);
  label(g,'η',l,113,42,a);
  const saved=sweep(b,'save','before'), advance=sweep(b,'next','keep');
  const front=unit*(1+saved+2.53*advance);
  stroke(g,[[l,base],[l+warm,peak],[l+front,peak]],P.green,a,1,5.7);
  pin(g,[l+front,peak],P.green,a,8);
  const tails=['branch','short','ten','redecay'];
  for(let k=1;k<=4;k++){
    const x=l+k*unit, branch=reveal(b,tails[k-1],44), checkpoint=ease((front-unit*k+12)/20)*reveal(b,'save');
    const run=unit*k/9; // A tail lasting 10% of its own finished horizon.
    g.line([x,peak+22,x,base],P.gloss,1.2,.62*checkpoint,false,false,true);
    pin(g,[x,peak],P.green,checkpoint,9);
    xTick(g,x,base,k===1?'t':k+'t',checkpoint);
    stroke(g,[[x,peak],[x+run,yEnd]],P.gold,branch,branch,4.4);
    pin(g,[x+run*branch,mix(peak,yEnd,branch)],P.gold,branch,7);
  }
  label(g,'Stable checkpoints',l+129,191,32,reveal(b,'checkpoint'),'left');
  label(g,'平台检查点随时分叉 · Branch From Plateau',1676,95,38,a,'right');
  const cost=reveal(b,'pay'), reuse=reveal(b,'reuse');
  hBracket(g,l+3*unit,l+3*unit+unit/3,775,P.gold,cost*clearBefore(b,'reuse'));
  label(g,'仅付约 10% 短尾衰减 · Pay Only ~10% Decay',1668,835,32,reveal(b,'ten')*clearBefore(b,'reuse'),'right');
  hBracket(g,l+3,l+4*unit,775,P.green,reuse);
  label(g,'告别反复重跑前半程 · Reuse Entire Prefix',l+2*unit,840,32,reuse);
}
