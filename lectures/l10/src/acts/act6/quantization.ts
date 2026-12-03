import {P, between, bracket, ease, math, mix, on, term, trace, type Painter, type Point} from './ink';
import {fp16} from './weights';

export const bitWidth: Painter = (g, b) => {
  const pick = on(b, 'entries', 50), open = on(b, 'quantize', 70);
  const sixteen = on(b, 'sixteen', 25), four = on(b, 'four', 56);
  const lattice = on(b, 'distinct', 44), merge = on(b, 'share', 70);
  const left = 260, top = 231, dx = 76, dy = 49;
  term(g, '位宽', 'Bit width', left, 138, b.intro());
  math(g, 'W', left + 149, 690, 46);
  fp16.forEach((row, i) => row.forEach((w, j) => {
    const a = mix(.87, i === 1 ? .89 : .18, pick);
    g.data([left+j*dx, top+i*dy, dx-7, dy-6], w < 0 ? P.blue : P.lightCyan, a);
  }));
  const rowY = top + dy;
  g.rect([left-8, rowY-6, dx*4+8, dy+6], P.gold, 2, pick, true);
  g.rect([left+3*dx-3, rowY-3, dx-1, dy], P.gold, 3, on(b, 'entry'), true);

  const x = 852, step = 47, width = 16*step;
  g.path([[left+4*dx+12,rowY],[648,rowY],[776,260],[x-22,260]], P.gold, 1.5, open);
  g.path([[left+4*dx+12,rowY+dy],[648,rowY+dy],[776,350],[x-22,350]], P.gold, 1.5, open);
  for (let i = 0; i < 16; i++) {
    g.rect([x+i*step,262,step-4,84], P.axis, 1, mix(.48,.22,four), true);
    const k = i < 4 ? 1 : 1-four;
    const slotX = x + (i < 4 ? i : mix(i,4,four))*step;
    g.data([slotX,262,(step-4)*k,84], i < 4 ? P.lightCyan : P.blue, .88*sixteen*k);
  }
  const split = between(b, 'four', 'half');
  math(g, 'BF16', x, 203, 36, sixteen*(1-ease(four*2)), P.white, 'left');
  math(g, 'INT4', x, 203, 36, ease(2*four-1), P.white, 'left');
  const byteRuler = on(b, 'twoBytes', 24), span = width*mix(1,.25,split);
  g.line([x,473,x+width,473],P.axis,1.5,1,false,true);
  for (const n of [0,1,2]) {
    const at = x + n*width/2;
    g.line([at,463,at,483],P.axis,1.5);
    math(g, String(n), at, 518, 26, byteRuler);
  }
  bracket(g,x,x+span,392,-13,P.gold,byteRuler);
  math(g,'2 bytes',x+width/2,427,34,byteRuler*(1-four),P.gold);
  math(g,'0.5 byte',x+width/8,427,34,on(b,'half',22),P.gold);
  const transfer = between(b,'moving','difference');
  trace(g,[[x+6,306],[x+width/4-9,306]],transfer,P.white,
    on(b,'moving')*(1-on(b,'difference',60)),3,7);

  term(g,'量化格点','Quantization grid',x,570,lattice,30);
  const y = 710, unit = 292, zero = x+62;
  g.line([zero-20,y,zero+2*unit+32,y],P.axis,1.5,lattice,false,true);
  for (const n of [0,1,2]) {
    g.line([zero+unit*n,y-10,zero+unit*n,y+10],P.axis,2,lattice);
    math(g,String(n),zero+unit*n,y+46,25,lattice);
  }
  for (const [i, v] of [1.2,1.4].entries()) {
    const color = i ? P.purple : P.cyan, startY = i ? y+48 : y-51;
    const orig = zero+unit*v, end = zero+unit;
    g.dot(orig,startY,5,color,lattice*mix(1,.28,merge),true);
    trace(g,[[orig,startY],[end,y]],merge,color,lattice,2,6);
    math(g,'+'+v,orig+(i?41:0),startY+(i?40:-36),24,lattice,color);
  }
  g.dot(zero+unit,y,9,P.gold,on(b,'output'),true);
};

export const training: Painter = (g, b) => {
  const post = on(b,'post',58), train = mix(1,.18,post);
  const real = on(b,'weights'), q = on(b,'quantize',32), dq = on(b,'dequantize',34);
  const update = between(b,'aware','cost'), again = between(b,'cost','post');
  term(g,'量化感知训练','QAT',260,135,b.intro()*(1-post));
  term(g,'训练后量化','PTQ',1180,135,post);

  // Both branches refer to this very same instant. The finished model never moves.
  const end = 1060;
  g.line([260,716,1650,716],P.axis,2,1,true,true);
  g.line([end,222,end,728],P.gold,1.5,.8,false,true,true);
  term(g,'训练结束','End of training',end,774,1,26,'center');
  const xs = [348,600,855], y0 = 350, pitch = 39;
  xs.forEach((x,i) => {
    g.line([x,y0-83,x,y0+82],i===1?P.gold:P.cyan,i===1?2:1.5,train,false,true);
    if(i===1) for(const n of [-2,-1,0,1,2]) {
      g.line([x-15,y0+n*pitch,x+15,y0+n*pitch],P.gold,2,train);
    }
  });
  const weightY = mix(y0-24,y0-33,update);
  const roundedY = y0-pitch, error = on(b,'error',34);
  math(g,'w',xs[0],213,40,train);
  math(g,'Q(w)',xs[1],213,36,q*train);
  math(g,'s(k − z)',xs[2],213,36,dq*train);
  g.dot(xs[0],weightY,11,P.lightCyan,real*train,true);
  g.line([xs[0]+20,weightY,xs[1]-24,roundedY],P.cyan,2,real*train,true);
  g.line([xs[1]+24,roundedY,xs[2]-21,roundedY],P.gold,2,q*train,true);
  g.dot(xs[1],roundedY,10,P.gold,q*train,true);
  g.dot(xs[2],roundedY,10,P.lightCyan,dq*train,true);
  const forward = on(b,'quantize')*(1-on(b,'aware'));
  trace(g,[[xs[0],weightY],[xs[1],roundedY]],between(b,'quantize','dequantize'),P.gold,forward,3,7);
  trace(g,[[xs[1],roundedY],[xs[2],roundedY]],between(b,'dequantize','forward'),P.lightCyan,forward,3,7);
  g.line([xs[2]+28,weightY,xs[2]+84,weightY],P.purple,1.5,error*train,false,false,true);
  g.line([xs[2]+48,roundedY,xs[2]+48,weightY],P.coral,3,dq*train);
  const loop:Point[] = [[855,444],[855,553],[348,553],[348,452]];
  const loopIn = on(b,'seen',55);
  g.path(loop,P.purple,2,loopIn*train,true);
  g.line([348,482,348,450],P.purple,2,loopIn*train,true);
  math(g,'Δw',598,604,34,loopIn*train,P.purple);
  trace(g,loop,update,P.purple,train*loopIn*(1-again),4);
  trace(g,[[348,weightY],[600,roundedY],[855,roundedY]],again,P.gold,train,3,8);

  const fixed = on(b,'finished',28), samples = on(b,'samples',36);
  const scale = on(b,'scale',44), zero = on(b,'zero',36);
  g.glass([1174,273,160,98],P.cyan,mix(.18,1,post));
  math(g,'W',1254,322,42,mix(.30,1,post));
  g.line([1334,322,1616,322],P.cyan,1.5,fixed,true,true);
  g.rect([1217,388,74,9],P.cyan,1.4,fixed);
  const x0 = 1185, x1 = 1635, gridY = 557;
  g.line([x0,gridY,x1,gridY],P.axis,1.5,mix(.45,1,post),false,true);
  const gridX = (i:number) => 1395 + (i-2)*mix(56,82,scale) + 18*zero;
  for (let i=0;i<5;i++) {
    const x = gridX(i);
    g.line([x,gridY-12,x,gridY+12],P.gold,2,post);
  }
  const sampleX = [1218,1305,1474,1592];
  trace(g,[[1343,322],[1450,322],[1450,419]],between(b,'samples','through'),
    P.lightCyan,samples*(1-scale),3,7);
  const bins = [0,1,3,4], map = between(b,'map','smaller');
  sampleX.forEach((x,i) => {
    const yy = 466 + 15*(i%2);
    g.dot(x,yy,5,P.purple,samples*.36,true);
    g.dot(mix(x,gridX(bins[i]),map),mix(yy,gridY,map),8,P.lightCyan,samples,true);
  });
  bracket(g,gridX(2),gridX(3),612,-10,P.gold,scale);
  math(g,'s', (gridX(2)+gridX(3))/2,651,30,scale,P.gold);
  math(g,'z',gridX(2)-20,602,29,zero,P.purple,'right');
  math(g,'round(w/s) + z',1410,213,34,on(b,'calibrate'));
};

export const roundingError: Painter = (g, b) => {
  const xs = [358,750,1138,1526], gridY = 505;
  const commit = between(b,'commit','grid'), adjust = between(b,'update','quantized');
  const curvature = on(b,'curvature',45), fix = on(b,'grid',18);
  const starts = [-59,52,104,104], changes = [59,-32,24,-37];
  term(g,'待量化','Remaining weights',730,145,b.intro());
  term(g,'已量化','Quantized',244,145,fix);
  for(const [i,x] of xs.entries()) {
    const current = gridY + starts[i] + changes[i]*(i === 0 ? commit : adjust);
    const ink = i === 0 ? P.gold : P.purple;
    g.line([x,328,x,676],P.axis,2,1,false,true);
    const spacing = mix(113,168,between(b,'scale','cheap'));
    for (const y of [gridY-spacing,gridY,gridY+spacing])
      g.line([x-24,y,x+24,y],P.axis,2,1,false,true);
    g.dot(x,gridY+starts[i],6,ink,.42,true);
    g.line([x,gridY+starts[i],x,current],ink,4,1,false,true);
    g.dot(x,current,12,ink,.98,true);
    math(g,['w₁','w₂','w₃','w₄'][i],x,738,38);
  }
  // Magnify the error against the same selected grid tick; the committed column is immutable.
  math(g,'+1.2',298,gridY+starts[0],29,1,P.lightCyan,'right');
  math(g,'+1',298,gridY,29,1,P.white,'right');
  const err = on(b,'error',40);
  g.path([[400,gridY+starts[0]],[418,gridY+starts[0]],[418,gridY],[400,gridY]],P.coral,2.5,err,true);
  math(g,'ε',455,gridY+starts[0]/2,35,err,P.coral);
  bracket(g,xs[1]-56,xs[3]+56,278,16,P.purple,on(b,'remaining',48)*.70);
  math(g,'GPTQ',280,220,30,on(b,'gptq'),P.gold,'left');
  math(g,'H⁻¹',581,220,34,curvature,P.gold);
  const route:Point[] = [[418,gridY+starts[0]-10],[418,255],[1564,255]];
  trace(g,route,between(b,'curvature','commit'),P.gold,curvature,2.5,5);
  for(const [i,x] of xs.entries()) {
    if(i===0)continue;
    const yy = gridY+starts[i]+changes[i]*adjust;
    trace(g,[[x+38,255],[x+38,yy-43],[x+15,yy-15]],adjust,P.gold,curvature,2,5);
    g.line([x+38,yy-43,x+15,yy-15],P.gold,2,on(b,'quantized'),true);
  }
  const keep = on(b,'preserve',48);
  trace(g,[[358,gridY+starts[0]],[358,gridY]],between(b,'errors','distinction'),
    P.coral,fix*(1-on(b,'rounding')),2,5);
  math(g,'ε = w₁ − Q(w₁)',426,813,29,on(b,'rounding'),P.coral);
  math(g,'Δwⱼ ∝ −ε (H⁻¹)ⱼ₁',1220,813,30,keep,P.gold);
};
