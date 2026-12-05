import {P, bird, caption, math, operator, phase, tokens, track, travel, wave, type Painter, type Point} from './drawing';

export const fork: Painter = (g,b) => {
  const encoder=phase(b,'encoder'), head=phase(b,'head'), unified=phase(b,'unified');
  const lower: Point[]=[[550,445],[605,445],[675,610],[735,610]];
  const upper: Point[]=[[550,445],[605,445],[675,287],[735,287]];
  caption(g,'图像生成路径',388,254,34);
  g.rect([235,320,308,250],P.cyan,2,.75,true);
  bird(g,390,440,1.25,false);
  track(g,upper,P.lightCyan,.75);
  track(g,lower,P.purple,.35+.65*unified);
  travel(g,upper,encoder,P.cyan,encoder);
  travel(g,lower,phase(b,'tokenize'),P.gold,unified);
  caption(g,'外挂扩散 · VLM + Diffusion Head',1100,166,32);
  wave(g,758,287,140,38,P.cyan,.45+.55*encoder);
  g.line([924,287,970,287],P.white,2,.85,true);
  operator(g,1066,287,152,'VLM',P.purple);
  g.line([1166,287,1222,287],P.axis,2,1,true);
  operator(g,1349,287,202,'Diffusion',P.green,.22+.78*head);
  g.line([1474,287,1532,287],P.green,2,head,true);
  bird(g,1609,285,.63,false,phase(b,'draw'));
  caption(g,'连续视觉向量',830,385,22,.4+.6*encoder);
  caption(g,'文本输出',1066,385,22,phase(b,'read'));
  caption(g,'独立生成头',1349,385,22,head);
  g.line([722,448,1660,448],P.axis,1,.7);
  caption(g,'早期融合 · Chameleon Early Fusion',1080,499,32,.45+.55*phase(b,'chameleon'));
  tokens(g,754,597,5,30,.24+.76*phase(b,'tokenize'),[P.cyan,P.purple,P.cyan]);
  g.line([928,610,995,610],P.purple,2,.65,true);
  operator(g,1147,610,252,'Transformer',P.purple,.4+.6*unified);
  g.line([1298,610,1360,610],P.purple,2,.65,true);
  tokens(g,1390,596,3,31,.3+.7*phase(b,'transformer'),[P.purple,P.cyan,P.cyan]);
  bird(g,1594,608,.65,true,phase(b,'output'));
  caption(g,'离散统一 · Discrete Image Tokens',942,730,27,.35+.65*phase(b,'tokenize'));
  math(g,'Meta Chameleon (2024)',1464,730,28,.45+.55*phase(b,'chameleon'));
};

export const birds: Painter = (g,b) => {
  const predict=phase(b,'predict'), prompt=phase(b,'prompt');
  caption(g,'交错生成 · Interleaved Text & Birds',496,164,33);
  caption(g,'同场预测 · Same Next-Token Game',1330,164,30,.55+.45*predict);
  // A single baseline passes through all four output windows.
  const centers=[802,1039,1280,1523];
  const cues=['prose','bird','commentary','secondBird'];
  g.glass([215,322,370,228],P.purple,.52+.48*prompt);
  caption(g,'用户输入',400,370,27);
  math(g,"I'm bored, can you show",400,442,26,.4+.6*prompt);
  math(g,'me some birds?',400,485,28,.4+.6*prompt);
  g.line([606,443,684,443],P.purple,2.5,1,true,true);
  caption(g,'下一词元',808,284,23,.45+.55*predict);
  tokens(g,910,266,15,34,.34+.66*phase(b,'shared'),[P.purple,P.cyan,P.cyan,P.purple]);
  g.line([692,565,1650,565],P.axis,2,1,true,true);
  centers.forEach((x,i)=>{
    const t=phase(b,cues[i],38), ink=i%2?P.cyan:P.purple;
    g.rect([x-103,342,206,192],ink,2,.28+.72*t,true);
    g.dot(x,565,5,ink,.45+.55*t);
    if(i%2) bird(g,x,435,i===1?.90:.86,i===3,t);
    else {
      for(let j=0;j<4;j++){
        const width=[122,145,107,82][(j+i)%4];
        g.line([x-71,394+28*j,x-71+width*t,394+28*j],j===0?P.white:P.purple,4,t);
      }
    }
    caption(g,['文字介绍','鸟图 1','续写解说','鸟图 2'][i],x,625,25,.4+.6*t);
  });
  const at=centers.reduce((x,target,i)=>x+(target-(i?centers[i-1]:692))*phase(b,cues[i],44),692);
  g.dot(at,565,8,P.gold,phase(b,'reply'));
  g.path([[693,690],[693,710],[1641,710],[1641,690]],P.cyan,2,.56,true);
  caption(g,'非检直生 · Generated, Not Retrieved',1167,765,31,.45+.55*phase(b,'generated'));
  caption(g,'模型直接生成 · 非外部检索',404,686,23,phase(b,'generated'));
};
