import {Clock, Stage, P, anchor, cell, cross, label, mix, on, tile, wire} from './ink';

export function standardize(g: Stage, b: Clock) {
  anchor(g,'组内标准分 · Within-Group Z-Score',581,150,P.lightCyan);
  anchor(g,'整答广播 · Outcome Broadcast',1391,150,P.gold);
  const centered=on(b,'center',65), scaled=on(b,'scale',70);
  const values=[.32,.69,.45,.91,.53], avg=values.reduce((s,x)=>s+x,0)/values.length;
  const sigma=Math.sqrt(values.reduce((s,x)=>s+(x-avg)**2,0)/values.length);
  const zero=mix(553,465,centered);
  g.glass([235,219,698,414],P.blue);
  label(g,'R₁ … R_G',386,274,35,P.lightCyan);
  cell(g,'− μ',617,274,113,63,P.blue,32,mix(.42,1,centered));
  cell(g,'/ σ',796,274,113,63,P.purple,32,mix(.42,1,scaled));
  values.forEach((v,i)=>{
    // Recenter the actual signed bars, then express their length in standard deviations.
    const extent=mix((v-avg*centered)*195,(v-avg)/sigma*57,scaled);
    tile(g,361+i*106,zero-extent/2,53,Math.max(.8,Math.abs(extent)),
      i===3?P.gold:P.cyan);
  });
  g.line([300,zero,875,zero],P.gloss,2);
  label(g,'0',275,zero,24,P.gloss);
  label(g,'Aᵢ = (Rᵢ − μ) / σ',581,706,42,P.lightCyan,on(b,'score'));

  const broadcast=on(b,'broadcast',76), guard=on(b,'clip');
  g.glass([1019,219,675,414],P.blue);
  cell(g,'Aᵢ',1360,312,132,73,P.gold,42);
  const xs=[1110,1235,1360,1485,1610];
  g.line([xs[0],411,xs[4],411],P.gold,3,broadcast);
  g.line([1360,349,1360,411],P.gold,3,broadcast);
  xs.forEach((x,i)=>{
    wire(g,[[1360,411],[x,411],[x,478]],P.gold,on(b,'tokens',95,i*5),broadcast);
    cell(g,'t'+(i+1),x,524,82,63,P.cyan,26);
    tile(g,x,582,38,9,P.gold,broadcast);
  });
  g.line([934,425,1000,425],P.gold,3,on(b,'broadcast'),true);
  label(g,'PPO-Clip',1194,690,33,P.lightCyan,guard);
  label(g,'− β k',1512,690,35,P.purple,on(b,'kl'));
  anchor(g,'0 评论家参数 · Zero Critic Params',1360,771,P.green,on(b,'zero'));
}

export function zeroGroup(g: Stage, b: Clock) {
  anchor(g,'全组同分 · All-Zero Tied Group',497,167,P.coral);
  anchor(g,'数值护盾 · Add 1e-4 to σ',1023,167,P.gold);
  anchor(g,'零即无讯 · Zero Fake Signal',1502,167,P.green);
  const protect=on(b,'epsilon',57), tied=on(b,'fail',70), zero=on(b,'sigmaZero');
  const rewardRows=['R₁','R₂','…','R_G'];
  g.glass([245,235,433,372],P.coral);
  rewardRows.forEach((name,i)=>{
    const y=301+i*78;
    label(g,name,346,y,30,P.white);
    if(i===2)return;
    g.line([416,y,596,y],P.axis,2);
    const t=on(b,'fail',61,i*7);
    // Uniform fail marks lie on one common zero rail.
    tile(g,462,y,16,28,P.coral,mix(.28,1,t));
    label(g,'0',614,y,32,P.coral,tied);
  });
  label(g,'μ = 0     σ = 0',462,679,36,P.coral,zero);

  g.line([679,421,752,421],P.gloss,3,1,true);
  g.glass([775,235,435,372],P.blue);
  label(g,'Rᵢ − μ',993,324,40);
  g.line([839,421,1147,421],P.white,3);
  label(g,'σ',884,505,43,P.lightCyan);
  // Shield encloses the denominator correction only.
  const outline: [number,number][]=[[939,459],[1111,459],[1100,534],[1025,568],[950,534],[939,459]];
  g.path(outline,P.gold,4,protect,true);
  label(g,'+ 1e-4',1025,501,34,P.gold,protect);
  label(g,'1e-4 = 0.0001',997,680,31,P.gold,protect);

  g.line([1210,421,1290,421],P.green,3,1,true);
  g.glass([1314,281,325,280],P.green);
  label(g,'Aᵢ',1477,342,34,P.green);
  label(g,'0',1477,461,91,P.green,on(b,'result'),'number');
  label(g,'0 − 0 = 0',1480,624,38,P.white,on(b,'numerator'));
  label(g,'0/0',797,772,29,P.gloss,on(b,'division'));
  cross(g,797,772,22,on(b,'division'));
  label(g,'数值补丁不制造假监督',1127,772,29,P.white,on(b,'result'));
}

