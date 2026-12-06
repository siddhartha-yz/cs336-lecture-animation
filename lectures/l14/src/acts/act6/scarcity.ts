import {P, anchor, bulb, clamp, ease, ink, mix, mixture, on, span, type Scene} from './ink';

export const mismatch: Scene = (g,b) => {
  const read=span(b,'weight','read'), copy=span(b,'copy','flagship'), repeat=on(b,'repeat',95);
  anchor(g,'精品源的权重推至 0.9 · Proxy Greedily Sets p = 0.9',960,148,34,on(b,'weight'));
  ink(g,'10T 网页池     /     10B 精品池',960,148,35,1-on(b,'weight'),P.lightCyan);
  for (const [x,c] of [[220,P.green],[1030,P.coral]] as const) g.glass([x,224,670,442],c);
  ink(g,'小代理   T = 10B',555,280,34,1,P.green);
  ink(g,'旗舰   T = 1T',1365,280,34,1,P.coral);
  // One outlined inventory is one complete pass through the very same 10B tokens.
  ink(g,'精品池  D = 10B',555,378,28);
  g.rect([306,428,498,70],P.green,2,.95,true);
  g.data([309,432,Math.max(1,492*.9*read),62],P.green,read);
  for(let i=1;i<10;i++) g.line([306+49.8*i,506,306+49.8*i,516],P.green,1.5);
  g.tex('\\frac{9\\text{B}}{10\\text{B}} = 0.9', 555, 601, 29, 'formula', {color: P.white, a: read});
  for(let i=0;i<90;i++) {
    const x=1120+(i%10)*50, y=332+Math.trunc(i/10)*24;
    g.rect([x,y,41,16],P.axis,1,.65,true);
    const amount=clamp(repeat*90-i);
    if(amount>0) g.data([x,y,41*amount,16],P.coral,ease(amount));
  }
  g.tex('\\frac{900\\text{B}}{10\\text{B}} = 90', 1365, 601, 29, 'formula', {color: P.white, a: repeat});
  g.line([898,445,1020,445],P.gold,3,copy,true);
  bulb(g,mix(903,1007,copy),445,6,P.gold,Math.sin(Math.PI*copy));
  anchor(g,'小代理只读 0.9 轮 · Proxy Reads 0.9 Epochs',555,734,22,read);
  anchor(g,'旗舰重复 90 轮 · Flagship Overfits at 90 Epochs',1365,734,22,repeat);
};

export const simulate: Scene = (g,b) => {
  const scaling=span(b,'scale','premium'), ratio=span(b,'ratio','equal');
  const scarce=on(b,'scarce',50);
  g.glass([573,99,774,96],P.gold);
  ink(g,'Olmix   /   轮数上限',960,148,38,1-on(b,'simulate'),P.gold);
  ink(g,'Simulate Epoching',960,148,39,on(b,'simulate')*(1-on(b,'budget')),P.lightCyan);
  g.tex('c = \\frac{10\\text{B}}{1\\text{T}} = 0.01', 960, 148, 32, 'formula', {color: P.gold, a: on(b, 'budget'), write: on(b, 'budget')});
  anchor(g,'库存随预算同步缩放 · Downsample Each Source by c',622,244,26);
  g.glass([219,308,803,330],P.blue);
  const reservoirs=[
    {y:393,before:'10T',after:'100B',label:'网页',c:P.cyan,key:'web'},
    {y:528,before:'10B',after:'100M',label:'精品',c:P.green,key:'premium'},
  ];
  for(const {y,before,after,label,c,key} of reservoirs){
    ink(g,label,294,y+21,25);
    g.rect([360,y,366,42],c,1.5,.9,true);
    g.data([362,y+3,362*mix(1,.01,scaling),36],c);
    ink(g,before,386,y+72,24,1,c);
    g.line([752,y+20,827,y+20],P.gloss,2.2,scaling,true);
    ink(g,after,922,y+20,32,on(b,key),c);
  }
  anchor(g,'让代理经历旗舰的稀缺 · Proxy Feels Flagship Scarcity',1390,244,22,on(b,'simulate'));
  g.glass([1097,308,603,330],P.gold);
  ink(g,'精品池的等效轮数',1398,372,27);
  ink(g,'900B / 10B',1398,444,36,1,P.lightCyan);
  ink(g,'9B / 100M',1398,518,36,scaling,P.green);
  ink(g,'90 epochs',1398,588,34,ratio,P.gold);
  anchor(g,'跨尺度轮数守恒 · p(cT)/(cD) = pT/D = 90',851,726,34,ratio,P.gold);
  // The balanced mix is qualitative. No numerical recommendation is inferred.
  mixture(g,1440,708,220,24,[mix(1,4,on(b,'balance')),mix(9,5,on(b,'balance'))],scarce);
  ink(g,'Held et al., 2025 · μP Analogy',1700,815,18,1,P.gloss,'source','right');
};

export const rounding: Scene = (g,b) => {
  const tiny=on(b,'tiny',50), shrink=span(b,'shrink','integer'), zero=on(b,'zero',42), fix=span(b,'fix','sample');
  anchor(g,'微小来源缩库后取整为 0 · Tiny Source Rounds Down to 0',759,154,31);
  g.glass([221,236,486,412],P.blue);
  ink(g,'来源库存',464,297,30);
  const heights=[170,205,119,151,9];
  heights.forEach((h,i)=>{
    const x=292+i*77;
    g.data([x,557-h,38,h],i===4?P.gold:P.cyan);
  });
  g.line([270,559,662,559],P.axis,2);
  // Magnifying lens centered on the smallest source; its handle feeds the enlarged view.
  const lensX=619,lensY=538;
  const circle=Array.from({length:65},(_,i):[number,number]=>[
    lensX+47*Math.cos(i*Math.PI/32),lensY+47*Math.sin(i*Math.PI/32)]);
  g.path(circle,P.gold,3,tiny,true);
  g.line([653,505,749,409],P.gold,4,tiny);
  g.line([748,409,819,409],P.gold,2,tiny,true);
  g.glass([844,236,855,412],P.purple);
  ink(g,'× 0.01',1018,300,35,1,P.gold);
  ink(g,'整数采样',1451,300,30);
  const y=534, unit=131;
  g.rect([955,y-unit,128,unit],P.axis,2,.85,true);
  const h=mix(unit,unit*.01,shrink);
  g.data([959,y-h,120,h],P.gold);
  ink(g,'< 1 条',1018,590,28,shrink);
  g.line([1107,466,1291,466],P.gloss,2,shrink,true);
  g.rect([1322,y-unit,241,unit],P.axis,2,.95,true);
  g.line([1406,427,1478,510],P.coral,4,zero*(1-fix));
  g.line([1478,427,1406,510],P.coral,4,zero*(1-fix));
  ink(g,'0 次',1442,592,30,zero*(1-fix),P.coral);
  g.data([1333,416,219,106],P.green,fix);
  g.line([1306,535,1580,535],P.gold,5,fix);
  ink(g,'≥ 1 条',1442,592,30,fix,P.gold);
  anchor(g,'每个有效来源至少入选 1 次 · Floor at ≥ 1 Active Sample',1260,709,27,fix);
  anchor(g,'警惕选错代理目标 · Guard Against the Wrong Objective',623,781,28,on(b,'warning'),P.gold);
};
