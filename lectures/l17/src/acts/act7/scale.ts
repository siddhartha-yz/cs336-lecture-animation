import {P, caption, math, operator, phase, tokens, type Painter} from './drawing';

export const vocabulary: Painter = (g,b) => {
  const grid=phase(b,'lattice',87), choose=phase(b,'choose'), total=phase(b,'total');
  const xs=[458,960,1462];
  // The grid measures positions, the fan measures choices, the last strip measures membership.
  [238,740,1242].forEach((x,i)=>{
    g.rect([x,208-i*17,440,474+i*17],[P.cyan,P.purple,P.green][i],2,.70,true);
  });
  caption(g,'单图长度 · 32×32 = 1,024 Tokens',xs[0],253,24);
  caption(g,'视觉码本 · 8,192 Visual Codes',xs[1],236,24);
  caption(g,'联合词表 · 65,536 Joint BPE Vocab',xs[2],219,24);
  const x=359,y=310,size=198,cell=size/32;
  g.rect([x,y,size,size],P.cyan,2,.95);
  for(let i=1;i<32;i++) {
    g.line([x+i*cell,y,x+i*cell,y+size],P.cyan,1,.12+.65*grid);
    g.line([x,y+i*cell,x+size,y+i*cell],P.cyan,1,.12+.65*grid);
  }
  g.data([x+24*cell,y+12*cell,cell,cell],P.gold,choose);
  math(g,'512 × 512 → 32 × 32',xs[0],568,31,.65+.35*phase(b,'image'));
  math(g,'1,024',xs[0],634,42,.44+.56*phase(b,'length'));
  // Expand one grid location into a set of prototypes, then select just one.
  g.line([x+25*cell,y+12.5*cell,637,345],P.gold,2,choose,false,false,true);
  g.line([700,408,718,408],P.gold,2,choose,true);
  for(let j=0;j<7;j++){
    const h=324+j*36;
    g.line([820,432,940,h],P.purple,1.8,.33+.45*choose);
    g.data([951,h-8,94,16],j===3?P.gold:P.purple,(j===3?.45+.52*choose:.54));
  }
  math(g,'8,192',xs[1],601,44,.4+.6*phase(b,'codebook'));
  caption(g,'每个位置选 1 个码',xs[1],650,22);
  g.line([1202,406,1220,406],P.green,2,.8,true,false,true);
  const origin=1293,w=338;
  for(let i=0;i<8;i++) {
    g.data([origin+i*w/8,374,w/8-2,86],i===0?P.cyan:P.purple,.30+.58*total);
  }
  g.path([[origin,480],[origin,493],[origin+w/8,493],[origin+w/8,480]],P.cyan,2,1);
  g.line([origin+w/16,493,origin+w/16,520],P.cyan,2,1);
  caption(g,'视觉码',origin+w/16,551,22);
  caption(g,'文本子词等',1525,509,23);
  math(g,'65,536',xs[2],606,44,.5+.5*total);
  g.path([[960,709],[960,756],[1314,756],[1314,709]],P.cyan,2,.28+.72*phase(b,'subset'),true,true);
  caption(g,'8,192 个视觉码已计入联合词表',1140,807,25,.45+.55*phase(b,'subset'));
};

export const mixture: Painter = (g,b) => {
  const decoder=phase(b,'decoder'), split=phase(b,'split'), blend=phase(b,'blend');
  caption(g,'纯语言架构 · Just One Language Model',960,156,33);
  tokens(g,247,302,8,35,.62+.35*phase(b,'letters'),[P.purple,P.cyan,P.purple]);
  g.line([553,315,682,315],P.purple,2,1,true,true);
  operator(g,953,315,482,'Autoregressive Transformer',P.purple,.6+.4*decoder,31);
  g.line([1220,315,1330,315],P.purple,2,1,true,true);
  tokens(g,1360,302,7,37,.6+.37*decoder,[P.cyan,P.purple,P.cyan,P.cyan]);
  caption(g,'适配器',574,218,23,1-phase(b,'adapter'));
  caption(g,'独立视觉塔',1352,218,23,1-phase(b,'tower'));
  caption(g,'预训练时间',370,437,28);
  const x=235,w=1450,seam=x+w*.8,y=487;
  g.rect([x,y,w,55],P.white,1.6,.85,true);
  g.data([x,y,w*.8,55],P.purple,.35+.54*split);
  g.data([seam,y,w*.2,55],P.green,.35+.54*split);
  math(g,'80%',x+w*.4,y+28,31);
  math(g,'20%',seam+w*.1,y+28,31);
  caption(g,'80% 原盘 · 2.9T + 1.5T + 400B',698,598,28);
  caption(g,'20% 提质 · 50% Stage-1 + 50% HQ',1445,598,23);
  const pools: [string,string,string,string][]=[
    ['2.9T','纯文本','text',P.purple],['1.5T','图文配对','paired',P.cyan],['400B','图文交错','weave',P.green]
  ];
  pools.forEach(([n,label,cue,color],i)=>{
    const cx=398+i*309,t=phase(b,cue);
    g.glass([cx-137,648,274,115],color,.24+.76*t);
    math(g,n,cx,684,36,.45+.55*t);
    caption(g,label,cx,735,23,.5+.5*t);
  });
  g.line([1190,644,1190,767],P.axis,1,.7);
  g.data([1230,656,213,27],P.purple,.25+.64*blend);
  g.data([1445,656,213,27],P.green,.25+.64*phase(b,'curated'));
  caption(g,'前段原盘',1337,729,24);
  caption(g,'精选数据',1552,729,24);
  g.path([[seam,559],[seam,570],[1657,570]],P.green,1.6,phase(b,'final'));
};
