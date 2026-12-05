import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, bead, cubic, curve, ink, on, source, tile, type Painter} from './drawing';

export const harmfulness: Painter = (g,b) => {
  anchors(g,b,[['study','纵轴为平均有害性得分 · Mean Harmfulness (Lower Better)'],
    ['five','仅添 500 条示范全线下降 · Just 500 Examples Drop Harm'],
    ['coverage','长尾精细政策仍需大规模覆盖 · Edge Policies Still Need Scale']]);
  // The source gives the sign of each paired change, with no per-suite means.
  // Equal-height silhouettes encode that sign without ranking suites by magnitude.
  ink(g,'Mean harmfulness score',270,227,36,on(b,'score'),P.white,'left');
  ink(g,'Direction of change across suites',1650,227,28,1,P.white,'right');
  g.line([282,665,282,290],P.white,2,1,true,true);
  g.line([282,665,1647,665],P.white,2,1,false,true);
  const suites=['I-MaliciousInstructions','I-CoNa','I-Controversial','Q-Harm'];
  const drop=on(b,'drop',140);
  suites.forEach((name,i)=>{
    const x=462+330*i;
    const light=on(b,'suite'+(i+1));
    const baseline=246+56*on(b,'shift',95);
    const from=on(b,'five',70);
    g.data([x-75,663-baseline,54,baseline],P.coral,.87);
    const height=mix(baseline,75,drop);
    g.data([x+22,663-height,54,height],P.green,from*.87);
    g.line([x+49,663-baseline+6,x+49,663-height-24],P.gold,2,drop,true);
    g.line([x-111,681,x+111,681],P.cyan,2,light);
    ink(g,name,x,723,i===0?25:30);
  });
  g.data([590,789,25,25],P.coral,.88);
  ink(g,'0 safety examples',636,802,29,.68+.32*on(b,'baseline'),P.white,'left');
  g.data([984,789,25,25],P.green,on(b,'five')*.88);
  ink(g,'500 safety examples',1030,802,29,on(b,'five'),P.white,'left');
  source(g,'Bianchi et al., 2023');
};

export const supervision: Painter = (g,b) => {
  anchors(g,b,[['rare','冷门编程语言揭示预训练盲区 · Rare Languages Show Limits'],
    ['iterate','专家迭代模糊 SFT 与 RL 界线 · Expert Iteration Blurs Border'],
    ['teacher','外部示范与自身采样 · Teacher Tokens vs Policy Samples']]);
  const left=251,right=1011;
  g.rect([left,219,648,547],P.cyan,2,1,true);
  g.rect([right,219,658,547],P.purple,2,1,true);
  ink(g,'Inside the representation',575,276,36);
  ink(g,'Where does the target come from?',1340,276,31);
  // A dashed candidate direction through a cloud, never a designated neuron.
  const axis=on(b,'feature',80),probe=on(b,'extract',115);
  g.line([364,553,789,355],P.gold,2,axis,true,true,true);
  for (let i=0;i<35;i++) {
    const angle=i*2.40, r=Math.sqrt((i+.5)/35);
    const x=572+173*r*Math.cos(angle),y=456+72*r*Math.sin(angle)-(x-572)*.23;
    g.dot(x,y,4.8+(i%3),x>572?P.cyan:P.lightCyan,.80,true);
  }
  bead(g,[mix(450,696,probe),mix(513,398,probe)],9,P.gold,axis);
  ink(g,'Safety direction?',575,589,30,axis);
  g.line([1340,332,1340,704],P.axis,3,on(b,'compare')*(1-on(b,'iterate')),false,true,true);
  ink(g,'Rare language: SFT struggles',575,666,30,on(b,'rare'));
  ink(g,'Pre-existing safety feature: unproven',575,720,26,on(b,'unproven'));
  const it=on(b,'iterate',66),teacher=on(b,'teacher'),policy=on(b,'policy');
  tile(g,[1050,383,226,85],'Teacher',P.cyan,mix(.34,1,teacher));
  tile(g,[1410,383,219,85],'Policy',P.purple,mix(.40,1,policy));
  g.line([1298,425,1385,425],P.white,2,mix(.32,1,teacher),true);
  for(let j=0;j<5;j++) g.data([1065+42*j,514,22,24],P.cyan,.30+.56*teacher);
  const od=cubic([1525,490],[1635,547],[1455,630],[1432,505]);
  curve(g,od,1,P.purple,3,.45+.55*it);
  bead(g,od(on(b,'policy',116)),8,P.gold,policy);
  ink(g,'Teacher tokens',1163,598,27);
  ink(g,'Own samples',1520,633,27);
  ink(g,'Expert iteration',1340,711,34,it);
};

export const mixture: Painter = (g,b) => {
  anchors(g,b,[['method','学习率衰减段混入指令数据 · Mix SFT Into LR Decay Phase'],
    ['c4','C4 从 15.0% 降至 9.5% · C4 Drops 15.0% → 9.5%'],
    ['quote','现代基座已学过聊天语料 · Modern “Base” Saw Chat Data']]);
  const exit=on(b,'quote',75),paper=1-exit;
  const left=252,right=1668;
  g.paper([left,198,right-left,572],paper);
  const paperInk=(s:string,x:number,y:number,size:number,a=1) =>
    ink(g,s,x,y,size,a*paper,P.bg);
  paperInk('MiniCPM',485,266,50);
  paperInk('Training data across the learning-rate schedule',1130,266,32);
  g.line([308,325,1612,325],P.bg,1,paper);
  const slope = on(b,'decay',140);
  const yEnd=mix(389,449,slope);
  g.path([[348,447],[410,389],[900,389],[1468,yEnd]],P.bg,3,paper,true);
  paperInk('Stable plateau',610,490,34);
  paperInk('Learning-rate decay',1270,490,34);
  const first=on(b,'c4',56),second=on(b,'share',65);
  // Identical frames denote the full mixture; the dark fractions share a scale.
  [352,1034].forEach((x,i)=>{
    const share=i?.095:.15, visible=i?second:first;
    g.rect([x,539,522,32],P.bg,1.5,paper*on(b,i?'tail':'stable'),true);
    g.line([x+2,555,x+2+518*share*visible,555],P.bg,26,paper*visible);
    paperInk(i?'C4   9.5%':'C4   15.0%',x+261,616,39,visible);
  });
  const chart=on(b,'paperChart',50),shift=on(b,'shift',54);
  paperInk('SFT: cross-entropy',608,684,30,1-shift);
  paperInk('Backward pass',1270,684,30,on(b,'backward',24)*(1-shift));
  paperInk('Pretraining',608,684,30,shift*(1-chart));
  paperInk('Instruction data enters here',1270,684,30,shift*(1-chart));
  paperInk('UltraChat',1152,684,29,on(b,'chat'));
  paperInk('Stack Exchange QA',1432,684,29,on(b,'qa'));
  g.text('Hu et al., 2024',1610,729,20,'source',{align:'right',color:P.bg,a:paper});
  // On black the same plateau and slope become a single checkpoint trajectory.
  const q=exit;
  g.path([[285,667],[422,240],[1084,240],[1578,667]],P.cyan,5,q,true);
  bead(g,[1578,667],12,P.gold,q);
  ink(g,'Chat data',1408,358,35,q);
  g.line([1408,404,1408,489],P.green,3,q,true);
  ink(g,'Still calling it a “base model” is kind of a lie!',960,755,46,q);
};
