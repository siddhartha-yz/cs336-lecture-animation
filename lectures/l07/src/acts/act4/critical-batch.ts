import {bracket, clamp, enter, four, heading, indexed, leave, mix, on, P, ranks, span, term, text,
  type Point, type Scene} from './ink';

// A qualitative speedup curve: no measured critical batch size is available.
// Match the slope on both sides of the knee; the late slope approaches zero.
const start=331, knee=741, end=1183, base=703, slope=.71, decay=92;
const gainY=(x:number)=>base-slope*(Math.min(x,knee)-start)
  -slope*decay*(1-Math.exp(-Math.max(0,x-knee)/decay));
const trace=(from:number,to:number):Point[]=>Array.from({length:33},(_,i)=>{
  const x=mix(from,to,i/32);
  return [x,gainY(x)];
});
const rising=trace(start,knee), plateau=trace(knee,end);

export const criticalBatch: Scene = (g,b) => {
  heading(g,b,'临界批大小','Critical batch size');
  const limit=on(b,'limit',38), waste=on(b,'waste',34), fixed=on(b,'fixed',55);
  const width=on(b,'width',66);
  const x=start+180*span(b,'fsdp','workers')+(knee-start-180)*span(b,'limit','scale')
    +(end-knee)*span(b,'scale','waste');
  const y=gainY(x);
  term(g,'收敛加速比','Step speedup',234,211,30,1,'left');
  g.line([start,base,start,262],P.white,2,1,true,true);
  g.line([start,base,1223,base],P.white,2,1,true,true);
  g.path(rising,P.green,2,.25,true);
  g.path(plateau,P.coral,2,.16*limit,true);
  g.line([knee,279,knee,base],P.gold,2,limit,false,true,true);
  indexed(g,'B','crit',knee-4,245,32,P.gold,limit);
  g.path(trace(start,Math.min(x,knee)),P.green,4.7,1,true);
  if (x>knee) g.path(trace(knee,x),P.coral,4.7,1,true);
  g.line([x,y+14,x,base-16],P.lightCyan,1.7,.6,false,false,true);
  g.dot(x,y,9,P.green,1-clamp((x-knee)/30));
  g.dot(x,y,9,P.coral,clamp((x-knee)/30));
  text(g,'Global batch   B = W · b',762,774,37);
  g.tex('\\Delta\\,\\text{speedup} \\approx 0',1032,293,28,'formula',{color:P.coral,a:waste});
  const doubled=start+2*(knee-start), atDouble=on(b,'flat',40);
  g.dot(knee,gainY(knee),5,P.gold,on(b,'double',35));
  g.line([doubled,base-7,doubled,base+9],P.white,2,atDouble);
  indexed(g,'2B','crit',doubled,747,31,P.white,atDouble);

  const mx=1382,my=369,w=281,h=226;
  text(g,'B × D',mx+w/2,287,39,P.white);
  g.rect([mx,my,w,h],P.lightCyan,2,1,true);
  for (const j of four) {
    g.data([mx,my+j*h/4,w,h/4],ranks[j],leave(width)*.87);
    g.data([mx+j*w/4,my,w/4,h],P.orange,enter(width)*(j===0?.96:.27));
  }
  bracket(g,mx,mx+w,my+h+30,-12,P.orange,width);
  term(g,'局部批次','Local batch',mx+w/2,677,29,leave(fixed));
  text(g,'B fixed',mx+w/2,677,32,P.gold,enter(fixed));
  term(g,'切宽度','Tensor parallelism',mx+w/2,770,29,enter(width), 'center',P.orange);
  g.line([1229,522,1355,522],P.orange,2.5,width,true,true);
};
