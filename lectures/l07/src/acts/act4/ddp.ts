import {bracket, code, ease, enter, four, heading, indexed, inFlight, leave, matrix, meanGradient, mix, on, P,
  ranks, span, term, text, type Point, type Scene} from './ink';

// These profiles distinguish four local gradients without attributing
// invented loss readings to the lecture. AVG is computed component by component.
const gradients = [[.30,.77,.45,.91,.35,.68], [.81,.41,.69,.33,.83,.47],
  [.41,.24,.86,.55,.44,.78], [.70,.61,.28,.66,.55,.30]];
const average = gradients[0].map((_, i) => gradients.reduce((s, v) => s + v[i], 0) / 4);
const ringPoint = (angle: number): Point => [960 + 252*Math.cos(angle), 529 + 119*Math.sin(angle)];
const ring = Array.from({length: 73}, (_, i) => ringPoint(i * 2*Math.PI / 72));

export const allReduce: Scene = (g, b) => {
  heading(g, b, '梯度求均', 'All-Reduce');
  const call = on(b, 'call', 34), line = on(b, 'loop', 36);
  const grads=on(b,'grad',45), distinct=on(b,'distinct',44), loss=on(b,'loss',32);
  const avg = span(b, 'avg', 'global'), step = span(b, 'step', 'identical');
  code(g, 'loss.backward()', 239, 221, 34, leave(line));
  code(g, 'dist.all_reduce(param.grad, op=dist.ReduceOp.AVG)', 239, 221, 34, enter(line)*(1-call));
  code(g, 'dist.all_reduce(param.grad, op=dist.ReduceOp.AVG)', 239, 221, 34, enter(line)*call, P.lightCyan);
  g.text('lecture_08.py  L295', 1688, 220, 21, 'source',
    {align:'right', font:'mono', a:enter(line)});
  g.path(ring, P.green, 3, .16+.84*call, true);
  const circulate = span(b, 'call', 'global');
  for (const r of four) {
    const right = r % 2 === 1, bottom = r >= 2;
    const x = right ? 1359 : 277, y = bottom ? 630 : 362, w = 284, h = 91;
    const angle = (right ? (bottom ? 1 : -1) : (bottom ? 3 : -3)) * Math.PI/4;
    const [nx, ny] = ringPoint(angle), endX = right ? x-22 : x+w+22;
    g.path([[endX,y+h/2], [mix(endX,nx,.32),y+h/2], [nx,ny]],
      ranks[r], 2, .18+.64*call, true);
    g.dot(nx, ny, 5, ranks[r], call);
    const [px,py] = ringPoint(angle + 2*Math.PI*circulate);
    g.dot(px,py,8,ranks[r],inFlight(circulate),true);
    text(g, 'rank '+r, x+1, y-31, 28, ranks[r], 1, 'left', 'mono');
    indexed(g, 'g', String(r), x+w-17, y-31, 31, P.white, grads*leave(avg));
    meanGradient(g, x+w-17, y-31, 32, P.green, enter(avg));
    g.rect([x,y,w,h], ranks[r], 2, 1-avg, true);
    g.rect([x,y,w,h], P.green, 2, avg, true);
    indexed(g,'loss',String(r),x+w/2+22,y+h/2,38,P.white,loss*leave(grads));
    for (const [i,v] of gradients[r].entries()) {
      const height = mix(v, average[i], avg)*61;
      const bar: [number,number,number,number] = [x+22+i*42, y+h-14-height, 29, height];
      g.data(bar, ranks[r], enter(grads)*(1-avg)*.93);
      g.data(bar, P.green, avg*.93);
    }
    // The four parameter pointers have the same start, displacement and end.
    g.line([x+48,y+h+26,x+w-48,y+h+26], P.green, 1.8, on(b,'step')*.72);
    g.dot(x+mix(48,w-48,step),y+h+26,6,P.green,on(b,'step'));
  }
  const warning = on(b,'diverge',34)*leave(line);
  text(g,'local loss',960,532,34,P.white,distinct*leave(grads));
  text(g,'if step()',960,470,24,P.coral,warning,'center','mono');
  indexed(g,'W','0',923,532,44,P.coral,warning);
  text(g,'≠',960,532,41,P.coral,warning);
  indexed(g,'W','1',1037,532,44,P.coral,warning);
  text(g,'AVG',960,530,55,P.green,call);
  const formula=on(b,'linear')*leave(on(b,'step',36));
  meanGradient(g,758,809,39,P.white,formula);
  text(g,'= (',799,809,39,P.white,formula);
  for (const r of four) {
    indexed(g,'g',String(r),848+r*76,809,39,P.white,formula);
    if (r<3) text(g,'+',887+r*76,809,35,P.white,formula);
  }
  text(g,') / 4',1149,809,39,P.white,formula);
  code(g,'optimizer.step()',815,809,33,enter(on(b,'step',36)),P.green);
};

export const boundaries: Scene = (g, b) => {
  heading(g,b,'批大小与模型接口','Batch size & model interface');
  const minimum = on(b,'minimum',50), multiples = on(b,'multiple',80);
  const swap = span(b,'swap','transformer'), grad = on(b,'grad',42);
  g.tex('B \\ge W',552,231,52,'formula',{color:P.gold,a:on(b,'bound'),write:on(b,'bound',36)});
  const xs = [279, 457, 635, 813];
  const marker = mix(418,480,minimum) + 307*multiples;
  g.line([253,389,850,389],P.white,2,1,true,true);
  for (const [pos,label] of [[275,'0'],[480,'W'],[787,'kW']] as const) {
    g.line([pos,382,pos,397],P.white,2);
    text(g,label,pos,428,28);
  }
  g.path([[marker-8,359],[marker,371],[marker+8,359]],P.gold,3,1,true);
  text(g,'B',marker,327,32,P.gold);
  for (const r of four) {
    const x = xs[r], fill = r < 3 ? 1 : minimum;
    g.rect([x-49,509,98,165],ranks[r],1.8,.8,true,true);
    for (const i of four) {
      const opacity = i ? ease(multiples*3 - (i-1)) : fill;
      g.data([x-41,643-i*35,82,22],ranks[r],.92*opacity);
    }
    text(g,'r'+r,x,716,28,ranks[r],1,'center','mono');
  }
  text(g,'b = B / W',553,800,37,P.white,on(b,'local'));

  // A new module plugs into the same gradient socket, in the same position.
  const x = 1037, y = 275, w = 610, h = 244;
  bracket(g,x,x+w,236,12,P.lightCyan);
  g.glass([x,y,w,h],P.lightCyan,.68);
  text(g,'MLP',1342,325,37,P.white,leave(swap));
  for (const j of four) {
    matrix(g,[1100+141*j,388,59,59],P.lightCyan,leave(swap));
    if (j<3) g.line([1177+141*j,418,1221+141*j,418],P.white,2,leave(swap),true);
  }
  text(g,'Transformer',1342,325,38,P.white,enter(swap));
  for (const j of [0,1]) {
    const left=1091+j*264;
    g.rect([left,381,232,84],P.purple,1.7,enter(swap));
    text(g,'MHA',left+55,423,26,P.white,enter(swap));
    g.line([left+104,423,left+135,423],P.purple,2,enter(swap),true);
    text(g,'FFN',left+182,423,26,P.white,enter(swap));
  }
  g.line([1342,541,1342,618],P.green,2,1,true,true);
  text(g,'param.grad',1381,576,26,P.green,1,'left','mono');
  g.glass([1037,640,610,95],P.green,.72+.28*grad);
  text(g,'All-Reduce (AVG)',1342,688,34);
  const through=span(b,'grad','wrap');
  g.dot(1342,mix(549,610,through),6,P.green,inFlight(through));
  term(g,'梯度接口','Gradient interface',1342,807,27,on(b,'blackBox'));
};

const memory = [
  {label:'BF16  W', bytes:'2 B', gb:140, ink:P.cyan},
  {label:'BF16  grad', bytes:'2 B', gb:140, ink:P.green},
  {label:'FP32  W, m, v', bytes:'12 B', gb:840, ink:P.magenta},
] as const;
export const memoryWall: Scene = (g,b) => {
  heading(g,b,'复制的代价','Replicated state');
  const weights=on(b,'weights',40), grads=on(b,'grads',48), moments=on(b,'moments',76);
  const master=on(b,'master',45), copies=on(b,'copies',83), model=on(b,'model',45);
  const fail=on(b,'crash',24), levels=[weights,grads,moments*(2+master)/3];
  const bottom=747, pxPerGB=.385, first=842, stride=179, width=104;
  text(g,'AdamW',224,235,43,P.white,.54+.46*on(b,'ledger'),'left','mono');
  for (const [i,m] of memory.entries()) {
    const yy=335+92*i, a=[weights,grads,moments][i];
    g.data([224,yy-12,23,24],m.ink,.92);
    if (i===2) {
      text(g,'FP32  m, v',274,yy,29,P.white,leave(master),'left','mono');
      text(g,'8 B',697,yy,30,m.ink,a*(1-model)*leave(master),'right');
    }
    const labelAlpha=i===2?enter(master):1;
    text(g,m.label,274,yy,29,P.white,labelAlpha,'left','mono');
    text(g,m.bytes,697,yy,30,m.ink,a*(1-model)*labelAlpha,'right');
    text(g,m.gb+' GB',697,yy,31,m.ink,a*model,'right');
  }
  g.line([224,566,697,566],P.axis,1.7,1,false,true);
  text(g,'12–16 B / param',224,629,40,P.white,on(b,'total')*leave(model),'left');
  text(g,'70B × 16 B',224,627,39,P.white,enter(model),'left');
  text(g,'= 1,120 GB',224,703,53,P.magenta,enter(model),'left');
  for (const r of four) {
    const x=first+r*stride, a=r===0?1:copies;
    g.rect([x,bottom-1120*pxPerGB,width,1120*pxPerGB],P.gloss,1.6,.24+.42*a*on(b,'wall'),true,true);
    let base=bottom;
    for (const [i,m] of memory.entries()) {
      const h=m.gb*pxPerGB*levels[i];
      if (h>0) g.data([x,base-h,width,h],m.ink,.93*a);
      base-=h;
    }
    text(g,'rank '+r,x+width/2,800,25,ranks[r],.45+.55*a,'center','mono');
    g.rect([x-5,bottom-1120*pxPerGB-5,width+10,1120*pxPerGB+10],P.coral,3,fail);
  }
  const limits=on(b,'cost',38);
  for (const [gb,name,ink] of [[192,'B200 · 192 GB',P.lightCyan],[80,'H100 · 80 GB',P.coral]] as const) {
    const y=bottom-gb*pxPerGB;
    const line: Point[]=[[first-20,y]];
    if (gb===80) for (const r of four) {
      const cx=first+stride*r+width/2;
      line.push([cx-20,y],[cx-8,y-11*fail],[cx+6,y+12*fail],[cx+20,y]);
    }
    g.path([...line,[1526,y]],ink,2.5,limits,true,true);
    text(g,name,1551,y,23,ink,limits,'left');
  }
  text(g,'1,120 GB / GPU',1164,238,35,P.white,model*leave(fail));
  text(g,'OOM',1164,236,52,P.coral,enter(fail));
  text(g,'× 1,000',1430,237,34,P.coral,on(b,'cluster',18),'left');
};
