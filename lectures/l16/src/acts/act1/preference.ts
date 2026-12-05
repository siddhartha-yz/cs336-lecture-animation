import {Stage, Clock, P, mix, ease, on, span, ink, anchor, tile} from './ink';

function tower(g:Stage,x:number,base:number,color:string,load:number) {
  for(let i=0;i<8;i++) {
    const y=base-24-i*21;
    g.data([x-62,y,124,16],color,load);
    for(let j=0;j<3;j++) g.line([x-39+j*39,y+3,x-39+j*39,y+13],P.bg,2,.7*load);
  }
}

export function question(g: Stage, b: Clock) {
  const cost=on(b,'critic',80), dpo=on(b,'dpo',91), ask=on(b,'replace',80);
  anchor(g,'双倍显存 · Critic Memory Cost',570,189,22);
  anchor(g,'轻量诱惑 · Lightweight DPO',1360,189,22,.65+.35*dpo);
  g.path([[343,279],[343,245],[792,245],[792,279]],P.purple,2,.55+.45*cost,true);
  const tilt=mix(6,42,cost), left=540+tilt, right=540-tilt;
  tower(g,464,left,P.blue,1);
  tower(g,670,left,P.purple,.53+.47*cost);
  tower(g,1353,right,P.green,.50+.50*dpo);
  ink(g,'策略网络',464,left-213,29);
  ink(g,'Critic',670,left-213,29,P.purple);
  ink(g,'DPO',1353,right-213,33,P.green);
  for(const [x,y,w] of [[565,left,435],[1353,right,354]]) {
    g.data([x-w/2,y,w,11],P.gloss);
    g.line([x,y+11,x,y+35],P.axis,4,1,false,true);
  }
  g.path([[565,left+35],[1353,right+35]],P.gold,4,1,true);
  g.path([[910,636],[959,579],[1008,636],[910,636]],P.gloss,3,1,true);
  g.rect([335,646,471,30],P.coral,2,1,true);
  for(let i=0;i<14;i++) tile(g,355+i*33,661,24,17,i<7?P.blue:P.coral,i<7?1:.25+.75*cost);
  ink(g,'GPU 显存',570,713,24,P.gloss);
  anchor(g,'能否通吃 · Universal Hammer',1401,590,22,.6+.4*ask);
  g.glass([1102,644,591,125],P.gold,.4+.6*ask);
  ink(g,'面对可验证的数学和编程任务，',1398,681,27,P.white,ask,'question');
  ink(g,'能直接用 DPO 取代 PPO 吗？',1398,731,30,P.gold,ask,'question');
  // The hold starts at speechEnd, in local frames. Freeze the balance and question.
  const end=b.row.cues.speechEnd;
  if (b.frame>=end && b.frame<end+180) {
    const arc={kind:'arc' as const,x:1596,y:268,r:34};
    g.items.push({...arc,t:1,color:P.axis,st:1.4,a:1,timer:false},
      {...arc,t:(b.frame-end+1)/180,color:P.gold,st:4.2,a:1,timer:true});
  }
}

export function verdict(g: Stage, b: Clock) {
  const pair=span(b,'pair','losing'), single=on(b,'solution',70);
  const approach=span(b,'singleResponse','wrong'), impact=on(b,'wrong',22);
  const recoil=on(b,'hammer',26);
  anchor(g,'成对前提 · Bradley-Terry Pair',586,190,22);
  anchor(g,'单答裁决 · Single-Answer Verdict',1392,190,22,.62+.38*single);
  g.path([[331,282],[331,239],[784,239],[784,281]],P.blue,2,.75,true);
  g.glass([242,281,624,337],P.blue);
  ink(g,'DPO',416,359,46);
  ink(g,'同题 x',416,486,30,P.lightCyan);
  g.path([[499,486],[526,486],[557,417],[585,417]],P.gloss,2);
  g.path([[499,486],[526,486],[557,542],[585,542]],P.gloss,2);
  // Double socket: each preference record must carry both completions for the same x.
  for(let i=0;i<2;i++) {
    const y=417+i*125, c=i?P.coral:P.green;
    ink(g,'y',619,y,36,c);
    ink(g,i?'l':'w',640,y+12,20,c);
    g.line([685,y,761,y],c,2,.7+.3*pair,true);
    g.path([[862,y-27],[789,y-27],[789,y+27],[862,y+27]],c,4,.75+.25*pair,true);
  }
  const pref=.65+.35*pair;
  ink(g,'y',507,680,36,P.white,pref);
  ink(g,'w',529,693,20,P.green,pref);
  ink(g,'≻',565,680,36,P.white,pref);
  ink(g,'y',612,680,36,P.white,pref);
  ink(g,'l',628,693,20,P.coral,pref);
  g.glass([1377,315,295,298],P.green,.68+.32*single);
  ink(g,'数学验证器',1524,382,30);
  g.path([[1471,475],[1508,510],[1574,436]],P.green,6,.57+.43*single,true);
  ink(g,'解答 y',1524,559,26);
  const x=mix(1194,1007,approach)+49*recoil, y=479;
  g.line([x+124,y,1361,y],P.green,2,.57+.43*single);
  g.glass([x-114,y-53,228,106],P.green,.7+.3*single);
  ink(g,'Pass / Fail',x,y,29,P.white);
  tile(g,x-128,y,28,23,P.green);
  // The single plug hits the solid divider between the two sockets, then springs back.
  for(let i=0;i<7;i++) {
    const angle=(i-3)*.44;
    const cx=868, cy=y;
    g.line([cx+Math.cos(angle)*12,cy+Math.sin(angle)*12,
      cx+Math.cos(angle)*(30+15*impact),cy+Math.sin(angle)*(30+15*impact)],
      P.coral,2.6,impact*(1-.45*recoil));
  }
  g.path([[866,547],[902,547],[902,591],[1188,591],[1188,687],[986,687],[986,714]],P.coral,1.8,.42+.58*impact,true);
  g.glass([516,725,940,81],P.coral,.5+.5*impact);
  anchor(g,'工具错配 · Wrong Hammer',990,636,24,.56+.44*impact,P.coral);
  ink(g,'DPO 可迭代在线；单答裁决仍缺少偏好对。',986,765,29,P.gloss,on(b,'iterative',72));
}
