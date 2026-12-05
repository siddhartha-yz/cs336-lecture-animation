import {P, caption, number, headings, mix, node, type Scene} from './geometry';

export const lengthBias: Scene = (g,b) => {
  headings(g,b,[['opening','长度作弊 · Length Hacking'],['before','长度暴涨 · 59 → 243 Tokens'],
    ['odin','剥离趋势 · ODIN Trendline']]);
  const bed=b.fade('bed'), before=b.fade('before',.9), after=b.fade('after',1.55);
  caption(g,'成年人为什么不会滚下床？',261,220,33,.45+.55*bed,'left');
  caption(g,'Singhal et al., 2023',1658,220,22,b.fade('optimize'),'right');
  const left=515,unit=3.8;
  [0,1].forEach(i=>{
    const y=305+i*100, t=i?after:before, count=i?243:59;
    caption(g,i?'RLHF 后':'RLHF 前',261,y+21,30,1,'left');
    g.line([left,y+21,1450,y+21],P.axis,1.5,1,false,true);
    const w=i?unit*mix(59,243,after):unit*59;
    // Both strips share a token scale. The fine divisions are 10 tokens apart.
    const ink=i?P.coral:P.cyan;
    g.data([left,y,w,42],ink,.24+.65*t);
    for(let j=1;j*10<count;j++) {
      const x=left+j*10*unit;
      const alpha=Math.min(1,Math.max(0,(w-j*10*unit)/8));
      g.line([x,y+1,x,y+41],P.bg,1.5,alpha*.65*t);
    }
    number(g,count+' tokens',1563,y+21,31,.15+.85*t);
  });
  g.line([261,510,1658,510],P.axis,1.5,1,false,true);
  caption(g,'胜率',265,573,26,1,'left');
  g.line([396,775,396,553],P.white,2,1,true,true);
  g.line([396,775,1626,775],P.white,2,1,true,true);
  caption(g,'回答长度',1628,826,25,1,'right');
  caption(g,'ODIN  ·  Chen et al.',265,826,23,b.fade('odin'),'left');
  const fit=b.fade('fit',1.2), residual=b.fade('residual',1.35), best=b.fade('turbo');
  const baseline=(x:number)=>750-(x-448)*.116;
  g.line([448,baseline(448),1558,baseline(1558)],P.gloss,2,.32+.66*fit,false,true,true);
  const offsets=[4,-10,14,-2,-9,13,5,-7,9];
  offsets.forEach((dy,i)=>{
    const x=526+i*106;
    g.dot(x,baseline(x)+dy,5.5,P.gloss,.18+.65*fit,true);
  });
  const traveler=mix(503,1098,b.fade('gain',2));
  node(g,traveler,baseline(traveler),8,P.coral,.35+.65*b.fade('length'));
  const x=1285, expected=baseline(x), observed=562;
  g.line([x,expected,x,mix(expected,observed,residual)],P.green,2.5,residual,false,true,true);
  g.line([x-11,expected,x+11,expected],P.green,2,residual);
  node(g,x,observed,10,P.green,best);
  number(g,'GPT-3.5-turbo',1470,observed,29,best);
};
