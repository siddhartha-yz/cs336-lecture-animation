import {Clock, Stage, P, anchor, cell, label, mix, on, packet, ring, tile, wire, type Point} from './ink';

function probabilityLens(g: Stage, equal: number, live: number, lock: number) {
  const x=525, y=419;
  g.line([395,545,312,625],P.axis,21);
  g.line([395,545,312,625],P.blue,9);
  ring(g,x,y,172,P.blue,1,5);
  ring(g,x,y,160,P.lightCyan,.55,1.5);
  g.line([400,y,650,y],P.white,2.5);
  label(g,'πθ',x,331,45,P.green);
  label(g,'π_old',x,470,39,P.lightCyan);
  for(const barY of [378,522]){
    g.rect([445,barY-7,160,14],P.gloss,1.5,.74);
    tile(g,525,barY,160,14,barY===378?P.green:P.blue,mix(.25,1,equal));
  }
  wire(g,[[607,378],[712,378],[764,326]],P.green,live,live);
  // Straight sides and a rounded steel shackle stay attached to the old probability.
  ring(g,690,488,18,P.cyan,lock,4,Math.PI,2*Math.PI);
  g.line([672,488,672,500],P.cyan,4,lock);
  g.line([708,488,708,500],P.cyan,4,lock);
  tile(g,690,515,56,32,P.blue,lock);
  g.dot(690,514,5,P.white,lock);
}

function ratioScale(g: Stage, read: number) {
  const x=961, y=475;
  ring(g,x,y,133,P.axis,1,3,Math.PI,2*Math.PI);
  for(let i=0;i<=8;i++){
    const a=Math.PI*(1+i/8), co=Math.cos(a), si=Math.sin(a);
    g.line([x+115*co,y+115*si,x+133*co,y+133*si],P.gloss,2);
  }
  g.line([x,y,x,y-103],P.lightCyan,5);
  g.dot(x,y,11,P.blue);
  g.dot(x,y,4,P.white);
  label(g,'0.8',821,527,26,P.gloss);
  label(g,'1.2',1101,527,26,P.gloss);
  label(g,'ρ = 1.00',961,594,43,P.lightCyan,read);
}

function gradientMeter(g: Stage, response: number, question: number) {
  g.glass([1244,290,389,275],P.blue);
  const x=1438, y=485;
  ring(g,x,y,115,P.gloss,.82,2.5,Math.PI*1.15,Math.PI*1.85);
  for(let i=0;i<7;i++){
    const angle=Math.PI*(1.15+.70*i/6), c=Math.cos(angle), s=Math.sin(angle);
    g.line([x+103*c,y+103*s,x+115*c,y+115*s],P.gloss,2);
  }
  const angle=Math.PI*mix(1.15,1.74,response);
  g.line([x,y,x+98*Math.cos(angle),y+98*Math.sin(angle)],P.green,5,response);
  g.dot(x,y,9,P.green,response);
  label(g,'?',1438,459,82,P.gold,question,'question');
}

export function freshQuestion(g: Stage, b: Clock) {
  anchor(g,'在线首步 · Immediate Online Step',503,171,P.lightCyan);
  anchor(g,'恒等比值 · Ratio ρ = 1',962,207,P.lightCyan);
  anchor(g,'梯度去向 · Does Gradient Vanish',1442,171,P.gold);
  probabilityLens(g,on(b,'equal'),0,0);
  ratioScale(g,on(b,'ratio',35));
  gradientMeter(g,0,mix(.46,1,on(b,'ask')));
  wire(g,[[696,419],[753,419],[786,457]],P.blue,on(b,'online',110));
  g.line([1124,454,1210,454],P.axis,3,1,true);
  label(g,'πθ = π_old',526,661,38,P.white,on(b,'equal'));
  label(g,'Clip 休眠',962,665,27,P.gloss,on(b,'clip'));
  label(g,'∇θ log πθ = 0 ?',1440,646,38,P.gold,on(b,'ask'));
  label(g,'ρ = 1 时，策略梯度也会归零吗？',960,749,36,P.white,on(b,'ask'),'question');
}

export function gradientAlive(g: Stage, b: Clock) {
  const lock=on(b,'lock'), numerator=on(b,'live',78), derivative=on(b,'derivative',76);
  anchor(g,'分母停梯 · Stop-Grad on π_old',505,166,P.lightCyan);
  anchor(g,'活流求导 · ∇ρ = ∇ log πθ',1418,166,P.green);
  probabilityLens(g,1,numerator,lock);
  label(g,'stop_grad',526,632,30,P.cyan,lock);
  g.glass([801,245,358,328],P.blue);
  label(g,'∇θ',980,308,48,P.green);
  label(g,'πθ',980,386,35);
  g.line([850,422,1110,422],P.white,2.5);
  label(g,'stop_grad(π_old)',980,477,30,P.lightCyan,lock);
  wire(g,[[696,419],[750,419],[798,419]],P.green,numerator);
  wire(g,[[1160,420],[1243,420]],P.green,derivative);
  gradientMeter(g,on(b,'alive',65)*(.96+.035*Math.sin(b.frame/21)),0);
  label(g,'ρ = 1',1438,621,34,P.white,on(b,'ratio'));
  label(g,'πθ = π_old     ⇒     ∇θ ρ = ∇θ πθ / πθ = ∇θ log πθ',976,710,39,P.green,derivative);
  anchor(g,'多步激活 · Clip Wakes Off-Policy',967,801,P.gold,on(b,'reuse'));
}

export function referenceRatio(g: Stage, b: Clock) {
  anchor(g,'双比分离 · ρ vs. u = π_ref/πθ',555,150,P.lightCyan);
  anchor(g,'非负估计 · k = u − log u − 1',1347,150,P.gold);
  g.glass([247,219,616,438],P.blue);
  g.glass([970,219,691,438],P.blue);
  const online=on(b,'online'), ref=on(b,'reference'), estimate=on(b,'estimator',95);
  cell(g,'πθ',395,361,153,84,P.green,39);
  cell(g,'π_old',716,361,175,84,P.blue,32);
  const snapshotRoute:Point[]=[[472,361],[628,361]];
  wire(g,snapshotRoute,P.lightCyan,online);
  label(g,'在线采样快照',555,491,29,P.gloss);
  label(g,'ρ = πθ / π_old = 1',555,576,42,P.lightCyan,online);

  const X=(u:number)=>1042+u*246, Y=(k:number)=>573-245*k;
  g.line([1032,573,1595,573],P.gloss,2,1,true);
  g.line([1042,585,1042,283],P.gloss,2,1,true);
  label(g,'u',1624,572,25,P.white);
  label(g,'k(u)',1081,265,26,P.white);
  // True pointwise estimator on a strictly positive domain. Its minimum is (1,0).
  const curve:Point[]=Array.from({length:121},(_,i)=>{
    const u=mix(.16,2.17,i/120);
    return [X(u),Y(u-Math.log(u)-1)];
  });
  g.path(curve,P.gold,4,mix(.42,1,estimate),true);
  label(g,'1',X(1),613,25,P.gloss);
  label(g,'0',1010,573,23,P.gloss);
  g.dot(X(1),Y(0),7,P.white);
  const u=mix(1,2.06,estimate), x=X(u), y=Y(u-Math.log(u)-1);
  g.line([x,571,x,y],P.green,3,estimate,false,false,true);
  g.dot(x,y,8,P.gold,ref);
  label(g,'u = π_ref / πθ',1392,303,32,P.lightCyan,ref);
  label(g,'Eπθ[k] = KL(πθ ‖ π_ref)',1350,713,31,P.white,on(b,'expect'));
  anchor(g,'锚点常在 · Frozen π_ref Active',556,713,P.green,ref);
}

