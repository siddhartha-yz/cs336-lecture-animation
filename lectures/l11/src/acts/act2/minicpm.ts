import {Clock, Stage, P, clamp, mix, axes, clearBefore, curve, hBracket, label, pin,
  reveal, stroke, sweep, vBracket, xTick, yTick, type Point} from './plot';
import {c4Cosine,c4Wsd,modelRuns} from './measurements';

// Interpolate only between observed samples, including their late small reversals.
function c4(values:number[], fraction:number) {
  const u=clamp((fraction-.112)/(.99-.112))*(values.length-1);
  const i=Math.min(values.length-2,Math.floor(u));
  return mix(values[i],values[i+1],u-i);
}

export function lateDrop(g:Stage,b:Clock) {
  const a=reveal(b,'open'), l=302,r=1052, base=699;
  const x=(t:number)=>mix(l,r,t), y=(v:number)=>base-464*(v-3.59)/.93;
  axes(g,{left:l,right:r+29,top:176,bottom:base},a);
  label(g,'C4 loss',l,119,36,a,'left');
  for(const v of [3.6,4.0,4.4])yTick(g,l,y(v),v.toFixed(1),a);
  for(const v of [.2,.5,.8,1])xTick(g,x(v),base,Math.round(v*100)+'%',a);
  const span=.112+.31*sweep(b,'open','cosine')+.378*sweep(b,'plateau','eighty')+
    .14*sweep(b,'decay','plunge')+.05*sweep(b,'catch','edging');
  const lens={left:1174,right:1680,top:235,bottom:633};
  // Slide the loupe behind the live endpoint, so it always contains measured
  // history. At the last observed point (.99), its axis covers precisely 80–100%.
  const lo=Math.max(.112,Math.min(.8,span-.19)),hi=lo+.20;
  const windowValues=Array.from({length:17},(_,i)=>mix(lo,hi,i/16))
    .flatMap(t=>[c4(c4Cosine,t),c4(c4Wsd,t)]);
  const low=Math.min(...windowValues)-.018,high=Math.max(...windowValues)+.018;
  const lensX=(u:number)=>mix(lens.left+22,lens.right-16,(u-lo)/.20);
  const lensY=(loss:number)=>mix(lens.bottom-24,lens.top+48,(loss-low)/(high-low));
  axes(g,lens,a);
  label(g,'Loss detail',lens.left,177,32,a*clearBefore(b,'edging'),'left');
  label(g,'Final 20%',lens.left,177,32,reveal(b,'edging'),'left');
  xTick(g,lens.left+22,lens.bottom,(lo*100).toFixed(0)+'%',reveal(b,'quirk'));
  xTick(g,lens.right-16,lens.bottom,(hi*100).toFixed(0)+'%',reveal(b,'quirk'));
  hBracket(g,x(lo),x(hi),793,P.gold,reveal(b,'quirk'));
  const band=reveal(b,'eighty');
  g.line([x(.8),246,x(.8),base],P.gold,1.7,band,false,true,true);
  for(const [i,[values,ink,name,cue]] of ([
    [c4Wsd,P.cyan,'WSD','wsd'],[c4Cosine,P.orange,'Tuned cosine','compare'],
  ] as const).entries()){
    const shown=reveal(b,cue);
    const at=(u:number):Point=>[x(u),y(c4(values,u))];
    curve(g,t=>at(mix(.112,span,t)),ink,shown,1,4.3);
    pin(g,at(span),ink,shown,7);
    const keyX=595+i*172;
    g.line([keyX,191,keyX+29,191],ink,4,shown);
    label(g,name,keyX+53,191,28,shown,'left');
    if(span>lo){
      const pt=(u:number):Point=>[lensX(u),lensY(c4(values,u))];
      const end=Math.min(hi,span);
      curve(g,t=>pt(mix(lo,end,t)),ink,shown,1,4.5);
      pin(g,pt(end),ink,shown,7);
    }
  }
  // Compare on the same slice: the caliper measures loss, not learning rate.
  const u=.78, xx=x(u);
  vBracket(g,xx,y(c4(c4Wsd,u)),y(c4(c4Cosine,u)),P.white,reveal(b,'trailing')*clearBefore(b,'decay'));
  label(g,'平台期看似落后余弦 · Lags During Plateau',1666,92,37,reveal(b,'wsd'),'right');
  label(g,'衰减瞬间断崖猛跌 · Dramatic Late Drop',228,827,34,reveal(b,'plunge')*clearBefore(b,'fixed'),'left');
  const fixed=reveal(b,'slightly'), flexible=reveal(b,'versatile');
  label(g,'Fixed horizon: slight cosine edge',1682,745,28,fixed,'right');
  label(g,'终点追平兼具弹性 · Matches Cosine + Flexible',228,843,34,reveal(b,'fixed'),'left');
  label(g,'Flexible horizon: WSD',1682,801,28,flexible,'right');
  label(g,'Hu et al. 2024 · Hägele, Jaggi et al. 2024',1683,860,19,reveal(b,'source'),'right',P.white,'source');
}

function surface(g:Stage,b:Clock,a:number){
  // In log coordinates, choose N₀,D₀ with equal loss contributions at the origin.
  // Thus the normalized excess loss is (exp(-αu)+exp(-βv))/2. Only the two
  // published exponents set the shape; no fitted dataset-specific A, B or E is implied.
  const at=(u:number,v:number):Point=>{
    const excess=(Math.exp(-.29*5*u)+Math.exp(-.23*5*v))/2;
    return [1050+410*u+195*v,583+70*u-175*v-307*excess];
  };
  const show=reveal(b,'joint',46), breadth=sweep(b,'branch','collect');
  const gridInk=a*mix(.52,1,show);
  g.path([[1050,167],[1050,583],[1460,653],[1655,478]],P.gloss,1.8,a,true);
  g.line([1050,583,1245,408],P.gloss,1.7,a);
  label(g,'Loss',1050,124,29,a);
  label(g,'log N',1275,669,25,a);
  label(g,'log D',1683,483,25,a,'left');
  for(let i=0;i<=8;i++){
    const u=i/8;
    curve(g,t=>at(t,u),P.purple,gridInk,mix(.36,1,breadth),i===0?3.3:1.8);
    curve(g,t=>at(u,t),P.lightCyan,gridInk,mix(.36,1,breadth),i===8?3.3:1.65);
  }
  const scan=sweep(b,'joint','smooth');
  curve(g,t=>at(t,scan),P.gold,show,1,4);
  const read=at(scan,scan);
  g.line([...read,read[0],583+70*scan-175*scan],P.gold,1.5,show*.7,false,true,true);
  pin(g,read,P.gold,show,7);
}

export function jointFit(g:Stage,b:Clock){
  const a=reveal(b,'open'), l=287, base=601, w=584, h=346;
  axes(g,{left:l,right:917,top:194,bottom:base},a);
  label(g,'Code loss',l,153,28,a,'left');
  label(g,'log compute',900,645,27,a,'right');
  const collect=sweep(b,'branch','data'), first=reveal(b,'envelope'), joint=reveal(b,'joint');
  const colors=[P.cyan,P.orange,P.green,P.coral,P.purple,P.lightCyan];
  const at=([u,v]:Point):Point=>[l+24+w*u,base-12-h*v];
  for(const [i,row] of modelRuns.entries()){
    const part=clamp(.28+1.5*collect-.12*i);
    const pts=row.map(at);
    stroke(g,pts,colors[i],a,part,3.5);
    for(const [j,point] of pts.entries()){
      const picked=clamp((collect-.067*i-.063*j)*4);
      pin(g,point,colors[i],.90*picked,5.1);
    }
  }
  // Straight lower-envelope guide across the actual short training trajectories.
  stroke(g,[at([.054,.742]),at([.954,.026])],P.gold,first,first,2.8,true);
  surface(g,b,a);
  label(g,'分叉轻松跑通缩放 · Easy Sweeps via WSD',222,83,37,reveal(b,'wsd')*clearBefore(b,'methods'),'left');
  label(g,'下包络配联合曲面 · Methods 1 & 3 Replicated',222,83,36,reveal(b,'methods'),'left');
  label(g,'1 · Lower envelope',l+83,218,29,reveal(b,'one'),'left');
  // The shipped math fonts contain Greek beta, but no modifier-letter beta.
  // Raise both powers on the same typesetting baseline after their denominators.
  label(g,'L(N, D) = E + A/N',1166,83,37,joint,'left');
  label(g,'α',1505,62,22,joint,'left');
  label(g,'+ B/D',1538,83,37,joint,'left');
  label(g,'β',1655,62,22,joint,'left');
  label(g,'α ≈ 0.29     β ≈ 0.23',1679,190,29,reveal(b,'fit'),'right');
  const x0=373,x1=1515, y0=750, ratio=reveal(b,'ratio');
  const pos=(v:number)=>mix(x0,x1,v/200);
  g.line([x0,y0,x1,y0],P.gloss,2.1,ratio,true,true);
  for(let i=0;i<=10;i++)g.line([pos(20*i),y0-6,pos(20*i),y0+7],P.white,1.4,ratio);
  const ch=reveal(b,'reference'), mc=reveal(b,'high'), read=sweep(b,'reference','average');
  g.line([pos(20),y0,pos(mix(20,192,read)),y0],P.gold,4,mc,false,true);
  pin(g,[pos(20),y0],P.cyan,ch,8);pin(g,[pos(192),y0],P.gold,mc,9);
  label(g,'Chinchilla  ~20:1',pos(20),701,30,ch);
  label(g,'MiniCPM  ~192:1',pos(192),701,30,mc);
  label(g,'更高配比仍存疑点 · ~192:1 vs ~20:1 Caution',228,827,31,mc,'left');
  label(g,'Data difference or joint-fit sensitivity?',1683,827,29,reveal(b,'unclear'),'right');
}
