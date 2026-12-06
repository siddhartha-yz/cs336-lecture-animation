import {Clock, Stage, P, anchor, cell, cross, label, mix, on, tile, wire} from './ink';

export function standardize(g: Stage, b: Clock) {
  anchor(g,'组内标准分 · Within-Group Z-Score',581,150,P.lightCyan);
  anchor(g,'整答广播 · Outcome Broadcast',1391,150,P.gold);
  const centered=on(b,'center',65), scaled=on(b,'scale',70);
  const values=[.32,.69,.45,.91,.53], avg=values.reduce((s,x)=>s+x,0)/values.length;
  const sigma=Math.sqrt(values.reduce((s,x)=>s+(x-avg)**2,0)/values.length);
  const zero=mix(553,465,centered);
  g.glass([235,219,698,414],P.blue);
  g.tex('R_1 \\dots R_G', 386, 274, 34, 'formula', {color: P.lightCyan});
  g.glass([617-56.5,274-31.5,113,63],P.blue,mix(.42,1,centered));
  g.tex('-\\mu', 617, 274, 32, 'formula', {color: P.white, a: mix(.42, 1, centered)});
  g.glass([796-56.5,274-31.5,113,63],P.purple,mix(.42,1,scaled));
  g.tex('/\\,\\sigma', 796, 274, 32, 'formula', {color: P.white, a: mix(.42, 1, scaled)});
  values.forEach((v,i)=>{
    // Recenter the actual signed bars, then express their length in standard deviations.
    const extent=mix((v-avg*centered)*195,(v-avg)/sigma*57,scaled);
    tile(g,361+i*106,zero-extent/2,53,Math.max(.8,Math.abs(extent)),
      i===3?P.gold:P.cyan);
  });
  g.line([300,zero,875,zero],P.gloss,2);
  label(g,'0',275,zero,24,P.gloss);
  g.tex('A_i = \\frac{R_i - \\mu}{\\sigma}', 581, 706, 36, 'formula', {color: P.lightCyan, a: on(b, 'score'), write: on(b, 'score')});

  const broadcast=on(b,'broadcast',76), guard=on(b,'clip');
  g.glass([1019,219,675,414],P.blue);
  g.glass([1360-66,312-36.5,132,73],P.gold);
  g.tex('A_i', 1360, 312, 40, 'formula', {color: P.white});
  const xs=[1110,1235,1360,1485,1610];
  g.line([xs[0],411,xs[4],411],P.gold,3,broadcast);
  g.line([1360,349,1360,411],P.gold,3,broadcast);
  xs.forEach((x,i)=>{
    wire(g,[[1360,411],[x,411],[x,478]],P.gold,on(b,'tokens',95,i*5),broadcast);
    g.glass([x-41,524-31.5,82,63],P.cyan);
    g.tex(`t_${i+1}`, x, 524, 26, 'formula', {color: P.white});
    tile(g,x,582,38,9,P.gold,broadcast);
  });
  g.line([934,425,1000,425],P.gold,3,on(b,'broadcast'),true);
  label(g,'PPO-Clip',1194,690,33,P.lightCyan,guard);
  g.tex('-\\beta k', 1512, 690, 35, 'formula', {color: P.purple, a: on(b, 'kl')});
  anchor(g,'0 评论家参数 · Zero Critic Params',1360,771,P.green,on(b,'zero'));
}

export function zeroGroup(g: Stage, b: Clock) {
  anchor(g,'全组同分 · All-Zero Tied Group',497,167,P.coral);
  anchor(g,'数值护盾 · Add 1e-4 to σ',1023,167,P.gold);
  anchor(g,'零即无讯 · Zero Fake Signal',1502,167,P.green);
  const protect=on(b,'epsilon',57), tied=on(b,'fail',70), zero=on(b,'sigmaZero');
  const rewardRows=['R_1','R_2','\\dots','R_G'];
  g.glass([245,235,433,372],P.coral);
  rewardRows.forEach((name,i)=>{
    const y=301+i*78;
    g.tex(name, 346, y, 30, 'formula', {color: P.white});
    if(i===2)return;
    g.line([416,y,596,y],P.axis,2);
    const t=on(b,'fail',61,i*7);
    // Uniform fail marks lie on one common zero rail.
    tile(g,462,y,16,28,P.coral,mix(.28,1,t));
    label(g,'0',614,y,32,P.coral,tied);
  });
  g.tex('\\mu = 0, \\quad \\sigma = 0', 462, 679, 34, 'formula', {color: P.coral, a: zero});

  g.line([679,421,752,421],P.gloss,3,1,true);
  g.glass([775,235,435,372],P.blue);
  g.tex('R_i - \\mu', 993, 324, 38, 'formula', {color: P.white});
  g.line([839,421,1147,421],P.white,3);
  g.tex('\\sigma', 884, 505, 42, 'formula', {color: P.lightCyan});
  // Shield encloses the denominator correction only.
  const outline: [number,number][]=[[939,459],[1111,459],[1100,534],[1025,568],[950,534],[939,459]];
  g.path(outline,P.gold,4,protect,true);
  g.tex('+ 10^{-4}', 1025, 501, 30, 'formula', {color: P.gold, a: protect});
  g.tex('10^{-4} = 0.0001', 997, 680, 30, 'formula', {color: P.gold, a: protect});

  g.line([1210,421,1290,421],P.green,3,1,true);
  g.glass([1314,281,325,280],P.green);
  g.tex('A_i', 1477, 342, 34, 'formula', {color: P.green});
  label(g,'0',1477,461,91,P.green,on(b,'result'),'number');
  g.tex('0 - 0 = 0', 1480, 624, 36, 'formula', {color: P.white, a: on(b, 'numerator')});
  g.tex('0/0', 797, 772, 29, 'formula', {color: P.gloss, a: on(b, 'division')});
  cross(g,797,772,22,on(b,'division'));
  label(g,'数值补丁不制造假监督',1127,772,29,P.white,on(b,'result'));
}

