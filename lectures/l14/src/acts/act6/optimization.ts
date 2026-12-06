import {P, anchor, bulb, colors, ease, ink, mix, mixture, on, packet, rack, span, type Point, type Scene} from './ink';

export const weights: Scene = (g, b) => {
  const open = span(b, 'choose', 'sources'), set = on(b, 'weights', 105);
  const guess = span(b, 'manual', 'framework'), solve = on(b, 'framework', 75);
  anchor(g, '50 个来源的待定权重 · 50 Sources → 50 Weights', 960, 149, 35);
  g.glass([213, 218, 1494, 345], P.blue);
  g.tex('[\\, p_1,\\; p_2,\\; \\dots,\\; p_{50} \\,]', 960, 273, 42, 'formula', {color: P.lightCyan});
  for (let i = 0; i < 50; i++) {
    const x = 254 + i * 28.55;
    const high = 30 + 98 * (.5 + .5 * Math.sin(i * 1.73 + 4 * guess));
    const h = mix(10, high, open);
    g.rect([x,340,14,162],P.axis,1.4,.78,true);
    g.data([x,502-h,14,h],colors[i % 4],mix(.48,.98,open));
    const y = 502 - mix(24, high, set);
    g.line([x-3,y,x+17,y],P.white,2,.9*open);
  }
  ink(g,'UniMax   ≤ 50 epochs',510,620,27,1-on(b,'proportional'),P.gold);
  ink(g,'按量配权',510,620,28,on(b,'proportional')*(1-on(b,'manual')),P.lightCyan);
  ink(g,'经验质量分',1350,620,28,on(b,'heuristic')*(1-on(b,'manual')),P.purple);
  anchor(g,'50 维空间难以靠直觉寻优 · Manual Guessing Fails at 50D',960,620,28,on(b,'manual'));
  g.glass([360,693,1200,74],P.gold,solve);
  anchor(g,'旗舰训练前用数据选配比 · Data-Driven Mixing Before the Flagship Run',960,730,29,solve,P.gold);
};

export const swarm: Scene = (g, b) => {
  const run = span(b,'proxy','candidate'), record = span(b,'finished','target');
  anchor(g,'在小规模并行试跑 · Train a Swarm of Small Proxies',960,145,34);
  g.glass([215,213,365,458],P.blue);
  g.glass([650,213,580,458],P.cyan);
  g.glass([1310,213,395,458],P.green);
  ink(g,'候选配比 p',397,268,31);
  ink(g,'RegMix / Olmix',940,268,38,1,P.lightCyan);
  ink(g,'(p, L)',1507,268,35,1,P.green);
  for (let i = 0; i < 6; i++) {
    const y = 332+i*53;
    mixture(g,250,y,295,22,[2+i,8-i,2+(3*i)%5]);
    g.line([580,y+11,650,y+11],P.cyan,2,.6);
    packet(g,[584,y+11],[646,y+11],(b.frame/125+i*.19)%1,P.cyan,run);
    for (let j = 0; j < 6; j++) {
      const x = 706+j*91;
      const active = ease(run*1.45-.08*j);
      g.rect([x-22,y-2,44,30],P.blue,1.8,.85,true);
      g.data([x-14,y+4,28,18],P.cyan,mix(.3,1,active));
      for (const pin of [-10,0,10]) g.line([x+pin,y+29,x+pin,y+34],P.lightCyan,1.5,.8);
    }
    g.line([1230,y+11,1310,y+11],P.green,2,.6);
    packet(g,[1236,y+11],[1304,y+11],(b.frame/115+i*.21)%1,P.green,on(b,'finished'));
    const show = ease(record*1.7-i*.11);
    mixture(g,1341,y+2,140,18,[2+i,8-i,2+(3*i)%5],show);
    g.line([1510,y+11,1668,y+11],P.axis,1.6,.8);
    bulb(g,1520+119*(.49+.42*Math.cos(1.8*i)),y+11,7,P.green,show);
  }
  anchor(g,'每台测试不同配比 · Each Tests a Candidate Mix',500,727,22);
  anchor(g,'记录配比与实测损失 · Record Mix → Observed Loss',1420,727,22,on(b,'finished'));
  ink(g,'10⁷–10⁸ 量级参数',940,727,24,on(b,'params'),P.lightCyan);
  ink(g,'Liu et al., 2024 · Chen et al., 2026',1700,810,18,1,P.gloss,'source','right');
};

export const search: Scene = (g,b) => {
  const fit = span(b,'fit','predict'), seek = span(b,'search','optimal'), send = span(b,'transfer','flagship');
  anchor(g,'从试跑点拟合损失 · Fit a Log-Linear / GBDT Surrogate',790,151,32);
  g.glass([220,216,1040,456],P.blue);
  const basin: Point = [834,461];
  for (let ring=1; ring<=6; ring++) {
    const pts: Point[] = [];
    for(let j=0;j<=72;j++){
      const t=j*Math.PI/36, r=ring/6*(1+.12*Math.cos(3*t+.4));
      pts.push([basin[0]+337*r*Math.cos(t)+50*r*Math.sin(t)-56*r*r,
        basin[1]+165*r*Math.sin(t)-40*r*Math.cos(t)]);
    }
    g.path(pts,ring%2?P.cyan:P.lightCyan,ring===1?3:1.7,fit*(1-ring*.07),true);
  }
  for (let i=0;i<29;i++) {
    const x=275+915*((i*.618+.19)%1), y=290+315*((i*.413+.28)%1);
    bulb(g,x,y,4,P.lightCyan,mix(.45,.98,on(b,'observed')));
  }
  const point=(t:number):Point=>[mix(389,basin[0],t),mix(354,basin[1],t)+102*Math.sin(Math.PI*t)];
  const trace=Array.from({length:45},(_,i)=>point(seek*i/44));
  g.path(trace,P.gold,3,on(b,'search'),true);
  bulb(g,...point(seek),10,P.gold,on(b,'predict'));
  anchor(g,'毫秒级搜索最低谷 · Optimize Predicted Loss',740,730,28,on(b,'predict'));
  g.line([1260,444,1385,444],P.gold,2.4,.8,true);
  packet(g,[1262,444],[1381,444],send,P.gold);
  rack(g,1415,305,260,282,send);
  mixture(g,1435,619,220,18,[4,2,3],send);
  anchor(g,'胜出权重交给旗舰',1545,232,23);
  ink(g,'Transfer the Winning Mix',1545,264,21,1,P.gloss);
};
