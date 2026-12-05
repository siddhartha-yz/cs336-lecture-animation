import {PALETTE as P} from '../../theme/palette';
import {anchors, axes, label, source, trace, type Curve, type Painter} from './drawing';

export const colon: Painter = (g,b) => {
  anchors(g,b,[
    ['decoder','吐出冒号即迫使编造引文 · "Reference:" Forces Continuation'],
    ['colon','权重无记忆仍硬着头皮续写 · Autoregressive Commitment Trap'],
    ['policy','校准自知之明须靠策略反馈 · Must Be Policy-Dependent (RL)'],
  ]);
  label(g,'Assistant output',250,222,34,1,'left');
  label(g,'Template cue   /   Reference:',1660,222,28,b.fade('reference'),'right');
  g.line([254,268,1660,268],P.gloss,1.6,1,true,true);
  const fields=[
    {x:250,w:372,token:'Reference:',cue:'colon',color:P.coral},
    {x:660,w:291,token:'[Author,',cue:'author',color:P.purple},
    {x:989,w:236,token:'Year,',cue:'year',color:P.purple},
    {x:1263,w:399,token:'Fake Title]',cue:'title',color:P.purple},
  ];
  fields.forEach(({x,w,token,cue,color},i)=>{
    const t=b.fade(cue,.32);
    g.glass([x,321,w,145],color,.18+.82*t);
    label(g,token,x+w/2,394,i===0?44:38,t);
  });
  const needle=280+345*b.fade('colon',.8)+326*b.fade('author',.43)
    +274*b.fade('year',.36)+399*b.fade('title',.65);
  g.path([[needle-9,513],[needle,494],[needle+9,513]],P.gold,3,b.fade('template'));
  label(g,'Next token',needle,553,23,b.fade('template'));
  g.glass([250,625,550,143],P.blue);
  label(g,'Pretraining memory',285,668,31,1,'left');
  label(g,'No matching paper',285,723,28,b.fade('memory'),'left');
  g.line([826,696,990,696],P.purple,2,b.fade('schulman'),true);
  g.glass([1016,625,646,143],P.purple,b.fade('schulman'));
  label(g,'Knowing what you know',1051,668,32,b.fade('schulman'),'left');
  label(g,'Policy-dependent feedback  →  RL',1051,723,27,b.fade('policy'),'left');
  source(g,'Schulman, 2023',b.fade('schulman'));
};

export const longTail: Painter = (g,b) => {
  anchors(g,b,[
    ['tail','长尾知识并无一刀切硬界 · No Rigid Formal Cutoff'],
    ['proxy','维基词条篇幅作实验代理 · Wiki Length as Practical Proxy'],
    ['rare','越靠长尾微调越易诱发编造 · Tail Entities Drive Hallucination'],
  ]);
  const x=293,y=697,w=1340;
  axes(g,x,y,w+27,438);
  label(g,'Wikipedia article length',x,209,35,1,'left');
  label(g,'Popular entries',x,752,29,1,'left');
  label(g,'Rare entries',1656,752,29,1,'right');
  const profile:Curve=t=>[x+18+w*t,y-20-365/(1+11*t)**1.32];
  trace(g,profile,1,P.lightCyan,4.5);
  // Vertical ruling reveals article lengths under the same continuous curve.
  for(let i=0;i<=48;i++) {
    const [px,py]=profile(i/48);
    g.line([px,py+6,px,y-2],P.blue,i%4===0?3:1,.40);
  }
  const open=b.fade('boundary',1.2);
  const scan=.42+.045*open*Math.sin((b.frame-b.row.cues.boundary)/60*.85)
    +.40*b.fade('rare',1.6);
  const [px,py]=profile(scan);
  g.line([px,350,px,y],P.gold,2,open,false,false,true);
  g.dot(px,py,9,P.gold,open);
  label(g,'No rigid cutoff',px,304,28,open);
  label(g,'Article length as a proxy for popularity',960,837,30,b.fade('article'));
};

export const reward: Painter = (g,b) => {
  anchors(g,b,[
    ['story','直觉假说内部熟悉度方向 · Folk Story: "I Know" Axis'],
    ['sft','SFT 盲目引用遮蔽内部信号 · SFT Ignores Internal Signal'],
    ['rl','RL 凭奖惩接通引用与拒答 · RL Wires Signal Into Action'],
  ]);
  label(g,'Conceptual folk story  —  Not a measured probe',960,190,32);
  g.glass([243,271,658,475],P.blue);
  g.glass([1019,271,658,475],P.purple);
  label(g,'SFT',572,331,43);
  label(g,'RL',1348,331,43);
  for(const x of [243,1019]){
    g.line([x+44,389,x+614,389],P.gloss,1,.75);
    label(g,"I don’t know",x+70,438,26,1,'left');
    label(g,'I know',x+588,438,26,1,'right');
    g.line([x+76,498,x+582,498],P.lightCyan,2.5,b.fade('axis'),true,true);
    g.line([x+329,488,x+329,508],P.white,2,b.fade('axis'));
    g.dot(x+505,498,9,P.green,b.fade('yes'));
    g.dot(x+144,498,9,P.coral,b.fade('no'));
  }
  const sft=b.fade('sft',1);
  g.path([[387,521],[387,554],[572,593]],P.coral,2.5,sft);
  g.path([[748,521],[748,554],[572,593]],P.green,2.5,sft);
  g.glass([432,612,280,86],P.purple,sft);
  label(g,'Cite',572,655,34,sft);

  // RL first scores the same act of citing. The learned policy then routes
  // the unfamiliar input to abstention while leaving the familiar input on cite.
  const scored=b.fade('reward'), penalized=b.fade('penalty');
  const selected=b.fade('wire',.9);
  g.line([1524,520,1524,601],P.green,2.5,scored,true);
  g.line([1163,520,1163,601],P.coral,2.5,penalized*(1-selected),true);
  g.line([1163,520,1163,601],P.gold,2.5,selected,true);
  label(g,'+R',1572,560,28,scored,'left');
  label(g,'−R',1211,560,28,penalized*(1-selected),'left');
  g.glass([1410,616,228,82],P.green,scored);
  label(g,'Cite',1524,657,32,scored);
  g.glass([1055,616,216,82],P.coral,penalized*(1-selected));
  // Fade the word out before the alternate switch position becomes legible.
  label(g,'Cite',1163,657,32,penalized*Math.max(0,1-2*selected));
  g.glass([1055,616,216,82],P.gold,selected);
  label(g,'Abstain',1163,657,32,Math.max(0,2*selected-1));
};

export const calibration: Painter = (g,b) => {
  anchors(g,b,[
    ['boundary','强化学习仅能唤醒已有信号 · RL Surfaces Existing Signal'],
    ['erase','若内部毫无分辨力则无解 · Zero Signal → No Calibration'],
    ['weights','后训练校准深植预训练底子 · Rooted in Pretraining Weights'],
  ]);
  g.glass([241,233,840,516],P.blue);
  g.glass([1180,233,495,516],P.purple);
  label(g,'Internal representation',293,299,38,1,'left');
  label(g,'Reward feedback',1428,299,35);
  g.line([290,355,1031,355],P.gloss,1,.7);
  g.line([1230,355,1625,355],P.gloss,1,.7);
  label(g,'True fact',292,410,28,1,'left');
  label(g,'Fabrication',1030,410,28,1,'right');
  g.line([292,469,347,469],P.green,4);
  g.line([975,469,1030,469],P.coral,4);
  const erase=b.fade('erase',1.8), amp=(1-erase)*b.fade('signal',1.4);
  // Different traces become indistinguishable at every horizontal coordinate.
  for(const side of [-1,1]){
    const curve:Curve=t=>[297+728*t,561+side*amp*(45*Math.sin(Math.PI*t)
      +18*Math.sin(4*Math.PI*t)*Math.sin(Math.PI*t))];
    trace(g,curve,1,side<0?P.green:P.coral,3.5,1-erase);
  }
  g.line([297,561,1025,561],P.gloss,3.5,erase,false,true);
  label(g,'Zero distinguishing signal',661,680,30,erase);
  g.line([1098,561,1161,561],P.gold,2.5,b.fade('calibrate'),true);
  // Opposite outcomes get the same position on the readout when the signal vanishes.
  const x=1428;
  g.line([1255,555,1600,555],P.gloss,2);
  const sep=126*amp;
  g.path([[x-sep-9,527],[x-sep,540],[x-sep+9,527]],P.green,4,b.fade('calibrate'));
  g.path([[x+sep-9,583],[x+sep,570],[x+sep+9,583]],P.coral,4,b.fade('calibrate'));
  label(g,'Cannot calibrate',x,670,34,b.fade('fail'));
  label(g,'Pretraining weights',661,829,29,b.fade('weights'));
};
