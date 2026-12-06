import {Stage, Clock, P, on, ease, mix, text, anchor, tile, type Point} from './ink';

// Both instruments use the lecture example's m/n = 10. The vertical axis is logarithmic.
const ratio=1000/100;
const occupied=(k:number)=>1-Math.exp(-k/ratio);
const errorRate=(k:number)=>Math.pow(occupied(k),k);
const optimum=ratio*Math.log(2);

function curve(g: Stage,x:number,y:number,w:number,h:number,k:number,max:number,mark:number) {
  const px=(value:number)=>x+w*(value-1)/(max-1);
  const py=(f:number)=>y-h*(Math.log10(f)+2.2)/2.2;
  const dots:Point[]=Array.from({length:141},(_,i)=>{
    const v=mix(1,max,i/140);
    return [px(v),py(errorRate(v))];
  });
  for(const [rate,label] of [[1,'100%'],[.1,'10%'],[.01,'1%']] as const){
    g.line([x,py(rate),x+w,py(rate)],P.axis,1.4,.63,false,false,true);
    text(g,label,x-46,py(rate),22,P.gloss,1,'number');
  }
  g.path([[x,y-h],[x,y],[x+w,y]],P.gloss,2,1,true);
  for(const v of [1,7,max]) {
    g.line([px(v),y,px(v),y+8],P.gloss,2);
    text(g,String(v),px(v),y+28,22,P.gloss,1,'number');
  }
  g.tex('k', x + w + 29, y + 26, 27, 'formula', {color: P.lightCyan});
  g.path(dots,P.lightCyan,4.5,1,true);
  const mx=px(k), my=py(errorRate(k));
  g.line([mx,y-h,mx,y],P.gold,2.3,mark,false,false,true);
  g.dot(mx,my,10,P.gold,mark,true);
  g.dot(mx,my,3.5,P.white,mark);
}

export function rate(g: Stage,b: Clock) {
  const empty=on(b,'zero'), joint=on(b,'falseRate');
  const few=on(b,'few',65), many=on(b,'many',147);
  const k=mix(mix(optimum,1,few),40,many), load=occupied(k);
  anchor(g,'位保持为 0 · Probability of an Empty Bit',570,185,31);
  anchor(g,'全亮才会误报 · False Positive Probability',1340,185,31);
  g.glass([263,217,614,137],P.blue);
  g.glass([1041,217,598,137],P.gold);
  g.tex('P(\\text{bit} = 0) = \\left(1 - \\frac{1}{m}\\right)^{kn}', 570, 255, 28, 'formula', {color: P.lightCyan});
  g.tex('\\approx e^{-kn/m}', 570, 322, 31, 'formula', {color: P.gold, a: mix(.53, 1, empty), write: mix(.45, 1, empty)});
  g.tex('F \\approx \\left(1 - e^{-kn/m}\\right)^k', 1340, 282, 35, 'formula', {color: P.gold, a: mix(.60, 1, joint), write: mix(.42, 1, joint)});
  // Stratified thresholds give a spatial view of the expected population.
  // The partial cell interpolates through the threshold instead of popping on.
  const total=48;
  for(let i=0;i<total;i++){
    const x=315+(i%12)*49, y=458+Math.floor(i/12)*48;
    g.rect([x-18,y-18,36,36],P.blue,1.8,.9,true);
    const rank=(i*17)%total;
    tile(g,x,y,33,33,P.blue,ease(load*total-rank));
  }
  g.tex('\\frac{m}{n} = 10', 578, 385, 24, 'formula', {color: P.gloss});
  g.tex(`k = ${k.toFixed(1)}`, 578, 684, 34, 'number', {color: P.gold});
  curve(g,1045,652,533,243,k,40,1);
  anchor(g,'哈希过少易撞，过多填满 · Too Few vs Too Many Hashes',960,782,35);
}

export function sweetSpot(g: Stage,b: Clock) {
  const settle=on(b,'optimum',120), half=on(b,'half'), sample=on(b,'sample');
  const integer=on(b,'integer'), rate=on(b,'rate'), dolma=on(b,'dolma');
  anchor(g,'半满位表的最优点 · Optimal Hash Count',645,167,34);
  g.tex('k^* = \\frac{m}{n} \\ln 2', 646, 238, 36, 'formula', {color: P.gold});
  curve(g,343,542,575,231,mix(17,optimum,settle),20,1);
  for(let i=0;i<16;i++) {
    const x=348+i*37;
    g.rect([x-13,611,26,35],P.blue,2,.95,true);
    if(i%2===0)tile(g,x,628.5,24,33,P.blue,mix(.42,1,half));
  }
  text(g,'50% occupied',485,687,28,P.lightCyan,mix(.56,1,half));
  g.tex('F \\approx \\left(\\frac{1}{2}\\right)^k', 795, 687, 29, 'formula', {color: P.gold, a: mix(.56, 1, on(b, 'power')), write: mix(.45, 1, on(b, 'power'))});
  g.glass([1045,214,581,385],P.blue);
  anchor(g,'算例 · 1000 Bits for 100 Items',1335,273,33);
  g.tex('m = 1000, \\qquad n = 100', 1335, 357, 34, 'formula', {color: P.white, a: mix(.55, 1, sample)});
  g.tex('k^* \\approx 6.93 \\;\\to\\; k = 7', 1335, 433, 37, 'formula', {color: P.gold, a: mix(.49, 1, integer)});
  g.line([1115,487,1555,487],P.axis,2);
  g.tex('F \\approx 0.82\\%', 1335, 546, 50, 'number', {color: P.green, a: mix(.48, 1, rate)});
  anchor(g,'段落过滤目标 · Dolma Target',1335,667,32);
  g.tex('F = 10^{-15}', 1335, 744, 48, 'formula', {color: P.gold, a: mix(.47, 1, dolma)});
}
