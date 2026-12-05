import {anchor, axes, clamp, cue, mix, P, tag, text, trace, type Draw, type Point} from './ink';

function slider(g: Parameters<Draw>[0], t: number) {
  g.line([328,621,1076,621],P.axis,4,1,false,true);
  for(let i=0;i<=8;i++) g.line([328+i*93.5,636,328+i*93.5,646],P.axis,2);
  const x = mix(328,1076,t);
  g.line([328,621,x,621],P.lightCyan,4);
  g.data([x-10,598,20,46],P.cyan);
}

export const losingProof: Draw = (g,b) => {
  const proof = cue(b,'proof',122), dead = cue(b,'stuck',68);
  const penalty = cue(b,'penalty',55), choose = cue(b,'choose',92);
  const ask = cue(b,'ask',78);
  anchor(g,'注定答错 · Doomed Wrong Proof',648,172);
  anchor(g,'负 1 惩罚 · Penalty A = −1',1450,172);
  g.glass([235,242,935,220],P.blue);
  const nodes: Point[] = [[313,380],[468,332],[617,372],[766,304],[895,352],[1044,352]];
  nodes.slice(1).forEach(([x,y],i) => {
    const [sx,sy] = nodes[i];
    const k = clamp(proof*5-i);
    g.line([sx,sy,mix(sx,x,k),mix(sy,y,k)],P.lightCyan,3,.4+.6*k,false,true);
    g.dot(x,y,6,P.cyan,.45+.55*k,true);
  });
  const [x,y] = nodes[nodes.length-1];
  g.line([x-11,y-11,x+11,y+11],P.coral,4,dead);
  g.line([x-11,y+11,x+11,y-11],P.coral,4,dead);
  text(g,'推导停滞',1011,417,22,P.coral,dead);
  tag(g,[1237,261,450,160],'A = −1',P.coral,mix(.38,1,penalty),45);
  anchor(g,'长度遥控 · Controllable Length L',672,521);
  slider(g,.16+.15*choose);
  tag(g,[1237,548,450,122],'−1 / L',P.purple,mix(.45,1,choose),43);
  text(g,'已知会答错，按长度分摊惩罚会让模型怎样回答？',960,763,32,P.white,ask,'question');
  const held = b.frame-b.row.frames;
  if(held>=0 && held<(b.row.holdFrames ?? 0)) {
    g.items.push({kind:'arc',x:1753,y:161,r:30,t:(held+1)/(b.row.holdFrames ?? 180),
      color:P.gold,st:4,a:1,timer:true});
  }
};

export const dilution: Draw = (g,b) => {
  const ramble = cue(b,'ramble',430), limit = cue(b,'limit',269);
  const wrong = cue(b,'verdict',90), down = cue(b,'push',120);
  anchor(g,'废话膨胀 · Rambling Failures',676,168);
  g.glass([235,235,930,133],P.blue);
  for(let j=0;j<39;j++) {
    const k = clamp(7+32*ramble-j);
    g.data([302+j*21,290,15*k,27],j<7?P.lightCyan:P.purple,k);
  }
  tag(g,[1223,235,465,133],'验证结果：错',P.coral,mix(.58,1,wrong),32);
  anchor(g,'稀释惩罚 · −1/L → 0⁻',662,424);
  const x = 327, zero = 506, w = 772, h = 206;
  g.line([x,zero+h+8,x,zero-25],P.axis,2,1,true,true);
  g.line([x,zero,x+w+16,zero],P.axis,2,1,true,true);
  text(g,'0',x-28,zero,23,P.gloss);
  text(g,'−1',x-34,zero+h,23,P.gloss);
  text(g,'L',x+w,zero-35,26,P.white);
  const point = (t:number): Point => [x+26+w*.93*t,zero+h/(1+18*t)];
  trace(g,point,mix(.09,1,limit),P.coral,4);
  const [hx,hy] = point(mix(.09,1,limit));
  g.line([hx,hy,hx,zero],P.coral,1.5,1,false,false,true);
  anchor(g,'逐词减压 · Diluted Token Push',1455,448);
  g.glass([1223,515,465,199],P.purple);
  text(g,'每个 token 的负向推力',1456,561,24);
  for(let i=0;i<7;i++) {
    const tx = 1287+i*55;
    g.data([tx-12,605,24,14],P.purple);
    g.line([tx,626,tx,626+mix(56,14,down)],P.coral,3,1,true,true);
  }
};

export const pairedTrends: Draw = (g,b) => {
  const start = cue(b,'watch',475), surge = cue(b,'surge',350), plateau = cue(b,'plateau',165);
  const t = .06+.31*start+.40*surge+.23*plateau;
  const baseline = 566, height = 207, width = 530;
  const left = 327, right = 1080;
  anchor(g,'回报相当 · Matched Accuracy',578,166);
  anchor(g,'长度封顶 · Bounded Dr. GRPO Length',1340,166);
  [231,985].forEach(x=>g.glass([x,232,703,413],P.blue));
  text(g,'训练回报',579,279,30);
  text(g,'平均输出长度',1342,279,30);
  [left,right].forEach(x=>{
    axes(g,x,baseline,width+28,height+33);
    text(g,'训练步数',x+width/2,608,22,P.gloss);
    g.line([x+width*t,baseline-2,x+width*t,baseline-height-6],P.gloss,1,.55,false,false,true);
  });
  // Qualitative reconstruction of the four trends described in Fig. 6.
  // Both panels share a step cursor, without inventing numerical measurements.
  for(const dr of [false,true]) {
    const ink = dr ? P.cyan : P.coral;
    trace(g,u=>[left+width*u,baseline-14-height*(.80*(1-Math.exp(-3*u))+
      .026*Math.sin(18*u+(dr?1:0))+(dr?.022:-.022))],t,ink,3.6);
    trace(g,u=>[right+width*u,baseline-16-height*(dr?.30*(1-Math.exp(-5*u)):.27*u+.72*u*u)],t,ink,3.6);
  }
  const gap = right+width*t+19;
  const endY = (v:number) => baseline-16-height*v;
  g.line([gap,endY(.27*t+.72*t*t),gap,endY(.30*(1-Math.exp(-5*t)))],P.gold,2.5,plateau);
  text(g,'Qwen2.5-1.5B',449,708,27);
  g.line([685,711,730,711],P.coral,4);
  text(g,'GRPO',793,711,24);
  g.line([886,711,931,711],P.cyan,4);
  text(g,'Dr. GRPO',1024,711,24);
  anchor(g,'算力节流 · Compute Saved',1427,711);
  text(g,'Liu et al., 2025 · Fig. 6 趋势示意',523,771,21,P.gloss,1,'source');
};
